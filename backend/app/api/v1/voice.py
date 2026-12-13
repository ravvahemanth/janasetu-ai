from typing import Optional

from fastapi import APIRouter, Header, HTTPException, Query, Response, status
from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.core.security import log_privacy_safe_event, require_owned_document
from app.schemas.chat import NarrationScriptResponse
from app.services.sarvam_tts_service import (
    PREVIEW_SAMPLES,
    PRICE_PER_10K_CHARS_INR,
    VERIFIED_SPEAKERS,
    SarvamConfigError,
    SarvamRateLimitError,
    SarvamServiceError,
    SarvamValidationError,
    get_speakers_for_language,
    normalize_language_code,
    sarvam_tts_service,
)
from app.services.store import store
from app.services.translation_service import LANGUAGE_REGISTRY
from app.services.voice_service import build_narration_segments

router = APIRouter(prefix="/voice", tags=["Voice"])


class SynthesizeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3500)
    language: str = Field(default="en", description="Language code: en, te, hi (or en-IN, te-IN, hi-IN)")
    speaker: Optional[str] = Field(default=None, description="Verified Sarvam Bulbul V4 Flash speaker ID")
    pace: float = Field(default=1.0, ge=0.5, le=2.0)
    output_format: str = Field(default="mp3", pattern="^(mp3|wav)$")


class VoicePreviewRequest(BaseModel):
    language: str = Field(default="te")
    speaker: Optional[str] = Field(default=None)
    pace: float = Field(default=1.0, ge=0.5, le=2.0)


@router.get("/capabilities")
async def get_voice_capabilities():
    """Honest provider-independent speech capability matrix."""
    settings = get_settings()
    sarvam_ok = sarvam_tts_service.is_configured()
    return {
        "tts_provider": "sarvam_bulbul_v4_flash" if sarvam_ok else "browser_speech_synthesis",
        "tts_model": settings.sarvam_tts_model if sarvam_ok else "browser_native",
        "sarvam_configured": sarvam_ok,
        "pricing_note": f"Sarvam Bulbul V4 Flash: ₹{PRICE_PER_10K_CHARS_INR:.0f} per 10,000 characters (audio cached per session).",
        "stt_provider": "browser_speech_recognition",
        "stt_optional_upgrade": "sarvam_saaras_v4 (POST https://api.sarvam.ai/speech-to-text, not wired to live mic stream yet)",
        "speakers": VERIFIED_SPEAKERS,
        "languages": [
            {
                "code": lang["code"],
                "name": lang["name"],
                "native_name": lang["native_name"],
                "bcp47": lang["bcp47"],
                "tts_support": (
                    "sarvam_neural"
                    if sarvam_ok and lang["bcp47"] in VERIFIED_SPEAKERS and lang["code"] in {"en", "te", "hi", "gu"}
                    else lang["tts_support"]
                ),
                "stt_support": lang["stt_support"],
                "support_note": (
                    f"Natural neural speech via Sarvam {settings.sarvam_tts_model} ({lang['bcp47']})."
                    if sarvam_ok and lang["code"] in {"en", "te", "hi", "gu"}
                    else lang["support_note"]
                ),
            }
            for lang in LANGUAGE_REGISTRY
        ],
        "notes": (
            "Telugu, Hindi, and Indian English use Sarvam Bulbul V4 Flash neural TTS when SARVAM_API_KEY is configured, "
            "with browser SpeechSynthesis as fallback ONLY when a matching native language voice exists. "
            "Tribal languages (Gondi, Lambadi) are honestly unsupported by both Sarvam TTS and browser speech engines."
        ),
    }


@router.get("/speakers")
async def list_speakers(language: str = Query(default="te")):
    try:
        code = normalize_language_code(language)
        return {"language_code": code, "speakers": get_speakers_for_language(code)}
    except SarvamValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/synthesize")
async def synthesize_speech(
    payload: SynthesizeRequest,
    x_session_id: Optional[str] = Header(default=None),
):
    """Generate neural speech audio via Sarvam Bulbul V4 Flash exclusively on the backend."""
    scoped_session = (x_session_id or "").strip()[:80] or None
    try:
        result = await sarvam_tts_service.synthesize(
            text=payload.text,
            language=payload.language,
            speaker=payload.speaker,
            pace=payload.pace,
            output_format=payload.output_format,
            session_id=scoped_session,
        )
    except SarvamConfigError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except SarvamValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except SarvamRateLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
    except SarvamServiceError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    log_privacy_safe_event(
        "tts_synthesized",
        language=result["language_code"],
        speaker=result["speaker"],
        chars=result["characters"],
        cache_hit=result["cache_hit"],
    )

    return Response(
        content=result["audio"],
        media_type=result["content_type"],
        headers={
            "X-TTS-Provider": "sarvam_bulbul_v4_flash",
            "X-TTS-Model": result["model"],
            "X-TTS-Language": result["language_code"],
            "X-TTS-Speaker": result["speaker"],
            "X-TTS-Cache": "HIT" if result["cache_hit"] else "MISS",
            "X-TTS-Characters": str(result["characters"]),
            "X-TTS-Estimated-Cost-INR": str(result["estimated_cost_inr"]),
            "Cache-Control": "private, max-age=3600",
        },
    )


@router.post("/preview")
async def preview_voice(
    payload: VoicePreviewRequest,
    x_session_id: Optional[str] = Header(default=None),
):
    """Synthesize a short preview sentence for the selected language and voice."""
    try:
        code = normalize_language_code(payload.language)
    except SarvamValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    sample_text = PREVIEW_SAMPLES.get(code, PREVIEW_SAMPLES["en-IN"])
    return await synthesize_speech(
        SynthesizeRequest(
            text=sample_text,
            language=code,
            speaker=payload.speaker,
            pace=payload.pace,
            output_format="mp3",
        ),
        x_session_id=x_session_id,
    )


@router.get("/{doc_id}/narration", response_model=NarrationScriptResponse)
async def get_narration_script(
    doc_id: str,
    language: str = Query(default="en"),
    x_session_id: Optional[str] = Header(default=None),
):
    doc = require_owned_document(doc_id, x_session_id)

    analysis = next((v for k, v in doc.analyses.items() if k.startswith(f"{language}:")), None)
    if not analysis and doc.analyses:
        analysis = next(iter(doc.analyses.values()))
    if not analysis:
        raise HTTPException(
            status_code=400,
            detail="Analyze the document first to generate its spoken narration script.",
        )

    segments = build_narration_segments(analysis)
    return NarrationScriptResponse(
        doc_id=doc_id,
        language=analysis.language,
        total_segments=len(segments),
        segments=segments,
        full_text=" ".join(s.text for s in segments),
    )
