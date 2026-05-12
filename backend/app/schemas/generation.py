from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class GenerationResultRead(BaseModel):
    id: str
    generation_id: str
    hairstyle_id: Optional[str]
    result_image_url: Optional[str]
    model_review: Optional[str]
    model_reviews_json: Optional[Dict[str, str]]

    class Config:
        from_attributes = True


class GenerationStatusRead(BaseModel):
    task_id: str
    status: str
    progress: int
    error_message: Optional[str]
    result_image_urls: Optional[List[str]]
    model_reviews: Optional[List[str]]
    model_reviews_by_model: Optional[Dict[str, str]]


class GenerationCreate(BaseModel):
    hairstyle_ids: List[str] = Field(..., min_length=1)


class GenerationTaskCreateResponse(BaseModel):
    task_id: str
    status: str


class GenerationRead(BaseModel):
    id: str
    user_photo_url: str
    status: str
    progress: int
    created_at: datetime
    updated_at: datetime
    results: List[GenerationResultRead]

    class Config:
        from_attributes = True
