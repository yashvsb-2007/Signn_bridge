"""
OpenCV + MediaPipe hand landmark detector with graceful degradation reporting.
"""

from __future__ import annotations

import base64
from typing import Any

import numpy as np

try:
    import cv2  # type: ignore

    CV2_AVAILABLE = True
except Exception:
    cv2 = None  # type: ignore
    CV2_AVAILABLE = False

try:
    import mediapipe as mp  # type: ignore

    MP_AVAILABLE = True
except Exception:
    mp = None  # type: ignore
    MP_AVAILABLE = False


class HandLandmarkDetector:
    """Wraps OpenCV frame decoding and MediaPipe Hands landmark detection."""

    def __init__(self, max_num_hands: int = 2, min_detection_confidence: float = 0.55) -> None:
        self.max_num_hands = max_num_hands
        self.min_detection_confidence = min_detection_confidence
        self._hands = None
        self.mediapipe_mode = "unavailable"

        if MP_AVAILABLE and hasattr(mp, "solutions") and hasattr(mp.solutions, "hands"):
            try:
                self._hands = mp.solutions.hands.Hands(
                    static_image_mode=False,
                    max_num_hands=max_num_hands,
                    min_detection_confidence=min_detection_confidence,
                    min_tracking_confidence=0.5,
                )
                self.mediapipe_mode = "solutions_hands"
            except Exception as exc:  # pragma: no cover
                self._hands = None
                self.mediapipe_mode = f"init_error:{type(exc).__name__}"
        elif MP_AVAILABLE:
            self.mediapipe_mode = "tasks_only_no_task_file"

    @property
    def is_ready(self) -> bool:
        return CV2_AVAILABLE and self._hands is not None

    def decode_base64_frame(self, image_base64: str) -> np.ndarray | None:
        if not CV2_AVAILABLE:
            return None
        payload = image_base64.strip()
        if "," in payload and payload.lower().startswith("data:image"):
            payload = payload.split(",", 1)[1]
        try:
            raw_bytes = base64.b64decode(payload, validate=False)
            np_buf = np.frombuffer(raw_bytes, dtype=np.uint8)
            frame = cv2.imdecode(np_buf, cv2.IMREAD_COLOR)
            return frame
        except Exception:
            return None

    def detect_from_frame(self, frame_bgr: np.ndarray) -> list[dict[str, Any]]:
        if not self.is_ready or frame_bgr is None:
            return []

        # Downscale very large frames for responsive real-time latency
        h, w = frame_bgr.shape[:2]
        if max(h, w) > 960:
            scale = 960.0 / float(max(h, w))
            frame_bgr = cv2.resize(frame_bgr, (int(w * scale), int(h * scale)))

        rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        results = self._hands.process(rgb)

        hands_out: list[dict[str, Any]] = []
        if not results or not getattr(results, "multi_hand_landmarks", None):
            return hands_out

        handedness_list = getattr(results, "multi_handedness", None) or []
        for idx, hand_lm in enumerate(results.multi_hand_landmarks):
            label = "Unknown"
            score = 0.0
            if idx < len(handedness_list) and handedness_list[idx].classification:
                cls = handedness_list[idx].classification[0]
                label = str(cls.label)
                score = float(cls.score)

            landmarks = [
                {"x": round(float(pt.x), 5), "y": round(float(pt.y), 5), "z": round(float(pt.z), 5)}
                for pt in hand_lm.landmark
            ]
            hands_out.append(
                {
                    "handedness": label,
                    "score": round(score, 4),
                    "landmarks": landmarks,
                }
            )
        return hands_out

    def close(self) -> None:
        if self._hands is not None:
            try:
                self._hands.close()
            except Exception:
                pass
            self._hands = None
