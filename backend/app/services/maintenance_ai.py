import json
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from app.models.maintenance import CampusAsset, MaintenanceComplaint, PreventiveMaintenance
from app.services.ai_matching import calculate_jaccard_similarity


CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "HVAC / Cooling": [
        "ac", "air conditioner", "air conditioning", "cooling", "coolant", "thermostat",
        "compressor", "hvac", "ventilation", "chiller", "hot", "warm air", "dripping",
        "condenser", "refrigerant", "frost", "ice", "remote"
    ],
    "Audio / Visual": [
        "projector", "screen", "display", "hdmi", "vga", "bulb", "lamp", "blurry",
        "speaker", "mic", "microphone", "audio", "sound", "smartboard", "no signal",
        "flicker", "dim"
    ],
    "IT / Hardware": [
        "computer", "pc", "desktop", "workstation", "laptop", "keyboard", "mouse",
        "monitor", "cpu", "ram", "boot", "crash", "blue screen", "bsod", "wifi",
        "network", "ethernet", "router", "switch", "printer", "server", "software",
        "slow", "freeze"
    ],
    "Electrical": [
        "electrical", "electricity", "power", "socket", "outlet", "plug", "switchboard",
        "spark", "sparking", "short circuit", "breaker", "mcb", "trip", "tripping",
        "voltage", "wire", "wiring", "burn", "burning", "light", "tube", "led", "fan",
        "ceiling fan", "wobble", "regulator", "ups", "battery"
    ],
    "Laboratory Equipment": [
        "oscilloscope", "multimeter", "microscope", "centrifuge", "spectrometer",
        "lab", "laboratory", "equipment", "sensor", "calibration", "probe", "bench",
        "fume hood", "burner", "3d printer", "cnc", "lathe", "kit", "robotics"
    ],
    "Plumbing": [
        "water", "leak", "leaking", "pipe", "tap", "faucet", "drain", "clogged",
        "blocked", "washroom", "restroom", "sink", "toilet", "flush", "seepage",
        "overflow", "cooler", "dispenser"
    ],
    "Civil / Infrastructure": [
        "door", "window", "hinge", "lock", "desk", "chair", "bench", "table",
        "ceiling", "tile", "wall", "crack", "paint", "roof", "glass", "broken",
        "whiteboard", "podium", "stair"
    ],
}

ASSET_CATEGORY_DEFAULT_MAP: Dict[str, str] = {
    "ac": "HVAC / Cooling",
    "hvac": "HVAC / Cooling",
    "projector": "Audio / Visual",
    "av": "Audio / Visual",
    "computer": "IT / Hardware",
    "network": "IT / Hardware",
    "laboratory equipment": "Laboratory Equipment",
    "lab equipment": "Laboratory Equipment",
    "fans": "Electrical",
    "fan": "Electrical",
    "electrical": "Electrical",
    "plumbing": "Plumbing",
    "furniture": "Civil / Infrastructure",
}

HIGH_PRIORITY_SIGNALS = [
    "spark", "sparking", "smoke", "fire", "burning", "short circuit", "shock",
    "electric shock", "exposed wire", "live wire", "flood", "flooding", "burst",
    "gas leak", "chemical", "glass broken", "shattered", "hazard", "unsafe",
    "emergency", "urgent", "critical", "server down", "completely dead", "not turning on",
    "no power", "blackout", "fallen", "collapse", "mcb tripping"
]

MEDIUM_PRIORITY_SIGNALS = [
    "not cooling", "blowing warm", "flicker", "flickering", "blurry", "dim",
    "loud noise", "grinding", "vibrating", "wobble", "wobbling", "leaking",
    "dripping", "slow", "freezing", "intermittent", "disconnect", "no signal",
    "overheating", "calibration", "error code", "stuck", "jammed", "loose"
]

LOW_PRIORITY_SIGNALS = [
    "dust", "dirty", "filter clean", "minor", "cosmetic", "scratch", "squeak",
    "squeaking", "routine", "alignment", "bulb dim", "remote battery", "paint"
]

