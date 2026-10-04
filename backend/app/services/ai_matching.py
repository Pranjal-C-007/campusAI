import math
from typing import Dict, Any, List, Tuple
from datetime import datetime


def calculate_jaccard_similarity(text1: str, text2: str) -> float:
    """Fast, reliable token set similarity fallback."""
    if not text1 or not text2:
        return 0.0
    tokens1 = set(text1.lower().replace(",", " ").replace(".", " ").split())
    tokens2 = set(text2.lower().replace(",", " ").replace(".", " ").split())
    if not tokens1 or not tokens2:
        return 0.0
    intersection = len(tokens1.intersection(tokens2))
    union = len(tokens1.union(tokens2))
    return float(intersection) / union if union > 0 else 0.0


def compute_match_score(lost_item: Any, found_item: Any) -> Tuple[float, List[str]]:
    """
    Weighted scoring algorithm for Lost & Found matching:
    - Text similarity (Title + Description): 40%
    - Location match: 25%
    - Category match: 15%
    - Date/Time proximity: 10%
    - Color match: 10%
    """
    reasons: List[str] = []
    total_score: float = 0.0

    # 1. Category Match (15%)
    if lost_item.category.strip().lower() == found_item.category.strip().lower():
        total_score += 15.0
        reasons.append(f"Identical Category: '{lost_item.category}'")
    else:
        # Partial match if both relate
        reasons.append(f"Different Categories: '{lost_item.category}' vs '{found_item.category}'")

    # 2. Text Similarity (40%)
    lost_full_text = f"{lost_item.title} {lost_item.description}"
    found_full_text = f"{found_item.title} {found_item.description}"

    text_sim = 0.0
    try:
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity
        
        vectorizer = TfidfVectorizer(stop_words='english')
        tfidf_matrix = vectorizer.fit_transform([lost_full_text, found_full_text])
        text_sim = float(cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0])
    except Exception:
        # Fallback to Jaccard similarity
        text_sim = calculate_jaccard_similarity(lost_full_text, found_full_text)

    # Ensure range 0.0 to 1.0
    text_sim = max(0.0, min(1.0, text_sim))
    text_component = text_sim * 40.0
    total_score += text_component
    if text_sim > 0.3:
        reasons.append(f"High description similarity ({int(text_sim * 100)}%)")
    elif text_sim > 0.1:
        reasons.append(f"Moderate description similarity ({int(text_sim * 100)}%)")

    # 3. Location Match (25%)
    loc_lost = lost_item.location.strip().lower()
    loc_found = found_item.location.strip().lower()
    if loc_lost == loc_found:
        total_score += 25.0
        reasons.append(f"Exact location match at '{lost_item.location}'")
    elif loc_lost in loc_found or loc_found in loc_lost:
        total_score += 18.0
        reasons.append(f"Close campus vicinity match ('{lost_item.location}' & '{found_item.location}')")
    else:
        loc_sim = calculate_jaccard_similarity(loc_lost, loc_found)
        if loc_sim > 0.2:
            score_contrib = loc_sim * 25.0
            total_score += score_contrib
            reasons.append(f"Related campus area match ({int(loc_sim * 100)}%)")

    # 4. Color Match (10%)
    lost_color = (lost_item.color or "").strip().lower()
    found_color = (found_item.color or "").strip().lower()
    if lost_color and found_color:
        if lost_color == found_color:
            total_score += 10.0
            reasons.append(f"Matching color: '{lost_item.color}'")
        elif lost_color in found_color or found_color in lost_color:
            total_score += 6.0
            reasons.append(f"Compatible color shade: '{lost_item.color}'")

    # 5. Date / Time Proximity (10%)
    if lost_item.date_lost and found_item.date_found:
        try:
            d_lost = datetime.strptime(str(lost_item.date_lost).strip()[:10], "%Y-%m-%d")
            d_found = datetime.strptime(str(found_item.date_found).strip()[:10], "%Y-%m-%d")
            days_diff = abs((d_found - d_lost).days)
            if days_diff == 0:
                total_score += 10.0
                reasons.append("Reported on the exact same date")
            elif days_diff <= 3:
                total_score += 7.0
                reasons.append(f"Reported within {days_diff} days of each other")
            elif days_diff <= 7:
                total_score += 4.0
                reasons.append("Reported within the same week")
        except Exception:
            # If dates couldn't be parsed, give base score
            total_score += 3.0
    else:
        total_score += 3.0

    final_score = round(min(100.0, max(0.0, total_score)), 1)
    return final_score, reasons
