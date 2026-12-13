import io
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app
from app.services.retrieval_service import RetrievalIndex
from app.schemas.document import DocumentPage

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["service"] == "Janasetu AI"
    assert "gemini_configured" in data
    assert "ocr_available" in data


def test_languages_and_honest_voice_capabilities():
    res = client.get("/api/v1/languages")
    assert res.status_code == 200
    langs = {l["code"]: l for l in res.json()["languages"]}
    assert "en" in langs and "te" in langs and "hi" in langs
    # Ensure tribal languages honestly mark speech as unsupported
    assert langs["gon"]["tts_support"] == "unsupported"
    assert langs["gon"]["stt_support"] == "unsupported"
    assert langs["lmn"]["tts_support"] == "unsupported"
    assert langs["lmn"]["stt_support"] == "unsupported"


def test_glossary_and_feedback():
    res = client.get("/api/v1/languages/glossary")
    assert res.status_code == 200
    assert len(res.json()["glossary"]) >= 5

    fb = client.post(
        "/api/v1/languages/feedback",
        json={
            "language": "te",
            "original_term": "Renewal",
            "suggested_translation": "పునరుద్ధరణ",
            "context": "Scholarship yearly renewal",
        },
    )
    assert fb.status_code == 200
    assert fb.json()["status"] == "received"


def test_upload_requires_consent():
    res = client.post(
        "/api/v1/documents/upload",
        files={"file": ("test.pdf", b"%PDF-1.4\nfake", "application/pdf")},
        data={"consent": "false"},
    )
    assert res.status_code == 400
    assert "consent" in res.json()["detail"].lower()


def test_upload_rejects_invalid_extension_and_magic_bytes():
    res = client.post(
        "/api/v1/documents/upload",
        files={"file": ("evil.exe", b"MZ\x90\x00", "application/octet-stream")},
        data={"consent": "true"},
    )
    assert res.status_code == 400

    bad_pdf = client.post(
        "/api/v1/documents/upload",
        files={"file": ("fake.pdf", b"not a real pdf", "application/pdf")},
        data={"consent": "true"},
    )
    assert bad_pdf.status_code == 400
    assert "pdf" in bad_pdf.json()["detail"].lower()


def test_load_sample_extract_search_preview_and_delete():
    res = client.post(
        "/api/v1/documents/load-sample?variant=v1",
        headers={"X-Session-Id": "test-session"},
    )
    assert res.status_code == 200
    doc_id = res.json()["document"]["doc_id"]
    assert res.json()["document"]["page_count"] == 3
    assert "Scholarship" in res.json()["document"]["document_type"]

    # Fetch detail
    headers = {"X-Session-Id": "test-session"}
    detail = client.get(f"/api/v1/documents/{doc_id}", headers=headers)
    assert detail.status_code == 200
    assert detail.json()["char_count"] > 500
    assert len(detail.json()["pages"]) == 3

    # Search inside document
    hits = client.post(
        f"/api/v1/documents/{doc_id}/search",
        json={"query": "income limit 2,00,000", "top_k": 3},
        headers=headers,
    )
    assert hits.status_code == 200
    assert len(hits.json()) >= 1
    assert hits.json()[0]["page_number"] == 1

    # Preview image rendering
    preview = client.get(f"/api/v1/documents/{doc_id}/preview?page=1", headers=headers)
    assert preview.status_code == 200
    assert preview.json()["data_url"].startswith("data:image/png;base64,")

    # Missing Gemini key should return 503 with honest configuration error (never fake AI)
    if not get_settings().gemini_configured:
        analyze = client.post(
            f"/api/v1/analysis/{doc_id}/analyze",
            json={"language": "en", "simple_mode": True},
        )
        assert analyze.status_code == 503
        assert "GEMINI_API_KEY" in analyze.json()["detail"]

        ask = client.post(
            "/api/v1/chat/ask",
            json={"doc_id": doc_id, "question": "What is the last date?", "language": "en"},
        )
        assert ask.status_code == 503
        assert "GEMINI_API_KEY" in ask.json()["detail"]

    # Delete document (privacy)
    deleted = client.delete(f"/api/v1/documents/{doc_id}", headers=headers)
    assert deleted.status_code == 200
    assert client.get(f"/api/v1/documents/{doc_id}", headers=headers).status_code == 404


