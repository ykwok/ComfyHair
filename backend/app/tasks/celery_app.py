from celery import Celery

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "hairstylegen",
    broker=settings.broker_url,
    backend=settings.result_backend,
    include=["app.tasks.generation_tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=600,  # 10 minutes
    worker_prefetch_multiplier=1,
    broker_connection_retry_on_startup=False,
    broker_connection_retry=False,
    broker_connection_timeout=2,
    result_backend_retry=False,
    result_backend_always_retry=False,
)
