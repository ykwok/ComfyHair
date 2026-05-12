import json
import os
import time
import uuid
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Dict, Optional

import httpx

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)
settings = get_settings()

# Pre-loaded mock reviews for graceful degradation
MOCK_REVIEWS = [
    "这款发型非常适合您的脸型，能够很好地修饰额头，增添时尚感。",
    "推荐搭配深棕色染发，能让整体气质更加出众，日常打理也很方便。",
    "层次感丰富的造型，让面部轮廓更加立体，是今年的热门趋势。",
    "清爽利落的剪裁风格，适合职场人士，展现出干练自信的形象。",
    "柔和的波浪卷能为您的形象增添温柔气质，非常适合约会或聚会场合。",
]


def load_workflow_json(workflow_name: str = "hair_transfer_base.json") -> Dict[str, Any]:
    """Load ComfyUI workflow JSON from workflows directory."""
    # Try project root workflows first, then backend/workflows
    workflow_path = Path(__file__).parent.parent.parent.parent / "workflows" / workflow_name
    if not workflow_path.exists():
        workflow_path = Path(__file__).parent.parent.parent / "workflows" / workflow_name
    if not workflow_path.exists():
        logger.error("Workflow file not found: %s", workflow_path)
        return {}
    with open(workflow_path, "r", encoding="utf-8") as f:
        return json.load(f)


class ComfyUIClient(ABC):
    """Abstract base class for ComfyUI inference clients."""

    @abstractmethod
    def generate(self, image_path: str, hairstyle_name: str, hairstyle_id: str) -> Optional[bytes]:
        """Run inference and return output image bytes. Returns None on failure."""
        pass


class LocalComfyUIClient(ComfyUIClient):
    """Client for local ComfyUI instance (http://localhost:8188)."""

    def __init__(self, base_url: str = None, timeout: int = None):
        self.base_url = base_url or settings.comfyui_api_url
        self.timeout = timeout or settings.comfyui_timeout
        self.client = httpx.Client(timeout=self.timeout)

    def _upload_image(self, image_path: str) -> str:
        """Upload image to ComfyUI input directory. Returns the filename used."""
        filename = f"{uuid.uuid4().hex}.png"
        url = f"{self.base_url}/upload/image"
        with open(image_path, "rb") as f:
            files = {"image": (filename, f, "image/png")}
            data = {"type": "input", "overwrite": "true"}
            resp = self.client.post(url, files=files, data=data)
            resp.raise_for_status()
        logger.info("Uploaded image to ComfyUI input: %s", filename)
        return filename

    def _queue_prompt(self, workflow: Dict[str, Any]) -> str:
        """Submit workflow to ComfyUI and return prompt_id."""
        url = f"{self.base_url}/prompt"
        payload = {"prompt": workflow, "client_id": str(uuid.uuid4())}
        resp = self.client.post(url, json=payload)
        resp.raise_for_status()
        prompt_id = resp.json()["prompt_id"]
        logger.info("Queued ComfyUI prompt: %s", prompt_id)
        return prompt_id

    def _get_history(self, prompt_id: str) -> Optional[Dict[str, Any]]:
        """Fetch execution history for a prompt_id."""
        url = f"{self.base_url}/history/{prompt_id}"
        resp = self.client.get(url)
        resp.raise_for_status()
        history = resp.json()
        return history.get(prompt_id)

    def _download_image(self, filename: str, subfolder: str = "", folder_type: str = "output") -> bytes:
        """Download an image from ComfyUI output."""
        url = f"{self.base_url}/view"
        params = {"filename": filename, "subfolder": subfolder, "type": folder_type}
        resp = self.client.get(url, params=params)
        resp.raise_for_status()
        return resp.content

    def generate(self, image_path: str, hairstyle_name: str, hairstyle_id: str) -> Optional[bytes]:
        try:
            workflow = load_workflow_json()
            if not workflow:
                logger.warning("Workflow not loaded, falling back to mock")
                return None

            # Upload input image
            input_filename = self._upload_image(image_path)

            # Modify workflow: replace input image and add hairstyle metadata
            # Workflow nodes are keyed by numeric strings; we look for common LoadImage nodes
            for node_id, node in workflow.items():
                if isinstance(node, dict):
                    class_type = node.get("class_type", "")
                    if class_type in ("LoadImage", "LoadImageMask"):
                        inputs = node.get("inputs", {})
                        if "image" in inputs:
                            inputs["image"] = input_filename
                    # Optionally set hairstyle name in a custom node if present
                    if class_type == "PromptText" or class_type == "CLIPTextEncode":
                        inputs = node.get("inputs", {})
                        text = inputs.get("text", "")
                        if "hairstyle" in text.lower() or "hair" in text.lower():
                            inputs["text"] = f"{hairstyle_name} hairstyle, high quality"

            # Queue and wait
            prompt_id = self._queue_prompt(workflow)

            # Poll for completion
            start = time.time()
            while time.time() - start < self.timeout:
                history = self._get_history(prompt_id)
                if history:
                    outputs = history.get("outputs", {})
                    for node_id, node_output in outputs.items():
                        images = node_output.get("images", [])
                        if images:
                            img_info = images[0]
                            return self._download_image(
                                img_info["filename"],
                                img_info.get("subfolder", ""),
                                img_info.get("type", "output"),
                            )
                    # Check for errors
                    status = history.get("status", {})
                    if status.get("status_str") == "error":
                        messages = status.get("messages", [])
                        error_msg = str(messages) if messages else "Unknown ComfyUI error"
                        logger.error("ComfyUI execution error: %s", error_msg)
                        return None
                time.sleep(2)

            logger.error("ComfyUI inference timed out for prompt %s", prompt_id)
            return None

        except Exception as exc:
            logger.exception("ComfyUI local inference failed: %s", exc)
            return None

    def __del__(self):
        self.client.close()


