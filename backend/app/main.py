import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import analysis, chat, documents, languages, voice
from app.core.config import get_settings
from app.services.ai_service import gemini_service
from app.services.ocr_service import ocr_service
from app.services.sample_docs import save_sample_pdfs_to_disk
from app.services.sarvam_tts_service import sarvam_tts_service

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
# Prevent httpx from logging full request URLs at INFO level.
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure demo sample PDFs exist in ../samples for easy local inspection/upload testing.
    try:
        samples_dir = Path(__file__).resolve().parents[2] / "samples"
        save_sample_pdfs_to_disk(samples_dir)
    except Exception:
        pass
    yield


settings = get_settings()

app = FastAPI(
    title="Janasetu AI API",
    description=(
        "Every Document Understood. Every Voice Heard. "
        "Multilingual, voice-first document understanding API for Edvinci AI Hackathon 2026 (PS-03)."
    ),
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents.router, prefix="/api/v1")
app.include_router(analysis.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(voice.router, prefix="/api/v1")
app.include_router(languages.router, prefix="/api/v1")


@app.get("/health", tags=["System"])
async def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "gemini_configured": gemini_service.is_configured(),
        "gemini_model": settings.gemini_model,
        "sarvam_configured": sarvam_tts_service.is_configured(),
        "sarvam_tts_model": settings.sarvam_tts_model,
        "ocr_available": ocr_service.is_available(),
        "ocr_status": ocr_service.get_status_message(),
        "max_upload_size_mb": settings.max_upload_size_mb,
        "session_ttl_minutes": settings.session_ttl_minutes,
    }


@app.get("/", tags=["System"])
async def root():
    return {
        "name": "Janasetu AI",
        "tagline": "Every Document Understood. Every Voice Heard.",
        "docs": "/docs",
        "health": "/health",
    }
