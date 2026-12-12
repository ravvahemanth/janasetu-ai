from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from threading import RLock
from typing import Dict, List, Optional
import uuid

from app.core.config import get_settings
from app.schemas.analysis import FullDocumentAnalysis
from app.schemas.chat import ChatMessage
from app.schemas.document import DocumentDetail, DocumentPage, DocumentSummaryItem
from app.services.retrieval_service import RetrievalIndex


@dataclass
class StoredDocument:
    doc_id: str
    session_id: str
    filename: str
    file_type: str
    mime_type: str
    raw_bytes: bytes
    pages: List[DocumentPage]
    document_type: str
    detected_language: str
    extraction_warnings: List[str]
    created_at: datetime
    consent_given: bool
    is_sample: bool = False
    index: RetrievalIndex = field(init=False)
    analyses: Dict[str, FullDocumentAnalysis] = field(default_factory=dict)  # key: "{lang}:{dialect or ''}"

    def __post_init__(self) -> None:
        self.index = RetrievalIndex(self.pages)

    @property
    def full_text(self) -> str:
        return "\n\n".join(
            f"[Page {p.page_number}]\n{p.text}" for p in self.pages if p.text.strip()
        )

    @property
    def char_count(self) -> int:
        return sum(p.char_count for p in self.pages)

    def to_summary(self) -> DocumentSummaryItem:
        return DocumentSummaryItem(
            doc_id=self.doc_id,
            session_id=self.session_id,
            filename=self.filename,
            file_type=self.file_type,
            mime_type=self.mime_type,
            page_count=len(self.pages),
            char_count=self.char_count,
            document_type=self.document_type,
            detected_language=self.detected_language,
            extraction_warnings=self.extraction_warnings,
            created_at=self.created_at,
            is_sample=self.is_sample,
            consent_given=self.consent_given,
            has_analysis=bool(self.analyses),
        )

    def to_detail(self) -> DocumentDetail:
        base = self.to_summary().model_dump()
        return DocumentDetail(
            **base,
            pages=self.pages,
            full_text=self.full_text,
            chunk_count=len(self.index.chunks),
        )


@dataclass
class StoredConversation:
    conversation_id: str
    doc_id: str
    session_id: str
    messages: List[ChatMessage] = field(default_factory=list)
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


class EphemeralStore:
    """
    Privacy-first in-memory store.
    - No uploaded documents are ever written permanently to disk.
    - Expired items are automatically pruned based on SESSION_TTL_MINUTES.
    - Users can explicitly wipe a document or their entire session.
    """

    def __init__(self) -> None:
        self._lock = RLock()
        self._docs: Dict[str, StoredDocument] = {}
        self._conversations: Dict[str, StoredConversation] = {}
        self._feedback: List[Dict[str, str]] = []

    def _prune_expired(self) -> None:
        ttl = timedelta(minutes=get_settings().session_ttl_minutes)
        now = datetime.now(timezone.utc)
        expired_ids = [
            doc_id for doc_id, doc in self._docs.items() if now - doc.created_at > ttl
        ]
        for doc_id in expired_ids:
            self._docs.pop(doc_id, None)
        expired_convs = [
            cid
            for cid, conv in self._conversations.items()
            if conv.doc_id in expired_ids or now - conv.updated_at > ttl
        ]
        for cid in expired_convs:
            self._conversations.pop(cid, None)

    def save_document(self, doc: StoredDocument) -> StoredDocument:
        with self._lock:
            self._prune_expired()
            self._docs[doc.doc_id] = doc
            return doc

    def get_document(self, doc_id: str) -> Optional[StoredDocument]:
        with self._lock:
            self._prune_expired()
            return self._docs.get(doc_id)

    def list_documents(self, session_id: Optional[str] = None) -> List[DocumentSummaryItem]:
        with self._lock:
            self._prune_expired()
            docs = list(self._docs.values())
            if session_id:
                docs = [d for d in docs if d.session_id == session_id or d.is_sample]
            docs.sort(key=lambda d: d.created_at, reverse=True)
            return [d.to_summary() for d in docs]

    def delete_document(self, doc_id: str) -> bool:
        with self._lock:
            removed = self._docs.pop(doc_id, None)
            to_remove = [
                cid for cid, c in self._conversations.items() if c.doc_id == doc_id
            ]
            for cid in to_remove:
                self._conversations.pop(cid, None)
            return removed is not None

    def clear_session(self, session_id: str) -> int:
        with self._lock:
            doc_ids = [
                did for did, d in self._docs.items() if d.session_id == session_id and not d.is_sample
            ]
            for did in doc_ids:
                self._docs.pop(did, None)
            conv_ids = [
                cid
                for cid, c in self._conversations.items()
                if c.session_id == session_id or c.doc_id in doc_ids
            ]
            for cid in conv_ids:
                self._conversations.pop(cid, None)
            return len(doc_ids)

    def get_or_create_conversation(
        self, doc_id: str, session_id: str, conversation_id: Optional[str] = None
    ) -> StoredConversation:
        with self._lock:
            self._prune_expired()
            if conversation_id and conversation_id in self._conversations:
                conv = self._conversations[conversation_id]
                # Never allow reusing another session's or another document's conversation
                if conv.session_id == session_id and conv.doc_id == doc_id:
                    conv.updated_at = datetime.now(timezone.utc)
                    return conv
            cid = str(uuid.uuid4())
            conv = StoredConversation(
                conversation_id=cid,
                doc_id=doc_id,
                session_id=session_id,
            )
            self._conversations[cid] = conv
            return conv

    def list_conversations(
        self, doc_id: Optional[str] = None, session_id: Optional[str] = None
    ) -> List[dict]:
        with self._lock:
            self._prune_expired()
            if not session_id:
                return []
            convs = [c for c in self._conversations.values() if c.session_id == session_id]
            if doc_id:
                convs = [c for c in convs if c.doc_id == doc_id]
            convs.sort(key=lambda c: c.updated_at, reverse=True)
            out = []
            for c in convs:
                doc = self._docs.get(c.doc_id)
                out.append(
                    {
                        "conversation_id": c.conversation_id,
                        "doc_id": c.doc_id,
                        "document_name": doc.filename if doc else "Deleted document",
                        "message_count": len(c.messages),
                        "last_message": c.messages[-1].content[:140] if c.messages else "",
                        "updated_at": c.updated_at.isoformat(),
                    }
                )
            return out

    def add_feedback(self, item: Dict[str, str]) -> None:
        with self._lock:
            self._feedback.append(item)

    def list_feedback(self) -> List[Dict[str, str]]:
        with self._lock:
            return list(self._feedback)


store = EphemeralStore()
