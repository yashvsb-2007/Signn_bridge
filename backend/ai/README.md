# SignBridge AI Pipeline

This directory contains the modular, transparent Indian Sign Language (ISL) gesture recognition pipeline:

1. **`detector.py`** — Decodes webcam frames with **OpenCV** and extracts up to 2 sets of 21 3D hand landmarks using **MediaPipe Hands**.
2. **`normalizer.py`** — Produces wrist-centered, scale-invariant 63-float landmark vectors (`normalize_hand_landmarks`) and geometric descriptors (`extract_hand_geometry`).
3. **`classifier.py`** — Runs either:
   - A trained **TensorFlow Keras** (`models/isl_classifier.keras`) or **scikit-learn MLP** (`models/isl_classifier.joblib`) model when present, **OR**
   - A transparent, documented **Geometric Landmark Classifier** covering static ISLRTC-aligned gestures (`NAMASTE`, `HELLO`, `HELP`, `YES`, `NO`, `ONE`–`NINE`).
4. **`pipeline.py`** — Orchestrates frame processing, confidence thresholding, and per-session temporal smoothing.
5. **`train_model.py`** — Trains a custom neural network classifier from real landmark samples collected via the Live Translator's **Collect Sample** tool.

> **Important honesty note:** SignBridge never generates random or fabricated AI predictions. When no trained model is present, the UI explicitly displays **Geometric Landmark Classifier**; when webcam/backend vision libraries are unavailable, the user must explicitly toggle **Demo Mode** (which shows a prominent warning banner).