def test_retrieval_index_multipage_ranking():
    pages = [
        DocumentPage(
            page_number=1,
            text="Eligibility requires family income below Rs. 2,00,000.",
            paragraphs=["Eligibility requires family income below Rs. 2,00,000."],
            char_count=56,
        ),
        DocumentPage(
            page_number=2,
            text="The last date to submit the application is 15 March 2026.",
            paragraphs=["The last date to submit the application is 15 March 2026."],
            char_count=57,
        ),
    ]
    index = RetrievalIndex(pages)
    results = index.search("last date application", top_k=2)
    assert results
    assert results[0].page_number == 2


def test_sarvam_voice_speakers_and_validation():
    res = client.get("/api/v1/voice/speakers?language=te")
    assert res.status_code == 200
    ids = {s["id"] for s in res.json()["speakers"]}
    assert "pooja_te_conversation" in ids
    assert "kavitha_te_narration" in ids
    assert "tarun_te_narration" in ids

    # Tribal language honestly rejected by Sarvam neural TTS
    bad_lang = client.post(
        "/api/v1/voice/synthesize",
        json={"text": "Hello", "language": "gon"},
    )
    assert bad_lang.status_code == 400

    # Unverified speaker rejected
    bad_spk = client.post(
        "/api/v1/voice/synthesize",
        json={"text": "Hello", "language": "te", "speaker": "fake_speaker_999"},
    )
    assert bad_spk.status_code == 400


def test_telugu_unicode_guard():
    from app.services.sarvam_tts_service import has_telugu_unicode, normalize_language_code
    assert has_telugu_unicode("నమస్కారం! జనసేతు AI కి స్వాగతం.") is True
    assert has_telugu_unicode("Hello welcome to Janasetu AI.") is False
    assert normalize_language_code("te") == "te-IN"
    assert normalize_language_code("hi") == "hi-IN"
    assert normalize_language_code("en") == "en-IN"


def test_gemini_json_parser_handles_malformed_and_trailing_commas():
    import pytest
    from app.services.ai_service import AIServiceError, GeminiService

    # Trailing comma inside JSON should repair cleanly
    repaired = GeminiService._parse_json_strict('```json\n{"title": "Test", "items": [1, 2,],}\n```')
    assert repaired == {"title": "Test", "items": [1, 2]}

    # Truly malformed JSON must raise AIServiceError (mapped to 502), NEVER raw JSONDecodeError (500)
    with pytest.raises(AIServiceError):
        GeminiService._parse_json_strict('{"title": "broken", line_without_quotes: 123}')


def test_upload_multiple_scanned_pages():
    from PIL import Image

    buf1 = io.BytesIO()
    Image.new("RGB", (400, 300), color="white").save(buf1, format="JPEG")
    img1 = buf1.getvalue()

    buf2 = io.BytesIO()
    Image.new("RGB", (400, 300), color="white").save(buf2, format="PNG")
    img2 = buf2.getvalue()

    # Reject without consent
    no_consent = client.post(
        "/api/v1/documents/upload-pages",
        files=[("files", ("page1.jpg", img1, "image/jpeg"))],
        data={"consent": "false"},
    )
    assert no_consent.status_code == 400

    # Upload 2 ordered scanned pages -> bundled into 2-page PDF
    res = client.post(
        "/api/v1/documents/upload-pages",
        files=[
            ("files", ("page1.jpg", img1, "image/jpeg")),
            ("files", ("page2.png", img2, "image/png")),
        ],
        data={"consent": "true", "title": "Notice_Scan"},
        headers={"X-Session-Id": "scan-test"},
    )
    assert res.status_code == 201
    doc = res.json()["document"]
    assert doc["page_count"] == 2
    assert doc["file_type"] == "pdf"
    assert doc["filename"] == "Notice_Scan_2p.pdf"

    # Original page preview works on page 2
    scan_headers = {"X-Session-Id": "scan-test"}
    prev = client.get(f"/api/v1/documents/{doc['doc_id']}/preview?page=2", headers=scan_headers)
    assert prev.status_code == 200
    assert prev.json()["data_url"].startswith("data:image/png;base64,")

    # Cleanup
    client.delete(f"/api/v1/documents/{doc['doc_id']}", headers=scan_headers)


