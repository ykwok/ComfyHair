from sqlalchemy import Column, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.db.base import Base


class Share(Base):
    __tablename__ = "shares"

    id = Column(
        String(36),
        primary_key=True,
    )
    generation_id = Column(
        String(36),
        ForeignKey("generations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    share_url = Column(String(512), nullable=False)
    view_count = Column(Integer, default=0, nullable=False)

    generation = relationship("Generation", back_populates="share")
