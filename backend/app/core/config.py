from functools import lru_cache
from typing import List, Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    app_name: str = "HairstyleGen API"
    debug: bool = False
    secret_key: str = "change-me-in-production"
    api_v1_prefix: str = "/api/v1"

    # Database
    database_url: str = "sqlite:///./hairstylegen.db"

    # Redis / Celery
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: Optional[str] = None
    celery_result_backend: Optional[str] = None

    # Storage
    storage_type: str = "local"  # local or s3
    storage_local_path: str = "./uploads"
    aws_access_key_id: Optional[str] = None
    aws_secret_access_key: Optional[str] = None
    aws_region: Optional[str] = None
    s3_bucket: Optional[str] = None

    # CORS
    cors_origins: str = "http://localhost:3000"

    # ComfyUI
    comfyui_mode: str = "local"  # local, runpod, comfyicu
    comfyui_api_url: str = "http://localhost:8188"
    comfyui_timeout: int = 300  # seconds
    runpod_api_key: Optional[str] = None
    runpod_endpoint_id: Optional[str] = None
    comfyicu_api_key: Optional[str] = None
    comfyicu_endpoint_id: Optional[str] = None

    # LLM
    gemini_api_key: Optional[str] = None
    openai_api_key: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    llm_timeout: int = 10  # seconds
    llm_max_retries: int = 3

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",")]

    @property
    def broker_url(self) -> str:
        return self.celery_broker_url or self.redis_url

    @property
    def result_backend(self) -> str:
        return self.celery_result_backend or self.redis_url


@lru_cache
def get_settings() -> Settings:
    return Settings()
