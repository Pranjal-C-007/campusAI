import io
import os
import re
from typing import Any, Dict, List, Optional

MAX_DOCUMENT_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_SUMMARY_EXTS = {".pdf", ".txt"}


def extract_text_from_document_bytes(filename: str, raw_bytes: bytes) -> str:
    """Securely validates and extracts plain text from uploaded .pdf or .txt files."""
    ext = os.path.splitext(filename or "")[1].lower()
    if ext not in ALLOWED_SUMMARY_EXTS:
        raise ValueError("Unsupported file format. Only PDF (.pdf) and Text (.txt) files are allowed.")
    if not raw_bytes:
        raise ValueError("Uploaded file is empty.")
    if len(raw_bytes) > MAX_DOCUMENT_BYTES:
        raise ValueError("Uploaded file exceeds the 5 MB size limit.")

    if ext == ".txt":
        if b"\x00" in raw_bytes[:2048]:
            raise ValueError("Invalid text file: binary content detected.")
        try:
            text = raw_bytes.decode("utf-8")
        except UnicodeDecodeError:
            text = raw_bytes.decode("latin-1", errors="replace")
        cleaned = text.strip()
        if len(cleaned) < 10:
            raise ValueError("Text document must contain at least 10 readable characters.")
        return cleaned[:100000]

    # PDF validation & extraction
    if not raw_bytes.startswith(b"%PDF"):
        raise ValueError("Invalid PDF signature. Please upload a valid PDF document.")

    try:
        from pypdf import PdfReader
    except ImportError as exc:
        raise RuntimeError("PDF parser dependency (pypdf) is not installed.") from exc

    try:
        reader = PdfReader(io.BytesIO(raw_bytes))
        if reader.is_encrypted:
            raise ValueError("Encrypted or password-protected PDF files are not supported.")
        pages = reader.pages[:80]
        chunks = []
        for page in pages:
            page_text = page.extract_text() or ""
            if page_text.strip():
                chunks.append(page_text.strip())
        extracted = "\n".join(chunks).strip()
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError(f"Unable to read PDF contents securely: {exc}") from exc

    if len(extracted) < 10:
        raise ValueError("No readable text could be extracted from this PDF (it may be scanned or image-only).")
    return extracted[:100000]


def _split_sentences(text: str) -> List[str]:
    normalized = re.sub(r"\s+", " ", text).strip()
    if not normalized:
        return []
    parts = re.split(r"(?<=[.!?])\s+|\n+", text.strip())
    return [re.sub(r"\s+", " ", p).strip() for p in parts if len(p.strip()) >= 12]


def _score_sentence(sentence: str, idx: int, total: int) -> float:
    score = 0.0
    low = sentence.lower()
    keywords = [
        "deadline", "last date", "date", "time", "venue", "room", "hall", "auditorium",
        "eligibility", "eligible", "must", "required", "action", "register", "submit",
        "exam", "hackathon", "placement", "workshop", "seminar", "mandatory", "fee",
        "prize", "cgpa", "schedule", "bring", "carry", "portal",
    ]
    for kw in keywords:
        if kw in low:
            score += 1.5
    if re.search(r"\d{1,2}[:/.-]\d{1,2}|\b202\d\b", sentence):
        score += 1.5
    if idx == 0:
        score += 2.0
    elif idx == total - 1:
        score += 0.5
    if 35 <= len(sentence) <= 220:
        score += 1.0
    return score


def _build_summary_by_length(sentences: List[str], fallback_text: str, length: str = "medium") -> str:
    mode = (length or "medium").strip().lower()
    if not sentences:
        limit = 120 if mode == "short" else (240 if mode == "medium" else 500)
        return fallback_text[:limit] + ("..." if len(fallback_text) > limit else "")

    if mode == "short":
        target_count = 1
    elif mode == "detailed":
        target_count = min(len(sentences), 6)
    else:
        target_count = min(len(sentences), 3)

    if len(sentences) <= target_count:
        return " ".join(sentences)

    ranked = sorted(
        [(idx, _score_sentence(sent, idx, len(sentences))) for idx, sent in enumerate(sentences)],
        key=lambda item: item[1],
        reverse=True,
    )
    chosen_indices = sorted(idx for idx, _ in ranked[:target_count])
    return " ".join(sentences[idx] for idx in chosen_indices)


