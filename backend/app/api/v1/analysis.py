from typing import Optional

from fastapi import APIRouter, Header, HTTPException, Query, status

from app.core.security import log_privacy_safe_event, require_owned_document
from app.schemas.analysis import (
    ActionItem,
    AnalyzeRequest,
    EligibilityCheckRequest,
    EligibilityCheckResponse,
    EligibilityCriterion,
    FAQItem,
    FullDocumentAnalysis,
    KeyFact,
    RiskItem,
    SectionExplanation,
    TranslateRequest,
    TranslateResponse,
)
from app.services.action_planner import extract_calendar_events, sort_action_plan
from app.services.ai_service import AIConfigurationError, AIServiceError, gemini_service
from app.services.eligibility_service import evaluate_eligibility
from app.services.risk_service import LEGAL_RISK_DISCLAIMER, sort_risks_by_severity
from app.services.store import store
from app.services.translation_service import (
    find_glossary_matches,
    get_language_info,
    get_language_label,
)

router = APIRouter(prefix="/analysis", tags=["Analysis"])


def _cache_key(language: str, dialect: str | None) -> str:
    return f"{language}:{dialect or ''}"


MAX_ANALYSIS_CHARS = 120_000  # ~30-40 pages; avoids silent 18k truncation on multi-page PDFs


def _build_coverage_report(doc) -> tuple[str, list[int]]:
    """Build a concise per-page extraction coverage report without dropping page numbers."""
    lines = []
    weak_pages: list[int] = []
    for p in doc.pages:
        method = getattr(p, "extraction_method", "pdf_text")
        chars = p.char_count
        if chars < 20:
            status_tag = "WARNING - insufficient text"
            weak_pages.append(p.page_number)
        elif method == "ocr":
            status_tag = "OCR completed"
        else:
            status_tag = "Extracted successfully"
        lines.append(f"Page {p.page_number}: {status_tag} ({chars} chars, {method})")
    return "\n".join(lines), weak_pages


