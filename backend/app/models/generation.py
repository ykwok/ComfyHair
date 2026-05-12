import enum
import uuid

from sqlalchemy import Column, Enum, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.db.base import Base


def generate_uuid():
    return str(uuid.uuid4())


class GenerationStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    DONE = "done"
    FAILED = "failed"


class Generation(Base):
    __tablename__ = "generations"

    id = Column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )
    user_photo_url = Column(String(512), nullable=False)
    status = Column(
        Enum(GenerationStatus),
        default=GenerationStatus.PENDING,
        nullable=False,
    )
    progress = Column(Integer, default=0, nullable=False)
    error_message = Column(Text, nullable=True)

    results = relationship(
        "GenerationResult",
        back_populates="generation",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    share = relationship(
        "Share",
        back_populates="generation",
        uselist=False,
        cascade="all, delete-orphan",
    )


class GenerationResult(Base):
    __tablename__ = "generation_results"

    id = Column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )
    generation_id = Column(
        String(36),
        ForeignKey("generations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    hairstyle_id = Column(
        String(36),
        ForeignKey("hairstyles.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    result_image_url = Column(String(512), nullable=True)
    model_review = Column(Text, nullable=True)
    model_reviews_json = Column(JSON, nullable=True)  # {"gemini": "...", "gpt4o": "...", "claude": "..."}

    generation = relationship("Generation", back_populates="results")
    hairstyle = relationship("Hairstyle", back_populates="results")
