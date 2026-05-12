import random
import time
from typing import List

from sqlalchemy.orm import sessionmaker

from app.db.session import engine
from app.core.logging import get_logger
from app.models.generation import Generation, GenerationResult, GenerationStatus
from app.tasks.celery_app import celery_app

logger = get_logger(__name__)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db_session():
    return SessionLocal()


@celery_app.task(bind=True, max_retries=3)
def run_generation_task(self, generation_id: str, hairstyle_ids: List[str]):
    """
    Mock 异步任务：执行 ComfyUI 推理 + 大模型文案生成。
    真实服务对接后替换为实际调用。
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

        total = len(hairstyle_ids)
        for idx, hid in enumerate(hairstyle_ids):
            # Simulate ComfyUI inference
            time.sleep(2)
            progress = int(((idx + 1) / total) * 100)
            generation.progress = progress
            db.commit()

            # Mock result image URL
            result_url = f"/uploads/mock/result_{generation_id}_{hid}.jpg"

            # Mock model review (LLM generated text)
            reviews = [
                "这款发型非常适合您的脸型，能够很好地修饰额头，增添时尚感。",
                "推荐搭配深棕色染发，能让整体气质更加出众，日常打理也很方便。",
                "层次感丰富的造型，让面部轮廓更加立体，是今年的热门趋势。",
                "清爽利落的剪裁风格，适合职场人士，展现出干练自信的形象。",
                "柔和的波浪卷能为您的形象增添温柔气质，非常适合约会或聚会场合。",
            ]
            review = random.choice(reviews)

            # Update or create result record
            result = (
                db.query(GenerationResult)
                .filter(
                    GenerationResult.generation_id == generation_id,
                    GenerationResult.hairstyle_id == hid,
                )
                .first()
            )
            if result:
                result.result_image_url = result_url
                result.model_review = review
            else:
                result = GenerationResult(
                    generation_id=generation_id,
                    hairstyle_id=hid,
                    result_image_url=result_url,
                    model_review=review,
                )
                db.add(result)
            db.commit()
            logger.info("Generation %s progress %d%%", generation_id, progress)

        # Mark as done
        generation.status = GenerationStatus.DONE
        generation.progress = 100
        db.commit()
        logger.info("Generation %s completed", generation_id)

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
    Mock 大模型文案生成任务。
    真实服务对接后调用实际 LLM API。
    """
    time.sleep(1)
    reviews = [
        "这款发型非常适合您的脸型，能够很好地修饰额头，增添时尚感。",
        "推荐搭配深棕色染发，能让整体气质更加出众，日常打理也很方便。",
        "层次感丰富的造型，让面部轮廓更加立体，是今年的热门趋势。",
    ]
    return random.choice(reviews)
