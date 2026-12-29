from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)

    preferred_language: Mapped[str] = mapped_column(String(20), default="ISL", nullable=False)
    speech_rate: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    speech_pitch: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    auto_speak: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    high_contrast: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    large_text: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    reduce_motion: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    theme: Mapped[str] = mapped_column(String(20), default="light", nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    translations: Mapped[list["TranslationHistory"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    landmark_samples: Mapped[list["LandmarkSample"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    reset_tokens: Mapped[list["PasswordResetToken"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class TranslationHistory(Base):
    __tablename__ = "translation_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)

    # One of: live, text_to_sign, voice_to_text
    source_type: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    input_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    output_text: Mapped[str] = mapped_column(Text, nullable=False)
    recognized_sign: Mapped[str | None] = mapped_column(String(120), nullable=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    # One of: model, geometric, demo, dictionary, speech
    mode: Mapped[str] = mapped_column(String(32), default="dictionary", nullable=False)
    language: Mapped[str] = mapped_column(String(20), default="ISL", nullable=False)
    metadata_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, index=True, nullable=False)

    user: Mapped["User"] = relationship(back_populates="translations")


class SignDictionaryEntry(Base):
    __tablename__ = "sign_dictionary"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    word: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(20), default="Beginner", nullable=False)
    hand_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    handshape: Mapped[str] = mapped_column(String(255), nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False)
    movement: Mapped[str] = mapped_column(String(255), nullable=False)
    non_manual_signal: Mapped[str] = mapped_column(String(255), default="Neutral, natural expression", nullable=False)

    description: Mapped[str] = mapped_column(Text, nullable=False)
    usage_example: Mapped[str] = mapped_column(Text, nullable=False)
    reference_url: Mapped[str] = mapped_column(String(500), default="https://islrtc.nic.in/", nullable=False)
    visual_key: Mapped[str] = mapped_column(String(80), nullable=False)
    aliases_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)

    is_verified: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    supported_in_live: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class LandmarkSample(Base):
    __tablename__ = "landmark_samples"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    label: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    handedness: Mapped[str] = mapped_column(String(32), default="Right", nullable=False)
    features_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    user: Mapped["User | None"] = relationship(back_populates="landmark_samples")


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token_hash: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    user: Mapped["User"] = relationship(back_populates="reset_tokens")
