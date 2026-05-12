import io
import os
import shutil
import uuid
from abc import ABC, abstractmethod
from pathlib import Path
from typing import BinaryIO, Optional, Tuple

from PIL import Image

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)
settings = get_settings()

THUMBNAIL_SIZE = (256, 256)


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

    @abstractmethod
    def save_bytes(self, data: bytes, filename: str, folder: str = "") -> str:
        """Save raw bytes and return URL."""
        pass

    def process_and_save_image(
        self,
        image_bytes: bytes,
        filename: str,
        folder: str = "",
        convert_webp: bool = True,
        generate_thumbnail: bool = True,
    ) -> Tuple[str, Optional[str]]:
        """
        Process image: optionally convert to WebP and generate thumbnail.
        Returns (main_image_url, thumbnail_url).
        """
        try:
            img = Image.open(io.BytesIO(image_bytes))
            # Convert RGBA to RGB for WebP/JPEG compatibility
            if img.mode in ("RGBA", "P"):
                img = img.convert("RGB")

            main_bytes = image_bytes
            main_filename = filename

            if convert_webp:
                webp_io = io.BytesIO()
                img.save(webp_io, format="WEBP", quality=85)
                main_bytes = webp_io.getvalue()
                main_filename = f"{Path(filename).stem}.webp"

            main_url = self.save_bytes(main_bytes, main_filename, folder)

            thumbnail_url = None
            if generate_thumbnail:
                thumb = img.copy()
                thumb.thumbnail(THUMBNAIL_SIZE)
                thumb_io = io.BytesIO()
                thumb.save(thumb_io, format="WEBP", quality=75)
                thumb_filename = f"{Path(main_filename).stem}_thumb.webp"
                thumbnail_url = self.save_bytes(thumb_io.getvalue(), thumb_filename, folder)

            return main_url, thumbnail_url

        except Exception as exc:
            logger.exception("Image post-processing failed: %s", exc)
            # Fallback: save original bytes without processing
            url = self.save_bytes(image_bytes, filename, folder)
            return url, None


class LocalStorage(StorageBackend):
    def __init__(self, base_path: str):
        self.base_path = Path(base_path).resolve()
        self.base_path.mkdir(parents=True, exist_ok=True)

    def _make_path(self, filename: str, folder: str = "") -> Tuple[Path, str]:
        ext = Path(filename).suffix or ".jpg"
        unique_name = f"{uuid.uuid4().hex}{ext}"
        relative_dir = Path(folder) / unique_name[:2] / unique_name[2:4]
        full_dir = self.base_path / relative_dir
        full_dir.mkdir(parents=True, exist_ok=True)
        dest_path = full_dir / unique_name
        url = f"/uploads/{relative_dir.as_posix()}/{unique_name}"
        return dest_path, url

    def save(self, file: BinaryIO, filename: str, folder: str = "") -> str:
        dest_path, url = self._make_path(filename, folder)
        with open(dest_path, "wb") as dest:
            shutil.copyfileobj(file, dest)
        logger.info("Saved file to %s", url)
        return url

    def save_bytes(self, data: bytes, filename: str, folder: str = "") -> str:
        dest_path, url = self._make_path(filename, folder)
        with open(dest_path, "wb") as dest:
            dest.write(data)
        logger.info("Saved bytes to %s", url)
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

    def _make_key(self, filename: str, folder: str = "") -> str:
        ext = Path(filename).suffix or ".jpg"
        unique_name = f"{uuid.uuid4().hex}{ext}"
        key = f"{folder}/{unique_name[:2]}/{unique_name[2:4]}/{unique_name}" if folder else \
              f"{unique_name[:2]}/{unique_name[2:4]}/{unique_name}"
        return key, unique_name

    def save(self, file: BinaryIO, filename: str, folder: str = "") -> str:
        key, _ = self._make_key(filename, folder)
        self.client.upload_fileobj(file, self.bucket, key)
        url = f"https://{self.bucket}.s3.{settings.aws_region}.amazonaws.com/{key}"
        return url

    def save_bytes(self, data: bytes, filename: str, folder: str = "") -> str:
        key, _ = self._make_key(filename, folder)
        self.client.put_object(Bucket=self.bucket, Key=key, Body=data)
        url = f"https://{self.bucket}.s3.{settings.aws_region}.amazonaws.com/{key}"
        return url

    def delete(self, url: str) -> bool:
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
