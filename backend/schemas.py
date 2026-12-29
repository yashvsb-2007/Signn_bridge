from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


# --- Auth ---
class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        email = v.strip().lower()
        if "@" not in email or "." not in email.split("@")[-1]:
            raise ValueError("Please enter a valid email address.")
        return email

    @field_validator("full_name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class ForgotPasswordRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10, max_length=256)
    new_password: str = Field(min_length=8, max_length=128)


class UserProfileResponse(BaseModel):
    id: int
    full_name: str
    email: str
    preferred_language: str
    speech_rate: float
    speech_pitch: float
    auto_speak: bool
    high_contrast: bool
    large_text: bool
    reduce_motion: bool
    theme: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    preferred_language: Literal["ISL", "ISL-EN", "EN"] | None = None
    speech_rate: float | None = Field(default=None, ge=0.5, le=2.0)
    speech_pitch: float | None = Field(default=None, ge=0.5, le=2.0)
    auto_speak: bool | None = None
    high_contrast: bool | None = None
    large_text: bool | None = None
    reduce_motion: bool | None = None
    theme: Literal["light", "dark", "system"] | None = None


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfileResponse


# --- Dictionary ---
class DictionaryEntryResponse(BaseModel):
    id: int
    slug: str
    word: str
    category: str
    difficulty: str
    hand_count: int
    handshape: str
    location: str
    movement: str
    non_manual_signal: str
    description: str
    usage_example: str
    reference_url: str
    visual_key: str
    aliases: list[str] = []
    is_verified: bool
    supported_in_live: bool


class DictionaryListResponse(BaseModel):
    items: list[DictionaryEntryResponse]
    total: int
    categories: list[dict[str, Any]]


# --- History ---
class HistoryCreateRequest(BaseModel):
    source_type: Literal["live", "text_to_sign", "voice_to_text"]
    input_text: str = Field(default="", max_length=4000)
    output_text: str = Field(min_length=1, max_length=4000)
    recognized_sign: str | None = Field(default=None, max_length=120)
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    mode: Literal["model", "geometric", "demo", "dictionary", "speech"] = "dictionary"
    language: str = Field(default="ISL", max_length=20)
    metadata: dict[str, Any] | None = None


class HistoryItemResponse(BaseModel):
    id: int
    source_type: str
    input_text: str
    output_text: str
    recognized_sign: str | None
    confidence: float | None
    mode: str
    language: str
    metadata: dict[str, Any] | None = None
    created_at: datetime


class HistoryListResponse(BaseModel):
    items: list[HistoryItemResponse]
    total: int


# --- AI & Translation ---
class LiveFrameRequest(BaseModel):
    image_base64: str = Field(min_length=20)
    session_id: str = Field(default="default", max_length=64)
    include_landmarks: bool = True


class HandLandmarkPoint(BaseModel):
    x: float
    y: float
    z: float


class DetectedHand(BaseModel):
    handedness: str
    score: float
    landmarks: list[HandLandmarkPoint]


class LiveLandmarksRequest(BaseModel):
    hands: list[DetectedHand]
    session_id: str = Field(default="default", max_length=64)


class LiveTranslationResponse(BaseModel):
    detected: bool
    hands_count: int
    hands: list[DetectedHand]
    recognized_sign: str | None
    display_text: str | None
    confidence: float
    smoothed_sign: str | None
    stability: float
    mode: str
    mode_label: str
    pipeline_ready: bool
    message: str
    top_candidates: list[dict[str, Any]] = []
    processing_ms: float = 0.0


class TextToSignRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    language: str = Field(default="ISL", max_length=20)


class SignTokenResult(BaseModel):
    token: str
    matched_word: str | None
    supported: bool
    entry: DictionaryEntryResponse | None = None
    reason: str | None = None


class TextToSignResponse(BaseModel):
    input_text: str
    language: str
    tokens: list[SignTokenResult]
    supported_count: int
    unsupported_count: int
    unsupported_words: list[str]
    coverage_percent: float


class CollectSampleRequest(BaseModel):
    label: str = Field(min_length=1, max_length=64)
    handedness: str = Field(default="Right", max_length=32)
    landmarks: list[HandLandmarkPoint] = Field(min_length=21, max_length=21)


class PipelineStatusResponse(BaseModel):
    opencv_available: bool
    mediapipe_available: bool
    mediapipe_mode: str
    trained_model_loaded: bool
    model_type: str
    active_mode: str
    active_mode_label: str
    confidence_threshold: float
    supported_live_gestures: list[str]
    dataset_sample_count: int
    note: str


# --- Dashboard ---
class DashboardStatsResponse(BaseModel):
    total_translations: int
    live_count: int
    text_to_sign_count: int
    voice_to_text_count: int
    supported_dictionary_count: int
    supported_live_count: int
    recent_activity: list[HistoryItemResponse]
    frequently_used_signs: list[dict[str, Any]]
    activity_last_7_days: list[dict[str, Any]]