ACTION_PLAYBOOKS: Dict[str, List[str]] = {
    "HVAC / Cooling": [
        "Inspect indoor air filters and evaporator coils for dust blockage.",
        "Verify thermostat settings, stabilizer output voltage, and condenser fan operation.",
        "Check drain line for clogging or refrigerant line pressure drop.",
        "Isolate power supply if water dripping reaches nearby electrical outlets."
    ],
    "Audio / Visual": [
        "Verify HDMI/VGA display cable seating and input source selection.",
        "Check projector lamp hours, cooling fan airflow, and thermal sensor status.",
        "Clean lens assembly and test audio output routing from podium console."
    ],
    "IT / Hardware": [
        "Inspect power supply unit, RAM seating, and thermal CPU temperatures.",
        "Verify campus LAN port link status and switch VLAN connectivity.",
        "Run hardware diagnostics and check OS event logs for driver or disk faults."
    ],
    "Electrical": [
        "Isolate the circuit at the floor MCB panel before physical inspection.",
        "Inspect socket terminals, capacitor, and wiring insulation for thermal damage.",
        "Test voltage stability and grounding continuity with a calibrated multimeter."
    ],
    "Laboratory Equipment": [
        "Tag instrument as temporarily out-of-calibration to prevent skewed lab readings.",
        "Inspect probe connectors, internal fuses, and regulated DC power rails.",
        "Perform manufacturer calibration check and log safety clearance before reuse."
    ],
    "Plumbing": [
        "Shut off local zone isolation valve to prevent water seepage or slip hazards.",
        "Inspect pipe joints, gaskets, and trap drains for blockage or pressure leaks.",
        "Sanitize and dry surrounding floor area after sealing."
    ],
    "Civil / Infrastructure": [
        "Cordon off damaged fixture if loose hardware poses a physical safety risk.",
        "Inspect mounting brackets, hinges, or structural fasteners for wear.",
        "Schedule carpentry or civil repair during non-lecture hours."
    ],
}


def _compute_text_similarity(text_a: str, text_b: str) -> float:
    if not text_a or not text_b:
        return 0.0
    try:
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity

        vectorizer = TfidfVectorizer(stop_words="english")
        matrix = vectorizer.fit_transform([text_a, text_b])
        sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
        return max(0.0, min(1.0, sim))
    except Exception:
        return calculate_jaccard_similarity(text_a, text_b)


