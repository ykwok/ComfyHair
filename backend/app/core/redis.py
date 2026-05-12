import redis

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)
settings = get_settings()


def is_redis_available(timeout: float = 1.0) -> bool:
    try:
        r = redis.from_url(settings.redis_url, socket_connect_timeout=timeout, socket_timeout=timeout)
        r.ping()
        return True
    except Exception:
        return False
