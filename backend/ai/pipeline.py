"""
End-to-end SignBridge AI pipeline with per-session temporal smoothing.
"""

from __future__ import annotations

import time
from collections import Counter, deque
from functools import lru_cache
from typing import Any

from ai.classifier import GESTURE_DISPLAY_TEXT, SUPPORTED_GEOMETRIC_GESTURES, GestureClassifier
from ai.detector import CV2_AVAILABLE, MP_AVAILABLE, HandLandmarkDetector
from config import get_settings


class SignBridgePipeline:
    def __init__(self) -> None:
        settings = get_settings()
        self.confidence_threshold = settings.confidence_threshold
        self.smoothing_window = max(1, settings.smoothing_window)

        self.detector = HandLandmarkDetector(max_num_hands=settings.max_num_hands)
        self.classifier = GestureClassifier(
            keras_path=settings.model_path,
            joblib_path=settings.fallback_model_path,
        )
        self._sessions: dict[str, deque[str | None]] = {}

    def _smooth(self, session_id: str, sign: str | None) -> tuple[str | None, float]:
        buf = self._sessions.get(session_id)
        if buf is None:
            buf = deque(maxlen=self.smoothing_window)
            self._sessions[session_id] = buf
            # Keep memory bounded if many sessions are created
            if len(self._sessions) > 64:
                oldest = next(iter(self._sessions))
                if oldest != session_id:
                    self._sessions.pop(oldest, None)

        buf.append(sign)
        non_null = [s for s in buf if s is not None]
        if not non_null:
            return None, 0.0

        winner, count = Counter(non_null).most_common(1)[0]
        stability = count / float(len(buf))
        return winner, round(stability, 3)

    def reset_session(self, session_id: str) -> None:
        self._sessions.pop(session_id, None)

    def process_frame_base64(
        self,
        image_base64: str,
        session_id: str = "default",
        include_landmarks: bool = True,
    ) -> dict[str, Any]:
        t0 = time.perf_counter()

        if not self.detector.is_ready:
            missing = []
            if not CV2_AVAILABLE:
                missing.append("opencv-python")
            if not MP_AVAILABLE:
                missing.append("mediapipe")
            detail = (
                f"Backend vision dependencies not ready ({', '.join(missing) or self.detector.mediapipe_mode}). "
                "Install requirements or switch to the clearly labelled Demo Mode."
            )
            return {
                "detected": False,
                "hands_count": 0,
                "hands": [],
                "recognized_sign": None,
                "display_text": None,
                "confidence": 0.0,
                "smoothed_sign": None,
                "stability": 0.0,
                "mode": "unavailable",
                "mode_label": "Vision Pipeline Unavailable",
                "pipeline_ready": False,
                "message": detail,
                "top_candidates": [],
                "processing_ms": round((time.perf_counter() - t0) * 1000.0, 2),
            }

        frame = self.detector.decode_base64_frame(image_base64)
        if frame is None:
            return {
                "detected": False,
                "hands_count": 0,
                "hands": [],
                "recognized_sign": None,
                "display_text": None,
                "confidence": 0.0,
                "smoothed_sign": None,
                "stability": 0.0,
                "mode": self.classifier.mode,
                "mode_label": self.classifier.mode_label,
                "pipeline_ready": True,
                "message": "Could not decode webcam frame image.",
                "top_candidates": [],
                "processing_ms": round((time.perf_counter() - t0) * 1000.0, 2),
            }

        hands = self.detector.detect_from_frame(frame)
        return self._build_response(hands, session_id=session_id, include_landmarks=include_landmarks, t0=t0)

    def process_landmarks(
        self,
        hands: list[dict[str, Any]],
        session_id: str = "default",
    ) -> dict[str, Any]:
        t0 = time.perf_counter()
        return self._build_response(hands, session_id=session_id, include_landmarks=True, t0=t0)

    def _build_response(
        self,
        hands: list[dict[str, Any]],
        session_id: str,
        include_landmarks: bool,
        t0: float,
    ) -> dict[str, Any]:
        if not hands:
            smoothed, stability = self._smooth(session_id, None)
            return {
                "detected": False,
                "hands_count": 0,
                "hands": [],
                "recognized_sign": None,
                "display_text": None,
                "confidence": 0.0,
                "smoothed_sign": smoothed,
                "stability": stability,
                "mode": self.classifier.mode,
                "mode_label": self.classifier.mode_label,
                "pipeline_ready": True,
                "message": "No hand detected. Keep your hand clearly framed with good lighting.",
                "top_candidates": [],
                "processing_ms": round((time.perf_counter() - t0) * 1000.0, 2),
            }

        pred = self.classifier.classify(hands)
        raw_sign = pred["sign"] if pred["confidence"] >= self.confidence_threshold else None
        smoothed_sign, stability = self._smooth(session_id, raw_sign)

        if raw_sign:
            message = f"Detected {pred['display_text']} ({int(pred['confidence'] * 100)}% confidence)."
        else:
            message = "Hand landmarks detected. Gesture not in supported static set or below confidence threshold."

        return {
            "detected": True,
            "hands_count": len(hands),
            "hands": hands if include_landmarks else [],
            "recognized_sign": raw_sign,
            "display_text": GESTURE_DISPLAY_TEXT.get(raw_sign, raw_sign.title()) if raw_sign else None,
            "confidence": pred["confidence"],
            "smoothed_sign": smoothed_sign,
            "stability": stability,
            "mode": pred["mode"],
            "mode_label": pred["mode_label"],
            "pipeline_ready": True,
            "message": message,
            "top_candidates": pred.get("top_candidates", []),
            "processing_ms": round((time.perf_counter() - t0) * 1000.0, 2),
        }

    def get_status(self, dataset_sample_count: int = 0) -> dict[str, Any]:
        gestures = (
            self.classifier.labels if self.classifier.is_trained_model_loaded else SUPPORTED_GEOMETRIC_GESTURES
        )
        if self.detector.is_ready and self.classifier.is_trained_model_loaded:
            note = "Full OpenCV + MediaPipe pipeline running with a trained ML classifier."
        elif self.detector.is_ready:
            note = (
                "OpenCV + MediaPipe hand landmark detection is active. No trained .keras/.joblib model was found, "
                "so predictions use the transparent Geometric Landmark Classifier for the documented vocabulary. "
                "Collect samples and run ai/train_model.py to train a custom ML model."
            )
        else:
            note = (
                "OpenCV/MediaPipe backend libraries are not yet ready in this environment. "
                "Client-side Landmark mode or clearly labelled Demo Mode remains available."
            )

        return {
            "opencv_available": CV2_AVAILABLE,
            "mediapipe_available": MP_AVAILABLE,
            "mediapipe_mode": self.detector.mediapipe_mode,
            "trained_model_loaded": self.classifier.is_trained_model_loaded,
            "model_type": self.classifier.model_type,
            "active_mode": self.classifier.mode if self.detector.is_ready else "unavailable",
            "active_mode_label": self.classifier.mode_label if self.detector.is_ready else "Demo / Client Fallback",
            "confidence_threshold": self.confidence_threshold,
            "supported_live_gestures": gestures,
            "dataset_sample_count": dataset_sample_count,
            "note": note,
        }


@lru_cache
def get_pipeline() -> SignBridgePipeline:
    return SignBridgePipeline()