def extract_notice_details(
    content: str,
    title_hint: Optional[str] = None,
    length: str = "medium",
) -> Dict[str, Any]:
    """
    Parses unstructured campus circulars/notices/documents and extracts:
    - Title
    - Multi-length Summary (short / medium / detailed)
    - Important Dates, Event Date, Event Time, Venue, Deadline
    - Eligibility, Target Audience, Required Action
    - Bulleted Key Points
    """
    text = (content or "").strip()
    lines = [line.strip() for line in text.split("\n") if line.strip()]

    # 1. Extracted Title
    title = title_hint.strip() if title_hint and title_hint.strip() else None
    if not title:
        if lines:
            title = lines[0][:100] + ("..." if len(lines[0]) > 100 else "")
        else:
            title = "Campus Document Summary"

    # 2. Important Dates extraction
    date_pattern = (
        r"(\b\d{1,2}(?:st|nd|rd|th)?[\s/-]+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,/-]+\d{2,4}\b"
        r"|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?\b"
        r"|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b)"
    )
    date_matches: List[str] = []
    for match in re.findall(date_pattern, text, re.IGNORECASE):
        cleaned = re.sub(r"\s+", " ", match).strip(" ,.")
        if cleaned and cleaned not in date_matches:
            date_matches.append(cleaned)

    event_date = date_matches[0] if date_matches else None

    # 3. Time extraction
    time_pattern = r"(\b\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm|hrs|hours)\b(?:\s*(?:-|to|–)\s*\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm|hrs|hours)\b)?)"
    time_matches = re.findall(time_pattern, text)
    event_time = re.sub(r"\s+", " ", time_matches[0]).strip() if time_matches else None

    # 4. Venue extraction
    venue = None
    venue_patterns = [
        r"(?:venue|location|place|held at)[:\s]+([^\n.]+)",
        r"\b(Seminar Hall[^\n.]*|Grand University Auditorium[^\n.]*|Auditorium[^\n.]*|Conference Room[^\n.]*|Central Academic Block[^\n.]*|Science & Technology Complex[^\n.]*|Room\s*[A-Z0-9-]+[^\n.]*|Lab\s*[A-Z0-9-]+[^\n.]*)",
    ]
    for pattern in venue_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            venue = match.group(1).strip(" .:-")
            if len(venue) > 140:
                venue = venue[:137] + "..."
            break

    # 5. Deadline extraction
    deadline = None
    deadline_patterns = [
        r"(?:registration deadline|last date|deadline|register before|apply before|submit by|due date)[:\s]+([^\n.]+)",
        r"(?:before|by)\s+(\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]+\s+\d{4})",
    ]
    for pattern in deadline_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            deadline = match.group(1).strip(" .:-")
            if len(deadline) > 100:
                deadline = deadline[:97] + "..."
            break

    # 6. Eligibility & Target Audience extraction
    eligibility = None
    elig_match = re.search(r"(?:eligibility|eligible|open to|for students of)[:\s]+([^\n.]+)", text, re.IGNORECASE)
    if elig_match:
        eligibility = elig_match.group(1).strip(" .:-")
    else:
        yr_match = re.search(
            r"\b((?:all\s+)?(?:1st|first|2nd|second|3rd|third|4th|final)(?:\s*(?:and|&|,|/)\s*(?:2nd|second|3rd|third|4th|final))?\s*year[^.\n]*students|minimum\s+\d+(?:\.\d+)?\s*cgpa[^.\n]*|all\s+enrolled\s+undergraduate\s+students)\b",
            text,
            re.IGNORECASE,
        )
        if yr_match:
            eligibility = yr_match.group(1).strip(" .:-")

    target_audience = eligibility or "All Campus Students & Faculty"
    if not eligibility:
        if re.search(r"\b(first year|1st year)\b", text, re.IGNORECASE):
            target_audience = "First Year Students"
        elif re.search(r"\b(second year|2nd year)\b", text, re.IGNORECASE):
            target_audience = "Second Year Students"
        elif re.search(r"\b(third year|3rd year)\b", text, re.IGNORECASE):
            target_audience = "Third Year Students"
        elif re.search(r"\b(final year|4th year)\b", text, re.IGNORECASE):
            target_audience = "Final Year Students"
        elif re.search(r"\b(computer|cse|it department)\b", text, re.IGNORECASE):
            target_audience = "Computer Science / IT Students"
        elif re.search(r"\b(faculty|professors|staff)\b", text, re.IGNORECASE):
            target_audience = "Faculty & Staff"

    # 7. Required Action extraction
    required_action = None
    action_match = re.search(
        r"(?:action required|required action)[:\s]+([^\n]+)",
        text,
        re.IGNORECASE,
    )
    if action_match:
        required_action = action_match.group(1).strip()
    else:
        verb_match = re.search(
            r"((?:students\s+)?(?:must|are required to|need to|should)\s+(?:carry|submit|register|apply|upload|bring|save|fill)[^.\n]+)",
            text,
            re.IGNORECASE,
        )
        if verb_match:
            required_action = verb_match.group(1).strip()
        elif "register" in text.lower():
            required_action = "Complete registration before the stated deadline."
        elif "submit" in text.lower():
            required_action = "Submit the required items before the indicated due date."
        else:
            required_action = "Review the announcement details and follow any noted dates."

    # 8. Event Name extraction
    event_name = None
    event_match = re.search(
        r"(?:event\s*name|event|workshop|hackathon|seminar|symposium|drive|conference)[:\s]+([^\n.]+)",
        text,
        re.IGNORECASE,
    )
    if event_match:
        event_name = event_match.group(1).strip(" .:-")[:180]
    elif title_hint and any(w in title_hint.lower() for w in ("hackathon", "workshop", "seminar", "fest", "drive", "exam", "symposium", "event")):
        event_name = title_hint.strip()[:180]

    # 9. Multi-length summary & bullet key points
    sentences = _split_sentences(text)
    summary_text = _build_summary_by_length(sentences, text, length=length)

    key_points: List[str] = []
    if event_name:
        key_points.append(f"Event / Topic: {event_name}")
    if date_matches:
        key_points.append(f"Important Dates: {', '.join(date_matches[:4])}" + (f" ({event_time})" if event_time else ""))
    elif event_time:
        key_points.append(f"Timing: {event_time}")
    if venue:
        key_points.append(f"Venue: {venue}")
    if deadline:
        key_points.append(f"Deadline: {deadline}")
    if eligibility:
        key_points.append(f"Eligibility: {eligibility}")
    if required_action:
        key_points.append(f"Required Action: {required_action}")

    # Add top informative sentences as key points up to 7 bullets for detailed/medium
    max_bullets = 4 if (length or "").lower() == "short" else (8 if (length or "").lower() == "detailed" else 6)
    ranked_sentences = sorted(
        [(idx, sent, _score_sentence(sent, idx, len(sentences))) for idx, sent in enumerate(sentences)],
        key=lambda x: x[2],
        reverse=True,
    )
    for _, sent, _ in ranked_sentences:
        if len(key_points) >= max_bullets:
            break
        cleaned_sent = sent.strip()
        if cleaned_sent and not any(cleaned_sent.lower() in kp.lower() for kp in key_points):
            key_points.append(cleaned_sent)

    return {
        "extracted_title": title,
        "summary": summary_text,
        "event_name": event_name or title,
        "event_date": event_date or "Not specified",
        "event_time": event_time or "Not specified",
        "venue": venue or "Not specified",
        "deadline": deadline or "None specified",
        "important_dates": date_matches,
        "important_dates_str": ", ".join(date_matches[:5]) if date_matches else "Not specified",
        "target_audience": target_audience,
        "eligibility": eligibility or target_audience,
        "required_action": required_action,
        "key_points": key_points,
        "raw_extracted_text": text,
    }
