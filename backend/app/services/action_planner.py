from typing import List

from app.schemas.analysis import ActionItem


def sort_action_plan(items: List[ActionItem]) -> List[ActionItem]:
    """Ensure action items are ordered cleanly by step number and priority."""
    priority_rank = {"high": 0, "medium": 1, "low": 2}
    return sorted(
        items,
        key=lambda a: (a.step_number, priority_rank.get(a.priority.lower(), 2)),
    )


def extract_calendar_events(items: List[ActionItem]) -> List[dict]:
    """Return reminder-ready deadline items for the Action Planner calendar."""
    events = []
    for item in items:
        if item.deadline and item.deadline.strip():
            events.append(
                {
                    "id": item.id,
                    "title": item.title,
                    "deadline": item.deadline.strip(),
                    "category": item.category,
                    "priority": item.priority,
                    "page_reference": item.page_reference,
                }
            )
    return events
