from typing import Dict, List, Optional

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundException
from app.core.logging import get_logger
from app.models.generation import Generation, GenerationResult, GenerationStatus
from app.models.hairstyle import Hairstyle
from app.schemas.generation import GenerationCreate, GenerationStatusRead

logger = get_logger(__name__)


def create_generation(db: Session, user_photo_url: str, hairstyle_ids: List[str]) -> Generation:
    generation = Generation(
        user_photo_url=user_photo_url,
        status=GenerationStatus.PENDING,
        progress=0,
    )
    db.add(generation)
    db.flush()

    # Create result placeholders for each hairstyle
    for hid in hairstyle_ids:
        result = GenerationResult(
            generation_id=generation.id,
            hairstyle_id=hid,
        )
        db.add(result)

    db.commit()
    db.refresh(generation)
    logger.info("Created generation %s with %d hairstyles", generation.id, len(hairstyle_ids))
    return generation


def get_generation(db: Session, generation_id: str) -> Optional[Generation]:
    return db.query(Generation).filter(Generation.id == generation_id).first()


def get_generation_or_404(db: Session, generation_id: str) -> Generation:
    gen = get_generation(db, generation_id)
    if not gen:
        raise NotFoundException("Generation", generation_id)
    return gen


def get_generation_status(db: Session, generation_id: str) -> GenerationStatusRead:
    gen = get_generation_or_404(db, generation_id)
    result_urls = []
    model_reviews = []
    model_reviews_by_model: Dict[str, str] = {}

    for r in gen.results:
        if r.result_image_url:
            result_urls.append(r.result_image_url)
        if r.model_review:
            model_reviews.append(r.model_review)
        if r.model_reviews_json:
            model_reviews_by_model.update(r.model_reviews_json)

    return GenerationStatusRead(
        task_id=gen.id,
        status=gen.status.value,
        progress=gen.progress,
        error_message=gen.error_message,
        result_image_urls=result_urls if result_urls else None,
        model_reviews=model_reviews if model_reviews else None,
        model_reviews_by_model=model_reviews_by_model if model_reviews_by_model else None,
    )


def list_generations(db: Session, skip: int = 0, limit: int = 20) -> List[Generation]:
    return (
        db.query(Generation)
        .order_by(Generation.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