def analyze_complaint_with_ai(
    title: str,
    description: str,
    asset: Optional[CampusAsset] = None,
    historical_complaints: Optional[List[MaintenanceComplaint]] = None,
) -> Dict[str, Any]:
    """
    Analyze a maintenance complaint using keyword + TF-IDF similarity scoring:
    - Suggests issue category
    - Recommends Low / Medium / High priority with explicit rationale
    - Generates actionable troubleshooting & repair steps
    - Detects repeated historical issues on the same asset or similar past tickets
    """
    combined = f"{title or ''} {description or ''}".strip()
    lower_text = combined.lower()

    # 1. Category prediction
    category_scores: Dict[str, float] = {}
    for cat, keywords in CATEGORY_KEYWORDS.items():
        score = 0.0
        for kw in keywords:
            if kw in lower_text:
                score += 2.0 if " " in kw else 1.0
        if score > 0:
            category_scores[cat] = score

    # Boost from selected asset category
    asset_default_cat = None
    if asset and asset.category:
        asset_default_cat = ASSET_CATEGORY_DEFAULT_MAP.get(asset.category.strip().lower())
        if asset_default_cat:
            category_scores[asset_default_cat] = category_scores.get(asset_default_cat, 0.0) + 1.5

    if category_scores:
        suggested_category = max(category_scores.items(), key=lambda x: x[1])[0]
        top_score = category_scores[suggested_category]
        confidence = round(min(0.98, 0.62 + (top_score * 0.06)), 2)
    else:
        suggested_category = asset_default_cat or "General Maintenance"
        confidence = 0.65

    # 2. Historical repeated-issue detection
    historical = historical_complaints or []
    similar_refs: List[Dict[str, Any]] = []
    same_asset_count = 0

    for past in historical:
        past_text = f"{past.title} {past.description}"
        sim = _compute_text_similarity(combined, past_text)
        same_asset = asset is not None and past.asset_id == asset.id
        if same_asset:
            same_asset_count += 1
        if same_asset or sim >= 0.25:
            similar_refs.append({
                "id": past.id,
                "ticket_code": past.ticket_code,
                "title": past.title,
                "status": past.status,
                "priority": past.priority,
                "similarity": round((sim * 100.0) if not same_asset else max(sim * 100.0, 65.0), 1),
                "created_at": past.created_at,
            })

    similar_refs.sort(key=lambda r: r["similarity"], reverse=True)
    similar_refs = similar_refs[:5]

    repeat_count = max(same_asset_count, len([r for r in similar_refs if r["similarity"] >= 45.0]))
    is_repeated_issue = same_asset_count >= 2 or any(r["similarity"] >= 50.0 for r in similar_refs)

    # 3. Priority recommendation
    priority_reasons: List[str] = []
    high_hits = [kw for kw in HIGH_PRIORITY_SIGNALS if kw in lower_text]
    med_hits = [kw for kw in MEDIUM_PRIORITY_SIGNALS if kw in lower_text]
    low_hits = [kw for kw in LOW_PRIORITY_SIGNALS if kw in lower_text]

    if high_hits:
        recommended_priority = "HIGH"
        priority_reasons.append(f"Safety or critical outage indicator detected: {', '.join(high_hits[:3])}")
    elif is_repeated_issue and (same_asset_count >= 2 or med_hits):
        recommended_priority = "HIGH"
        priority_reasons.append(
            f"Escalated due to recurring failure pattern ({repeat_count} similar or asset-linked past complaints)"
        )
    elif asset and asset.condition in ("CRITICAL", "NEEDS_REPAIR"):
        recommended_priority = "HIGH"
        priority_reasons.append(f"Asset is already flagged in '{asset.condition}' condition")
    elif med_hits:
        recommended_priority = "MEDIUM"
        priority_reasons.append(f"Operational degradation keyword detected: {', '.join(med_hits[:3])}")
    elif low_hits:
        recommended_priority = "LOW"
        priority_reasons.append(f"Minor or routine maintenance indicator detected: {', '.join(low_hits[:2])}")
    else:
        recommended_priority = "MEDIUM"
        priority_reasons.append("Standard operational service request without immediate safety hazards")

    if is_repeated_issue and not any("recurring" in r.lower() for r in priority_reasons):
        priority_reasons.append(f"Historical pattern matched {repeat_count} related maintenance ticket(s)")

    # 4. Suggested Actions
    actions = list(ACTION_PLAYBOOKS.get(suggested_category, [
        "Inspect the affected fixture and verify safe operating conditions.",
        "Document component wear or fault symptoms with technician checklist.",
        "Perform corrective service and log resolution verification."
    ]))
    if high_hits:
        actions.insert(0, "Immediately disconnect or cordon off the unit until a certified technician clears safety.")
    if is_repeated_issue:
        actions.append("Inspect root cause across prior repairs and evaluate preventive part replacement.")

    repeat_note = (
        f" Repeated issue alert: {repeat_count} related historical complaint(s) found."
        if is_repeated_issue
        else " No chronic failure pattern detected in recent records."
    )
    analysis_summary = (
        f"AI classified this issue under '{suggested_category}' ({int(confidence * 100)}% confidence) "
        f"with {recommended_priority} priority.{repeat_note}"
    )

    return {
        "suggested_category": suggested_category,
        "recommended_priority": recommended_priority,
        "confidence": confidence,
        "priority_reasons": priority_reasons,
        "suggested_actions": actions[:4],
        "is_repeated_issue": is_repeated_issue,
        "repeat_count": repeat_count,
        "similar_complaints": similar_refs,
        "analysis_summary": analysis_summary,
    }


