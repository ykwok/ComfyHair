import asyncio
import random
from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)
settings = get_settings()

# Local cache templates for graceful degradation
CACHE_REVIEWS = {
    "gemini": [
        "这款发型非常适合您的脸型，能够很好地修饰额头，增添时尚感。",
        "推荐搭配深棕色染发，能让整体气质更加出众，日常打理也很方便。",
        "层次感丰富的造型，让面部轮廓更加立体，是今年的热门趋势。",
    ],
    "gpt4o": [
        "从面部比例分析，这款发型的层次设计与您的颧骨线条形成了良好的视觉呼应。",
        "发尾微卷的处理方式在光学上有效柔化了下颌角，整体呈现出一种知性优雅的气质。",
        "这款发型的黄金分割点恰好落在眉毛上方，是非常专业的美发设计选择。",
    ],
    "claude": [
        "这款发型像一首温柔的诗，在您的面容上轻轻铺展开来，每个弧度都藏着不言而喻的故事。",
        "发丝的流动感让人想起春日午后拂过湖面的微风，温柔而有力，适合每一个想要被看见的灵魂。",
        "它不追逐潮流，而是与您的气质悄然共振——这种不声张的美，往往最动人心弦。",
    ],
}

SYSTEM_PROMPTS = {
    "gemini": (
        "你是一位亲切实用的发型顾问，说话直接、接地气，像朋友一样给出建议。"
        "请用简短的中文点评用户的发型效果图，给出1-2句具体、实用的评价。"
    ),
    "gpt4o": (
        "你是一位理性客观的造型分析师，习惯从面部比例、线条和光学效果角度分析发型。"
        "请用简洁专业的中文点评用户的发型效果图，给出1-2句有理有据的评价。"
    ),
    "claude": (
        "你是一位文艺细腻的形象诗人，善于用富有画面感的语言描述发型与气质的融合。"
        "请用诗意的中文点评用户的发型效果图，给出1-2句优美、有共鸣的评价。"
    ),
}

USER_PROMPT_TEMPLATE = (
    "请为以下发型效果给出点评。发型名称：{hairstyle_name}。"
    "请直接输出点评内容，不要加引号或其他格式。"
)


class LLMClient(ABC):
    """Abstract base class for LLM clients."""

    name: str = "unknown"

    @abstractmethod
    async def generate_review(self, hairstyle_name: str, image_url: Optional[str] = None) -> Optional[str]:
        """Generate a hairstyle review. Returns None on failure."""
        pass

    def _fallback_review(self) -> str:
        """Return a cached template review when API fails."""
        templates = CACHE_REVIEWS.get(self.name, CACHE_REVIEWS["gemini"])
        return random.choice(templates)


class GeminiClient(LLMClient):
    """Google Gemini 2.0 Flash client."""

    name = "gemini"

    def __init__(self):
        self.api_key = settings.gemini_api_key
        self.timeout = settings.llm_timeout
        self.client = httpx.AsyncClient(timeout=self.timeout)

    async def generate_review(self, hairstyle_name: str, image_url: Optional[str] = None) -> Optional[str]:
        if not self.api_key:
            logger.debug("Gemini API key not configured, using fallback")
            return self._fallback_review()

        try:
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"gemini-2.0-flash-exp:generateContent?key={self.api_key}"
            )

            contents = [
                {
                    "role": "user",
                    "parts": [
                        {"text": SYSTEM_PROMPTS["gemini"]},
                        {"text": USER_PROMPT_TEMPLATE.format(hairstyle_name=hairstyle_name)},
                    ],
                }
            ]

            # If image_url is provided and accessible, add image content
            if image_url:
                try:
                    image_data = await self._fetch_image(image_url)
                    if image_data:
                        import base64
                        b64 = base64.b64encode(image_data).decode("utf-8")
                        contents[0]["parts"].append(
                            {
                                "inline_data": {
                                    "mime_type": "image/png",
                                    "data": b64,
                                }
                            }
                        )
                except Exception as img_exc:
                    logger.warning("Failed to fetch image for Gemini vision: %s", img_exc)

            payload = {
                "contents": contents,
                "generationConfig": {
                    "temperature": 0.7,
                    "maxOutputTokens": 256,
                },
            }

            resp = await self.client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()

            candidates = data.get("candidates", [])
            if candidates:
                text = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "").strip()
                if text:
                    return text

            logger.warning("Gemini returned empty response")
            return self._fallback_review()

        except httpx.HTTPStatusError as exc:
            logger.warning("Gemini API HTTP error %s: %s", exc.response.status_code, exc.response.text)
            return self._fallback_review()
        except Exception as exc:
            logger.exception("Gemini API call failed: %s", exc)
            return self._fallback_review()

    async def _fetch_image(self, image_url: str) -> Optional[bytes]:
        """Fetch image bytes from URL or local path."""
        if image_url.startswith("http://") or image_url.startswith("https://"):
            resp = await self.client.get(image_url)
            resp.raise_for_status()
            return resp.content
        elif image_url.startswith("/uploads/"):
            local_path = settings.storage_local_path + image_url[len("/uploads"):]
            with open(local_path, "rb") as f:
                return f.read()
        return None

    def __del__(self):
        asyncio.get_event_loop().create_task(self.client.aclose())


