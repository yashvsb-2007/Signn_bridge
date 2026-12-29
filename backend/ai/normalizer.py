"""
Landmark normalization & geometric feature extraction for SignBridge ISL pipeline.

MediaPipe hand landmark indices:
0: WRIST
1-4: THUMB (CMC, MCP, IP, TIP)
5-8: INDEX (MCP, PIP, DIP, TIP)
9-12: MIDDLE (MCP, PIP, DIP, TIP)
13-16: RING (MCP, PIP, DIP, TIP)
17-20: PINKY (MCP, PIP, DIP, TIP)
"""

from __future__ import annotations

import math
from typing import Sequence

import numpy as np

WRIST = 0
THUMB_CMC, THUMB_MCP, THUMB_IP, THUMB_TIP = 1, 2, 3, 4
INDEX_MCP, INDEX_PIP, INDEX_DIP, INDEX_TIP = 5, 6, 7, 8
MIDDLE_MCP, MIDDLE_PIP, MIDDLE_DIP, MIDDLE_TIP = 9, 10, 11, 12
RING_MCP, RING_PIP, RING_DIP, RING_TIP = 13, 14, 15, 16
PINKY_MCP, PINKY_PIP, PINKY_DIP, PINKY_TIP = 17, 18, 19, 20

FINGER_TIPS = [THUMB_TIP, INDEX_TIP, MIDDLE_TIP, RING_TIP, PINKY_TIP]
FINGER_PIPS = [THUMB_IP, INDEX_PIP, MIDDLE_PIP, RING_PIP, PINKY_PIP]
FINGER_MCPS = [THUMB_MCP, INDEX_MCP, MIDDLE_MCP, RING_MCP, PINKY_MCP]


def _to_array(landmarks: Sequence[dict]) -> np.ndarray:
    pts = np.array([[float(p["x"]), float(p["y"]), float(p.get("z", 0.0))] for p in landmarks], dtype=np.float32)
    if pts.shape != (21, 3):
        raise ValueError(f"Expected 21 hand landmarks, received {pts.shape[0]}.")
    return pts


def normalize_hand_landmarks(landmarks: Sequence[dict]) -> np.ndarray:
    """
    Produce a translation-invariant and scale-invariant 63-D landmark vector.
    Origin is anchored to the wrist (landmark 0); coordinates are divided by
    the maximum Euclidean distance from the wrist across all 21 landmarks.
    """
    pts = _to_array(landmarks)
    wrist = pts[WRIST]
    centered = pts - wrist
    distances = np.linalg.norm(centered, axis=1)
    scale = float(np.max(distances))
    if scale < 1e-6:
        scale = 1.0
    normalized = centered / scale
    return normalized.flatten()


def _dist(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.linalg.norm(a - b))


def _dist_2d(a: np.ndarray, b: np.ndarray) -> float:
    return float(math.hypot(float(a[0] - b[0]), float(a[1] - b[1])))


def _angle_deg(a: np.ndarray, b: np.ndarray, c: np.ndarray) -> float:
    ba = a - b
    bc = c - b
    norm_ba = float(np.linalg.norm(ba))
    norm_bc = float(np.linalg.norm(bc))
    if norm_ba < 1e-6 or norm_bc < 1e-6:
        return 0.0
    cosine = float(np.dot(ba, bc) / (norm_ba * norm_bc))
    cosine = max(-1.0, min(1.0, cosine))
    return math.degrees(math.acos(cosine))


