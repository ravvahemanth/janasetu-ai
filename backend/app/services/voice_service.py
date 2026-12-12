import re
from typing import List

from app.schemas.analysis import FullDocumentAnalysis
from app.schemas.chat import NarrationSegment


def split_into_sentences(text: str) -> List[str]:
    """Split explanation text cleanly into spoken narration segments."""
    cleaned = re.sub(r"\s+", " ", (text or "").strip())
    if not cleaned:
        return []
    # Split on English, Devanagari danda (।), and Telugu/standard punctuation.
    parts = re.split(r"(?<=[.!?।])\s+", cleaned)
    segments: List[str] = []
    buf = ""
    for part in parts:
        p = part.strip()
        if not p:
            continue
        # Merge very short fragments with the previous chunk for natural speech.
        if len(p) < 25 and buf:
            buf = f"{buf} {p}"
        elif len(buf) > 220:
            segments.append(buf)
            buf = p
        else:
            if buf:
                segments.append(buf)
            buf = p
    if buf:
        segments.append(buf)
    return segments


def build_narration_segments(analysis: FullDocumentAnalysis) -> List[NarrationSegment]:
    """Build structured narration segments mapped to sections and page refs."""
    segments: List[NarrationSegment] = []
    idx = 0

    intro_text = analysis.narration_script or analysis.simple_summary
    if intro_text:
        for sent in split_into_sentences(intro_text):
            segments.append(
                NarrationSegment(
                    index=idx,
                    text=sent,
                    section_title="Summary",
                    page_reference="Page 1",
                )
            )
            idx += 1

    # Add concise section-by-section narration only if not already long
    if len(segments) < 12:
        for section in analysis.sections:
            lead = f"{section.section_title}. {section.simple_explanation}"
            for sent in split_into_sentences(lead):
                segments.append(
                    NarrationSegment(
                        index=idx,
                        text=sent,
                        section_title=section.section_title,
                        page_reference=section.page_reference,
                    )
                )
                idx += 1

    return segments
