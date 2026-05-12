from typing import List

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.orm import Session

from app.core.logging import get_logger
from app.db.session import get_db
from app.schemas.generation import (
    GenerationRead,
    GenerationStatusRead,
    GenerationTaskCreateResponse,
)
from app.schemas.share import ShareCreateResponse
from app.core.redis import is_redis_available
from app.services.generation import (
    create_generation,
    get_generation_or_404,
    get_generation_status,
    list_generations,
)
from app.services.storage import get_storage
from app.tasks.generation_tasks import run_generation_task

logger = get_logger(__name__)
router = APIRouter(prefix="/generations", tags=["Generations"])


def success_response(data, meta=None):
    return {"success": True, "data": data, "meta": meta or {}, "error": None}


@router.post(
    "",
    response_model=dict,
    status_code=status.HTTP_201_CREATED,
    summary="创建发型生成任务",
)
async def create_generation_task(
    photo: UploadFile = File(..., description="用户上传的人脸照片"),
    hairstyle_ids: str = Form(..., description="逗号分隔的发型 ID 列表"),
    db: Session = Depends(get_db),
):
    """
    接收用户上传的人脸照片和选中的发型 ID 列表，创建异步生成任务。
    """
    ids = [h.strip() for h in hairstyle_ids.split(",") if h.strip()]
    if not ids:
        from app.core.exceptions import ValidationException
        raise ValidationException("hairstyle_ids 不能为空")

    # Save uploaded photo
    storage = get_storage()
    photo_url = storage.save(photo.file, photo.filename, folder="photos")

    # Create DB record
    gen = create_generation(db, photo_url, ids)

    # Dispatch async task (skip if Redis unavailable; task stays pending)
    if is_redis_available():
        try:
            run_generation_task.delay(gen.id, ids)
            logger.info("Dispatched generation task %s", gen.id)
        except Exception as exc:
            logger.warning("Failed to dispatch Celery task: %s", exc)
    else:
        logger.warning("Redis unavailable; generation %s remains pending", gen.id)

    return success_response(
        GenerationTaskCreateResponse(
            task_id=gen.id,
            status=gen.status.value,
        )
    )


@router.get(
    "/{task_id}",
    response_model=dict,
    summary="查询生成任务状态",
)
async def get_generation_task(
    task_id: str,
    db: Session = Depends(get_db),
):
    """
    查询指定生成任务的状态、进度和结果。
    """
    status_data = get_generation_status(db, task_id)
    return success_response(status_data)


@router.post(
    "/{task_id}/share",
    response_model=dict,
    status_code=status.HTTP_201_CREATED,
    summary="创建分享链接",
)
async def create_share(
    task_id: str,
    db: Session = Depends(get_db),
):
    """
    为已完成的生成任务创建分享链接。
    """
    from app.core.exceptions import ValidationException
    from app.models.share import Share
    import uuid

    gen = get_generation_or_404(db, task_id)
    if gen.status.value != "done":
        raise ValidationException("任务尚未完成，无法分享")

    # Check if share already exists
    existing = db.query(Share).filter(Share.generation_id == task_id).first()
    if existing:
        return success_response(
            ShareCreateResponse(
                share_id=existing.id,
                share_url=existing.share_url,
            )
        )

    share_id = str(uuid.uuid4())
    share_url = f"/api/v1/share/{share_id}"
    share = Share(
        id=share_id,
        generation_id=task_id,
        share_url=share_url,
    )
    db.add(share)
    db.commit()
    db.refresh(share)
    logger.info("Created share %s for generation %s", share_id, task_id)

    return success_response(
        ShareCreateResponse(
            share_id=share.id,
            share_url=share.share_url,
        )
    )


@router.get(
    "",
    response_model=dict,
    summary="获取生成任务列表",
)
async def list_generation_tasks(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    """
    分页获取生成任务列表。
    """
    gens = list_generations(db, skip=skip, limit=limit)
    return success_response(
        [GenerationRead.model_validate(g) for g in gens],
        meta={"skip": skip, "limit": limit},
    )
