from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundException
from app.core.logging import get_logger
from app.db.session import get_db
from app.models.share import Share
from app.schemas.share import ShareRead

logger = get_logger(__name__)
router = APIRouter(prefix="/share", tags=["Share"])


def success_response(data, meta=None):
    return {"success": True, "data": data, "meta": meta or {}, "error": None}


@router.get(
    "/{share_id}",
    response_model=dict,
    summary="获取分享内容",
)
async def get_share(
    share_id: str,
    db: Session = Depends(get_db),
):
    """
    通过分享 ID 获取分享内容（公开访问，无需鉴权）。
    自动累加浏览次数。
    """
    share = db.query(Share).filter(Share.id == share_id).first()
    if not share:
        raise NotFoundException("Share", share_id)

    # Increment view count
    share.view_count += 1
    db.commit()

    gen = share.generation
    result_urls = []
    model_reviews = []
    for r in gen.results:
        if r.result_image_url:
            result_urls.append(r.result_image_url)
        if r.model_review:
            model_reviews.append(r.model_review)

    return success_response(
        ShareRead(
            id=share.id,
            original_image_url=gen.user_photo_url,
            result_image_urls=result_urls,
            model_reviews=model_reviews,
            view_count=share.view_count,
            created_at=share.created_at,
        )
    )
