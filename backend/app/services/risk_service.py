from typing import List

from app.schemas.analysis import RiskItem


LEGAL_RISK_DISCLAIMER = (
    "Risk highlights are informational summaries derived strictly from the uploaded document. "
    "They are not legal, financial, or medical advice. Consult a qualified professional or "
    "the issuing government/bank office before taking action."
)


def sort_risks_by_severity(risks: List[RiskItem]) -> List[RiskItem]:
    order = {"high": 0, "medium": 1, "low": 2}
    return sorted(risks, key=lambda r: order.get(r.severity.lower(), 3))
