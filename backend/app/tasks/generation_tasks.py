import asyncio
import os
import random
from typing import Dict, List

from sqlalchemy.orm import sessionmaker

from app.db.session import engine
from app.core.config import get_settings
from app.core.logging import get_logger
from app.models.generation import Generation, GenerationResult, GenerationStatus
from app.models.hairstyle import Hairstyle
from app.services.comfyui_client import get_comfyui_client
from app.services.llm_client import generate_reviews_with_fallback
from app.services.storage import get_storage
from app.tasks.celery_app import celery_app

logger = get_logger(__name__)
settings = get_settings()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Pre-loaded mock reviews for graceful degradation
MOCK_REVIEWS = [
    "这款发型非常适合您的脸型，能够很好地修饰额头，增添时尚感。",
    "推荐搭配深棕色染发，能让整体气质更加出众，日常打理也很方便。",
    "层次感丰富的造型，让面部轮廓更加立体，是今年的热门趋势。",
    "清爽利落的剪裁风格，适合职场人士，展现出干练自信的形象。",
    "柔和的波浪卷能为您的形象增添温柔气质，非常适合约会或聚会场合。",
]


def get_db_session():
    return SessionLocal()


def _resolve_local_path(photo_url: str) -> str:
    """Resolve a storage URL to a local filesystem path."""
    if photo_url.startswith("/uploads/"):
        return os.path.join(settings.storage_local_path, photo_url[len("/uploads/"):])
    return photo_url


def _generate_mock_reviews(hairstyle_name: str) -> Dict[str, str]:
    """Generate mock reviews when LLM APIs are unavailable."""
    return {
        "gemini": random.choice(MOCK_REVIEWS),
        "gpt4o": random.choice(MOCK_REVIEWS),
        "claude": random.choice(MOCK_REVIEWS),
    }


