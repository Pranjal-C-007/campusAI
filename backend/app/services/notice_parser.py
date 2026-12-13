import re
from typing import Dict, Any


def extract_notice_details(content: str, title_hint: str = None) -> Dict[str, Any]:
    """
    Parses unstructured campus circulars/notices and extracts:
    - Title
    - Concise Summary
    - Event Date
    - Event Time
    - Venue / Location
    - Deadline
    - Target Audience
    - Required Action
    """
    text = content.strip()
    lines = [line.strip() for line in text.split("\n") if line.strip()]

    # 1. Extracted Title
    title = title_hint
    if not title:
        if lines:
            title = lines[0]
            if len(title) > 100:
                title = title[:97] + "..."
        else:
            title = "Campus Announcement"

    # 2. Date extraction (e.g., "12 October 2026", "12/10/2026", "Oct 12, 2026")
    date_pattern = r'(\b\d{1,2}(?:st|nd|rd|th)?[\s/-]+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s/-]+\d{2,4}\b|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b)'
    date_matches = re.findall(date_pattern, text, re.IGNORECASE)
    event_date = date_matches[0] if date_matches else None

    # 3. Time extraction (e.g., "10:00 AM", "2:30 pm", "14:00 hrs")
    time_pattern = r'(\b\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm|hrs|hours)\b)'
    time_matches = re.findall(time_pattern, text)
    event_time = time_matches[0] if time_matches else None

    # 4. Venue extraction
    venue = None
    venue_patterns = [
        r'(?:venue|location|place|hall|room|held at|at the)[:\s]+([^\n,.]+)',
        r'(Seminar Hall[^\n,.]*|Auditorium[^\n,.]*|Conference Room[^\n,.]*|Lab\s*\d+|Room\s*[A-Z0-9-]+)'
    ]
    for pattern in venue_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            venue = match.group(1).strip()
            break

    # 5. Deadline extraction
    deadline = None
    deadline_patterns = [
        r'(?:deadline|last date|register before|submit by|due date)[:\s]+([^\n.]+)',
        r'(?:before|by)\s+(\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]+\s+\d{4})'
    ]
    for pattern in deadline_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            deadline = match.group(1).strip()
            break

    # 6. Target Audience
    target_audience = "All Campus Students & Faculty"
    if re.search(r'\b(first year|1st year)\b', text, re.IGNORECASE):
        target_audience = "First Year Students"
    elif re.search(r'\b(second year|2nd year)\b', text, re.IGNORECASE):
        target_audience = "Second Year Students"
    elif re.search(r'\b(third year|3rd year)\b', text, re.IGNORECASE):
        target_audience = "Third Year Students"
    elif re.search(r'\b(final year|4th year)\b', text, re.IGNORECASE):
        target_audience = "Final Year Students"
    elif re.search(r'\b(computer|cse|it department)\b', text, re.IGNORECASE):
        target_audience = "Computer Science / IT Students"
    elif re.search(r'\b(faculty|professors|staff)\b', text, re.IGNORECASE):
        target_audience = "Faculty & Staff"

    # 7. Required Action
    required_action = "Please read the announcement and take note of the schedule."
    action_match = re.search(r'(?:action required|register|submit|apply|fill the form|mandatory to|must carry)[:\s]*([^\n.]+)', text, re.IGNORECASE)
    if action_match:
        required_action = action_match.group(0).strip()
    elif "register" in text.lower():
        required_action = "Complete registration through the student portal before the deadline."
    elif "submit" in text.lower():
        required_action = "Submit the required documentation before the indicated due date."

    # 8. Concise Summary Generation
    # Extract top 2 key sentences or clean paragraph
    sentences = re.split(r'(?<=[.!?])\s+', text)
    clean_sentences = [s.strip() for s in sentences if len(s.strip()) > 15]
    if len(clean_sentences) >= 2:
        summary_text = " ".join(clean_sentences[:2])
    elif clean_sentences:
        summary_text = clean_sentences[0]
    else:
        summary_text = text[:150] + "..." if len(text) > 150 else text

    return {
        "extracted_title": title,
        "summary": summary_text,
        "event_date": event_date or "To be announced",
        "event_time": event_time or "See circular details",
        "venue": venue or "Campus Main Campus",
        "deadline": deadline or "N/A",
        "target_audience": target_audience,
        "required_action": required_action,
        "raw_extracted_text": text
    }
