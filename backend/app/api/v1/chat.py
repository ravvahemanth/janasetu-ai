from datetime import datetime, timezone
from typing import Optional
import uuid

from fastapi import APIRouter, Header, HTTPException, status

from app.core.security import log_privacy_safe_event, require_owned_document, require_session_id
from app.schemas.chat import (
    AskQuestionRequest,
    AskQuestionResponse,
    ChatMessage,
    EvidenceCitation,
)
from app.services.ai_service import AIConfigurationError, AIServiceError, gemini_service
from app.services.store import store
from app.services.translation_service import get_language_label

router = APIRouter(prefix="/chat", tags=["RAG Q&A"])


def _has_indic_script(text: str) -> bool:
    return any(
        ("\u0900" <= ch <= "\u097F")
        or ("\u0A80" <= ch <= "\u0AFF")
        or ("\u0C00" <= ch <= "\u0C7F")
        for ch in (text or "")
    )


def _is_primarily_latin(text: str) -> bool:
    sample = (text or "")[:1500]
    latin = sum(1 for ch in sample if ("a" <= ch.lower() <= "z"))
    indic = sum(
        1
        for ch in sample
        if ("\u0900" <= ch <= "\u097F")
        or ("\u0A80" <= ch <= "\u0AFF")
        or ("\u0C00" <= ch <= "\u0C7F")
    )
    return latin > indic * 2


async def _build_retrieval_query(question: str, doc_full_text: str) -> tuple[str, bool]:
    """
    Create an English retrieval query when a Telugu/Hindi question targets an English PDF.
    Preserves the original user question for conversation history and final answer generation.
    Falls back safely to the original question on any translation error.
    """
    if not (_has_indic_script(question) and _is_primarily_latin(doc_full_text)):
        return question, False
    if not gemini_service.is_configured():
        return question, False
    try:
        translated = await gemini_service.generate_text(
            prompt=(
                "Translate the following user question into concise English search keywords/question "
                "for retrieving paragraphs from an English government document. "
                "Return ONLY the English query, with no quotes or explanation.\n\n"
                f"QUESTION: {question}"
            ),
            system_instruction="Return only a short English search query.",
        )
        cleaned = (translated or "").strip().strip('"').strip("'")
        if cleaned:
            return cleaned, True
    except Exception:
        pass
    return question, False