def test_ocr_status_endpoint_real_detection():
    res = client.get("/api/v1/documents/ocr-status")
    assert res.status_code == 200
    data = res.json()
    assert data["ocr_available"] is True
    assert "tesseract" in (data["tesseract_version"] or "").lower()
    assert "eng" in data["supported_languages"]
    assert data["configured_languages"] == "eng+tel+hin"
    # Honest reporting: tel/hin are flagged if missing
    for code in ("eng", "tel", "hin"):
        assert code in data["language_packs"]


def _make_text_image_bytes(text_lines: list[str], fmt: str = "PNG") -> bytes:
    from PIL import Image, ImageDraw, ImageFont

    img = Image.new("RGB", (1400, 420), color="white")
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("arial.ttf", 34)
    except Exception:
        font = ImageFont.load_default()
    y = 40
    for line in text_lines:
        draw.text((45, y), line, fill="black", font=font)
        y += 65
    buf = io.BytesIO()
    img.save(buf, format=fmt)
    return buf.getvalue()


def test_real_ocr_scanned_pdf_mixed_pdf_and_images():
    import fitz

    # 1. Real JPG upload OCR
    jpg_bytes = _make_text_image_bytes(
        ["GOVERNMENT SCHOLARSHIP NOTICE 2026", "Last Date to Apply: 31 March 2026", "Maximum Income Limit: Rs 200000"],
        fmt="JPEG",
    )
    r_jpg = client.post(
        "/api/v1/documents/upload",
        files={"file": ("notice_scan.jpg", jpg_bytes, "image/jpeg")},
        data={"consent": "true"},
        headers={"X-Session-Id": "ocr-test"},
    )
    assert r_jpg.status_code == 201
    ocr_headers = {"X-Session-Id": "ocr-test"}
    jpg_id = r_jpg.json()["document"]["doc_id"]
    jpg_detail = client.get(f"/api/v1/documents/{jpg_id}", headers=ocr_headers).json()
    assert jpg_detail["pages"][0]["extraction_method"] == "ocr"
    assert "scholarship" in jpg_detail["full_text"].lower()
    client.delete(f"/api/v1/documents/{jpg_id}", headers=ocr_headers)

    # 2. Real PNG upload OCR
    png_bytes = _make_text_image_bytes(
        ["TRIBAL WELFARE HOSTEL FORM", "Submit certificate before 15 April 2026"],
        fmt="PNG",
    )
    r_png = client.post(
        "/api/v1/documents/upload",
        files={"file": ("hostel_scan.png", png_bytes, "image/png")},
        data={"consent": "true"},
        headers=ocr_headers,
    )
    assert r_png.status_code == 201
    png_id = r_png.json()["document"]["doc_id"]
    png_detail = client.get(f"/api/v1/documents/{png_id}", headers=ocr_headers).json()
    assert png_detail["pages"][0]["extraction_method"] == "ocr"
    assert "hostel" in png_detail["full_text"].lower()
    client.delete(f"/api/v1/documents/{png_id}", headers=ocr_headers)

    # 3. Real MIXED PDF: Page 1 native text, Page 2 scanned image-only
    mixed = fitz.open()
    p1 = mixed.new_page(width=595, height=842)
    p1.insert_text((45, 70), "Page One Native Text Notice. Annual stipend is Rs 12000 for eligible students.", fontsize=13)
    p2 = mixed.new_page(width=700, height=300)
    p2.insert_image(fitz.Rect(20, 20, 680, 240), stream=png_bytes)
    mixed_bytes = mixed.tobytes()
    mixed.close()

    r_mix = client.post(
        "/api/v1/documents/upload",
        files={"file": ("mixed_notice.pdf", mixed_bytes, "application/pdf")},
        data={"consent": "true"},
        headers={"X-Session-Id": "ocr-test"},
    )
    assert r_mix.status_code == 201
    mix_id = r_mix.json()["document"]["doc_id"]
    ocr_headers = {"X-Session-Id": "ocr-test"}
    mix_detail = client.get(f"/api/v1/documents/{mix_id}", headers=ocr_headers).json()
    assert mix_detail["pages"][0]["extraction_method"] == "pdf_text"
    assert mix_detail["pages"][1]["extraction_method"] == "ocr"
    assert mix_detail["pages"][1]["page_number"] == 2
    assert "hostel" in mix_detail["pages"][1]["text"].lower()

    # Verify RAG retrieval returns ORIGINAL PDF page number 2
    hits = client.post(
        f"/api/v1/documents/{mix_id}/search",
        json={"query": "hostel certificate 15 April", "top_k": 3},
        headers=ocr_headers,
    ).json()
    assert hits and hits[0]["page_number"] == 2
    client.delete(f"/api/v1/documents/{mix_id}", headers=ocr_headers)