@router.post("/{doc_id}/analyze", response_model=FullDocumentAnalysis)
async def analyze_document(
    doc_id: str,
    payload: AnalyzeRequest,
    x_session_id: Optional[str] = Header(default=None),
):
    doc = require_owned_document(doc_id, x_session_id)

    if not doc.full_text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Document has no extracted text to analyze. If scanned, install Tesseract OCR on the server.",
        )

    lang_info = get_language_info(payload.language)
    lang_label = get_language_label(payload.language, payload.dialect)
    key = _cache_key(payload.language, payload.dialect)

    if key in doc.analyses:
        return doc.analyses[key]

    dialect_note = ""
    if lang_info["text_support"] == "experimental_glossary":
        dialect_note = (
            f"Note: {lang_info['name']} is a low-resource tribal language. Write simple, respectful, "
            f"clear text in {lang_label} using everyday words. Where an exact tribal word is uncertain, "
            "keep the official term in brackets so meaning is never distorted."
        )

    coverage_report, weak_pages = _build_coverage_report(doc)
    full_text = doc.full_text
    truncated = len(full_text) > MAX_ANALYSIS_CHARS
    analysis_text = full_text[:MAX_ANALYSIS_CHARS] if truncated else full_text
    truncation_note = (
        f"\nNOTE: Document exceeded {MAX_ANALYSIS_CHARS} characters; analyzed first {MAX_ANALYSIS_CHARS} chars of {len(full_text)}. "
        "Do not assume omitted pages contain no conditions."
        if truncated
        else ""
    )

    prompt = f"""
You are Janasetu AI — a trusted, voice-first civic document assistant for rural and tribal communities in India.
Analyze the following official document strictly using ONLY the provided text. Do NOT invent dates, amounts, or rules.
Write EVERY user-facing text field (title, summaries, narration_script, explanations, action plan, risks, FAQs) in clear, warm, SIMPLE {lang_label}.
{dialect_note}

Important rules:
- Scan ALL pages from Page 1 through Page {len(doc.pages)} — do NOT skip or miss facts appearing on middle or final pages (deadlines, fees, income limits, renewal rules, rejection warnings, penalties, offices, contact details).
- Use short, easy-to-understand sentences suitable for reading aloud to someone unfamiliar with legal/bureaucratic jargon.
- Avoid unnecessary acronyms; explain them simply if they appear in the document.
- Cite page numbers accurately as "Page X" for every fact, date, amount, eligibility rule, and risk.
- Never confuse publication date with application deadline.
- For narration_script, write a natural spoken walkthrough (8-12 short, clear sentences) starting with what this document is, who it is for, key money/benefits, main deadline, required documents, and any big warning.
- If a detail is missing from the extracted document, say so honestly instead of guessing.

DOCUMENT FILENAME: {doc.filename}
TOTAL PAGES: {len(doc.pages)}
EXTRACTION COVERAGE:
{coverage_report}{truncation_note}
{f"LOW-TEXT PAGES NEEDING REVIEW: {weak_pages}" if weak_pages else ""}

DOCUMENT TEXT:
{analysis_text}

Return STRICT JSON matching this exact schema:
{{
  "document_type": "Scholarship Notification | Welfare Scheme | Bank Notice | Insurance Policy | Legal Document | Government Notification | Official Document",
  "detected_language": "English | Telugu | Hindi | etc.",
  "title": "Short simple title",
  "one_line_summary": "One plain sentence explaining what this document is about",
  "simple_summary": "3-5 simple sentences explaining the whole document clearly",
  "narration_script": "Natural spoken explanation in short sentences ready for Text-to-Speech",
  "key_facts": [
    {{"label": "short label", "value": "fact value", "page_reference": "Page 1"}}
  ],
  "sections": [
    {{
      "section_title": "string",
      "page_reference": "Page 1",
      "simple_explanation": "plain-language explanation",
      "key_points": ["bullet 1", "bullet 2"],
      "original_excerpt": "short exact quote from the document"
    }}
  ],
  "important_dates": [
    {{"label": "date label", "value": "date value", "page_reference": "Page 1"}}
  ],
  "important_amounts": [
    {{"label": "amount label", "value": "amount value", "page_reference": "Page 1"}}
  ],
  "required_documents": ["certificate or document name"],
  "eligibility_criteria": [
    {{
      "id": "elig_1",
      "label": "Short criterion name",
      "requirement": "Exact simple rule from document",
      "field_key": "snake_case_key",
      "input_type": "text|number|select|boolean",
      "options": ["only if input_type is select"],
      "page_reference": "Page 1"
    }}
  ],
  "action_plan": [
    {{
      "id": "act_1",
      "step_number": 1,
      "title": "Short action title",
      "description": "Clear step explanation",
      "category": "document|fee|deadline|application|verification",
      "deadline": "optional date string or null",
      "required_certificate": "optional certificate name or null",
      "amount": "optional fee/amount or null",
      "page_reference": "Page 1",
      "priority": "high|medium|low"
    }}
  ],
  "risks": [
    {{
      "id": "risk_1",
      "category": "penalty|obligation|restriction|financial|unusual_clause|consequence",
      "severity": "high|medium|low",
      "title": "Short warning title",
      "explanation": "Simple explanation of the rule",
      "potential_consequence": "What happens if ignored",
      "source_excerpt": "short quote from document",
      "page_reference": "Page 1"
    }}
  ],
  "faqs": [
    {{"question": "common citizen question", "answer": "evidence-based simple answer", "page_reference": "Page 1"}}
  ],
  "important_topics": ["topic1", "topic2", "topic3"]
}}
"""

    try:
        data = await gemini_service.generate_json(
            prompt=prompt,
            system_instruction="You are Janasetu AI. Return strictly valid JSON with zero hallucinated facts.",
            max_output_tokens=8192,
        )
    except AIConfigurationError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except AIServiceError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    def _safe_key_facts(items) -> list[KeyFact]:
        out: list[KeyFact] = []
        if not isinstance(items, list):
            return out
        for x in items:
            if isinstance(x, dict):
                out.append(
                    KeyFact(
                        label=str(x.get("label") or "Detail"),
                        value=str(x.get("value") or "Not stated"),
                        page_reference=str(x["page_reference"]) if x.get("page_reference") else None,
                    )
                )
        return out

    def _safe_sections(items) -> list[SectionExplanation]:
        out: list[SectionExplanation] = []
        if not isinstance(items, list):
            return out
        for x in items:
            if isinstance(x, dict):
                pts = x.get("key_points")
                out.append(
                    SectionExplanation(
                        section_title=str(x.get("section_title") or "Section"),
                        page_reference=str(x.get("page_reference") or "Page 1"),
                        simple_explanation=str(x.get("simple_explanation") or ""),
                        key_points=[str(p) for p in pts] if isinstance(pts, list) else [],
                        original_excerpt=str(x["original_excerpt"]) if x.get("original_excerpt") else None,
                    )
                )
        return out

    def _safe_criteria(items) -> list[EligibilityCriterion]:
        out: list[EligibilityCriterion] = []
        if not isinstance(items, list):
            return out
        for i, x in enumerate(items, start=1):
            if isinstance(x, dict):
                inp = str(x.get("input_type") or "text").lower()
                if inp not in {"text", "number", "select", "boolean"}:
                    inp = "text"
                opts = x.get("options")
                out.append(
                    EligibilityCriterion(
                        id=str(x.get("id") or f"elig_{i}"),
                        label=str(x.get("label") or f"Criterion {i}"),
                        requirement=str(x.get("requirement") or ""),
                        field_key=str(x.get("field_key") or f"field_{i}"),
                        input_type=inp,
                        options=[str(o) for o in opts] if isinstance(opts, list) else [],
                        page_reference=str(x["page_reference"]) if x.get("page_reference") else None,
                    )
                )
        return out

    def _safe_actions(items) -> list[ActionItem]:
        out: list[ActionItem] = []
        if not isinstance(items, list):
            return out
        for i, x in enumerate(items, start=1):
            if isinstance(x, dict):
                try:
                    step_num = int(x.get("step_number") or i)
                except (ValueError, TypeError):
                    step_num = i
                prio = str(x.get("priority") or "medium").lower()
                if prio not in {"high", "medium", "low"}:
                    prio = "medium"
                out.append(
                    ActionItem(
                        id=str(x.get("id") or f"act_{i}"),
                        step_number=step_num,
                        title=str(x.get("title") or f"Step {step_num}"),
                        description=str(x.get("description") or ""),
                        category=str(x.get("category") or "application"),
                        deadline=str(x["deadline"]) if x.get("deadline") else None,
                        required_certificate=str(x["required_certificate"]) if x.get("required_certificate") else None,
                        amount=str(x["amount"]) if x.get("amount") else None,
                        page_reference=str(x["page_reference"]) if x.get("page_reference") else None,
                        priority=prio,
                    )
                )
        return out

    def _safe_risks(items) -> list[RiskItem]:
        out: list[RiskItem] = []
        if not isinstance(items, list):
            return out
        for i, x in enumerate(items, start=1):
            if isinstance(x, dict):
                sev = str(x.get("severity") or "medium").lower()
                if sev not in {"high", "medium", "low"}:
                    sev = "medium"
                out.append(
                    RiskItem(
                        id=str(x.get("id") or f"risk_{i}"),
                        category=str(x.get("category") or "obligation"),
                        severity=sev,
                        title=str(x.get("title") or f"Notice {i}"),
                        explanation=str(x.get("explanation") or ""),
                        potential_consequence=str(x.get("potential_consequence") or ""),
                        source_excerpt=str(x.get("source_excerpt") or ""),
                        page_reference=str(x["page_reference"]) if x.get("page_reference") else None,
                    )
                )
        return out

    def _safe_faqs(items) -> list[FAQItem]:
        out: list[FAQItem] = []
        if not isinstance(items, list):
            return out
        for x in items:
            if isinstance(x, dict) and x.get("question"):
                out.append(
                    FAQItem(
                        question=str(x.get("question")),
                        answer=str(x.get("answer") or ""),
                        page_reference=str(x["page_reference"]) if x.get("page_reference") else None,
                    )
                )
        return out

    limitations_note = None
    if lang_info["text_support"] == "experimental_glossary":
        limitations_note = lang_info["support_note"]

    analysis = FullDocumentAnalysis(
        doc_id=doc_id,
        language=payload.language,
        dialect=payload.dialect,
        document_type=str(data.get("document_type") or doc.document_type),
        detected_language=str(data.get("detected_language") or doc.detected_language),
        title=str(data.get("title") or doc.filename),
        one_line_summary=str(data.get("one_line_summary") or ""),
        simple_summary=str(data.get("simple_summary") or ""),
        narration_script=str(data.get("narration_script") or data.get("simple_summary") or ""),
        key_facts=_safe_key_facts(data.get("key_facts")),
        sections=_safe_sections(data.get("sections")),
        important_dates=_safe_key_facts(data.get("important_dates")),
        important_amounts=_safe_key_facts(data.get("important_amounts")),
        required_documents=[str(x) for x in data.get("required_documents", []) if x] if isinstance(data.get("required_documents"), list) else [],
        eligibility_criteria=_safe_criteria(data.get("eligibility_criteria")),
        action_plan=sort_action_plan(_safe_actions(data.get("action_plan"))),
        risks=sort_risks_by_severity(_safe_risks(data.get("risks"))),
        faqs=_safe_faqs(data.get("faqs")),
        important_topics=[str(x) for x in data.get("important_topics", []) if x] if isinstance(data.get("important_topics"), list) else [],
        limitations_note=limitations_note,
        disclaimer=LEGAL_RISK_DISCLAIMER,
    )

    doc.document_type = analysis.document_type
    doc.detected_language = analysis.detected_language
    doc.analyses[key] = analysis
    log_privacy_safe_event("document_analyzed", doc_id=doc_id, language=payload.language)
    return analysis


