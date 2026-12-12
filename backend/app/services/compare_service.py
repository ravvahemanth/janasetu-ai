import re
from typing import List

from app.schemas.document import DocumentCompareResponse, DocumentDiffItem
from app.services.ai_service import gemini_service
from app.services.translation_service import get_language_label

DATE_RE = re.compile(
    r"\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b",
    re.IGNORECASE,
)
AMOUNT_RE = re.compile(
    r"(?:Rs\.?|INR|₹)\s*[\d,]+(?:\.\d{1,2})?",
    re.IGNORECASE,
)


def _extract_unique(pattern: re.Pattern[str], text: str) -> List[str]:
    found = []
    seen = set()
    for match in pattern.findall(text):
        cleaned = re.sub(r"\s+", " ", match.strip())
        key = cleaned.lower()
        if key not in seen:
            seen.add(key)
            found.append(cleaned)
    return found[:25]


async def compare_documents(
    doc_a_name: str,
    doc_a_text: str,
    doc_b_name: str,
    doc_b_text: str,
    language: str = "en",
) -> DocumentCompareResponse:
    """Compare two official documents to surface changed conditions, dates, and amounts."""
    lang_label = get_language_label(language)

    dates_a = set(_extract_unique(DATE_RE, doc_a_text))
    dates_b = set(_extract_unique(DATE_RE, doc_b_text))
    amounts_a = set(_extract_unique(AMOUNT_RE, doc_a_text))
    amounts_b = set(_extract_unique(AMOUNT_RE, doc_b_text))

    prompt = f"""
You are Janasetu AI. Compare Document A and Document B carefully.
Write your response in simple, clear {lang_label}.
Only state differences directly supported by the text.

Document A ({doc_a_name}):
{doc_a_text[:7000]}

Document B ({doc_b_name}):
{doc_b_text[:7000]}

Deterministic signals detected:
- Dates only in A: {sorted(dates_a - dates_b)}
- Dates only in B: {sorted(dates_b - dates_a)}
- Amounts only in A: {sorted(amounts_a - amounts_b)}
- Amounts only in B: {sorted(amounts_b - amounts_a)}

Return strict JSON:
{{
  "summary": "2-3 sentence simple summary of what changed between A and B",
  "key_differences": [
    {{
      "category": "date|amount|condition|section|other",
      "field": "short name",
      "value_in_a": "value in Document A or Not stated",
      "value_in_b": "value in Document B or Not stated",
      "impact": "simple explanation of why this change matters"
    }}
  ],
  "unchanged_highlights": ["list of key rules that stayed the same"],
  "date_changes": ["concise bullet of changed dates"],
  "amount_changes": ["concise bullet of changed amounts"]
}}
"""
    data = await gemini_service.generate_json(
        prompt=prompt,
        system_instruction="Return strict JSON only. Do not invent differences.",
    )

    diffs = [
        DocumentDiffItem(
            category=str(d.get("category", "other")),
            field=str(d.get("field", "")),
            value_in_a=str(d.get("value_in_a", "Not stated")),
            value_in_b=str(d.get("value_in_b", "Not stated")),
            impact=str(d.get("impact", "")),
        )
        for d in data.get("key_differences", [])
    ]

    return DocumentCompareResponse(
        doc_a_name=doc_a_name,
        doc_b_name=doc_b_name,
        language=language,
        summary=str(data.get("summary", "")),
        key_differences=diffs,
        unchanged_highlights=[str(x) for x in data.get("unchanged_highlights", [])],
        date_changes=[str(x) for x in data.get("date_changes", [])],
        amount_changes=[str(x) for x in data.get("amount_changes", [])],
        ai_powered=True,
        disclaimer=(
            "Comparison is generated solely from the text of both uploaded documents. "
            "Verify final terms with the issuing authority."
        ),
    )