@celery_app.task(bind=True, max_retries=3)
def run_generation_task(self, generation_id: str, hairstyle_ids: List[str]):
    """
    Celery task: run ComfyUI inference for each hairstyle and generate LLM reviews.
    Falls back to mock results on failure.
    """
    db = get_db_session()
    try:
        generation = db.query(Generation).filter(Generation.id == generation_id).first()
        if not generation:
            logger.error("Generation %s not found", generation_id)
            return {"error": "Generation not found"}

        # Update status to processing
        generation.status = GenerationStatus.PROCESSING
        db.commit()
        logger.info("Generation %s started processing", generation_id)

        # Update Celery task state
        self.update_state(state="PROCESSING", meta={"progress": 0})

        # Resolve local path for user photo
        photo_path = _resolve_local_path(generation.user_photo_url)
        if not os.path.exists(photo_path):
            logger.error("Photo not found at %s", photo_path)
            generation.status = GenerationStatus.FAILED
            generation.error_message = f"Photo not found: {photo_path}"
            db.commit()
            return {"error": "Photo not found"}

        # Initialize clients
        comfyui = get_comfyui_client()
        storage = get_storage()

        # Fetch hairstyle names
        hairstyles = (
            db.query(Hairstyle)
            .filter(Hairstyle.id.in_(hairstyle_ids))
            .all()
        )
        hairstyle_map = {h.id: h.name for h in hairstyles}

        total = len(hairstyle_ids)
        for idx, hid in enumerate(hairstyle_ids):
            hairstyle_name = hairstyle_map.get(hid, f"发型{hid}")
            logger.info(
                "Processing generation %s hairstyle %s (%s)",
                generation_id, hid, hairstyle_name,
            )

            # --- Step 1: ComfyUI inference ---
            image_bytes = None
            try:
                image_bytes = comfyui.generate(photo_path, hairstyle_name, hid)
                if image_bytes:
                    logger.info(
                        "ComfyUI generated image for generation %s hairstyle %s (%d bytes)",
                        generation_id, hid, len(image_bytes),
                    )
                else:
                    logger.warning(
                        "ComfyUI returned no image for generation %s hairstyle %s, using fallback",
                        generation_id, hid,
                    )
            except Exception as exc:
                logger.exception(
                    "ComfyUI inference failed for generation %s hairstyle %s: %s",
                    generation_id, hid, exc,
                )
                image_bytes = None

            # Save image to storage (or fallback to mock URL)
            result_url = None
            if image_bytes:
                try:
                    result_url, thumb_url = storage.process_and_save_image(
                        image_bytes,
                        filename=f"result_{generation_id}_{hid}.png",
                        folder="results",
                        convert_webp=True,
                        generate_thumbnail=True,
                    )
                    logger.info("Saved result image to %s", result_url)
                except Exception as exc:
                    logger.exception("Failed to save result image: %s", exc)
                    result_url = None

            if not result_url:
                # Fallback mock URL
                result_url = f"/uploads/mock/result_{generation_id}_{hid}.jpg"
                logger.warning("Using mock result URL: %s", result_url)

            # --- Step 2: LLM reviews ---
            reviews_dict: Dict[str, str] = {}
            try:
                # Run async LLM calls in sync Celery task
                reviews_dict = asyncio.run(
                    generate_reviews_with_fallback(
                        hairstyle_name=hairstyle_name,
                        image_url=result_url,
                        models=["gemini", "gpt4o", "claude"],
                    )
                )
                logger.info(
                    "Generated %d LLM reviews for generation %s hairstyle %s",
                    len(reviews_dict), generation_id, hid,
                )
            except Exception as exc:
                logger.exception(
                    "LLM review generation failed for generation %s hairstyle %s: %s",
                    generation_id, hid, exc,
                )
                reviews_dict = _generate_mock_reviews(hairstyle_name)

            # --- Step 3: Update DB record ---
            result = (
                db.query(GenerationResult)
                .filter(
                    GenerationResult.generation_id == generation_id,
                    GenerationResult.hairstyle_id == hid,
                )
                .first()
            )

            # Pick one review as primary (gemini preferred)
            primary_review = reviews_dict.get("gemini") or reviews_dict.get("gpt4o") or reviews_dict.get("claude") or ""

            if result:
                result.result_image_url = result_url
                result.model_review = primary_review
                result.model_reviews_json = reviews_dict
            else:
                result = GenerationResult(
                    generation_id=generation_id,
                    hairstyle_id=hid,
                    result_image_url=result_url,
                    model_review=primary_review,
                    model_reviews_json=reviews_dict,
                )
                db.add(result)

            # Update progress
            progress = int(((idx + 1) / total) * 100)
            generation.progress = progress
            db.commit()
            logger.info("Generation %s progress %d%%", generation_id, progress)

            # Update Celery task state with progress
            self.update_state(
                state="PROCESSING",
                meta={
                    "progress": progress,
                    "current_hairstyle": hairstyle_name,
                    "current_index": idx + 1,
                    "total": total,
                },
            )

        # Mark as done
        generation.status = GenerationStatus.DONE
        generation.progress = 100
        db.commit()
        logger.info("Generation %s completed", generation_id)

        self.update_state(state="SUCCESS", meta={"progress": 100})
        return {
            "generation_id": generation_id,
            "status": "done",
            "results_count": total,
        }

    except Exception as exc:
        db.rollback()
        logger.exception("Generation %s failed: %s", generation_id, exc)
        generation = db.query(Generation).filter(Generation.id == generation_id).first()
        if generation:
            generation.status = GenerationStatus.FAILED
            generation.error_message = str(exc)
            db.commit()
        raise self.retry(exc=exc, countdown=10)
    finally:
        db.close()


@celery_app.task
def generate_model_review(image_url: str) -> str:
    """
    Standalone LLM review generation task.
    Falls back to mock templates if API keys are missing.
    """
    try:
        reviews_dict = asyncio.run(
            generate_reviews_with_fallback(
                hairstyle_name="未知发型",
                image_url=image_url,
                models=["gemini"],
            )
        )
        return reviews_dict.get("gemini", random.choice(MOCK_REVIEWS))
    except Exception as exc:
        logger.exception("Standalone review generation failed: %s", exc)
        return random.choice(MOCK_REVIEWS)
