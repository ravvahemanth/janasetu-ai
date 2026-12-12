import math
import re
from collections import Counter
from dataclasses import dataclass
from typing import Dict, List, Optional

import numpy as np

from app.schemas.document import DocumentPage, DocumentSearchResult

TOKEN_PATTERN = re.compile(r"[a-zA-Z0-9\u0900-\u097F\u0A80-\u0AFF\u0C00-\u0C7F]+")

STOPWORDS = {
    "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
    "have", "has", "had", "not", "but", "what", "when", "where", "which", "who",
    "how", "why", "can", "will", "shall", "may", "your", "you", "our", "their",
    "about", "into", "over", "under", "been", "being", "also", "than", "then",
    "there", "here", "does", "did", "done", "any", "all", "its", "per",
}


def tokenize(text: str) -> List[str]:
    return [
        t.lower()
        for t in TOKEN_PATTERN.findall(text or "")
        if len(t) > 1 and t.lower() not in STOPWORDS
    ]


@dataclass
class DocumentChunk:
    chunk_id: str
    page_number: int
    paragraph_index: int
    text: str
    tokens: List[str]
    embedding: Optional[np.ndarray] = None


class RetrievalIndex:
    """
    Lightweight hybrid vector + BM25/TF-IDF retrieval index per document.
    - Uses Gemini dense embeddings (cosine similarity) when available.
    - Uses pure-Python BM25 + TF-IDF cosine similarity as zero-dependency
      offline fallback so retrieval works reliably on free-tier hosting.
    """

    def __init__(self, pages: List[DocumentPage]) -> None:
        self.chunks: List[DocumentChunk] = []
        self._build_chunks(pages)
        self._idf: Dict[str, float] = {}
        self._avgdl: float = 1.0
        self._has_embeddings: bool = False
        self._build_lexical_stats()

    def _build_chunks(self, pages: List[DocumentPage]) -> None:
        for page in pages:
            paragraphs = page.paragraphs or ([page.text] if page.text.strip() else [])
            for p_idx, para in enumerate(paragraphs):
                cleaned = para.strip()
                if not cleaned:
                    continue
                self.chunks.append(
                    DocumentChunk(
                        chunk_id=f"p{page.page_number}_para{p_idx}",
                        page_number=page.page_number,
                        paragraph_index=p_idx,
                        text=cleaned,
                        tokens=tokenize(cleaned),
                    )
                )

    def _build_lexical_stats(self) -> None:
        n = len(self.chunks)
        if n == 0:
            return
        df: Counter[str] = Counter()
        total_len = 0
        for ch in self.chunks:
            total_len += len(ch.tokens)
            for tok in set(ch.tokens):
                df[tok] += 1
        self._avgdl = max(total_len / n, 1.0)
        for tok, freq in df.items():
            self._idf[tok] = math.log((n - freq + 0.5) / (freq + 0.5) + 1.0)

    def set_embeddings(self, embeddings: List[List[float]]) -> None:
        if len(embeddings) != len(self.chunks):
            return
        for chunk, vec in zip(self.chunks, embeddings):
            arr = np.array(vec, dtype=np.float32)
            norm = np.linalg.norm(arr)
            if norm > 0:
                chunk.embedding = arr / norm
        self._has_embeddings = any(c.embedding is not None for c in self.chunks)

    def _bm25_scores(self, query_tokens: List[str], k1: float = 1.5, b: float = 0.75) -> List[float]:
        scores: List[float] = []
        for ch in self.chunks:
            if not ch.tokens:
                scores.append(0.0)
                continue
            tf = Counter(ch.tokens)
            dl = len(ch.tokens)
            score = 0.0
            for qt in query_tokens:
                if qt not in tf:
                    continue
                idf = self._idf.get(qt, 0.0)
                f = tf[qt]
                denom = f + k1 * (1.0 - b + b * dl / self._avgdl)
                score += idf * (f * (k1 + 1.0)) / denom
            scores.append(score)
        return scores

    def search(
        self,
        query: str,
        top_k: int = 5,
        query_embedding: Optional[List[float]] = None,
    ) -> List[DocumentSearchResult]:
        if not self.chunks:
            return []

        q_tokens = tokenize(query)
        bm25 = self._bm25_scores(q_tokens) if q_tokens else [0.0] * len(self.chunks)
        max_bm25 = max(bm25) if bm25 else 0.0
        norm_bm25 = [s / max_bm25 if max_bm25 > 0 else 0.0 for s in bm25]

        method = "bm25_tfidf"
        combined: List[float] = list(norm_bm25)

        if query_embedding is not None and self._has_embeddings:
            q_vec = np.array(query_embedding, dtype=np.float32)
            q_norm = np.linalg.norm(q_vec)
            if q_norm > 0:
                q_vec = q_vec / q_norm
                dense_scores = []
                for ch in self.chunks:
                    if ch.embedding is not None:
                        dense_scores.append(float(np.dot(q_vec, ch.embedding)))
                    else:
                        dense_scores.append(0.0)
                combined = [0.65 * d + 0.35 * l for d, l in zip(dense_scores, norm_bm25)]
                method = "hybrid_vector_bm25"

        # Simple substring boost for exact numbers, dates, or quoted terms
        q_lower = query.lower().strip()
        if q_lower:
            for i, ch in enumerate(self.chunks):
                if q_lower in ch.text.lower():
                    combined[i] += 0.25

        ranked = sorted(
            range(len(self.chunks)), key=lambda idx: combined[idx], reverse=True
        )[:top_k]

        results: List[DocumentSearchResult] = []
        for idx in ranked:
            score = round(float(combined[idx]), 4)
            if score <= 0.0 and len(results) > 0:
                continue
            ch = self.chunks[idx]
            results.append(
                DocumentSearchResult(
                    chunk_id=ch.chunk_id,
                    page_number=ch.page_number,
                    paragraph_index=ch.paragraph_index,
                    text=ch.text,
                    score=score,
                    retrieval_method=method,
                )
            )
        return results
