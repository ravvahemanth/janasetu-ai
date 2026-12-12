import asyncio
import json
import re
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import get_settings


class AIConfigurationError(RuntimeError):
    """Raised when GEMINI_API_KEY is missing — never fabricate AI output."""


class AIServiceError(RuntimeError):
    """Raised when the upstream Gemini API fails or returns invalid output."""


class GeminiService:
    BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
    _embeddings_disabled: bool = False

    def is_configured(self) -> bool:
        return get_settings().gemini_configured

    def _require_key(self) -> str:
        settings = get_settings()
        if not settings.gemini_configured:
            raise AIConfigurationError(
                "Gemini API key is not configured on the backend. "
                "Create backend/.env from backend/.env.example, set GEMINI_API_KEY, "
                "and restart the backend server."
            )
        return settings.gemini_api_key.strip()

    async def generate_text(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.2,
        json_mode: bool = False,
        max_output_tokens: int = 4096,
    ) -> str:
        api_key = self._require_key()
        settings = get_settings()
        url = f"{self.BASE_URL}/models/{settings.gemini_model}:generateContent"
        headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}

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

        resp: Optional[httpx.Response] = None
        last_exc: Optional[Exception] = None
        for attempt in range(3):
            try:
                async with httpx.AsyncClient(timeout=60.0) as client:
                    resp = await client.post(url, headers=headers, json=payload)
                if resp.status_code in (429, 503) and attempt < 2:
                    await asyncio.sleep(1.2 * (attempt + 1))
                    continue
                break
            except (httpx.TimeoutException, httpx.HTTPError) as exc:
                last_exc = exc
                if attempt < 2:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                if isinstance(exc, httpx.TimeoutException):
                    raise AIServiceError("The Gemini AI service timed out. Please try again.") from exc
                raise AIServiceError(f"Network error contacting Gemini API: {exc}") from exc

        if resp is None:
            raise AIServiceError(f"Unable to reach Gemini API: {last_exc}")

        if resp.status_code == 400 or resp.status_code == 403:
            detail = self._extract_error_message(resp)
            raise AIServiceError(f"Gemini API rejected the request ({resp.status_code}): {detail}")
        if resp.status_code == 429:
            raise AIServiceError(
                "Gemini API free-tier rate limit reached. Please wait a few seconds and try again."
            )
        if resp.status_code >= 400:
            detail = self._extract_error_message(resp)
            raise AIServiceError(f"Gemini API error ({resp.status_code}): {detail}")

        data = resp.json()
        candidates = data.get("candidates") or []
        if not candidates:
            raise AIServiceError("Gemini API returned no candidates for this request.")
        parts = (candidates[0].get("content") or {}).get("parts") or []
        text = "".join(p.get("text", "") for p in parts).strip()
        if not text:
            raise AIServiceError("Gemini API returned an empty response.")
        return text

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
        api_key = settings.gemini_api_key.strip()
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
