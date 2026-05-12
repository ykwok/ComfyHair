#!/usr/bin/env python3
"""Seed initial hairstyle data."""
import uuid

from app.db.session import SessionLocal
from app.models.hairstyle import Hairstyle

HAIRSTYLES = [
    {"id": str(uuid.uuid4()), "name": "韩式微卷", "category": "卷发", "thumbnail_url": "/uploads/mock/h1.jpg"},
    {"id": str(uuid.uuid4()), "name": "日系短发", "category": "短发", "thumbnail_url": "/uploads/mock/h2.jpg"},
    {"id": str(uuid.uuid4()), "name": "法式波浪", "category": "卷发", "thumbnail_url": "/uploads/mock/h3.jpg"},
    {"id": str(uuid.uuid4()), "name": "干练直发", "category": "直发", "thumbnail_url": "/uploads/mock/h4.jpg"},
    {"id": str(uuid.uuid4()), "name": "中分锁骨发", "category": "中长发", "thumbnail_url": "/uploads/mock/h5.jpg"},
    {"id": str(uuid.uuid4()), "name": "空气刘海", "category": "刘海", "thumbnail_url": "/uploads/mock/h6.jpg"},
    {"id": str(uuid.uuid4()), "name": "大波浪长发", "category": "卷发", "thumbnail_url": "/uploads/mock/h7.jpg"},
    {"id": str(uuid.uuid4()), "name": "清爽寸头", "category": "短发", "thumbnail_url": "/uploads/mock/h8.jpg"},
]


def seed():
    db = SessionLocal()
    try:
        for item in HAIRSTYLES:
            existing = db.query(Hairstyle).filter(Hairstyle.id == item["id"]).first()
            if not existing:
                db.add(Hairstyle(**item))
        db.commit()
        print(f"Seeded {len(HAIRSTYLES)} hairstyles.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
