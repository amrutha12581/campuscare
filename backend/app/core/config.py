"""Application settings loaded from environment variables and .env."""
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the API."""

    database_url: str = "sqlite:///./campus_care.db"
    secret_key: str = "development-only-change-me"
    access_token_minutes: int = 30
    upload_dir: Path = Path("uploads")
    ai_provider: str = "local"
    reassess_interval_minutes: int = 15
    force_password_change: bool = True
    frontend_origin: str = "http://localhost:5173"

    model_config = SettingsConfigDict(env_file="../.env", env_file_encoding="utf-8", extra="ignore")


@lru_cache

def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()


settings = get_settings()
