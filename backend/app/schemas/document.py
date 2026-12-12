from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class DocumentPage(BaseModel):
    page_number: int
    text: str
    paragraphs: List[str] = Field(default_factory=list)
    extraction_method: str = "pdf_text"  # pdf_text | ocr | none
    ocr_confidence: Optional[float] = None
    ocr_language: Optional[str] = None
    status: str = "completed"  # completed | needs_review | failed
    char_count: int = 0


class DocumentSummaryItem(BaseModel):
    doc_id: str
    session_id: str
    filename: str
    file_type: str  # pdf | image
    mime_type: str
    page_count: int
    char_count: int
    document_type: str = "Unclassified"
    detected_language: str = "Unknown"
    extraction_warnings: List[str] = Field(default_factory=list)
    created_at: datetime
    is_sample: bool = False
    consent_given: bool = False
    has_analysis: bool = False


class DocumentDetail(DocumentSummaryItem):
    pages: List[DocumentPage] = Field(default_factory=list)
    full_text: str = ""
    chunk_count: int = 0


class DocumentUploadResponse(BaseModel):
    document: DocumentSummaryItem
    message: str


class DocumentSearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=300)
    top_k: int = Field(default=5, ge=1, le=20)


class DocumentSearchResult(BaseModel):
    chunk_id: str
    page_number: int
    paragraph_index: int
    text: str
    score: float
    retrieval_method: str


class DocumentCompareRequest(BaseModel):
    doc_id_a: str
    doc_id_b: str
    language: str = "en"


class DocumentDiffItem(BaseModel):
    category: str  # date | amount | condition | section | other
    field: str
    value_in_a: str
    value_in_b: str
    impact: str


class DocumentCompareResponse(BaseModel):
    doc_a_name: str
    doc_b_name: str
    language: str
    summary: str
    key_differences: List[DocumentDiffItem] = Field(default_factory=list)
    unchanged_highlights: List[str] = Field(default_factory=list)
    date_changes: List[str] = Field(default_factory=list)
    amount_changes: List[str] = Field(default_factory=list)
    ai_powered: bool = True
    disclaimer: str
