import math
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from ai.classifier import GestureClassifier  # noqa: E402
from ai.normalizer import normalize_hand_landmarks  # noqa: E402
from main import app  # noqa: E402


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def _make_hand(extended_fingers: set[str], thumb_up: bool = False) -> list[dict]:
    """Build synthetic 21-point MediaPipe landmarks for testing geometry & normalization."""
    pts = [{"x": 0.5, "y": 0.78, "z": 0.0} for _ in range(21)]
    # Thumb
    pts[1] = {"x": 0.44, "y": 0.72, "z": 0.0}
    pts[2] = {"x": 0.40, "y": 0.65, "z": 0.0}
    if "thumb" in extended_fingers or thumb_up:
        if thumb_up:
            pts[3] = {"x": 0.40, "y": 0.54, "z": 0.0}
            pts[4] = {"x": 0.40, "y": 0.44, "z": 0.0}
        else:
            pts[3] = {"x": 0.34, "y": 0.59, "z": 0.0}
            pts[4] = {"x": 0.28, "y": 0.53, "z": 0.0}
    else:
        pts[3] = {"x": 0.47, "y": 0.62, "z": 0.0}
        pts[4] = {"x": 0.52, "y": 0.63, "z": 0.0}

    finger_specs = [
        ("index", 5, 0.44),
        ("middle", 9, 0.49),
        ("ring", 13, 0.54),
        ("pinky", 17, 0.59),
    ]
    for name, base, x in finger_specs:
        pts[base] = {"x": x, "y": 0.58, "z": 0.0}
        if name in extended_fingers:
            pts[base + 1] = {"x": x, "y": 0.47, "z": 0.0}
            pts[base + 2] = {"x": x, "y": 0.39, "z": 0.0}
            pts[base + 3] = {"x": x, "y": 0.31, "z": 0.0}
        else:
            pts[base + 1] = {"x": x, "y": 0.55, "z": 0.0}
            pts[base + 2] = {"x": x, "y": 0.61, "z": 0.0}
            pts[base + 3] = {"x": x, "y": 0.65, "z": 0.0}
    return pts


def test_health_and_pipeline_status(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    status_res = client.get("/api/translate/status")
    assert status_res.status_code == 200
    data = status_res.json()
    assert "supported_live_gestures" in data
    assert "NAMASTE" in data["supported_live_gestures"]


def test_normalizer_translation_and_scale_invariant():
    h1 = _make_hand({"index"})
    h2 = [{"x": p["x"] * 1.5 + 0.2, "y": p["y"] * 1.5 - 0.1, "z": p["z"] * 1.5} for p in h1]
    v1 = normalize_hand_landmarks(h1)
    v2 = normalize_hand_landmarks(h2)
    assert v1.shape == (63,)
    assert all(math.isclose(float(a), float(b), abs_tol=1e-4) for a, b in zip(v1, v2))


def test_geometric_classifier_recognizes_core_signs():
    clf = GestureClassifier(keras_path="nonexistent_model.keras")
    res_one = clf.classify([{"handedness": "Right", "score": 0.99, "landmarks": _make_hand({"index"})}])
    assert res_one["sign"] == "ONE"
    assert res_one["confidence"] > 0.7

    res_two = clf.classify([{"handedness": "Right", "score": 0.99, "landmarks": _make_hand({"index", "middle"})}])
    assert res_two["sign"] == "TWO"

    res_yes = clf.classify([{"handedness": "Right", "score": 0.99, "landmarks": _make_hand(set(), thumb_up=True)}])
    assert res_yes["sign"] == "YES"


def test_dictionary_and_text_to_sign_flags_unsupported(client: TestClient):
    d_res = client.get("/api/dictionary?q=namaste")
    assert d_res.status_code == 200
    assert d_res.json()["total"] >= 1

    t_res = client.post(
        "/api/translate/text-to-sign",
        json={"text": "Hello thank you quantumxyz", "language": "ISL"},
    )
    assert t_res.status_code == 200
    payload = t_res.json()
    assert payload["supported_count"] >= 2
    assert "quantumxyz" in [w.lower() for w in payload["unsupported_words"]]


def test_auth_history_and_dashboard_flow(client: TestClient):
    email = "pytest.signbridge@example.com"
    reg = client.post(
        "/api/auth/register",
        json={"full_name": "Test Learner", "email": email, "password": "StrongPassword123!"},
    )
    assert reg.status_code in (201, 409)
    if reg.status_code == 409:
        login = client.post("/api/auth/login", json={"email": email, "password": "StrongPassword123!"})
        assert login.status_code == 200
        token = login.json()["access_token"]
    else:
        token = reg.json()["access_token"]

    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == email

    created = client.post(
        "/api/history",
        json={
            "source_type": "live",
            "input_text": "NAMASTE",
            "output_text": "Namaste",
            "recognized_sign": "NAMASTE",
            "confidence": 0.91,
            "mode": "geometric",
            "language": "ISL",
        },
        headers=headers,
    )
    assert created.status_code == 201
    item_id = created.json()["id"]

    hist = client.get("/api/history", headers=headers)
    assert hist.status_code == 200
    assert any(i["id"] == item_id for i in hist.json()["items"])

    dash = client.get("/api/dashboard/stats", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["total_translations"] >= 1

    del_res = client.delete(f"/api/history/{item_id}", headers=headers)
    assert del_res.status_code == 204
