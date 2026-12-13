"""
Sarvam AI Neural TTS Service (Bulbul V4 Flash).
- All API calls happen exclusively on the FastAPI backend using SARVAM_API_KEY.
- Official endpoint: POST https://api.sarvam.ai/text-to-speech/stream
- Auth header: api-subscription-key
- Never logs API keys or full user document text.
- Includes in-memory SHA-256 audio cache to avoid redundant paid synthesis calls.
"""

import asyncio
import hashlib
import re
from collections import OrderedDict
from typing import Dict, List, Optional, Tuple

import httpx

from app.core.config import get_settings

SARVAM_STREAM_URL = "https://api.sarvam.ai/text-to-speech/stream"
PRICE_PER_10K_CHARS_INR = 20.0  # Official Bulbul v4 Flash pay-as-you-go rate

LANGUAGE_CODE_MAP: Dict[str, str] = {
    "en": "en-IN",
    "en-in": "en-IN",
    "te": "te-IN",
    "te-in": "te-IN",
    "hi": "hi-IN",
    "hi-in": "hi-IN",
    "gu": "gu-IN",
    "gu-in": "gu-IN",
}

# Verified directly against Sarvam AI Bulbul V4 Flash live API speaker catalog.
VERIFIED_SPEAKERS: Dict[str, List[Dict[str, str]]] = {
    "te-IN": [
        {
            "id": "pooja_te_conversation",
            "label": "Female – Friendly",
            "gender": "female",
            "style": "conversation",
            "language_code": "te-IN",
            "description": "Warm, friendly native Telugu conversational voice (recommended).",
        },
        {
            "id": "kavitha_te_narration",
            "label": "Female – Calm",
            "gender": "female",
            "style": "narration",
            "language_code": "te-IN",
            "description": "Clear, calm native Telugu narration voice for longer explanations.",
        },
        {
            "id": "kavitha_te_conversation",
            "label": "Female – Expressive",
            "gender": "female",
            "style": "conversation",
            "language_code": "te-IN",
            "description": "Natural Telugu conversational voice for Q&A answers.",
        },
        {
            "id": "tarun_te_narration",
            "label": "Male – Professional",
            "gender": "male",
            "style": "narration",
            "language_code": "te-IN",
            "description": "Steady native Telugu male narrator voice.",
        },
    ],
    "hi-IN": [
        {
            "id": "kavya_hi_conversational",
            "label": "Female – Friendly",
            "gender": "female",
            "style": "conversational",
            "language_code": "hi-IN",
            "description": "Warm, approachable native Hindi voice.",
        },
        {
            "id": "roopa_hi_narration",
            "label": "Female – Calm",
            "gender": "female",
            "style": "narration",
            "language_code": "hi-IN",
            "description": "Calm, clear native Hindi narration voice.",
        },
        {
            "id": "rahul_hi_conversational",
            "label": "Male – Friendly",
            "gender": "male",
            "style": "conversational",
            "language_code": "hi-IN",
            "description": "Friendly native Hindi conversational voice.",
        },
        {
            "id": "anand_hi_news",
            "label": "Male – Professional",
            "gender": "male",
            "style": "news",
            "language_code": "hi-IN",
            "description": "Clear, authoritative Hindi news-style narrator.",
        },
    ],
    "en-IN": [
        {
            "id": "simran_en_conversation",
            "label": "Female – Friendly",
            "gender": "female",
            "style": "conversation",
            "language_code": "en-IN",
            "description": "Friendly Indian English conversational voice.",
        },
        {
            "id": "shalini_en_companion",
            "label": "Female – Calm",
            "gender": "female",
            "style": "companion",
            "language_code": "en-IN",
            "description": "Gentle, calm Indian English companion voice.",
        },
        {
            "id": "dev_en_conversational",
            "label": "Male – Friendly",
            "gender": "male",
            "style": "conversational",
            "language_code": "en-IN",
            "description": "Warm Indian English conversational male voice.",
        },
        {
            "id": "shubh_en_narration",
            "label": "Male – Professional",
            "gender": "male",
            "style": "narration",
            "language_code": "en-IN",
            "description": "Polished Indian English male narration voice.",
        },
    ],
    "gu-IN": [
        {
            "id": "pooja_gu_conversational",
            "label": "Female – Friendly",
            "gender": "female",
            "style": "conversational",
            "language_code": "gu-IN",
            "description": "Warm, friendly native Gujarati conversational voice (recommended).",
        },
        {
            "id": "pooja_gu_customer",
            "label": "Female – Calm",
            "gender": "female",
            "style": "customer",
            "language_code": "gu-IN",
            "description": "Clear, calm native Gujarati voice for step-by-step guidance.",
        },
        {
            "id": "bhavik_gu_conversation",
            "label": "Male – Friendly",
            "gender": "male",
            "style": "conversation",
            "language_code": "gu-IN",
            "description": "Natural native Gujarati conversational male voice.",
        },
    ],
}

