from fastapi import APIRouter

from app.api.v1.generations import router as generations_router
from app.api.v1.hairstyles import router as hairstyles_router
from app.api.v1.share import router as share_router

api_router = APIRouter()
api_router.include_router(generations_router)
api_router.include_router(hairstyles_router)
api_router.include_router(share_router)
