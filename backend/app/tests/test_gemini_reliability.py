"""Mocked unit tests for centralized Gemini multi-key failover and reliability manager."""

import asyncio
import logging
import time
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import httpx
import pytest

from app.core.config import Settings
from app.services.ai_service import AIServiceError, GeminiService


def _fake_settings(keys=("k1-secret-val", "", ""), model="gemini-3.5-flash-lite", fallback=""):
    k1, k2, k3 = keys
    pairs = []
    seen = set()
    for i, raw in enumerate((k1, k2, k3), start=1):
        val = (raw or "").strip()
        if val and val not in seen:
            seen.add(val)
            pairs.append((f"key_{i}", val))
    return SimpleNamespace(
        gemini_api_key=k1,
        gemini_api_key_2=k2,
        gemini_api_key_3=k3,
        gemini_api_keys=pairs,
        gemini_configured=bool(pairs),
        gemini_model=model,
        gemini_fallback_model=fallback,
        gemini_embedding_model="text-embedding-004",
    )


def _mock_response(status_code: int, text: str = "OK", headers: dict | None = None) -> httpx.Response:
    if status_code == 200:
        body = {"candidates": [{"content": {"parts": [{"text": text}]}}]}
    else:
        body = {"error": {"message": f"error {status_code}"}}
    return httpx.Response(status_code=status_code, json=body, headers=headers or {})


@pytest.mark.asyncio
async def test_single_two_and_three_keys_selection():
    svc = GeminiService()
    for keys, expected in [
        (("k1", "", ""), 1),
        (("k1", "k2", ""), 2),
        (("k1", "k2", "k3"), 3),
        (("k1", "k1", "k2"), 2),  # deduplicated
    ]:
        with patch("app.services.ai_service.get_settings", return_value=_fake_settings(keys)):
            assert len(svc._get_keys()) == expected


@pytest.mark.asyncio
async def test_503_retries_and_recovers_without_disabling_key():
    svc = GeminiService()
    responses = [_mock_response(503), _mock_response(200, "Recovered text")]
    post_mock = AsyncMock(side_effect=responses)

    with (
        patch("app.services.ai_service.get_settings", return_value=_fake_settings(("secret-k1", "", ""))),
        patch("app.services.ai_service.asyncio.sleep", new_callable=AsyncMock),
        patch("httpx.AsyncClient.post", post_mock),
    ):
        result = await svc.generate_text("hello")
        assert result == "Recovered text"
        assert post_mock.call_count == 2
        assert svc._health["key_1"].disabled is False
        assert svc._health["key_1"].consecutive_failures == 0


@pytest.mark.asyncio
async def test_429_cools_down_key_1_and_fails_over_to_key_2(caplog):
    svc = GeminiService()
    caplog.set_level(logging.INFO, logger="janasetu.gemini")
    calls = []

    async def fake_post(url, headers=None, json=None):
        used = headers["x-goog-api-key"]
        calls.append(used)
        if used == "secret-key-one":
            return _mock_response(429, headers={"Retry-After": "15"})
        return _mock_response(200, "From key 2")

    with (
        patch(
            "app.services.ai_service.get_settings",
            return_value=_fake_settings(("secret-key-one", "secret-key-two", "")),
        ),
        patch("httpx.AsyncClient.post", side_effect=fake_post),
    ):
        result = await svc.generate_text("hi")
        assert result == "From key 2"
        assert calls == ["secret-key-one", "secret-key-two"]
        assert svc._health["key_1"].cooldown_until > time.monotonic()
        # Privacy check: raw API keys must NEVER appear in logs
        assert "secret-key-one" not in caplog.text
        assert "secret-key-two" not in caplog.text
        assert "key_1" in caplog.text and "key_2" in caplog.text


@pytest.mark.asyncio
async def test_403_disables_invalid_key_and_fails_over():
    svc = GeminiService()
    calls = []

    async def fake_post(url, headers=None, json=None):
        used = headers["x-goog-api-key"]
        calls.append(used)
        if used == "bad-key-1":
            return _mock_response(403)
        return _mock_response(200, "From key 2")

    with (
        patch("app.services.ai_service.get_settings", return_value=_fake_settings(("bad-key-1", "good-key-2", ""))),
        patch("httpx.AsyncClient.post", side_effect=fake_post),
    ):
        assert await svc.generate_text("hi") == "From key 2"
        assert svc._health["key_1"].disabled is True
        assert svc._health["key_2"].disabled is False


