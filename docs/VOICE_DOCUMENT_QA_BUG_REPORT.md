# Janasetu AI — Voice Document Q&A Bug Report & Fix

**Date:** 2026-12-12  
**Project:** `E:\projects\janasetu AI`  
**Status:** **FIXED & VERIFIED LOCALLY** — **not committed, pushed, or deployed** (waiting for your review).

---

## 1. Exact Root Cause

When a user asked a **Telugu** or **Hindi** question about an **English PDF** in Voice Assistant or Ask AI:

1. Because `text-embedding-004` returns `404` on the configured key, retrieval falls back to pure lexical BM25 (`bm25_tfidf`).
2. Telugu/Devanagari tokens (`\u0C00-\u0C7F`, `\u0900-\u097F`) have **zero lexical overlap** with English PDF tokens, so every chunk scored `0.0`.
3. `RetrievalIndex.search()` (`backend/app/services/retrieval_service.py:161`) dropped every chunk after the first random chunk whenever `score <= 0.0`.
4. Gemini received only 1 irrelevant chunk (missing the real facts) and faithfully obeyed the anti-hallucination rule: *"The document does not contain this information."*

---

## 2. Files & Functions Changed

- [chat.py](file:///e:/projects/janasetu%20AI/backend/app/api/v1/chat.py)
  - Added `_has_indic_script(text)` and `_is_primarily_latin(text)`.
  - Added `_build_retrieval_query(question, doc_full_text)` which translates **only the short Telugu/Hindi user question** into concise English search keywords when querying an English PDF (preserving the original question for history and final answer generation, and falling back safely on error).
  - Added zero-score fallback returning up to `5` document chunks when BM25 scores are all `0.0` (e.g., if translation is unavailable).
  - Added privacy-safe retrieval event logging (`event=rag_retrieval`, `cross_lingual`, `hit_count`, `top_pages`, `method` — **zero** question or document text logged).
- [test_api.py](file:///e:/projects/janasetu%20AI/backend/app/tests/test_api.py)
  - Added `test_cross_lingual_query_detection_and_fallback()`.

---

## 3. Before vs. After Request Flow

- **Before:** Telugu/Hindi question → `doc.index.search(telugu_query)` → all chunks score `0.0` → returns 1 random chunk → Gemini says *"not mentioned in this document"*.
- **After:** Telugu/Hindi question → `_build_retrieval_query()` translates query to concise English keywords → `doc.index.search(english_query)` → retrieves exact relevant chunks with original `[Page X, Paragraph Y]` citations → Gemini receives **original Telugu/Hindi question + exact English evidence** → answers factually in Telugu/Hindi with accurate page citations.

---

## 4. Live Verification Results (Synthetic 2-Page `rural_housing.pdf`)

| Lang | Question | Status | `found` | Pages | Actual Answer Excerpt |
| --- | --- | --- | --- | --- | --- |
| `en` | What is the maximum financial assistance? | `200` | `True` | `[1]` | *"According to rural_housing.pdf on Page 1, the maximum financial assistance is Rs 1,50,000."* |
| `en` | Where should the application be submitted? | `200` | `True` | `[1, 2]` | *"According to Page 2, applications must be submitted through the designated local government office."* |
| `te` | ఈ పథకం కింద ఎంత ఆర్థిక సహాయం లభిస్తుంది? | `200` | `True` | `[1]` | *"ఈ గ్రామీణ గృహ నిర్మాణ సహాయ పథకం ... కింద గరిష్టంగా రూ. 1,50,000 ఆర్థిక సహాయం లభిస్తుంది (పేజీ 1)."* |
| `te` | దరఖాస్తు చివరి తేదీ ఏమిటి? | `200` | `True` | `[1]` | *"దరఖాస్తు చివరి తేదీ మార్చి 31, 2027 (పేజీ 1)."* |
| `hi` | इस योजना के तहत कितनी आर्थिक सहायता मिलेगी? | `200` | `True` | `[1]` | *"ग्रामीण आवास सहायता योजना के तहत अधिकतम 1,50,000 रुपये की आर्थिक सहायता मिलती है, जैसा कि पेज 1 पर दिया गया है।"* |
| `hi` | कौन सा दस्तावेज़ आवश्यक है? | `200` | `True` | `[1]` | *"दस्तावेज़ के पृष्ठ 1 पर दिए गए पैराग्राफ 4 के अनुसार, आवश्यक दस्तावेज़ आधार कार्ड है।"* |

---

## 5. Regression Test & Build Results

- **Backend `python -m pytest -v`:** **PASSED** (`17 passed, 5 warnings in 8.69s`)
- **Frontend `tsc && vite build`:** **PASSED** (`0` errors)
- **Live Render deployment:** Not yet updated — waiting for your approval to commit, push, and trigger Render redeploy.

---

## 6. Remaining Limitations

- Speech-to-text still relies on browser `SpeechRecognition` (Chrome/Edge); spoken Telugu/Hindi accuracy depends on the user's browser speech engine.
- Because cross-lingual query translation adds one short Gemini call (~0.8–1.0s), Telugu/Hindi questions take ~1s longer than same-language English questions.
- The live deployed backend (`https://janasetu-ai-backend.onrender.com`) will still exhibit the old bug until this commit is pushed and redeployed on Render.