@router.post("/ask", response_model=AskQuestionResponse)
async def ask_document_question(
    payload: AskQuestionRequest,
    x_session_id: Optional[str] = Header(default=None),
):
    session_id = require_session_id(x_session_id)
    doc = require_owned_document(payload.doc_id, session_id)
    conv = store.get_or_create_conversation(doc.doc_id, session_id, payload.conversation_id)

    # Save user message
    user_msg = ChatMessage(
        id=str(uuid.uuid4()),
        role="user",
        content=payload.question.strip(),
        language=payload.language,
        timestamp=datetime.now(timezone.utc),
        is_voice=payload.is_voice,
    )
    conv.messages.append(user_msg)

    # Cross-lingual retrieval: translate Telugu/Hindi query to English when searching an English PDF
    retrieval_query, cross_lingual = await _build_retrieval_query(
        payload.question, doc.full_text
    )

    # Retrieve relevant chunks (hybrid dense+BM25 or BM25/TF-IDF)
    q_emb = None
    if doc.index._has_embeddings and gemini_service.is_configured():
        emb_res = await gemini_service.embed_texts([retrieval_query])
        if emb_res:
            q_emb = emb_res[0]

    hits = doc.index.search(retrieval_query, top_k=5, query_embedding=q_emb)
    # If lexical search returned only zero-score fallback (e.g. translation unavailable),
    # include the document's opening chunks (up to 5) so Gemini isn't starved of evidence.
    if hits and max(h.score for h in hits) <= 0.0 and len(doc.index.chunks) > 1:
        from app.schemas.document import DocumentSearchResult

        hits = [
            DocumentSearchResult(
                chunk_id=ch.chunk_id,
                page_number=ch.page_number,
                paragraph_index=ch.paragraph_index,
                text=ch.text,
                score=0.0,
                retrieval_method="bm25_tfidf_fallback",
            )
            for ch in doc.index.chunks[:5]
        ]
    retrieval_method = hits[0].retrieval_method if hits else "bm25_tfidf"
    log_privacy_safe_event(
        "rag_retrieval",
        doc_id=doc.doc_id,
        cross_lingual=cross_lingual,
        hit_count=len(hits),
        top_pages=[h.page_number for h in hits],
        method=retrieval_method,
    )

    citations = [
        EvidenceCitation(
            page_number=h.page_number,
            paragraph_index=h.paragraph_index,
            excerpt=h.text[:450],
            score=h.score,
        )
        for h in hits
    ]

    context_blocks = "\n\n".join(
        f"[Page {h.page_number}, Paragraph {h.paragraph_index + 1}]\n{h.text}"
        for h in hits
    )
    # Also include recent conversation turns for context-aware follow-ups
    history_slice = conv.messages[-7:-1]
    history_text = "\n".join(
        f"{'User' if m.role == 'user' else 'Assistant'}: {m.content}"
        for m in history_slice
    )
    lang_label = get_language_label(payload.language, payload.dialect)

    prompt = f"""
You are Janasetu AI, a truthful, voice-first document assistant helping a citizen understand an official document.
Answer the user's question in simple, respectful, everyday {lang_label}.

STRICT ANTI-HALLUCINATION RULES:
1. Answer ONLY using facts explicitly present in the RETRIEVED EVIDENCE below.
2. If the answer is NOT in the evidence, set "found_in_document": false and clearly say in {lang_label} that this document does not mention that information.
3. Cite exact page numbers (e.g., "Page 2") in your answer when stating facts, dates, amounts, or penalties.
4. Keep "spoken_answer" short, clear, and natural for Text-to-Speech (2-4 short sentences, no markdown bullets or symbols).
5. Suggest 2 helpful follow-up questions grounded in this document.

PREVIOUS CONVERSATION:
{history_text or "(None)"}

RETRIEVED EVIDENCE FROM "{doc.filename}":
{context_blocks or "(No matching paragraphs found)"}

USER QUESTION:
{payload.question}

Return STRICT JSON:
{{
  "answer": "clear detailed answer with page references",
  "spoken_answer": "2-4 short natural sentences ready to speak aloud",
  "found_in_document": true,
  "confidence_note": "optional brief caveat if partial/ambiguous, or null",
  "follow_up_suggestions": ["question 1", "question 2"]
}}
"""

    try:
        data = await gemini_service.generate_json(
            prompt=prompt,
            system_instruction="Return strict JSON only. Never hallucinate facts missing from the evidence.",
        )
    except AIConfigurationError as exc:
        # Remove unanswered user message? Better to keep conversation clean or surface error clearly.
        conv.messages.pop()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except AIServiceError as exc:
        conv.messages.pop()
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    found = bool(data.get("found_in_document", True))
    answer = str(data.get("answer", "")).strip()
    spoken = str(data.get("spoken_answer", answer)).strip()
    follow_ups = [str(x) for x in data.get("follow_up_suggestions", [])][:3]

    assistant_msg = ChatMessage(
        id=str(uuid.uuid4()),
        role="assistant",
        content=answer,
        language=payload.language,
        timestamp=datetime.now(timezone.utc),
        citations=citations if found else citations[:2],
        found_in_document=found,
        is_voice=payload.is_voice,
    )
    conv.messages.append(assistant_msg)
    log_privacy_safe_event("rag_question_answered", doc_id=doc.doc_id, found=found, voice=payload.is_voice)

    return AskQuestionResponse(
        conversation_id=conv.conversation_id,
        answer=answer,
        spoken_answer=spoken,
        language=payload.language,
        found_in_document=found,
        citations=assistant_msg.citations,
        follow_up_suggestions=follow_ups,
        retrieval_method=retrieval_method,
        confidence_note=data.get("confidence_note"),
        message=assistant_msg,
    )


@router.get("/conversations")
async def list_conversations(
    doc_id: Optional[str] = None,
    x_session_id: Optional[str] = Header(default=None),
):
    session_id = require_session_id(x_session_id)
    if doc_id:
        require_owned_document(doc_id, session_id)
    return {"conversations": store.list_conversations(doc_id=doc_id, session_id=session_id)}
