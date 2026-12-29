from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "SignBridge API"
    app_env: str = "development"
    secret_key: str = "signbridge-dev-secret-change-me-in-production-32bytes"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    database_url: str = f"sqlite:///{(BASE_DIR / 'signbridge.db').as_posix()}"
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
    allowed_origin_regex: str = ""

    model_path: str = str(BASE_DIR / "ai" / "models" / "isl_classifier.keras")
    fallback_model_path: str = str(BASE_DIR / "ai" / "models" / "isl_classifier.npz")
    confidence_threshold: float = 0.62
    smoothing_window: int = 5
    max_num_hands: int = 2

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip().rstrip("/") for o in self.allowed_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
