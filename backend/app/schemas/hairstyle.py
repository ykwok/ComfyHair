from typing import Optional

from pydantic import BaseModel


class HairstyleCreate(BaseModel):
    id: str
    name: str
    thumbnail_url: Optional[str]
    category: Optional[str]


class HairstyleRead(BaseModel):
    id: str
    name: str
    thumbnail_url: Optional[str]
    category: Optional[str]

    class Config:
        from_attributes = True