@router.get("/{doc_id}/calendar")
async def get_action_calendar(
    doc_id: str,
    language: str = Query(default="en"),
    x_session_id: Optional[str] = Header(default=None),
):
    doc = require_owned_document(doc_id, x_session_id)
    analysis = next((v for k, v in doc.analyses.items() if k.startswith(f"{language}:")), None)
    if not analysis and doc.analyses:
        analysis = next(iter(doc.analyses.values()))
    if not analysis:
        return {"events": [], "message": "Analyze the document first to extract deadlines."}
    return {"events": extract_calendar_events(analysis.action_plan)}


@router.post("/{doc_id}/eligibility-check", response_model=EligibilityCheckResponse)
async def check_eligibility(
    doc_id: str,
    payload: EligibilityCheckRequest,
    x_session_id: Optional[str] = Header(default=None),
):
    doc = require_owned_document(doc_id, x_session_id)
    analysis = next((v for k, v in doc.analyses.items() if k.startswith(f"{payload.language}:")), None)
    if not analysis and doc.analyses:
        analysis = next(iter(doc.analyses.values()))
    if not analysis or not analysis.eligibility_criteria:
        raise HTTPException(
            status_code=400,
            detail="Please analyze the document first to extract eligibility criteria.",
        )
    try:
        return await evaluate_eligibility(
            doc_id=doc_id,
            criteria=analysis.eligibility_criteria,
            document_text=doc.full_text,
            user_answers=payload.user_answers,
            language=payload.language,
        )
    except AIConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/translate", response_model=TranslateResponse)
