"""
Gesture classification module for SignBridge.

Supports three honest operating modes:
1. `model`     – Trained ML classifier loaded from disk (Keras `.keras` or scikit-learn `.joblib`)
2. `geometric` – Transparent, rule-based 3D hand landmark geometry classifier for a strictly
                 documented vocabulary of static ISL-aligned gestures
3. `unavailable` / explicit client Demo Mode – Never produces fake random predictions
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import numpy as np

from ai.normalizer import extract_hand_geometry, normalize_hand_landmarks

SUPPORTED_GEOMETRIC_GESTURES = [
    "NAMASTE",
    "HELLO",
    "HELP",
    "YES",
    "NO",
    "ONE",
    "TWO",
    "THREE",
    "FOUR",
    "FIVE",
    "SIX",
    "SEVEN",
    "EIGHT",
    "NINE",
]

GESTURE_DISPLAY_TEXT = {
    "NAMASTE": "Namaste",
    "HELLO": "Hello",
    "HELP": "Help",
    "YES": "Yes (Good)",
    "NO": "No (Closed Fist)",
    "ONE": "One (1)",
    "TWO": "Two (2)",
    "THREE": "Three (3)",
    "FOUR": "Four (4)",
    "FIVE": "Five (5)",
    "SIX": "Six (6)",
    "SEVEN": "Seven (7)",
    "EIGHT": "Eight (8)",
    "NINE": "Nine (9)",
}


class GestureClassifier:
    """Loads a trained ML model if present; otherwise uses documented geometric classification."""

    def __init__(self, keras_path: str, joblib_path: str | None = None) -> None:
        self.keras_path = Path(keras_path)
        self.models_dir = self.keras_path.parent
        self.joblib_path = Path(joblib_path) if joblib_path else self.models_dir / "isl_classifier.joblib"
        self.labels_path = self.models_dir / "labels.json"

        self._keras_model = None
        self._sklearn_model = None
        self.labels: list[str] = list(SUPPORTED_GEOMETRIC_GESTURES)
        self.model_type = "none"

        self._try_load_models()

    def _try_load_models(self) -> None:
        labels: list[str] | None = None
        if self.labels_path.exists():
            try:
                loaded = json.loads(self.labels_path.read_text(encoding="utf-8"))
                if isinstance(loaded, list) and all(isinstance(x, str) for x in loaded):
                    labels = loaded
            except Exception:
                labels = None

        # 1. Try TensorFlow Keras model if installed & present
        if self.keras_path.exists() and labels:
            try:
                import tensorflow as tf  # type: ignore

                self._keras_model = tf.keras.models.load_model(str(self.keras_path))
                self.labels = labels
                self.model_type = "tensorflow_keras"
                return
            except Exception:
                self._keras_model = None

        # 2. Try scikit-learn joblib model if present
        candidate_joblib = self.joblib_path
        if candidate_joblib.suffix == ".npz":
            candidate_joblib = candidate_joblib.with_suffix(".joblib")
        if candidate_joblib.exists() and labels:
            try:
                import joblib  # type: ignore

                self._sklearn_model = joblib.load(str(candidate_joblib))
                self.labels = labels
                self.model_type = "sklearn_mlp"
                return
            except Exception:
                self._sklearn_model = None

    @property
    def is_trained_model_loaded(self) -> bool:
        return self._keras_model is not None or self._sklearn_model is not None

    @property
    def mode(self) -> str:
        return "model" if self.is_trained_model_loaded else "geometric"

    @property
    def mode_label(self) -> str:
        if self._keras_model is not None:
            return "Trained TensorFlow Model"
        if self._sklearn_model is not None:
            return "Trained Landmark ML Model"
        return "Geometric Landmark Classifier"

    def reload(self) -> None:
        self._keras_model = None
        self._sklearn_model = None
        self.model_type = "none"
        self.labels = list(SUPPORTED_GEOMETRIC_GESTURES)
        self._try_load_models()

    def classify(self, hands: list[dict[str, Any]]) -> dict[str, Any]:
        """Classify 1 or 2 detected hands into a supported ISL gesture with honest confidence."""
        if not hands:
            return {
                "sign": None,
                "display_text": None,
                "confidence": 0.0,
                "mode": self.mode,
                "mode_label": self.mode_label,
                "top_candidates": [],
            }

        # Check two-hand iconic poses first (even if single-hand ML model is loaded)
        if len(hands) >= 2:
            two_hand = self._classify_two_hands(hands[0]["landmarks"], hands[1]["landmarks"])
            if two_hand is not None and two_hand["confidence"] >= 0.72:
                return {
                    **two_hand,
                    "mode": "geometric" if not self.is_trained_model_loaded else "model",
                    "mode_label": self.mode_label,
                }

        # Trained ML model inference on primary hand
        if self.is_trained_model_loaded:
            return self._classify_with_model(hands[0]["landmarks"])

        # Transparent geometric prototype classifier
        return self._classify_geometric(hands[0]["landmarks"])

    def _classify_with_model(self, landmarks: list[dict[str, Any]]) -> dict[str, Any]:
        vec = normalize_hand_landmarks(landmarks).reshape(1, -1)
        if self._keras_model is not None:
            probs = np.asarray(self._keras_model.predict(vec, verbose=0)[0], dtype=np.float32)
        else:
            probs = np.asarray(self._sklearn_model.predict_proba(vec)[0], dtype=np.float32)

        order = np.argsort(probs)[::-1]
        top_idx = int(order[0])
        top_label = self.labels[top_idx]
        top_conf = float(probs[top_idx])

        candidates = [
            {
                "sign": self.labels[int(i)],
                "display_text": GESTURE_DISPLAY_TEXT.get(self.labels[int(i)], self.labels[int(i)].title()),
                "confidence": round(float(probs[int(i)]), 4),
            }
            for i in order[:3]
        ]
        return {
            "sign": top_label,
            "display_text": GESTURE_DISPLAY_TEXT.get(top_label, top_label.title()),
            "confidence": round(top_conf, 4),
            "mode": "model",
            "mode_label": self.mode_label,
            "top_candidates": candidates,
        }

    def _classify_two_hands(
        self, lm_a: list[dict[str, Any]], lm_b: list[dict[str, Any]]
    ) -> dict[str, Any] | None:
        ga = extract_hand_geometry(lm_a)
        gb = extract_hand_geometry(lm_b)

        pa, pb = ga["palm_center"], gb["palm_center"]
        avg_palm = max((ga["palm_size"] + gb["palm_size"]) * 0.5, 1e-4)
        palm_dist = math.hypot(pa[0] - pb[0], pa[1] - pb[1]) / avg_palm

        ext_a = sum(1 for k in ("index", "middle", "ring", "pinky") if ga["extended"][k])
        ext_b = sum(1 for k in ("index", "middle", "ring", "pinky") if gb["extended"][k])

        # NAMASTE: both palms close together, upright, most fingers extended
        if palm_dist < 0.95 and ext_a >= 3 and ext_b >= 3 and ga["upright"] and gb["upright"]:
            proximity_score = max(0.0, min(1.0, (1.05 - palm_dist) / 0.7))
            conf = round(0.72 + 0.24 * proximity_score, 4)
            return {
                "sign": "NAMASTE",
                "display_text": GESTURE_DISPLAY_TEXT["NAMASTE"],
                "confidence": conf,
                "top_candidates": [
                    {"sign": "NAMASTE", "display_text": "Namaste", "confidence": conf},
                    {"sign": "HELLO", "display_text": "Hello", "confidence": round(max(0.05, 1.0 - conf), 4)},
                ],
            }

        # HELP: one flat open hand below, one closed fist resting above it
        a_flat_b_fist = ext_a >= 3 and ext_b <= 1 and pa[1] > pb[1] + 0.15 * avg_palm
        b_flat_a_fist = ext_b >= 3 and ext_a <= 1 and pb[1] > pa[1] + 0.15 * avg_palm
        if (a_flat_b_fist or b_flat_a_fist) and palm_dist < 1.65:
            conf = round(max(0.72, min(0.9, 0.92 - 0.1 * palm_dist)), 4)
            return {
                "sign": "HELP",
                "display_text": GESTURE_DISPLAY_TEXT["HELP"],
                "confidence": conf,
                "top_candidates": [
                    {"sign": "HELP", "display_text": "Help", "confidence": conf},
                ],
            }

        return None

    def _classify_geometric(self, landmarks: list[dict[str, Any]]) -> dict[str, Any]:
        g = extract_hand_geometry(landmarks)
        ext = g["extended"]
        pinch = g["pinch_distances"]

        t, i, m, r, p = ext["thumb"], ext["index"], ext["middle"], ext["ring"], ext["pinky"]
        four_fingers_up = i and m and r and p

        candidates: list[tuple[str, float]] = []

        # ISL numbers 6–9 (thumb tip touching pinky / ring / middle / index tip)
        if pinch["pinky"] < 0.42 and i and m and r:
            candidates.append(("SIX", round(min(0.93, 0.72 + (0.45 - pinch["pinky"]) * 0.55), 4)))
        if pinch["ring"] < 0.42 and i and m and p:
            candidates.append(("SEVEN", round(min(0.93, 0.72 + (0.45 - pinch["ring"]) * 0.55), 4)))
        if pinch["middle"] < 0.42 and i and r and p:
            candidates.append(("EIGHT", round(min(0.93, 0.72 + (0.45 - pinch["middle"]) * 0.55), 4)))
        if pinch["index"] < 0.42 and m and r and p:
            candidates.append(("NINE", round(min(0.93, 0.72 + (0.45 - pinch["index"]) * 0.55), 4)))

        # Numbers 1–5 & core greetings
        if i and not m and not r and not p and not t:
            candidates.append(("ONE", 0.90))
        elif i and m and not r and not p and not t:
            candidates.append(("TWO", 0.89))
        elif (t and i and m and not r and not p) or (i and m and r and not p and not t):
            # Official ISLRTC uses thumb+index+middle; some learners show index+middle+ring
            conf = 0.88 if (t and i and m) else 0.76
            candidates.append(("THREE", conf))
        elif four_fingers_up and not t:
            candidates.append(("FOUR", 0.87))
        elif four_fingers_up and t:
            # Open palm: raised palm near upper frame maps to HELLO; centered spread palm suggests FIVE
            if g["wrist_pos"][1] < 0.56 and g["index_middle_spread"] < 0.55:
                candidates.append(("HELLO", 0.84))
                candidates.append(("FIVE", 0.68))
            else:
                candidates.append(("FIVE", 0.86))
                candidates.append(("HELLO", 0.71))
        elif t and not i and not m and not r and not p and g["thumb_up"]:
            candidates.append(("YES", 0.85))
        elif not t and not i and not m and not r and not p:
            candidates.append(("NO", 0.74))

        if not candidates:
            return {
                "sign": None,
                "display_text": None,
                "confidence": 0.0,
                "mode": "geometric",
                "mode_label": self.mode_label,
                "top_candidates": [],
            }

        candidates.sort(key=lambda item: item[1], reverse=True)
        top_sign, top_conf = candidates[0]
        return {
            "sign": top_sign,
            "display_text": GESTURE_DISPLAY_TEXT.get(top_sign, top_sign.title()),
            "confidence": top_conf,
            "mode": "geometric",
            "mode_label": self.mode_label,
            "top_candidates": [
                {
                    "sign": s,
                    "display_text": GESTURE_DISPLAY_TEXT.get(s, s.title()),
                    "confidence": c,
                }
                for s, c in candidates[:3]
            ],
        }