def test_corrupt_pdf_returns_clean_400():
    corrupt = b"%PDF-1.4\nthis is corrupted garbage bytes"
    res = client.post(
        "/api/v1/documents/upload",
        files={"file": ("corrupt.pdf", corrupt, "application/pdf")},
        data={"consent": "true"},
    )
    assert res.status_code == 400


def test_document_session_ownership_enforced():
    session_a = {"X-Session-Id": "sec-session-a"}
    session_b = {"X-Session-Id": "sec-session-b"}

    # A. Session A loads its document
    res_a = client.post("/api/v1/documents/load-sample?variant=v1", headers=session_a)
    assert res_a.status_code == 200
    doc_a_id = res_a.json()["document"]["doc_id"]

    # Session B loads a separate document (for cross-session compare test)
    res_b = client.post("/api/v1/documents/load-sample?variant=v2", headers=session_b)
    assert res_b.status_code == 200
    doc_b_id = res_b.json()["document"]["doc_id"]

    # B. Session A accesses its own document -> SUCCESS
    assert client.get(f"/api/v1/documents/{doc_a_id}", headers=session_a).status_code == 200
    assert client.get(f"/api/v1/documents/{doc_a_id}/preview?page=1", headers=session_a).status_code == 200
    assert (
        client.post(
            f"/api/v1/documents/{doc_a_id}/search",
            json={"query": "income", "top_k": 2},
            headers=session_a,
        ).status_code
        == 200
    )

    # C-G. Session B cannot read, preview, search, compare, or delete Session A's document -> 404
    assert client.get(f"/api/v1/documents/{doc_a_id}", headers=session_b).status_code == 404
    assert client.get(f"/api/v1/documents/{doc_a_id}/preview?page=1", headers=session_b).status_code == 404
    assert (
        client.post(
            f"/api/v1/documents/{doc_a_id}/search",
            json={"query": "income", "top_k": 2},
            headers=session_b,
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/api/v1/documents/compare",
            json={"doc_id_a": doc_a_id, "doc_id_b": doc_b_id, "language": "en"},
            headers=session_b,
        ).status_code
        == 404
    )
    assert client.delete(f"/api/v1/documents/{doc_a_id}", headers=session_b).status_code == 404

    # I. Missing X-Session-Id cannot bypass ownership -> 404
    assert client.get(f"/api/v1/documents/{doc_a_id}").status_code == 404
    assert client.get(f"/api/v1/documents/{doc_a_id}/preview?page=1").status_code == 404
    assert (
        client.post(
            f"/api/v1/documents/{doc_a_id}/search",
            json={"query": "income", "top_k": 2},
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/api/v1/documents/compare",
            json={"doc_id_a": doc_a_id, "doc_id_b": doc_b_id, "language": "en"},
        ).status_code
        == 404
    )
    assert client.delete(f"/api/v1/documents/{doc_a_id}").status_code == 404

    # J. Session A comparing its doc with Session B's doc -> 404
    assert (
        client.post(
            "/api/v1/documents/compare",
            json={"doc_id_a": doc_a_id, "doc_id_b": doc_b_id, "language": "en"},
            headers=session_a,
        ).status_code
        == 404
    )

    # H. Session A & Session B delete their own documents -> SUCCESS
    assert client.delete(f"/api/v1/documents/{doc_a_id}", headers=session_a).status_code == 200
    assert client.delete(f"/api/v1/documents/{doc_b_id}", headers=session_b).status_code == 200
    assert client.get(f"/api/v1/documents/{doc_a_id}", headers=session_a).status_code == 404


