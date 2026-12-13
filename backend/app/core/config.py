from functools import lru_cache
from pathlib import Path
from typing import List, Tuple
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Janasetu AI"
    app_version: str = "1.0.0"

    gemini_api_key: str = ""
    gemini_api_key_2: str = ""
    gemini_api_key_3: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_fallback_model: str = ""
    gemini_embedding_model: str = "text-embedding-004"

    sarvam_api_key: str = ""
    sarvam_tts_model: str = "bulbul:v4-flash"
    sarvam_tts_sample_rate: int = 24000
    sarvam_max_chars: int = 3500

    tesseract_cmd: str = ""
    tesseract_lang: str = "eng+tel+hin"
    ocr_enabled: bool = True

    max_upload_size_mb: int = 15
    max_pages: int = 40
    session_ttl_minutes: int = 120

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def gemini_api_keys(self) -> List[Tuple[str, str]]:
        """Return ordered, deduplicated (key_id, key_value) pairs without exposing values."""
        seen = set()
        result: List[Tuple[str, str]] = []
        for idx, raw in enumerate(
            (self.gemini_api_key, self.gemini_api_key_2, self.gemini_api_key_3),
            start=1,
        ):
            val = (raw or "").strip()
            if val and val not in seen:
                seen.add(val)
                result.append((f"key_{idx}", val))
        return result

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_keys)

    @property
    def sarvam_configured(self) -> bool:
        return bool(self.sarvam_api_key and self.sarvam_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