async def translate_text(payload: TranslateRequest):
    lang_info = get_language_info(payload.target_language)
    lang_label = get_language_label(payload.target_language, payload.dialect)
    glossary_notes = find_glossary_matches(payload.text, payload.target_language)

    simplify_line = (
        "Also simplify complex bureaucratic/legal jargon into warm, everyday language."
        if payload.simplify
        else "Keep the translation faithful to the original wording."
    )
    prompt = f"""
Translate the following official text into {lang_label}.
{simplify_line}
Preserve exact numbers, dates, amounts, and page references.
Return only the translated text with no extra commentary.

TEXT:
{payload.text}
"""
    try:
        translated = await gemini_service.generate_text(
            prompt=prompt,
            system_instruction="You are an accurate multilingual civic translator. Never alter dates or amounts.",
        )
    except AIConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    disclaimer = None
    if lang_info["text_support"] == "experimental_glossary":
        disclaimer = lang_info["support_note"]

    return TranslateResponse(
        translated_text=translated,
        target_language=payload.target_language,
        dialect=payload.dialect,
        support_level=lang_info["text_support"],
        disclaimer=disclaimer,
        glossary_notes=glossary_notes,
    )


@router.get("/{doc_id}/report")
async def export_simplified_report(
    doc_id: str,
    language: str = Query(default="en"),
    x_session_id: Optional[str] = Header(default=None),
):
    doc = require_owned_document(doc_id, x_session_id)
    analysis = next((v for k, v in doc.analyses.items() if k.startswith(f"{language}:")), None)
    if not analysis and doc.analyses:
        analysis = next(iter(doc.analyses.values()))
    if not analysis:
        raise HTTPException(status_code=400, detail="Analyze the document first before exporting a report.")

    lines = [
        f"JANASETU AI — SIMPLIFIED DOCUMENT REPORT",
        f"Title: {analysis.title}",
        f"Original File: {doc.filename}",
        f"Document Type: {analysis.document_type}",
        f"Language: {get_language_label(analysis.language, analysis.dialect)}",
        "",
        "SUMMARY",
        analysis.simple_summary,
        "",
        "KEY DATES",
    ]
    for d in analysis.important_dates:
        lines.append(f"- {d.label}: {d.value} ({d.page_reference or 'N/A'})")
    lines += ["", "KEY AMOUNTS"]
    for a in analysis.important_amounts:
        lines.append(f"- {a.label}: {a.value} ({a.page_reference or 'N/A'})")
    lines += ["", "REQUIRED DOCUMENTS"]
    for r in analysis.required_documents:
        lines.append(f"- {r}")
    lines += ["", "ACTION PLAN CHECKLIST"]
    for step in analysis.action_plan:
        extra = f" | Due: {step.deadline}" if step.deadline else ""
        lines.append(f"[ ] Step {step.step_number}: {step.title} — {step.description}{extra}")
    lines += ["", "IMPORTANT RISKS & WARNINGS"]
    for risk in analysis.risks:
        lines.append(f"- [{risk.severity.upper()}] {risk.title}: {risk.explanation} ({risk.page_reference or 'N/A'})")
    lines += ["", "DISCLAIMER", analysis.disclaimer]

    return {
        "filename": f"Janasetu_Report_{doc.filename.rsplit('.', 1)[0]}.txt",
        "content": "\n".join(lines),
    }