@pytest.mark.asyncio
async def test_400_does_not_rotate_keys():
    svc = GeminiService()
    post_mock = AsyncMock(return_value=_mock_response(400))

    with (
        patch("app.services.ai_service.get_settings", return_value=_fake_settings(("k1", "k2", "k3"))),
        patch("httpx.AsyncClient.post", post_mock),
    ):
        with pytest.raises(AIServiceError, match="400"):
            await svc.generate_text("bad payload")
        assert post_mock.call_count == 1


@pytest.mark.asyncio
async def test_fallback_model_succeeds_after_primary_503():
    svc = GeminiService()
    models_seen = []

    async def fake_post(url, headers=None, json=None):
        models_seen.append(url)
        if "gemini-3.5-flash-lite:" in url:
            return _mock_response(503)
        return _mock_response(200, "Fallback model answer")

    with (
        patch(
            "app.services.ai_service.get_settings",
            return_value=_fake_settings(("k1", "", ""), model="gemini-3.5-flash-lite", fallback="gemini-2.0-flash"),
        ),
        patch("app.services.ai_service.asyncio.sleep", new_callable=AsyncMock),
        patch("httpx.AsyncClient.post", side_effect=fake_post),
    ):
        result = await svc.generate_text("test fallback")
        assert result == "Fallback model answer"
        assert any("gemini-3.5-flash-lite" in u for u in models_seen)
        assert any("gemini-2.0-flash" in u for u in models_seen)


@pytest.mark.asyncio
async def test_all_keys_fail_raises_friendly_error():
    svc = GeminiService()
    post_mock = AsyncMock(return_value=_mock_response(429))

    with (
        patch("app.services.ai_service.get_settings", return_value=_fake_settings(("s1", "s2", ""))),
        patch("httpx.AsyncClient.post", post_mock),
    ):
        with pytest.raises(AIServiceError, match="temporarily experiencing high AI service demand"):
            await svc.generate_text("hi")


@pytest.mark.asyncio
async def test_cooldown_recovery_and_concurrent_requests():
    svc = GeminiService()
    post_mock = AsyncMock(return_value=_mock_response(200, "OK"))

    with (
        patch("app.services.ai_service.get_settings", return_value=_fake_settings(("k1", "k2", ""))),
        patch("httpx.AsyncClient.post", post_mock),
    ):
        # Prime health state then simulate expired cooldown
        svc._get_keys()
        svc._health["key_1"].cooldown_until = time.monotonic() - 1.0
        assert svc._health["key_1"].is_available(time.monotonic()) is True

        results = await asyncio.gather(*(svc.generate_text(f"q{i}") for i in range(6)))
        assert results == ["OK"] * 6
        assert post_mock.call_count == 6


@pytest.mark.asyncio
@pytest.mark.parametrize("status_code", [500, 504])
async def test_500_and_504_retry_and_recover(status_code):
    svc = GeminiService()
    responses = [_mock_response(status_code), _mock_response(200, f"Recovered {status_code}")]
    post_mock = AsyncMock(side_effect=responses)

    with (
        patch("app.services.ai_service.get_settings", return_value=_fake_settings(("k1", "", ""))),
        patch("app.services.ai_service.asyncio.sleep", new_callable=AsyncMock),
        patch("httpx.AsyncClient.post", post_mock),
    ):
        result = await svc.generate_text("hello")
        assert result == f"Recovered {status_code}"
        assert post_mock.call_count == 2
        assert svc._health["key_1"].disabled is False


def test_default_model_and_no_retired_gemini_2_5_flash_in_active_code():
    # Default config without env override must point to gemini-3.5-flash-lite
    default_settings = Settings(_env_file=None)
    assert default_settings.gemini_model == "gemini-3.5-flash-lite"

    repo_root = Path(__file__).resolve().parents[3]
    retired = "gemini-2.5-flash"
    hits = []

    scan_paths = [
        repo_root / "backend" / "app",
        repo_root / "frontend" / "src",
        repo_root / "backend" / ".env.example",
        repo_root / ".env.example",
    ]
    for path in scan_paths:
        if path.is_file():
            content = path.read_text(encoding="utf-8", errors="ignore")
            if retired in content:
                hits.append(str(path.relative_to(repo_root)))
        elif path.is_dir():
            for child in path.rglob("*"):
                if not child.is_file() or child.suffix not in {".py", ".ts", ".tsx", ".env", ".example"}:
                    continue
                if "tests" in child.parts:
                    continue
                content = child.read_text(encoding="utf-8", errors="ignore")
                if retired in content:
                    hits.append(str(child.relative_to(repo_root)))

    assert hits == [], f"Retired {retired} reference found in active code: {hits}"