PREVIEW_SAMPLES: Dict[str, str] = {
    "te-IN": "నమస్కారం! జనసేతు AI కి స్వాగతం. ఈ పత్రంలో ఉన్న ముఖ్యమైన విషయాలను మీకు సులభమైన తెలుగులో వివరిస్తాను.",
    "hi-IN": "नमस्ते! जनसेतु AI में आपका स्वागत है। मैं इस दस्तावेज़ की ज़रूरी बातें आपको सरल हिंदी में समझाऊँगा।",
    "gu-IN": "નમસ્તે! જનસેતુ AI માં આપનું સ્વાગત છે. હું આ દસ્તાવેજની મહત્વની માહિતી તમને સરળ ગુજરાતીમાં સમજાવીશ.",
    "en-IN": "Hello! Welcome to Janasetu AI. I will explain the important details of this document in simple English.",
}

_MAX_CACHE_ENTRIES = 120


class SarvamConfigError(RuntimeError):
    """Raised when SARVAM_API_KEY is missing."""


class SarvamValidationError(ValueError):
    """Raised when language, speaker, or text input is invalid."""


class SarvamRateLimitError(RuntimeError):
    """Raised when Sarvam rate limit (429) is hit."""


class SarvamServiceError(RuntimeError):
    """Raised on upstream Sarvam errors or timeouts."""


def normalize_language_code(language: str) -> str:
    key = (language or "en").strip().lower()
    if key in LANGUAGE_CODE_MAP:
        return LANGUAGE_CODE_MAP[key]
    raise SarvamValidationError(
        f"Language '{language}' is not supported by Sarvam Neural TTS. "
        "Supported languages: Telugu (te-IN), Hindi (hi-IN), and Indian English (en-IN). "
        "Tribal languages (Gondi, Lambadi) use text/glossary fallback honestly."
    )


def has_telugu_unicode(text: str) -> bool:
    return any("\u0C00" <= ch <= "\u0C7F" for ch in text)


def has_devanagari_unicode(text: str) -> bool:
    return any("\u0900" <= ch <= "\u097F" for ch in text)


def has_gujarati_unicode(text: str) -> bool:
    return any("\u0A80" <= ch <= "\u0AFF" for ch in text)


def get_speakers_for_language(language: str) -> List[Dict[str, str]]:
    code = normalize_language_code(language)
    return VERIFIED_SPEAKERS.get(code, [])


def resolve_speaker(language_code: str, speaker: Optional[str]) -> str:
    allowed = VERIFIED_SPEAKERS.get(language_code, [])
    allowed_ids = {s["id"] for s in allowed}
    if speaker and speaker.strip():
        candidate = speaker.strip()
        if candidate in allowed_ids:
            return candidate
        raise SarvamValidationError(
            f"Speaker '{candidate}' is not verified for {language_code}. "
            f"Choose one of: {', '.join(sorted(allowed_ids))}."
        )
    if not allowed:
        raise SarvamValidationError(f"No verified speakers available for {language_code}.")
    return allowed[0]["id"]


def estimate_cost_inr(char_count: int) -> float:
    return round((char_count / 10000.0) * PRICE_PER_10K_CHARS_INR, 4)


def clean_text_for_speech(text: str) -> str:
    """Keep Unicode scripts, numbers, dates, and code-mixed English intact; strip markdown noise."""
    cleaned = re.sub(r"[*_`#]+", "", text or "")
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


