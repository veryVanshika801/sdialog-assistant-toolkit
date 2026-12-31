"""Configuration for the SDialog Studio Python integration service."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
REPO_ROOT = BASE_DIR.parent


@dataclass(frozen=True)
class Settings:
    host: str = os.getenv("PYTHON_SERVICE_HOST", "0.0.0.0")
    port: int = int(os.getenv("PYTHON_SERVICE_PORT", "8000"))
    demo_mode: bool = os.getenv("DEMO_MODE", "true").lower() in ("1", "true", "yes")
    model_name: str = os.getenv("MODEL_NAME", "openai:gpt-4.1")
    model_temperature: float = float(os.getenv("MODEL_TEMPERATURE", "0.7"))
    model_max_tokens: int = int(os.getenv("MODEL_MAX_TOKENS", "512"))
    model_seed: int = int(os.getenv("MODEL_SEED", "13"))
    database_path: str = os.getenv(
        "DATABASE_PATH", str(REPO_ROOT / "database" / "sdialog_studio.db")
    )
    schema_path: str = str(REPO_ROOT / "database" / "schema.sql")
    allowed_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv(
            "ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5173"
        ).split(",")
        if origin.strip()
    )


settings = Settings()
