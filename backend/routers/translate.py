import json
import re

from fastapi import APIRouter, Depends, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from ai import get_pipeline
from ai.normalizer import normalize_hand_landmarks
from database import get_db
from models import LandmarkSample, SignDictionaryEntry, User
from routers.dictionary import serialize_entry
from schemas import (
    CollectSampleRequest,
    LiveFrameRequest,
    LiveLandmarksRequest,
    LiveTranslationResponse,
    PipelineStatusResponse,
    SignTokenResult,
    TextToSignRequest,
    TextToSignResponse,
)
from security import get_optional_user

router = APIRouter(prefix="/api/translate", tags=["Translation & AI"])


def _normalize_token(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()


def _build_dictionary_lookup(db: Session) -> tuple[dict[str, SignDictionaryEntry], int]:
    entries = db.query(SignDictionaryEntry).all()
    lookup: dict[str, SignDictionaryEntry] = {}
    max_words = 1

    for entry in entries:
        key = _normalize_token(entry.word)
        if key:
            lookup[key] = entry
            max_words = max(max_words, len(key.split()))
        try:
            aliases = json.loads(entry.aliases_json or "[]")
        except Exception:
            aliases = []
        for alias in aliases:
            akey = _normalize_token(str(alias))
            if akey and akey not in lookup:
                lookup[akey] = entry
                max_words = max(max_words, len(akey.split()))

    return lookup, max_words


@router.get("/status", response_model=PipelineStatusResponse)
def pipeline_status(db: Session = Depends(get_db)) -> PipelineStatusResponse:
    pipeline = get_pipeline()
    sample_count = db.query(LandmarkSample).count()
    return PipelineStatusResponse(**pipeline.get_status(dataset_sample_count=sample_count))


@router.post("/live", response_model=LiveTranslationResponse)
def translate_live_frame(payload: LiveFrameRequest) -> LiveTranslationResponse:
    pipeline = get_pipeline()
    result = pipeline.process_frame_base64(
        image_base64=payload.image_base64,
        session_id=payload.session_id,
        include_landmarks=payload.include_landmarks,
    )
    return LiveTranslationResponse(**result)


@router.post("/landmarks", response_model=LiveTranslationResponse)
def translate_live_landmarks(payload: LiveLandmarksRequest) -> LiveTranslationResponse:
    pipeline = get_pipeline()
    hands_dicts = [h.model_dump() for h in payload.hands]
    result = pipeline.process_landmarks(hands=hands_dicts, session_id=payload.session_id)
    return LiveTranslationResponse(**result)


@router.post("/reset-session")
def reset_live_session(session_id: str = "default") -> dict:
    get_pipeline().reset_session(session_id)
    return {"message": "Session smoothing buffer reset.", "session_id": session_id}


@router.post("/text-to-sign", response_model=TextToSignResponse)
def text_to_sign(payload: TextToSignRequest, db: Session = Depends(get_db)) -> TextToSignResponse:
    lookup, max_words = _build_dictionary_lookup(db)
    raw_words = re.findall(r"[A-Za-z0-9']+|[.,!?]", payload.text)
    words = [w for w in raw_words if re.match(r"^[A-Za-z0-9']+$", w)]

    tokens: list[SignTokenResult] = []
    unsupported_words: list[str] = []
    idx = 0

    while idx < len(words):
        matched_entry: SignDictionaryEntry | None = None
        matched_len = 0

        # Greedy longest-phrase match first (e.g., "thank you", "good morning", "i need help")
        for span in range(min(max_words, len(words) - idx), 0, -1):
            candidate = _normalize_token(" ".join(words[idx : idx + span]))
            if candidate in lookup:
                matched_entry = lookup[candidate]
                matched_len = span
                break

        if matched_entry is not None:
            raw_phrase = " ".join(words[idx : idx + matched_len])
            tokens.append(
                SignTokenResult(
                    token=raw_phrase,
                    matched_word=matched_entry.word,
                    supported=True,
                    entry=serialize_entry(matched_entry),
                )
            )
            idx += matched_len
        else:
            w = words[idx]
            tokens.append(
                SignTokenResult(
                    token=w,
                    matched_word=None,
                    supported=False,
                    entry=None,
                    reason="No verified ISL asset available in the dictionary yet.",
                )
            )
            if w.lower() not in [u.lower() for u in unsupported_words]:
                unsupported_words.append(w)
            idx += 1

    supported_count = sum(1 for t in tokens if t.supported)
    unsupported_count = sum(1 for t in tokens if not t.supported)
    coverage = (supported_count / len(tokens) * 100.0) if tokens else 0.0

    return TextToSignResponse(
        input_text=payload.text,
        language=payload.language,
        tokens=tokens,
        supported_count=supported_count,
        unsupported_count=unsupported_count,
        unsupported_words=unsupported_words,
        coverage_percent=round(coverage, 1),
    )


@router.post("/collect-sample", status_code=status.HTTP_201_CREATED)
def collect_landmark_sample(
    payload: CollectSampleRequest,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> dict:
    lm_dicts = [p.model_dump() for p in payload.landmarks]
    vec = normalize_hand_landmarks(lm_dicts).tolist()
    label = payload.label.strip().upper().replace(" ", "_")

    sample = LandmarkSample(
        user_id=current_user.id if current_user else None,
        label=label,
        handedness=payload.handedness,
        features_json=json.dumps([round(float(x), 6) for x in vec]),
    )
    db.add(sample)
    db.commit()

    total_for_label = db.query(LandmarkSample).filter(LandmarkSample.label == label).count()
    return {
        "message": f"Saved landmark sample for '{label}'.",
        "label": label,
        "label_count": total_for_label,
    }


@router.get("/dataset-stats")
def dataset_stats(db: Session = Depends(get_db)) -> dict:
    rows = (
        db.query(LandmarkSample.label, func.count(LandmarkSample.id))
        .group_by(LandmarkSample.label)
        .order_by(LandmarkSample.label.asc())
        .all()
    )
    classes = [{"label": lbl, "count": cnt} for lbl, cnt in rows]
    return {"total_samples": sum(c["count"] for c in classes), "classes": classes}