def extract_hand_geometry(landmarks: Sequence[dict]) -> dict:
    """
    Compute robust geometric descriptors from a single hand's 21 landmarks.
    Returns finger extension states, curl angles, pinch distances (normalized by
    palm size), and wrist orientation metrics.
    """
    pts = _to_array(landmarks)
    wrist = pts[WRIST]
    palm_size = _dist_2d(pts[WRIST], pts[MIDDLE_MCP])
    if palm_size < 1e-5:
        palm_size = max(_dist_2d(pts[INDEX_MCP], pts[PINKY_MCP]), 1e-5)

    # Finger extension heuristic: tip farther from wrist than PIP, plus straighter PIP angle.
    finger_names = ["index", "middle", "ring", "pinky"]
    extended: dict[str, bool] = {}
    extension_scores: dict[str, float] = {}
    curl_angles: dict[str, float] = {}

    for name, mcp, pip, tip in zip(
        finger_names,
        [INDEX_MCP, MIDDLE_MCP, RING_MCP, PINKY_MCP],
        [INDEX_PIP, MIDDLE_PIP, RING_PIP, PINKY_PIP],
        [INDEX_TIP, MIDDLE_TIP, RING_TIP, PINKY_TIP],
    ):
        tip_dist = _dist_2d(pts[tip], wrist)
        pip_dist = _dist_2d(pts[pip], wrist)
        mcp_dist = _dist_2d(pts[mcp], wrist)
        angle = _angle_deg(pts[mcp], pts[pip], pts[tip])
        curl_angles[name] = round(angle, 1)

        ratio = tip_dist / max(pip_dist, 1e-5)
        is_ext = (tip_dist > pip_dist * 1.07) and (tip_dist > mcp_dist * 1.25) and (angle > 132.0)
        extended[name] = bool(is_ext)
        # Smooth continuous confidence in [0, 1]
        score = max(0.0, min(1.0, (ratio - 0.92) / 0.35 * 0.5 + (angle - 100.0) / 75.0 * 0.5))
        extension_scores[name] = round(score, 3)

    # Thumb extension: distance from thumb tip to pinky MCP & index MCP relative to palm size
    thumb_to_pinky_mcp = _dist_2d(pts[THUMB_TIP], pts[PINKY_MCP]) / palm_size
    thumb_to_index_mcp = _dist_2d(pts[THUMB_TIP], pts[INDEX_MCP]) / palm_size
    thumb_ip_angle = _angle_deg(pts[THUMB_CMC], pts[THUMB_MCP], pts[THUMB_TIP])
    thumb_extended = (thumb_to_pinky_mcp > 1.08) and (thumb_to_index_mcp > 0.42) and (thumb_ip_angle > 135.0)
    extended["thumb"] = bool(thumb_extended)
    extension_scores["thumb"] = round(
        max(0.0, min(1.0, (thumb_to_pinky_mcp - 0.85) / 0.55 * 0.6 + (thumb_ip_angle - 115.0) / 60.0 * 0.4)),
        3,
    )
    curl_angles["thumb"] = round(thumb_ip_angle, 1)

    # Normalized pinch distances from thumb tip to each fingertip
    pinch_distances = {
        "index": round(_dist_2d(pts[THUMB_TIP], pts[INDEX_TIP]) / palm_size, 3),
        "middle": round(_dist_2d(pts[THUMB_TIP], pts[MIDDLE_TIP]) / palm_size, 3),
        "ring": round(_dist_2d(pts[THUMB_TIP], pts[RING_TIP]) / palm_size, 3),
        "pinky": round(_dist_2d(pts[THUMB_TIP], pts[PINKY_TIP]) / palm_size, 3),
    }

    # Vertical orientation: thumb pointing clearly upward / downward (image y grows downward)
    thumb_vec_y = float(pts[THUMB_TIP][1] - pts[THUMB_MCP][1])
    thumb_vec_x = float(pts[THUMB_TIP][0] - pts[THUMB_MCP][0])
    thumb_up = (thumb_vec_y < -0.25 * palm_size) and (abs(thumb_vec_y) > abs(thumb_vec_x) * 1.1)
    thumb_down = (thumb_vec_y > 0.25 * palm_size) and (abs(thumb_vec_y) > abs(thumb_vec_x) * 1.1)

    # Finger spread between index & middle tips
    index_middle_spread = _dist_2d(pts[INDEX_TIP], pts[MIDDLE_TIP]) / palm_size

    # Palm center in normalized image coordinates
    palm_center = np.mean(pts[[WRIST, INDEX_MCP, MIDDLE_MCP, RING_MCP, PINKY_MCP]], axis=0)
    upright = pts[MIDDLE_MCP][1] < pts[WRIST][1] - 0.15 * palm_size

    # Hand openness ratio (average tip distance from palm center / palm size)
    tip_spread = float(np.mean([_dist_2d(pts[t], palm_center) for t in FINGER_TIPS]) / palm_size)

    return {
        "extended": extended,
        "extension_scores": extension_scores,
        "curl_angles": curl_angles,
        "pinch_distances": pinch_distances,
        "thumb_up": bool(thumb_up),
        "thumb_down": bool(thumb_down),
        "upright": bool(upright),
        "palm_size": round(palm_size, 4),
        "palm_center": [round(float(palm_center[0]), 4), round(float(palm_center[1]), 4), round(float(palm_center[2]), 4)],
        "wrist_pos": [round(float(wrist[0]), 4), round(float(wrist[1]), 4)],
        "index_middle_spread": round(index_middle_spread, 3),
        "tip_spread": round(tip_spread, 3),
    }