def generate_ai_analytics(db: Session) -> Dict[str, Any]:
    """Compute real-time maintenance analytics, trends, and AI preventive recommendations."""
    assets = db.query(CampusAsset).all()
    complaints = db.query(MaintenanceComplaint).order_by(MaintenanceComplaint.created_at.asc()).all()
    schedules = db.query(PreventiveMaintenance).all()

    now = datetime.utcnow()

    # 1. Frequently Damaged Assets
    complaints_by_asset: Dict[int, List[MaintenanceComplaint]] = defaultdict(list)
    for c in complaints:
        if c.asset_id:
            complaints_by_asset[c.asset_id].append(c)

    frequently_damaged_assets = []
    for asset in assets:
        asset_complaints = complaints_by_asset.get(asset.id, [])
        if not asset_complaints and asset.condition not in ("NEEDS_REPAIR", "CRITICAL"):
            continue
        open_cnt = sum(1 for c in asset_complaints if c.status in ("OPEN", "ASSIGNED", "IN_PROGRESS"))
        high_cnt = sum(1 for c in asset_complaints if c.priority == "HIGH")
        last_dt = max((c.created_at for c in asset_complaints), default=None)
        risk = "HIGH" if (len(asset_complaints) >= 3 or high_cnt >= 2 or asset.condition == "CRITICAL") else (
            "ELEVATED" if (len(asset_complaints) >= 2 or open_cnt >= 1) else "MODERATE"
        )
        frequently_damaged_assets.append({
            "asset_id": asset.id,
            "asset_code": asset.asset_code,
            "name": asset.name,
            "category": asset.category,
            "department": asset.department,
            "location": asset.location,
            "condition": asset.condition,
            "total_complaints": len(asset_complaints),
            "open_complaints": open_cnt,
            "high_priority_count": high_cnt,
            "last_incident": last_dt.isoformat() if last_dt else None,
            "risk_level": risk,
        })

    frequently_damaged_assets.sort(
        key=lambda x: (x["total_complaints"], x["high_priority_count"], x["open_complaints"]),
        reverse=True,
    )

    # 2. Repeated Maintenance Complaints (clusters by asset or category pattern)
    cluster_map: Dict[str, List[MaintenanceComplaint]] = defaultdict(list)
    for c in complaints:
        key = f"ASSET:{c.asset_id}" if c.asset_id else f"CAT:{c.category}"
        cluster_map[key].append(c)

    asset_lookup = {a.id: a for a in assets}
    repeated_complaints = []
    for key, group in cluster_map.items():
        if len(group) < 2:
            continue
        resolved_hours = [
            (c.resolved_at - c.created_at).total_seconds() / 3600.0
            for c in group
            if c.resolved_at and c.created_at
        ]
        avg_hours = round(sum(resolved_hours) / len(resolved_hours), 1) if resolved_hours else None
        sample = group[-1]
        asset_obj = asset_lookup.get(sample.asset_id) if sample.asset_id else None
        repeated_complaints.append({
            "pattern_key": key,
            "asset_id": asset_obj.id if asset_obj else None,
            "asset_code": asset_obj.asset_code if asset_obj else None,
            "asset_name": asset_obj.name if asset_obj else sample.category,
            "department": asset_obj.department if asset_obj else "Campus-wide",
            "category": sample.category,
            "occurrences": len(group),
            "open_count": sum(1 for c in group if c.status in ("OPEN", "ASSIGNED", "IN_PROGRESS")),
            "avg_resolution_hours": avg_hours,
            "latest_issue": sample.title,
            "latest_date": sample.created_at.isoformat(),
        })
    repeated_complaints.sort(key=lambda x: x["occurrences"], reverse=True)

    # 3. Department-wise Complaint Statistics
    dept_buckets: Dict[str, Dict[str, Any]] = defaultdict(lambda: {
        "department": "",
        "assets": 0,
        "total_complaints": 0,
        "open": 0,
        "in_progress": 0,
        "resolved": 0,
        "high_priority": 0,
    })
    for a in assets:
        dept = a.department or "General"
        dept_buckets[dept]["department"] = dept
        dept_buckets[dept]["assets"] += 1

    for c in complaints:
        dept = c.asset.department if c.asset else "General"
        b = dept_buckets[dept]
        b["department"] = dept
        b["total_complaints"] += 1
        if c.status == "OPEN":
            b["open"] += 1
        elif c.status in ("ASSIGNED", "IN_PROGRESS"):
            b["in_progress"] += 1
        elif c.status in ("RESOLVED", "CLOSED"):
            b["resolved"] += 1
        if c.priority == "HIGH":
            b["high_priority"] += 1

    department_stats = sorted(
        dept_buckets.values(),
        key=lambda d: (d["total_complaints"], d["high_priority"]),
        reverse=True,
    )

    # 4. High-Priority Complaint Trends (group by month or week)
    trend_buckets: Dict[str, Dict[str, Any]] = defaultdict(lambda: {
        "period": "",
        "total": 0,
        "high_priority": 0,
        "medium_priority": 0,
        "low_priority": 0,
        "resolved": 0,
    })
    for c in complaints:
        period_key = c.created_at.strftime("%b %Y")
        tb = trend_buckets[period_key]
        tb["period"] = period_key
        tb["total"] += 1
        if c.priority == "HIGH":
            tb["high_priority"] += 1
        elif c.priority == "MEDIUM":
            tb["medium_priority"] += 1
        else:
            tb["low_priority"] += 1
        if c.status in ("RESOLVED", "CLOSED"):
            tb["resolved"] += 1

    priority_trends = list(trend_buckets.values())

    # 5. Asset Condition Analysis
    condition_order = ["EXCELLENT", "GOOD", "FAIR", "NEEDS_REPAIR", "CRITICAL"]
    cond_counts = Counter(a.condition for a in assets)
    condition_analysis = [
        {"condition": cond, "count": cond_counts.get(cond, 0)}
        for cond in condition_order
    ]
    total_assets = len(assets)
    healthy_count = cond_counts.get("EXCELLENT", 0) + cond_counts.get("GOOD", 0)
    health_score = round((healthy_count / total_assets) * 100.0, 1) if total_assets else 100.0

    # Category breakdown
    cat_counts = Counter(c.category for c in complaints)
    category_breakdown = [
        {"category": cat, "count": cnt}
        for cat, cnt in cat_counts.most_common()
    ]

    # 6. Preventive Maintenance Recommendations
    recommendations: List[Dict[str, Any]] = []
    overdue_asset_ids = {
        s.asset_id for s in schedules
        if s.status != "COMPLETED" and s.scheduled_date <= now + timedelta(days=7)
    }

    for asset in assets:
        asset_complaints = complaints_by_asset.get(asset.id, [])
        reasons = []
        urgency = "LOW"

        if len(asset_complaints) >= 2:
            reasons.append(f"{len(asset_complaints)} historical failures recorded")
            urgency = "HIGH" if len(asset_complaints) >= 3 else "MEDIUM"

        if asset.condition in ("CRITICAL", "NEEDS_REPAIR"):
            reasons.append(f"Condition rated {asset.condition.replace('_', ' ')}")
            urgency = "HIGH"
        elif asset.condition == "FAIR":
            reasons.append("Condition degraded to FAIR")
            if urgency == "LOW":
                urgency = "MEDIUM"

        if asset.next_maintenance_due and asset.next_maintenance_due <= now + timedelta(days=7):
            days_delta = (asset.next_maintenance_due - now).days
            reasons.append(
                "Preventive service overdue" if days_delta < 0 else f"Scheduled service due in {days_delta} day(s)"
            )
            if days_delta < 0:
                urgency = "HIGH"
            elif urgency == "LOW":
                urgency = "MEDIUM"

        if asset.id in overdue_asset_ids and not any("due" in r.lower() or "overdue" in r.lower() for r in reasons):
            reasons.append("Upcoming preventive check within 7 days")
            if urgency == "LOW":
                urgency = "MEDIUM"

        if reasons:
            action = (
                f"Perform comprehensive overhaul & root-cause replacement on {asset.name}"
                if urgency == "HIGH"
                else f"Schedule preventive inspection & calibration for {asset.name}"
            )
            recommendations.append({
                "asset_id": asset.id,
                "asset_code": asset.asset_code,
                "asset_name": asset.name,
                "category": asset.category,
                "department": asset.department,
                "location": asset.location,
                "urgency": urgency,
                "reason": " • ".join(reasons),
                "recommended_action": action,
                "complaint_count": len(asset_complaints),
            })

    urgency_rank = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
    recommendations.sort(key=lambda r: (urgency_rank.get(r["urgency"], 3), -r["complaint_count"]))

    return {
        "health_score": health_score,
        "total_assets": total_assets,
        "total_complaints": len(complaints),
        "frequently_damaged_assets": frequently_damaged_assets[:8],
        "repeated_complaints": repeated_complaints[:8],
        "department_stats": department_stats,
        "priority_trends": priority_trends,
        "condition_analysis": condition_analysis,
        "category_breakdown": category_breakdown,
        "preventive_recommendations": recommendations[:8],
    }
