from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class SectionExplanation(BaseModel):
    section_title: str
    page_reference: str
    simple_explanation: str
    key_points: List[str] = Field(default_factory=list)
    original_excerpt: Optional[str] = None


class KeyFact(BaseModel):
    label: str
    value: str
    page_reference: Optional[str] = None


class EligibilityCriterion(BaseModel):
    id: str
    label: str
    requirement: str
    field_key: str
    input_type: str = "text"  # text | number | select | boolean
    options: List[str] = Field(default_factory=list)
    page_reference: Optional[str] = None


class EligibilityResultItem(BaseModel):
    criterion_id: str
    label: str
    requirement: str
    user_value: str
    status: str  # met | unmet | unknown
    explanation: str
    page_reference: Optional[str] = None


class EligibilityCheckRequest(BaseModel):
    language: str = "en"
    user_answers: Dict[str, str] = Field(default_factory=dict)


class EligibilityCheckResponse(BaseModel):
    doc_id: str
    language: str
    overall_summary: str
    met_count: int
    unmet_count: int
    unknown_count: int
    results: List[EligibilityResultItem] = Field(default_factory=list)
    disclaimer: str = (
        "This is an informational estimate based only on the uploaded document. "
        "It does not confirm official eligibility or guarantee any benefit. "
        "Please verify with the issuing authority."
    )


class ActionItem(BaseModel):
    id: str
    step_number: int
    title: str
    description: str
    category: str = "application"  # document | fee | deadline | application | verification
    deadline: Optional[str] = None
    required_certificate: Optional[str] = None
    amount: Optional[str] = None
    page_reference: Optional[str] = None
    priority: str = "medium"  # high | medium | low


class RiskItem(BaseModel):
    id: str
    category: str  # penalty | obligation | restriction | financial | unusual_clause | consequence
    severity: str  # high | medium | low
    title: str
    explanation: str
    potential_consequence: str
    source_excerpt: str
    page_reference: Optional[str] = None


class FAQItem(BaseModel):
    question: str
    answer: str
    page_reference: Optional[str] = None


class FullDocumentAnalysis(BaseModel):
    doc_id: str
    language: str
    dialect: Optional[str] = None
    document_type: str
    detected_language: str
    title: str
    one_line_summary: str
    simple_summary: str
    narration_script: str
    key_facts: List[KeyFact] = Field(default_factory=list)
    sections: List[SectionExplanation] = Field(default_factory=list)
    important_dates: List[KeyFact] = Field(default_factory=list)
    important_amounts: List[KeyFact] = Field(default_factory=list)
    required_documents: List[str] = Field(default_factory=list)
    eligibility_criteria: List[EligibilityCriterion] = Field(default_factory=list)
    action_plan: List[ActionItem] = Field(default_factory=list)
    risks: List[RiskItem] = Field(default_factory=list)
    faqs: List[FAQItem] = Field(default_factory=list)
    important_topics: List[str] = Field(default_factory=list)
    limitations_note: Optional[str] = None
    disclaimer: str = (
        "Janasetu AI provides simplified informational explanations based strictly on the uploaded document. "
        "It is not legal, financial, or medical advice. Always verify critical details with the official issuing office."
    )


class AnalyzeRequest(BaseModel):
    language: str = "en"
    dialect: Optional[str] = None
    simple_mode: bool = True


class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=15000)
    target_language: str
    source_language: Optional[str] = None
    dialect: Optional[str] = None
    simplify: bool = True


class TranslateResponse(BaseModel):
    translated_text: str
    target_language: str
    dialect: Optional[str] = None
    support_level: str
    disclaimer: Optional[str] = None
    glossary_notes: List[Dict[str, str]] = Field(default_factory=list)


class TranslationFeedbackRequest(BaseModel):
    language: str
    original_term: str
    suggested_translation: str
    context: Optional[str] = None
