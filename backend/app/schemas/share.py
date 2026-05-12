from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class ShareCreateResponse(BaseModel):
    share_id: str
    share_url: str


class ShareRead(BaseModel):
    id: str
    original_image_url: str
    result_image_urls: List[str]
    model_reviews: List[str]
    view_count: int
    created_at: datetime

    class Config:
        from_attributes = True
