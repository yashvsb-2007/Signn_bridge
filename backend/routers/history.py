import json

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from database import get_db
from models import TranslationHistory, User
from schemas import HistoryCreateRequest, HistoryItemResponse, HistoryListResponse
from security import get_current_user

router = APIRouter(prefix="/api/history", tags=["Translation History"])


def serialize_history(item: TranslationHistory) -> HistoryItemResponse:
    meta = None
    if item.metadata_json:
        try:
            meta = json.loads(item.metadata_json)
        except Exception:
            meta = None
    return HistoryItemResponse(
        id=item.id,
        source_type=item.source_type,
        input_text=item.input_text,
        output_text=item.output_text,
        recognized_sign=item.recognized_sign,
        confidence=item.confidence,
        mode=item.mode,
        language=item.language,
        metadata=meta,
        created_at=item.created_at,
    )


@router.get("", response_model=HistoryListResponse)
def list_history(
    q: str = Query(default="", max_length=120),
    source_type: str = Query(default="all", max_length=32),
    limit: int = Query(default=100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HistoryListResponse:
    query = db.query(TranslationHistory).filter(TranslationHistory.user_id == current_user.id)
    if source_type and source_type != "all":
        query = query.filter(TranslationHistory.source_type == source_type)
    if q.strip():
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                TranslationHistory.input_text.ilike(like),
                TranslationHistory.output_text.ilike(like),
                TranslationHistory.recognized_sign.ilike(like),
            )
        )

    items = query.order_by(TranslationHistory.created_at.desc()).limit(limit).all()
    total = query.count()
    return HistoryListResponse(items=[serialize_history(i) for i in items], total=total)


@router.post("", response_model=HistoryItemResponse, status_code=status.HTTP_201_CREATED)
def create_history(
    payload: HistoryCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HistoryItemResponse:
    entry = TranslationHistory(
        user_id=current_user.id,
        source_type=payload.source_type,
        input_text=payload.input_text,
        output_text=payload.output_text,
        recognized_sign=payload.recognized_sign,
        confidence=payload.confidence,
        mode=payload.mode,
        language=payload.language,
        metadata_json=json.dumps(payload.metadata) if payload.metadata is not None else None,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return serialize_history(entry)


@router.get("/{item_id}", response_model=HistoryItemResponse)
def get_history_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HistoryItemResponse:
    entry = (
        db.query(TranslationHistory)
        .filter(TranslationHistory.id == item_id, TranslationHistory.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Translation entry not found.")
    return serialize_history(entry)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_history_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    entry = (
        db.query(TranslationHistory)
        .filter(TranslationHistory.id == item_id, TranslationHistory.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Translation entry not found.")
    db.delete(entry)
    db.commit()


@router.delete("", status_code=status.HTTP_200_OK)
def clear_all_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    deleted = db.query(TranslationHistory).filter(TranslationHistory.user_id == current_user.id).delete()
    db.commit()
    return {"deleted": deleted, "message": "Translation history cleared."}