def test_analysis_chat_voice_session_isolation():
    from app.services.sarvam_tts_service import sarvam_tts_service
    from app.services.store import store

    session_a = {"X-Session-Id": "acv-session-a"}
    session_b = {"X-Session-Id": "acv-session-b"}

    # Upload/load a document owned by Session A
    res_a = client.post("/api/v1/documents/load-sample?variant=v1", headers=session_a)
    assert res_a.status_code == 200
    doc_a_id = res_a.json()["document"]["doc_id"]

    # Create a conversation owned by Session A directly via real store
    conv_a = store.get_or_create_conversation(doc_a_id, "acv-session-a")
    assert conv_a.session_id == "acv-session-a"

    # A. ANALYSIS — cross-session & missing header MUST return 404
    for hdrs in (session_b, {}):
        assert (
            client.post(
                f"/api/v1/analysis/{doc_a_id}/analyze",
                json={"language": "en", "simple_mode": True},
                headers=hdrs,
            ).status_code
            == 404
        )
        assert (
            client.get(f"/api/v1/analysis/{doc_a_id}/calendar", headers=hdrs).status_code == 404
        )
        assert (
            client.post(
                f"/api/v1/analysis/{doc_a_id}/eligibility-check",
                json={"language": "en", "user_answers": {}},
                headers=hdrs,
            ).status_code
            == 404
        )
        assert (
            client.get(f"/api/v1/analysis/{doc_a_id}/report", headers=hdrs).status_code == 404
        )

    # Same-session calendar works (returns 200 with empty events before analysis)
    assert client.get(f"/api/v1/analysis/{doc_a_id}/calendar", headers=session_a).status_code == 200

    # B. CHAT — cross-session & missing header MUST return 404; conversations isolated
    for hdrs in (session_b, {}):
        assert (
            client.post(
                "/api/v1/chat/ask",
                json={
                    "doc_id": doc_a_id,
                    "question": "What is the income limit?",
                    "language": "en",
                    "conversation_id": conv_a.conversation_id,
                },
                headers=hdrs,
            ).status_code
            == 404
        )
        assert (
            client.get(
                f"/api/v1/chat/conversations?doc_id={doc_a_id}", headers=hdrs
            ).status_code
            == 404
        )

    # Session B listing all conversations must NOT see Session A's conversation
    b_convs = client.get("/api/v1/chat/conversations", headers=session_b)
    assert b_convs.status_code == 200
    assert all(c["conversation_id"] != conv_a.conversation_id for c in b_convs.json()["conversations"])

    # Session A sees its own conversation
    a_convs = client.get("/api/v1/chat/conversations", headers=session_a)
    assert a_convs.status_code == 200
    assert any(c["conversation_id"] == conv_a.conversation_id for c in a_convs.json()["conversations"])

    # Session B trying to reuse Session A's conversation_id via store gets a NEW conversation
    reused = store.get_or_create_conversation(doc_a_id, "acv-session-b", conv_a.conversation_id)
    assert reused.conversation_id != conv_a.conversation_id
    assert reused.session_id == "acv-session-b"

    # C. VOICE — narration enforces ownership; cache keys are session-scoped
    assert client.get(f"/api/v1/voice/{doc_a_id}/narration", headers=session_b).status_code == 404
    assert client.get(f"/api/v1/voice/{doc_a_id}/narration").status_code == 404
    # Session A passes ownership check (returns 400 "Analyze first" instead of 404)
    assert client.get(f"/api/v1/voice/{doc_a_id}/narration", headers=session_a).status_code == 400

    key_a = sarvam_tts_service._cache_key("hello", "en-IN", "simran_en_conversation", 1.0, "mp3", session_id="acv-session-a")
    key_b = sarvam_tts_service._cache_key("hello", "en-IN", "simran_en_conversation", 1.0, "mp3", session_id="acv-session-b")
    assert key_a != key_b

    # Cleanup
    assert client.delete(f"/api/v1/documents/{doc_a_id}", headers=session_a).status_code == 200


