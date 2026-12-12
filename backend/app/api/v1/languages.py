from datetime import datetime, timezone

from fastapi import APIRouter

from app.schemas.analysis import TranslationFeedbackRequest
from app.services.store import store
from app.services.translation_service import COMMUNITY_GLOSSARY, LANGUAGE_REGISTRY

router = APIRouter(prefix="/languages", tags=["Languages"])


@router.get("")
async def list_languages():
    return {"languages": LANGUAGE_REGISTRY}


@router.get("/glossary")
async def get_glossary():
    return {"glossary": COMMUNITY_GLOSSARY}


@router.post("/feedback")
async def submit_translation_feedback(payload: TranslationFeedbackRequest):
    entry = {
        "language": payload.language,
        "original_term": payload.original_term.strip()[:120],
        "suggested_translation": payload.suggested_translation.strip()[:300],
        "context": (payload.context or "").strip()[:300],
        "submitted_at": datetime.now(timezone.utc).isoformat(),
    }
    store.add_feedback(entry)
    return {"status": "received", "message": "Thank you! Your translation feedback was saved for this session."}


@router.get("/feedback")
async def list_translation_feedback():
    return {"feedback": store.list_feedback()}
