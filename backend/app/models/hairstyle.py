from sqlalchemy import Column, String
from sqlalchemy.orm import relationship

from app.db.base import Base


class Hairstyle(Base):
    __tablename__ = "hairstyles"

    id = Column(
        String(36),
        primary_key=True,
    )
    name = Column(String(128), nullable=False)
    thumbnail_url = Column(String(512), nullable=True)
    category = Column(String(64), nullable=True)

    results = relationship(
        "GenerationResult",
        back_populates="hairstyle",
    )
