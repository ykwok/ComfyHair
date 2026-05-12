from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.hairstyle import Hairstyle
from app.schemas.hairstyle import HairstyleRead

router = APIRouter(prefix="/hairstyles", tags=["Hairstyles"])


def success_response(data, meta=None):
    return {"success": True, "data": data, "meta": meta or {}, "error": None}


@router.get(
    "",
    response_model=dict,
    summary="获取可选发型列表",
)
async def list_hairstyles(
    category: str = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """
    获取可选发型列表，支持按分类筛选。
    """
    query = db.query(Hairstyle)
    if category:
        query = query.filter(Hairstyle.category == category)
    hairstyles = query.offset(skip).limit(limit).all()
    return success_response(
        [HairstyleRead.model_validate(h) for h in hairstyles],
        meta={"skip": skip, "limit": limit, "total": query.count()},
    )
