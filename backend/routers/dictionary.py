import json

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from database import get_db
from models import SignDictionaryEntry
from schemas import DictionaryEntryResponse, DictionaryListResponse

router = APIRouter(prefix="/api/dictionary", tags=["Sign Dictionary"])


def serialize_entry(entry: SignDictionaryEntry) -> DictionaryEntryResponse:
    try:
        aliases = json.loads(entry.aliases_json or "[]")
        if not isinstance(aliases, list):
            aliases = []
    except Exception:
        aliases = []

    return DictionaryEntryResponse(
        id=entry.id,
        slug=entry.slug,
        word=entry.word,
        category=entry.category,
        difficulty=entry.difficulty,
        hand_count=entry.hand_count,
        handshape=entry.handshape,
        location=entry.location,
        movement=entry.movement,
        non_manual_signal=entry.non_manual_signal,
        description=entry.description,
        usage_example=entry.usage_example,
        reference_url=entry.reference_url,
        visual_key=entry.visual_key,
        aliases=aliases,
        is_verified=entry.is_verified,
        supported_in_live=entry.supported_in_live,
    )


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)) -> list[dict]:
    rows = (
        db.query(SignDictionaryEntry.category, func.count(SignDictionaryEntry.id))
        .group_by(SignDictionaryEntry.category)
        .order_by(SignDictionaryEntry.category.asc())
        .all()
    )
    return [{"name": cat, "count": count} for cat, count in rows]


@router.get("", response_model=DictionaryListResponse)
def list_dictionary(
    q: str = Query(default="", max_length=120),
    category: str = Query(default="All", max_length=50),
    live_only: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> DictionaryListResponse:
    query = db.query(SignDictionaryEntry)
    if category and category.lower() != "all":
        query = query.filter(SignDictionaryEntry.category == category)
    if live_only:
        query = query.filter(SignDictionaryEntry.supported_in_live.is_(True))
    if q.strip():
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                SignDictionaryEntry.word.ilike(like),
                SignDictionaryEntry.description.ilike(like),
                SignDictionaryEntry.aliases_json.ilike(like),
                SignDictionaryEntry.category.ilike(like),
            )
        )

    entries = query.order_by(SignDictionaryEntry.category.asc(), SignDictionaryEntry.word.asc()).all()
    cats = list_categories(db)
    return DictionaryListResponse(
        items=[serialize_entry(e) for e in entries],
        total=len(entries),
        categories=cats,
    )


@router.get("/{slug}", response_model=DictionaryEntryResponse)
def get_entry(slug: str, db: Session = Depends(get_db)) -> DictionaryEntryResponse:
    entry = db.query(SignDictionaryEntry).filter(SignDictionaryEntry.slug == slug).first()
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sign dictionary entry not found.",
        )
    return serialize_entry(entry)
