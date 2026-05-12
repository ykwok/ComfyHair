import os
import shutil
import uuid
from abc import ABC, abstractmethod
from pathlib import Path
from typing import BinaryIO

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)
settings = get_settings()


class StorageBackend(ABC):
    @abstractmethod
    def save(self, file: BinaryIO, filename: str, folder: str = "") -> str:
        """Save a file and return its accessible URL."""
        pass

    @abstractmethod
    def delete(self, url: str) -> bool:
        pass

    @abstractmethod
    def exists(self, url: str) -> bool:
        pass


class LocalStorage(StorageBackend):
    def __init__(self, base_path: str):
        self.base_path = Path(base_path).resolve()
        self.base_path.mkdir(parents=True, exist_ok=True)

    def save(self, file: BinaryIO, filename: str, folder: str = "") -> str:
        ext = Path(filename).suffix or ".jpg"
        unique_name = f"{uuid.uuid4().hex}{ext}"
        relative_dir = Path(folder) / unique_name[:2] / unique_name[2:4]
        full_dir = self.base_path / relative_dir
        full_dir.mkdir(parents=True, exist_ok=True)

        dest_path = full_dir / unique_name
        with open(dest_path, "wb") as dest:
            shutil.copyfileobj(file, dest)

        url = f"/uploads/{relative_dir.as_posix()}/{unique_name}"
        logger.info("Saved file to %s", url)
        return url

    def delete(self, url: str) -> bool:
        if url.startswith("/uploads/"):
            relative = url[len("/uploads/"):]
            path = self.base_path / relative
            if path.exists():
                path.unlink()
                return True
        return False

    def exists(self, url: str) -> bool:
        if url.startswith("/uploads/"):
            relative = url[len("/uploads/"):]
            return (self.base_path / relative).exists()
        return False


class S3Storage(StorageBackend):
    def __init__(self):
        import boto3

        self.client = boto3.client(
            "s3",
            aws_access_key_id=settings.aws_access_key_id,
            aws_secret_access_key=settings.aws_secret_access_key,
            region_name=settings.aws_region,
        )
        self.bucket = settings.s3_bucket

    def save(self, file: BinaryIO, filename: str, folder: str = "") -> str:
        ext = Path(filename).suffix or ".jpg"
        unique_name = f"{uuid.uuid4().hex}{ext}"
        key = f"{folder}/{unique_name[:2]}/{unique_name[2:4]}/{unique_name}" if folder else \
              f"{unique_name[:2]}/{unique_name[2:4]}/{unique_name}"
        self.client.upload_fileobj(file, self.bucket, key)
        url = f"https://{self.bucket}.s3.{settings.aws_region}.amazonaws.com/{key}"
        return url

    def delete(self, url: str) -> bool:
        # Extract key from URL
        prefix = f"https://{self.bucket}.s3.{settings.aws_region}.amazonaws.com/"
        if url.startswith(prefix):
            key = url[len(prefix):]
            self.client.delete_object(Bucket=self.bucket, Key=key)
            return True
        return False

    def exists(self, url: str) -> bool:
        prefix = f"https://{self.bucket}.s3.{settings.aws_region}.amazonaws.com/"
        if url.startswith(prefix):
            key = url[len(prefix):]
            try:
                self.client.head_object(Bucket=self.bucket, Key=key)
                return True
            except Exception:
                return False
        return False


_storage_instance: StorageBackend = None


def get_storage() -> StorageBackend:
    global _storage_instance
    if _storage_instance is None:
        if settings.storage_type == "s3":
            _storage_instance = S3Storage()
        else:
            _storage_instance = LocalStorage(settings.storage_local_path)
    return _storage_instance