class OpenAIClient(LLMClient):
    """OpenAI GPT-4o client."""

    name = "gpt4o"

    def __init__(self):
        self.api_key = settings.openai_api_key
        self.timeout = settings.llm_timeout
        self.client = httpx.AsyncClient(timeout=self.timeout)

    async def generate_review(self, hairstyle_name: str, image_url: Optional[str] = None) -> Optional[str]:
        if not self.api_key:
            logger.debug("OpenAI API key not configured, using fallback")
            return self._fallback_review()

        try:
            url = "https://api.openai.com/v1/chat/completions"
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            }

            messages = [
                {"role": "system", "content": SYSTEM_PROMPTS["gpt4o"]},
                {"role": "user", "content": USER_PROMPT_TEMPLATE.format(hairstyle_name=hairstyle_name)},
            ]

            # Add vision content if image available
            if image_url:
                try:
                    image_data = await self._fetch_image(image_url)
                    if image_data:
                        import base64
                        b64 = base64.b64encode(image_data).decode("utf-8")
                        messages[1]["content"] = [
                            {"type": "text", "text": USER_PROMPT_TEMPLATE.format(hairstyle_name=hairstyle_name)},
                            {
                                "type": "image_url",
                                "image_url": {"url": f"data:image/png;base64,{b64}"},
                            },
                        ]
                except Exception as img_exc:
                    logger.warning("Failed to fetch image for GPT-4o vision: %s", img_exc)

            payload = {
                "model": "gpt-4o",
                "messages": messages,
                "temperature": 0.7,
                "max_tokens": 256,
            }

            resp = await self.client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()

            choices = data.get("choices", [])
            if choices:
                text = choices[0].get("message", {}).get("content", "").strip()
                if text:
                    return text

            logger.warning("GPT-4o returned empty response")
            return self._fallback_review()

        except httpx.HTTPStatusError as exc:
            logger.warning("OpenAI API HTTP error %s: %s", exc.response.status_code, exc.response.text)
            return self._fallback_review()
        except Exception as exc:
            logger.exception("OpenAI API call failed: %s", exc)
            return self._fallback_review()

    async def _fetch_image(self, image_url: str) -> Optional[bytes]:
        if image_url.startswith("http://") or image_url.startswith("https://"):
            resp = await self.client.get(image_url)
            resp.raise_for_status()
            return resp.content
        elif image_url.startswith("/uploads/"):
            local_path = settings.storage_local_path + image_url[len("/uploads"):]
            with open(local_path, "rb") as f:
                return f.read()
        return None

    def __del__(self):
        asyncio.get_event_loop().create_task(self.client.aclose())


