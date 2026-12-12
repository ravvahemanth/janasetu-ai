from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class EvidenceCitation(BaseModel):
    page_number: int
    paragraph_index: int
    excerpt: str
    score: float


class ChatMessage(BaseModel):
    id: str
    role: str  # user | assistant
    content: str
    language: str = "en"
    timestamp: datetime
    citations: List[EvidenceCitation] = Field(default_factory=list)
    found_in_document: bool = True
    is_voice: bool = False


class AskQuestionRequest(BaseModel):
    doc_id: str
    question: str = Field(..., min_length=1, max_length=1000)
    language: str = "en"
    dialect: Optional[str] = None
    is_voice: bool = False
    conversation_id: Optional[str] = None


class AskQuestionResponse(BaseModel):
    conversation_id: str
    answer: str
    spoken_answer: str
    language: str
    found_in_document: bool
    citations: List[EvidenceCitation] = Field(default_factory=list)
    follow_up_suggestions: List[str] = Field(default_factory=list)
    retrieval_method: str
    confidence_note: Optional[str] = None
    message: ChatMessage


class NarrationSegment(BaseModel):
    index: int
    text: str
    section_title: Optional[str] = None
    page_reference: Optional[str] = None


class NarrationScriptResponse(BaseModel):
    doc_id: str
    language: str
    total_segments: int
    segments: List[NarrationSegment] = Field(default_factory=list)
    full_text: str
