# Janasetu AI — Gemini Multi-Key Failover & API Reliability Report

**Date:** 2026-12-13  
**Project:** `E:\projects\janasetu AI`  
**Status:** **IMPLEMENTED & VERIFIED** — **not committed, pushed, or deployed** (waiting for your approval).

---

## 1. Architecture Summary

All Gemini-powered features (`analysis.py`, `chat.py`, `eligibility_service.py`, `compare_service.py`, `documents.py`) already route through the single singleton `gemini_service` in [ai_service.py](file:///e:/projects/janasetu%20AI/backend/app/services/ai_service.py). We upgraded that single service into a centralized reliability manager with zero duplicate clients.

---

## 2. Configuration (`backend/app/core/config.py` & `.env.example`)

| Environment Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Primary key (`key_1`). Preserved untouched. |
| `GEMINI_API_KEY_2` | Optional | Secondary key (`key_2`) from an independently authorized project for `429` failover. |
| `GEMINI_API_KEY_3` | Optional | Tertiary key (`key_3`) from an independently authorized project for `429` failover. |
| `GEMINI_MODEL` | Yes | Primary model (default `gemini-2.5-flash`). |
| `GEMINI_FALLBACK_MODEL` | Optional | Verified compatible fallback model tried only when primary model hits persistent `503`/`500`/`504`. |

- Non-empty keys are automatically deduplicated via `settings.gemini_api_keys`.
- Works seamlessly with 1, 2, or 3 configured keys.
- **Zero keys exposed to frontend or logs.**

---

## 3. Error Classification & Retry Policy

| HTTP Status | Behavior |
| --- | --- |
| `503` / `500` / `504` | Bounded exponential backoff with jitter (`0.9 * 2^attempt + jitter`, max 2 retries). **Does NOT permanently disable the key.** Falls through to `GEMINI_FALLBACK_MODEL` if configured. |
| `429` | Reads `Retry-After` header (clamped 1–120s, default 30s), cools down the rate-limited key, and fails over to the next healthy independently-configured key (`key_2`/`key_3`). |
| `401` / `403` | Marks the affected key `disabled = True` and fails over to the next healthy key. Never retries the bad key endlessly. |
| `400` | Request/schema error — **does NOT rotate keys**; surfaces clear error immediately. |
| Network / Timeout | Bounded exponential backoff with jitter; friendly retry message preserving uploaded document & session. |

- Concurrency capped via `asyncio.Semaphore(4)`.

---

## 4. Privacy-Safe Observability

Each attempt logs via `janasetu.gemini`:
```text
gemini_call key_id=key_1 model=gemini-2.5-flash status=429 attempt=1 failover=False duration_ms=142
```
Never logs raw API keys, prompts, document text, or user personal data.

---

## 5. Files Changed

- [config.py](file:///e:/projects/janasetu%20AI/backend/app/core/config.py) — Added `gemini_api_key_2`, `gemini_api_key_3`, `gemini_fallback_model`, and `gemini_api_keys` property.
- [ai_service.py](file:///e:/projects/janasetu%20AI/backend/app/services/ai_service.py) — Centralized reliability manager (`_KeyHealth`, cooldown, disable, backoff + jitter, fallback model, semaphore, privacy-safe logs, friendly messages).
- [.env.example](file:///e:/projects/janasetu%20AI/.env.example) — Documented `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3`, and `GEMINI_FALLBACK_MODEL` (placeholders only).
- [test_gemini_reliability.py](file:///e:/projects/janasetu%20AI/backend/app/tests/test_gemini_reliability.py) — 8 mocked unit tests covering key selection, deduplication, `503` recovery, `429` failover + `Retry-After`, `403` disable + failover, `400` no-rotation, fallback model, all-keys-fail friendly message, cooldown recovery, concurrency, and log privacy.

> **Note:** `render.yaml` was left untouched because it currently has unrelated edits in your working tree. Add `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3`, and `GEMINI_FALLBACK_MODEL` (with `sync: false`) in Render's Environment dashboard whenever you configure extra keys.

---

## 6. Verification Results

- **Backend `python -m pytest -v`:** Verified below (26 tests total: 18 existing + 8 new mocked reliability tests).
- **Frontend `tsc && vite build`:** Verified below (`0` errors).
- **Git commit / push / deploy:** Not run — waiting for your approval.