def test_cross_lingual_query_detection_and_fallback():
    from app.api.v1.chat import _has_indic_script, _is_primarily_latin

    en_doc = (
        "Rural Housing Assistance Scheme. Maximum assistance: Rs 1,50,000. "
        "Eligibility: low-income household. Required document: Aadhaar card. "
        "Application deadline: 31 March 2027."
    )
    assert _is_primarily_latin(en_doc) is True
    assert _has_indic_script("What is the maximum financial assistance?") is False
    assert _has_indic_script("ఈ పథకం కింద ఎంత ఆర్థిక సహాయం లభిస్తుంది?") is True
    assert _has_indic_script("इस योजना के तहत कितनी आर्थिक सहायता मिलेगी?") is True
    assert _has_indic_script("આ યોજના હેઠળ કેટલી આર્થિક સહાય મળશે?") is True


def test_gujarati_and_bhili_language_registry_and_detection():
    from app.services.pdf_service import detect_script_language
    from app.services.retrieval_service import tokenize

    res = client.get("/api/v1/languages")
    assert res.status_code == 200
    langs = {l["code"]: l for l in res.json()["languages"]}
    # Existing languages preserved
    for code in ("en", "te", "hi", "gon", "lmn"):
        assert code in langs
    # New languages added honestly
    assert langs["gu"]["text_support"] == "full"
    assert langs["gu"]["ai_explanation_support"] == "full"
    assert langs["gu"]["tts_support"] == "sarvam_neural"
    assert langs["bhb"]["text_support"] == "experimental_glossary"
    assert langs["bhb"]["tts_support"] == "unsupported"
    assert langs["bhb"]["stt_support"] == "unsupported"

    # Verified Sarvam Gujarati speakers exposed
    caps = client.get("/api/v1/voice/capabilities").json()
    assert len(caps["speakers"]["gu-IN"]) >= 3
    assert "pooja_gu_conversational" in [sp["id"] for sp in caps["speakers"]["gu-IN"]]
    assert "bhavik_gu_conversation" in [sp["id"] for sp in caps["speakers"]["gu-IN"]]

    # Script detection & tokenizer support Gujarati Unicode
    gu_sample = "આ યોજના હેઠળ વાર્ષિક આવક મર્યાદા રૂપિયા બે લાખ છે."
    assert detect_script_language(gu_sample) == "Gujarati"
    assert len(tokenize(gu_sample)) >= 4


def test_ocr_service_reports_guj_and_selects_targeted_packs():
    from app.services.ocr_service import ocr_service

    status = ocr_service.get_status_dict()
    for code in ("eng", "tel", "hin", "guj"):
        assert code in status["language_packs"]

    usable_en, _ = ocr_service.select_ocr_languages("en")
    assert "eng" in usable_en
    usable_te, _ = ocr_service.select_ocr_languages("te")
    assert "tel" in usable_te
    usable_hi, _ = ocr_service.select_ocr_languages("hi")
    assert "hin" in usable_hi
    usable_gu, missing_gu = ocr_service.select_ocr_languages("gu")
    assert usable_gu  # Falls back cleanly to eng if guj is missing locally
    if not status["language_packs"]["guj"]:
        assert "guj" in missing_gu
