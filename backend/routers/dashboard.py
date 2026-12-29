from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import get_db
from models import SignDictionaryEntry, TranslationHistory, User
from routers.history import serialize_history
from schemas import DashboardStatsResponse
from security import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardStatsResponse:
    base_q = db.query(TranslationHistory).filter(TranslationHistory.user_id == current_user.id)
    total = base_q.count()
    live_count = base_q.filter(TranslationHistory.source_type == "live").count()
    text_to_sign_count = base_q.filter(TranslationHistory.source_type == "text_to_sign").count()
    voice_to_text_count = base_q.filter(TranslationHistory.source_type == "voice_to_text").count()

    supported_dict_count = db.query(SignDictionaryEntry).count()
    supported_live_count = (
        db.query(SignDictionaryEntry).filter(SignDictionaryEntry.supported_in_live.is_(True)).count()
    )

    recent_rows = base_q.order_by(TranslationHistory.created_at.desc()).limit(6).all()

    freq_rows = (
        db.query(TranslationHistory.recognized_sign, func.count(TranslationHistory.id).label("cnt"))
        .filter(
            TranslationHistory.user_id == current_user.id,
            TranslationHistory.recognized_sign.isnot(None),
            TranslationHistory.recognized_sign != "",
        )
        .group_by(TranslationHistory.recognized_sign)
        .order_by(func.count(TranslationHistory.id).desc())
        .limit(6)
        .all()
    )
    frequently_used = [{"sign": sign, "count": count} for sign, count in freq_rows]

    today = datetime.now(timezone.utc).date()
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=6)
    day_rows = (
        db.query(TranslationHistory.created_at)
        .filter(
            TranslationHistory.user_id == current_user.id,
            TranslationHistory.created_at >= seven_days_ago,
        )
        .all()
    )
    counts_by_day: dict[str, int] = {}
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        counts_by_day[d.isoformat()] = 0
    for (ts,) in day_rows:
        if ts is None:
            continue
        key = ts.date().isoformat()
        if key in counts_by_day:
            counts_by_day[key] += 1

    activity_series = [
        {
            "date": iso_date,
            "label": datetime.fromisoformat(iso_date).strftime("%a"),
            "count": cnt,
        }
        for iso_date, cnt in counts_by_day.items()
    ]

    return DashboardStatsResponse(
        total_translations=total,
        live_count=live_count,
        text_to_sign_count=text_to_sign_count,
        voice_to_text_count=voice_to_text_count,
        supported_dictionary_count=supported_dict_count,
        supported_live_count=supported_live_count,
        recent_activity=[serialize_history(r) for r in recent_rows],
        frequently_used_signs=frequently_used,
        activity_last_7_days=activity_series,
    )