class SarvamTTSService:
    def __init__(self) -> None:
        self._cache: OrderedDict[str, Tuple[bytes, str]] = OrderedDict()

    def is_configured(self) -> bool:
        return get_settings().sarvam_configured

    def _cache_key(
        self,
        text: str,
        language_code: str,
        speaker: str,
        pace: float,
        audio_format: str,
        session_id: Optional[str] = None,
    ) -> str:
        scope = (session_id or "public").strip()[:80]
        raw = f"{scope}|{language_code}|{speaker}|{pace:.2f}|{audio_format}|{text}".encode("utf-8")
        return hashlib.sha256(raw).hexdigest()

    def _get_cached(self, key: str) -> Optional[Tuple[bytes, str]]:
        if key in self._cache:
            self._cache.move_to_end(key)
            return self._cache[key]
        return None

    def _put_cached(self, key: str, audio: bytes, content_type: str) -> None:
        self._cache[key] = (audio, content_type)
        self._cache.move_to_end(key)
        while len(self._cache) > _MAX_CACHE_ENTRIES:
            self._cache.popitem(last=False)

    def clear_cache(self) -> int:
        count = len(self._cache)
        self._cache.clear()
        return count

    async def synthesize(
        self,
        text: str,
        language: str = "en",
        speaker: Optional[str] = None,
        pace: float = 1.0,
        output_format: str = "mp3",
        session_id: Optional[str] = None,
    ) -> Dict:
        settings = get_settings()
        if not settings.sarvam_configured:
            raise SarvamConfigError(
                "Sarvam AI API key is not configured. Set SARVAM_API_KEY in backend/.env "
                "and restart the backend server."
            )

        language_code = normalize_language_code(language)
        cleaned = clean_text_for_speech(text)
        if not cleaned:
            raise SarvamValidationError("Text to synthesize cannot be empty.")
        if len(cleaned) > settings.sarvam_max_chars:
            raise SarvamValidationError(
                f"Text exceeds maximum length of {settings.sarvam_max_chars} characters per request."
            )

        # Pronunciation guard: warn/block sending Telugu script to English voice, or Latin-only garbage to te-IN?
        # We DO allow code-mixed Telugu-English when Telugu characters are present,
        # and ensure Telugu Unicode text is NEVER routed to an English voice!
        if has_telugu_unicode(cleaned) and language_code == "en-IN":
            language_code = "te-IN"
            if speaker and "_en_" in speaker:
                speaker = None  # Force native Telugu speaker instead of English voice
        elif has_gujarati_unicode(cleaned) and language_code == "en-IN":
            language_code = "gu-IN"
            if speaker and "_en_" in speaker:
                speaker = None  # Force native Gujarati speaker instead of English voice

        chosen_speaker = resolve_speaker(language_code, speaker)
        clamped_pace = round(max(0.5, min(2.0, float(pace))), 2)
        fmt = (output_format or "mp3").lower().strip()
        if fmt not in {"mp3", "wav"}:
            raise SarvamValidationError("Unsupported output_format. Use 'mp3' or 'wav'.")

        cache_key = self._cache_key(
            cleaned, language_code, chosen_speaker, clamped_pace, fmt, session_id=session_id
        )
        cached = self._get_cached(cache_key)
        if cached is not None:
            audio_bytes, content_type = cached
            return {
                "audio": audio_bytes,
                "content_type": content_type,
                "language_code": language_code,
                "speaker": chosen_speaker,
                "model": settings.sarvam_tts_model,
                "characters": len(cleaned),
                "estimated_cost_inr": 0.0,
                "cache_hit": True,
                "has_telugu_script": has_telugu_unicode(cleaned),
            }

        payload = {
            "text": cleaned,
            "language_code": language_code,
            "model": settings.sarvam_tts_model,
            "speaker": chosen_speaker,
            "pace": clamped_pace,
            "speech_sample_rate": settings.sarvam_tts_sample_rate,
            "output_audio_codec": fmt,
        }
        headers = {
            "api-subscription-key": settings.sarvam_api_key.strip(),
            "Content-Type": "application/json",
        }

        resp: Optional[httpx.Response] = None
        last_exc: Optional[Exception] = None
        for attempt in range(2):
            try:
                async with httpx.AsyncClient(timeout=35.0) as client:
                    resp = await client.post(SARVAM_STREAM_URL, headers=headers, json=payload)
                if resp.status_code == 503 and attempt == 0:
                    await asyncio.sleep(0.8)
                    continue
                break
            except (httpx.TimeoutException, httpx.HTTPError) as exc:
                last_exc = exc
                if attempt == 0:
                    await asyncio.sleep(0.6)
                    continue
                if isinstance(exc, httpx.TimeoutException):
                    raise SarvamServiceError("Sarvam TTS timed out. Please try again.") from exc
                raise SarvamServiceError("Network error contacting Sarvam TTS service.") from exc

        if resp is None:
            raise SarvamServiceError(f"Unable to reach Sarvam TTS: {last_exc}")

        if resp.status_code == 429:
            raise SarvamRateLimitError(
                "Sarvam TTS rate limit reached. Please wait a moment and try again."
            )
        if resp.status_code == 400:
            try:
                msg = resp.json().get("error", {}).get("message", "Invalid TTS request.")
            except Exception:
                msg = "Invalid TTS request."
            raise SarvamValidationError(f"Sarvam TTS rejected request: {msg}")
        if resp.status_code in (401, 403):
            raise SarvamServiceError(
                "Sarvam API authentication failed. Please verify SARVAM_API_KEY in backend/.env."
            )
        if resp.status_code >= 400:
            raise SarvamServiceError(f"Sarvam TTS error ({resp.status_code}). Please try again.")

        audio_bytes = resp.content
        if not audio_bytes:
            raise SarvamServiceError("Sarvam TTS returned empty audio.")

        content_type = resp.headers.get("content-type") or (
            "audio/wav" if fmt == "wav" else "audio/mpeg"
        )
        self._put_cached(cache_key, audio_bytes, content_type)

        return {
            "audio": audio_bytes,
            "content_type": content_type,
            "language_code": language_code,
            "speaker": chosen_speaker,
            "model": settings.sarvam_tts_model,
            "characters": len(cleaned),
            "estimated_cost_inr": estimate_cost_inr(len(cleaned)),
            "cache_hit": False,
            "has_telugu_script": has_telugu_unicode(cleaned),
        }


sarvam_tts_service = SarvamTTSService()
