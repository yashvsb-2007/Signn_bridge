"""
Train a real ISL hand-landmark gesture classifier from collected samples in SQLite.

Usage (from backend/ directory):
    python -m ai.train_model

Produces:
    - ai/models/isl_classifier.keras   (if TensorFlow is installed)
    - ai/models/isl_classifier.joblib  (scikit-learn MLP fallback, always fast & lightweight)
    - ai/models/labels.json
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import SessionLocal  # noqa: E402
from models import LandmarkSample  # noqa: E402

MODELS_DIR = Path(__file__).resolve().parent / "models"


def load_dataset() -> tuple[np.ndarray, np.ndarray, list[str]]:
    db = SessionLocal()
    try:
        rows = db.query(LandmarkSample).all()
    finally:
        db.close()

    if len(rows) < 20:
        raise RuntimeError(
            f"Found only {len(rows)} landmark samples in SQLite. "
            "Collect at least 20+ samples across 2+ classes using Live Translator -> Collect Sample."
        )

    labels = sorted({row.label.strip().upper() for row in rows})
    if len(labels) < 2:
        raise RuntimeError("Need samples from at least 2 distinct gesture classes to train a classifier.")

    label_to_idx = {label: i for i, label in enumerate(labels)}
    x_list = []
    y_list = []
    for row in rows:
        feats = json.loads(row.features_json)
        if isinstance(feats, list) and len(feats) == 63:
            x_list.append(feats)
            y_list.append(label_to_idx[row.label.strip().upper()])

    return np.asarray(x_list, dtype=np.float32), np.asarray(y_list, dtype=np.int64), labels


def train_sklearn_mlp(X: np.ndarray, y: np.ndarray, labels: list[str]) -> float:
    import joblib
    from sklearn.model_selection import train_test_split
    from sklearn.neural_network import MLPClassifier
    from sklearn.metrics import accuracy_score

    X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    clf = MLPClassifier(
        hidden_layer_sizes=(128, 64),
        activation="relu",
        max_iter=400,
        random_state=42,
        early_stopping=True,
    )
    clf.fit(X_train, y_train)
    acc = float(accuracy_score(y_val, clf.predict(X_val)))

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(clf, MODELS_DIR / "isl_classifier.joblib")
    (MODELS_DIR / "labels.json").write_text(json.dumps(labels, indent=2), encoding="utf-8")
    print(f"Saved scikit-learn MLP model -> {MODELS_DIR / 'isl_classifier.joblib'} (val acc: {acc:.3f})")
    return acc


def train_keras_mlp(X: np.ndarray, y: np.ndarray, labels: list[str]) -> float | None:
    try:
        import tensorflow as tf  # type: ignore
    except ImportError:
        print("TensorFlow not installed; skipping .keras export (using scikit-learn MLP).")
        return None

    from sklearn.model_selection import train_test_split

    X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    model = tf.keras.Sequential(
        [
            tf.keras.layers.Input(shape=(63,)),
            tf.keras.layers.Dense(128, activation="relu"),
            tf.keras.layers.Dropout(0.25),
            tf.keras.layers.Dense(64, activation="relu"),
            tf.keras.layers.Dropout(0.15),
            tf.keras.layers.Dense(len(labels), activation="softmax"),
        ]
    )
    model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
    model.fit(X_train, y_train, validation_data=(X_val, y_val), epochs=50, batch_size=16, verbose=0)
    _, acc = model.evaluate(X_val, y_val, verbose=0)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    model.save(MODELS_DIR / "isl_classifier.keras")
    (MODELS_DIR / "labels.json").write_text(json.dumps(labels, indent=2), encoding="utf-8")
    print(f"Saved TensorFlow Keras model -> {MODELS_DIR / 'isl_classifier.keras'} (val acc: {acc:.3f})")
    return float(acc)


def main() -> None:
    X, y, labels = load_dataset()
    print(f"Loaded {len(X)} samples across {len(labels)} classes: {labels}")
    keras_acc = train_keras_mlp(X, y, labels)
    sklearn_acc = train_sklearn_mlp(X, y, labels)
    print(f"Training complete. Keras={keras_acc}, scikit-learn={sklearn_acc:.3f}")


if __name__ == "__main__":
    main()