class AnthropicClient(LLMClient):
    """Anthropic Claude Sonnet 4 client."""

    name = "claude"

    def __init__(self):
        self.api_key = settings.anthropic_api_key
        self.timeout = settings.llm_timeout
        self.client = httpx.AsyncClient(timeout=self.timeout)

    async def generate_review(self, hairstyle_name: str, image_url: Optional[str] = None) -> Optional[str]:
        if not self.api_key:
            logger.debug("Anthropic API key not configured, using fallback")
            return self._fallback_review()

        try:
            url = "https://api.anthropic.com/v1/messages"
            headers = {
                "x-api-key": self.api_key,
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            }

            content = [
                {
                    "type": "text",
                    "text": USER_PROMPT_TEMPLATE.format(hairstyle_name=hairstyle_name),
                }
            ]

            if image_url:
                try:
                    image_data = await self._fetch_image(image_url)
                    if image_data:
                        import base64
                        b64 = base64.b64encode(image_data).decode("utf-8")
                        content.append(
                            {
                                "type": "image",
                                "source": {
                                    "type": "base64",
                                    "media_type": "image/png",
                                    "data": b64,
                                },
                            }
                        )
                except Exception as img_exc:
                    logger.warning("Failed to fetch image for Claude vision: %s", img_exc)

            payload = {
                "model": "claude-3-sonnet-20240229",
                "max_tokens": 256,
                "temperature": 0.7,
                "system": SYSTEM_PROMPTS["claude"],
                "messages": [{"role": "user", "content": content}],
            }

            resp = await self.client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()

            text = data.get("content", [{}])[0].get("text", "").strip()
            if text:
                return text

            logger.warning("Claude returned empty response")
            return self._fallback_review()

        except httpx.HTTPStatusError as exc:
            logger.warning("Anthropic API HTTP error %s: %s", exc.response.status_code, exc.response.text)
            return self._fallback_review()
        except Exception as exc:
            logger.exception("Anthropic API call failed: %s", exc)
            return self._fallback_review()

    async def _fetch_image(self, image_url: str) -> Optional[bytes]:
        if image_url.startswith("http://") or image_url.startswith("https://"):
            resp = await self.client.get(image_url)
            resp.raise_for_status()
            return resp.content
        elif image_url.startswith("/uploads/"):
            local_path = settings.storage_local_path + image_url[len("/uploads"):]
            with open(local_path, "rb") as f:
                return f.read()
        return None

    def __del__(self):
        asyncio.get_event_loop().create_task(self.client.aclose())


async def generate_reviews_with_fallback(
    hairstyle_name: str,
    image_url: Optional[str] = None,
    models: Optional[List[str]] = None,
) -> Dict[str, str]:
    """
    Concurrently call multiple LLM models with fallback chain.
    Returns a dict mapping model name -> review text.
    """
    models = models or ["gemini", "gpt4o", "claude"]
    clients: List[LLMClient] = []
    for m in models:
        if m == "gemini":
            clients.append(GeminiClient())
        elif m == "gpt4o":
            clients.append(OpenAIClient())
        elif m == "claude":
            clients.append(AnthropicClient())

    async def _call_with_retry(client: LLMClient) -> str:
        for attempt in range(settings.llm_max_retries):
            try:
                result = await asyncio.wait_for(
                    client.generate_review(hairstyle_name, image_url),
                    timeout=settings.llm_timeout,
                )
                if result:
                    return result
            except asyncio.TimeoutError:
                logger.warning("LLM %s timeout on attempt %d", client.name, attempt + 1)
            except Exception as exc:
                logger.warning("LLM %s error on attempt %d: %s", client.name, attempt + 1, exc)
        return client._fallback_review()

    tasks = [_call_with_retry(c) for c in clients]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    output: Dict[str, str] = {}
    for client, result in zip(clients, results):
        if isinstance(result, Exception):
            logger.warning("LLM %s failed after retries: %s", client.name, result)
            output[client.name] = client._fallback_review()
        else:
            output[client.name] = result

    return output


def get_llm_clients(models: Optional[List[str]] = None) -> List[LLMClient]:
    """Get a list of LLM client instances."""
    models = models or ["gemini", "gpt4o", "claude"]
    clients: List[LLMClient] = []
    for m in models:
        if m == "gemini":
            clients.append(GeminiClient())
        elif m == "gpt4o":
            clients.append(OpenAIClient())
        elif m == "claude":
            clients.append(AnthropicClient())
    return clients