class RunPodComfyUIClient(ComfyUIClient):
    """Client for RunPod Serverless ComfyUI API."""

    def __init__(self):
        self.api_key = settings.runpod_api_key
        self.endpoint_id = settings.runpod_endpoint_id
        self.timeout = settings.comfyui_timeout
        self.client = httpx.Client(timeout=self.timeout)

    def generate(self, image_path: str, hairstyle_name: str, hairstyle_id: str) -> Optional[bytes]:
        if not self.api_key or not self.endpoint_id:
            logger.warning("RunPod credentials not configured, falling back to mock")
            return None

        try:
            # Read image as base64
            import base64
            with open(image_path, "rb") as f:
                image_b64 = base64.b64encode(f.read()).decode("utf-8")

            workflow = load_workflow_json()
            if workflow:
                # Replace input image in workflow with base64 if supported
                for node_id, node in workflow.items():
                    if isinstance(node, dict) and node.get("class_type") in ("LoadImage", "LoadImageMask"):
                        inputs = node.get("inputs", {})
                        if "image" in inputs:
                            inputs["image"] = f"data:image/png;base64,{image_b64}"

            payload = {
                "input": {
                    "workflow": workflow,
                    "image_base64": image_b64,
                    "hairstyle_name": hairstyle_name,
                }
            }

            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            }

            # RunPod Serverless async pattern
            url = f"https://api.runpod.ai/v2/{self.endpoint_id}/run"
            resp = self.client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            job_id = resp.json().get("id")
            logger.info("RunPod job submitted: %s", job_id)

            # Poll for status
            status_url = f"https://api.runpod.ai/v2/{self.endpoint_id}/status/{job_id}"
            start = time.time()
            while time.time() - start < self.timeout:
                status_resp = self.client.get(status_url, headers=headers)
                status_resp.raise_for_status()
                status_data = status_resp.json()
                status = status_data.get("status")
                logger.debug("RunPod job %s status: %s", job_id, status)

                if status == "COMPLETED":
                    output = status_data.get("output", {})
                    image_b64_out = output.get("image_base64")
                    if image_b64_out:
                        return base64.b64decode(image_b64_out)
                    # Try fetching from output URL
                    image_url = output.get("image_url")
                    if image_url:
                        img_resp = self.client.get(image_url)
                        img_resp.raise_for_status()
                        return img_resp.content
                    logger.error("RunPod job completed but no image in output")
                    return None
                elif status in ("FAILED", "CANCELLED", "TIMED_OUT"):
                    logger.error("RunPod job %s failed with status: %s", job_id, status)
                    return None
                time.sleep(3)

            logger.error("RunPod job %s timed out", job_id)
            return None

        except Exception as exc:
            logger.exception("RunPod inference failed: %s", exc)
            return None

    def __del__(self):
        self.client.close()


class ComfyICUClient(ComfyUIClient):
    """Client for ComfyICU API."""

    def __init__(self):
        self.api_key = settings.comfyicu_api_key
        self.endpoint_id = settings.comfyicu_endpoint_id
        self.timeout = settings.comfyui_timeout
        self.client = httpx.Client(timeout=self.timeout)

    def generate(self, image_path: str, hairstyle_name: str, hairstyle_id: str) -> Optional[bytes]:
        if not self.api_key or not self.endpoint_id:
            logger.warning("ComfyICU credentials not configured, falling back to mock")
            return None

        try:
            import base64
            with open(image_path, "rb") as f:
                image_b64 = base64.b64encode(f.read()).decode("utf-8")

            workflow = load_workflow_json()
            payload = {
                "workflow": workflow,
                "images": {"input_image": image_b64},
                "parameters": {"hairstyle_name": hairstyle_name},
            }

            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            }

            url = f"https://api.comfyicu.com/v1/workflows/{self.endpoint_id}/run"
            resp = self.client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()
            job_id = data.get("job_id")
            logger.info("ComfyICU job submitted: %s", job_id)

            # Poll
            poll_url = f"https://api.comfyicu.com/v1/jobs/{job_id}"
            start = time.time()
            while time.time() - start < self.timeout:
                poll_resp = self.client.get(poll_url, headers=headers)
                poll_resp.raise_for_status()
                poll_data = poll_resp.json()
                job_status = poll_data.get("status")

                if job_status == "completed":
                    outputs = poll_data.get("outputs", {})
                    image_b64_out = outputs.get("output_image")
                    if image_b64_out:
                        return base64.b64decode(image_b64_out)
                    image_url = outputs.get("output_url")
                    if image_url:
                        img_resp = self.client.get(image_url)
                        img_resp.raise_for_status()
                        return img_resp.content
                    return None
                elif job_status in ("failed", "cancelled"):
                    logger.error("ComfyICU job %s failed: %s", job_id, poll_data.get("error"))
                    return None
                time.sleep(3)

            logger.error("ComfyICU job %s timed out", job_id)
            return None

        except Exception as exc:
            logger.exception("ComfyICU inference failed: %s", exc)
            return None

    def __del__(self):
        self.client.close()


_comfyui_client: Optional[ComfyUIClient] = None


def get_comfyui_client() -> ComfyUIClient:
    """Factory for ComfyUI client based on COMFYUI_MODE env var."""
    global _comfyui_client
    if _comfyui_client is None:
        mode = settings.comfyui_mode.lower()
        if mode == "runpod":
            _comfyui_client = RunPodComfyUIClient()
        elif mode == "comfyicu":
            _comfyui_client = ComfyICUClient()
        else:
            _comfyui_client = LocalComfyUIClient()
        logger.info("ComfyUI client initialized: mode=%s", mode)
    return _comfyui_client
