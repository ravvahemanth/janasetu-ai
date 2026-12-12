from typing import Dict, List

from app.schemas.analysis import (
    EligibilityCheckResponse,
    EligibilityCriterion,
    EligibilityResultItem,
)
from app.services.ai_service import gemini_service
from app.services.translation_service import get_language_label


async def evaluate_eligibility(
    doc_id: str,
    criteria: List[EligibilityCriterion],
    document_text: str,
    user_answers: Dict[str, str],
    language: str = "en",
) -> EligibilityCheckResponse:
    """Compare user-provided details against extracted eligibility criteria using Gemini."""
    lang_label = get_language_label(language)

    criteria_payload = [
        {
            "id": c.id,
            "label": c.label,
            "requirement": c.requirement,
            "field_key": c.field_key,
            "page_reference": c.page_reference,
            "user_value": user_answers.get(c.field_key, "").strip() or "Not provided",
        }
        for c in criteria
    ]

    prompt = f"""
You are Janasetu AI, an honest civic-document assistant.
Compare the user's provided information against ONLY the eligibility criteria extracted from the document.
Write all explanations in simple, respectful {lang_label}.

Rules:
- Status MUST be exactly one of: "met", "unmet", or "unknown".
- If the user did not provide a value or the document is ambiguous, mark status as "unknown".
- NEVER claim official eligibility or guarantee approval/benefits.
- Cite the page_reference where provided.

Extracted criteria with user answers:
{criteria_payload}

Relevant document excerpt:
{document_text[:9000]}

Return JSON with this exact schema:
{{
  "overall_summary": "short plain-language summary with caution not claiming official approval",
  "results": [
    {{
      "criterion_id": "string",
      "label": "string",
      "requirement": "string",
      "user_value": "string",
      "status": "met|unmet|unknown",
      "explanation": "simple explanation",
      "page_reference": "Page X"
    }}
  ]
}}
"""
    data = await gemini_service.generate_json(
        prompt=prompt,
        system_instruction="Return strict JSON only. Never invent rules not present in the document.",
    )

    items: List[EligibilityResultItem] = []
    for raw in data.get("results", []):
        status = str(raw.get("status", "unknown")).lower()
        if status not in {"met", "unmet", "unknown"}:
            status = "unknown"
        items.append(
            EligibilityResultItem(
                criterion_id=str(raw.get("criterion_id", "")),
                label=str(raw.get("label", "")),
                requirement=str(raw.get("requirement", "")),
                user_value=str(raw.get("user_value", "Not provided")),
                status=status,
                explanation=str(raw.get("explanation", "")),
                page_reference=raw.get("page_reference"),
            )
        )

    met_count = sum(1 for i in items if i.status == "met")
    unmet_count = sum(1 for i in items if i.status == "unmet")
    unknown_count = sum(1 for i in items if i.status == "unknown")

    return EligibilityCheckResponse(
        doc_id=doc_id,
        language=language,
        overall_summary=str(data.get("overall_summary", "")),
        met_count=met_count,
        unmet_count=unmet_count,
        unknown_count=unknown_count,
        results=items,
    )
