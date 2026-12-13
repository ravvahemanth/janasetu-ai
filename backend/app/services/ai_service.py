import asyncio
import json
import logging
import random
import re
import time
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import get_settings

logger = logging.getLogger("janasetu.gemini")


class AIConfigurationError(RuntimeError):
    """Raised when no GEMINI_API_KEY is configured — never fabricate AI output."""


class AIServiceError(RuntimeError):
    """Raised when the upstream Gemini API fails or returns invalid output."""


@dataclass
class _KeyHealth:
    key_id: str
    disabled: bool = False
    cooldown_until: float = 0.0
    consecutive_failures: int = 0
    last_status: Optional[int] = None

    def is_available(self, now: float) -> bool:
        return not self.disabled and now >= self.cooldown_until


class GeminiService:
    """
    Centralized Gemini API reliability manager reused by every AI feature:
    - Multi-key support (GEMINI_API_KEY, GEMINI_API_KEY_2, GEMINI_API_KEY_3)
    - Health tracking, cooldown on 429 (honoring Retry-After), disable on 401/403
    - Exponential backoff with jitter for transient 503/500/504
    - Optional verified fallback model (GEMINI_FALLBACK_MODEL)
    - Bounded concurrency via asyncio.Semaphore(4)
    - Privacy-safe logging (key_1/key_2/key_3 only — NEVER raw keys or document text)
    """

    BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
    _embeddings_disabled: bool = False
    _DEFAULT_COOLDOWN_SECONDS: float = 30.0
    _MAX_TRANSIENT_RETRIES: int = 2
    _MAX_CONCURRENT_REQUESTS: int = 4

    def __init__(self) -> None:
        self._health: Dict[str, _KeyHealth] = {}
        self._semaphore: Optional[asyncio.Semaphore] = None

    def reset_health(self) -> None:
        """Reset per-key health tracking (useful in tests)."""
        self._health.clear()

    def _get_semaphore(self) -> asyncio.Semaphore:
        if self._semaphore is None:
            self._semaphore = asyncio.Semaphore(self._MAX_CONCURRENT_REQUESTS)
        return self._semaphore

    def is_configured(self) -> bool:
        return get_settings().gemini_configured

    def _get_keys(self) -> List[Tuple[str, str]]:
        keys = get_settings().gemini_api_keys
        if not keys:
            raise AIConfigurationError(
                "Gemini API key is not configured on the backend. "
                "Create backend/.env from .env.example, set GEMINI_API_KEY, "
                "and restart the backend server."
            )
        for key_id, _ in keys:
            self._health.setdefault(key_id, _KeyHealth(key_id=key_id))
        return keys

    def _ordered_available_keys(self, keys: List[Tuple[str, str]]) -> List[Tuple[str, str]]:
        now = time.monotonic()
        available = [(kid, kval) for kid, kval in keys if self._health[kid].is_available(now)]
        if available:
            return available
        # If all non-disabled keys are merely cooling down, wait won't help instantaneously —
        # try the one whose cooldown expires soonest (never touch permanently disabled keys).
        non_disabled = [(kid, kval) for kid, kval in keys if not self._health[kid].disabled]
        non_disabled.sort(key=lambda item: self._health[item[0]].cooldown_until)
        return non_disabled

    def _models_to_try(self) -> List[str]:
        settings = get_settings()
        models = [settings.gemini_model.strip()]
        fb = (settings.gemini_fallback_model or "").strip()
        if fb and fb not in models:
            models.append(fb)
        return models

    @staticmethod
    def _parse_retry_after(resp: httpx.Response, default: float) -> float:
        raw = resp.headers.get("Retry-After")
        if raw:
            try:
                return max(1.0, min(120.0, float(raw)))
            except ValueError:
                pass
        return default

    def _log_call(
        self,
        key_id: str,
        model: str,
        status_code: Optional[int],
        attempt: int,
        duration_ms: float,
        failover: bool = False,
        note: str = "",
    ) -> None:
        logger.info(
            "gemini_call key_id=%s model=%s status=%s attempt=%d failover=%s duration_ms=%.0f%s",
            key_id,
            model,
            status_code if status_code is not None else "ERR",
            attempt,
            failover,
            duration_ms,
            f" note={note}" if note else "",
        )

    async def generate_text(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.2,
        json_mode: bool = False,
        max_output_tokens: int = 4096,
    ) -> str:
        keys = self._get_keys()
        models = self._models_to_try()

        payload: Dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_output_tokens,
            },
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}
        if json_mode:
            payload["generationConfig"]["responseMimeType"] = "application/json"

        last_error: Optional[str] = None
        last_status: Optional[int] = None

        async with self._get_semaphore():
            for model_idx, model_name in enumerate(models):
                url = f"{self.BASE_URL}/models/{model_name}:generateContent"
                ordered_keys = self._ordered_available_keys(keys)
                if not ordered_keys:
                    raise AIServiceError(
                        "All configured Gemini API keys are currently unavailable due to "
                        "authentication or permission errors. Please verify backend keys."
                    )

                for key_idx, (key_id, api_key) in enumerate(ordered_keys):
                    health = self._health[key_id]
                    headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}
                    failover_used = model_idx > 0 or key_idx > 0

                    for attempt in range(self._MAX_TRANSIENT_RETRIES + 1):
                        started = time.monotonic()
                        try:
                            async with httpx.AsyncClient(timeout=60.0) as client:
                                resp = await client.post(url, headers=headers, json=payload)
                            duration_ms = (time.monotonic() - started) * 1000.0
                        except (httpx.TimeoutException, httpx.HTTPError) as exc:
                            duration_ms = (time.monotonic() - started) * 1000.0
                            health.consecutive_failures += 1
                            self._log_call(
                                key_id, model_name, None, attempt + 1, duration_ms,
                                failover=failover_used, note=type(exc).__name__,
                            )
                            if attempt < self._MAX_TRANSIENT_RETRIES:
                                delay = 0.8 * (2 ** attempt) + random.uniform(0, 0.35)
                                await asyncio.sleep(delay)
                                continue
                            last_error = (
                                "Janasetu AI is temporarily experiencing high AI service demand. "
                                "Please retry — your uploaded document is safely preserved."
                            )
                            break

                        code = resp.status_code
                        last_status = code
                        health.last_status = code
                        self._log_call(
                            key_id, model_name, code, attempt + 1, duration_ms, failover=failover_used
                        )

                        # Success
                        if code == 200:
                            health.consecutive_failures = 0
                            health.cooldown_until = 0.0
                            data = resp.json()
                            candidates = data.get("candidates") or []
                            if not candidates:
                                raise AIServiceError("Gemini API returned no candidates for this request.")
                            parts = (candidates[0].get("content") or {}).get("parts") or []
                            text = "".join(p.get("text", "") for p in parts).strip()
                            if not text:
                                raise AIServiceError("Gemini API returned an empty response.")
                            return text

                        # 400: request/schema problem — do NOT rotate keys
                        if code == 400:
                            detail = self._extract_error_message(resp)
                            raise AIServiceError(f"Gemini API rejected the request (400): {detail}")

                        # 401 / 403: auth/permission failure — disable this key, fail over if another exists
                        if code in (401, 403):
                            health.disabled = True
                            health.consecutive_failures += 1
                            last_error = (
                                "Gemini API authentication or permission error. "
                                "Please check your configured backend API key."
                            )
                            break

                        # 429: rate limit — honor Retry-After, cool down key, fail over to next key
                        if code == 429:
                            cooldown = self._parse_retry_after(resp, self._DEFAULT_COOLDOWN_SECONDS)
                            health.cooldown_until = time.monotonic() + cooldown
                            health.consecutive_failures += 1
                            last_error = (
                                "Janasetu AI is temporarily experiencing high AI service demand. "
                                "Please wait a few seconds and retry — your uploaded document is safely preserved."
                            )
                            break

                        # 500 / 503 / 504: transient overload — bounded exponential backoff with jitter
                        # Do NOT permanently disable the key for temporary 503s.
                        if code in (500, 503, 504):
                            health.consecutive_failures += 1
                            last_error = (
                                "Janasetu AI is temporarily experiencing high AI service demand. "
                                "Please wait a moment and retry — your uploaded document is safely preserved."
                            )
                            if attempt < self._MAX_TRANSIENT_RETRIES:
                                delay = 0.9 * (2 ** attempt) + random.uniform(0, 0.35)
                                await asyncio.sleep(delay)
                                continue
                            break

                        # Any other 4xx/5xx error
                        detail = self._extract_error_message(resp)
                        last_error = f"Gemini API error ({code}): {detail}"
                        break

                    # For service-wide 503, don't churn extra keys on the same overloaded model;
                    # break out to fallback model (if configured).
                    if last_status in (500, 503, 504) and len(models) > 1 and model_idx < len(models) - 1:
                        break

        raise AIServiceError(
            last_error
            or "Janasetu AI is temporarily unavailable. Please retry — your uploaded document is safely preserved."
        )

    async def generate_json(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.15,
        max_output_tokens: int = 8192,
    ) -> Dict[str, Any]:
        last_err: Optional[Exception] = None
        for attempt in range(2):
            use_prompt = prompt if attempt == 0 else (
                prompt
                + "\n\nCRITICAL JSON RULE: Output strictly valid RFC-8259 JSON only. "
                "Escape any double quotes inside strings, use double quotes for all property names, "
                "and include NO trailing commas or markdown."
            )
            use_temp = temperature if attempt == 0 else 0.05
            raw = await self.generate_text(
                prompt=use_prompt,
                system_instruction=system_instruction,
                temperature=use_temp,
                json_mode=True,
                max_output_tokens=max_output_tokens,
            )
            try:
                return self._parse_json_strict(raw)
            except AIServiceError as exc:
                last_err = exc
                if attempt == 0:
                    continue
        raise last_err or AIServiceError("AI response could not be parsed as valid structured JSON.")

    async def embed_texts(self, texts: List[str]) -> Optional[List[List[float]]]:
        """Optional Gemini dense embeddings for hybrid RAG. Returns None if unavailable."""
        if self._embeddings_disabled or not self.is_configured() or not texts:
            return None
        settings = get_settings()
        keys = self._ordered_available_keys(self._get_keys())
        if not keys:
            return None
        api_key = keys[0][1]
        url = f"{self.BASE_URL}/models/{settings.gemini_embedding_model}:batchEmbedContents"
        headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}
        requests_body = [
            {
                "model": f"models/{settings.gemini_embedding_model}",
                "content": {"parts": [{"text": t[:2000]}]},
            }
            for t in texts[:100]
        ]
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(
                    url,
                    headers=headers,
                    json={"requests": requests_body},
                )
            if resp.status_code == 404:
                # Cache unavailable embedding model so future uploads stay instant on BM25/TF-IDF
                self._embeddings_disabled = True
                return None
            if resp.status_code != 200:
                return None
            data = resp.json()
            embeddings = [e.get("values") for e in data.get("embeddings", []) if e.get("values")]
            if len(embeddings) == len(requests_body):
                return embeddings
            return None
        except Exception:
            return None

    @staticmethod
    def _extract_error_message(resp: httpx.Response) -> str:
        try:
            err = resp.json().get("error", {})
            return err.get("message", resp.text[:240])
        except Exception:
            return resp.text[:240]

    @staticmethod
    def _parse_json_strict(raw: str) -> Dict[str, Any]:
        cleaned = (raw or "").strip()
        # Strip accidental markdown code fences
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)

        candidates = [cleaned]
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match and match.group(0) != cleaned:
            candidates.append(match.group(0))

        for candidate in candidates:
            # 1. Direct parse
            try:
                parsed = json.loads(candidate)
                if isinstance(parsed, dict):
                    return parsed
            except json.JSONDecodeError:
                pass

            # 2. Repair common LLM JSON slips (trailing commas before } or ])
            repaired = re.sub(r",\s*([}\]])", r"\1", candidate)
            try:
                parsed = json.loads(repaired)
                if isinstance(parsed, dict):
                    return parsed
            except json.JSONDecodeError:
                pass

        raise AIServiceError("AI response could not be parsed as valid structured JSON.")


gemini_service = GeminiService()
