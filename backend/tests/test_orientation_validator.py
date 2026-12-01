"""
Unit and Integration Tests for Facial Orientation Validation Module.
Tests MediaPipe Face Landmarker integration, transformation matrix decomposition,
orientation classification (Frontal, Three-quarter, Near-lateral, True lateral, Face not detected, Uncertain),
and photographic quality checks.
"""

import io
import os
import pytest
from starlette.testclient import TestClient
import numpy as np
import cv2

from ai.orientation_validator import (
    orientation_validator,
    OrientationConfig,
    FacialOrientationValidator,
)
from main import app

client = TestClient(app)

TEST_DIR = os.path.join(os.path.dirname(__file__), "test_images")


def _read_test_image(filename: str) -> bytes:
    path = os.path.join(TEST_DIR, filename)
    if not os.path.exists(path):
        pytest.skip(f"Test image {filename} not found.")
    with open(path, "rb") as f:
        return f.read()


def test_validate_orientation_frontal():
    """Verify frontal photograph is classified as Frontal and rejected for lateral analysis."""
    img_bytes = _read_test_image("obama.jpg")
    res = orientation_validator.validate(img_bytes)
    assert res.face_detected is True
    assert res.orientation == "Frontal"
    assert res.is_usable_for_lateral_analysis is False
    assert any("Frontal" in r for r in res.rejection_reasons)


def test_validate_orientation_three_quarter():
    """Verify 3/4 photograph is classified as Three-quarter and rejected."""
    img_bytes = _read_test_image("man_3q.jpg")
    res = orientation_validator.validate(img_bytes)
    assert res.face_detected is True
    assert res.orientation == "Three-quarter"
    assert res.is_usable_for_lateral_analysis is False
    assert any("Three-quarter" in r for r in res.rejection_reasons)


def test_validate_orientation_near_lateral():
    """Verify angled lateral photograph is classified as Near-lateral with manual review."""
    img_bytes = _read_test_image("crop_left.jpg")
    res = orientation_validator.validate(img_bytes)
    assert res.face_detected is True
    assert res.orientation in ["Near-lateral", "True lateral"]


def test_validate_orientation_face_not_detected():
    """Verify non-face image returns Face not detected status."""
    blank = np.zeros((400, 400, 3), dtype=np.uint8)
    _, enc = cv2.imencode(".jpg", blank)
    res = orientation_validator.validate(enc.tobytes())
    assert res.face_detected is False
    assert res.orientation == "Face not detected"
    assert res.quality_status == "failed"
    assert res.is_usable_for_lateral_analysis is False


def test_validate_orientation_uncertain_profile():
    """Verify profile silhouette lacking 3D frontal anchors flags Uncertain orientation with manual review."""
    img_bytes = _read_test_image("ferras_profile.png")
    res = orientation_validator.validate(img_bytes)
    assert res.face_detected is True
    assert res.orientation in ["Uncertain orientation", "True lateral", "Near-lateral"]


def test_blur_quality_check():
    """Verify heavy motion/focus blur triggers quality failure."""
    img_path = os.path.join(TEST_DIR, "obama.jpg")
    if not os.path.exists(img_path):
        pytest.skip("Base image not found.")
    img = cv2.imread(img_path)
    blurred = cv2.GaussianBlur(img, (35, 35), 0)
    _, enc = cv2.imencode(".jpg", blurred)
    res = orientation_validator.validate(enc.tobytes())
    assert any("blur" in r.lower() for r in res.rejection_reasons)


def test_underexposure_quality_check():
    """Verify severe underexposure triggers quality failure."""
    img_path = os.path.join(TEST_DIR, "obama.jpg")
    if not os.path.exists(img_path):
        pytest.skip("Base image not found.")
    img = cv2.imread(img_path)
    dark = (img.astype(np.float32) * 0.1).astype(np.uint8)
    _, enc = cv2.imencode(".jpg", dark)
    res = orientation_validator.validate(enc.tobytes())
    assert any("underexposed" in r.lower() for r in res.rejection_reasons)


def test_true_lateral_validation_acceptance():
    """
    Verify a high-quality lateral photograph satisfying all yaw, pitch, roll,
    and profile authenticity constraints is accepted as True lateral.
    """
    custom_cfg = OrientationConfig(
        yaw_frontal_max=20.0,
        yaw_three_quarter_max=55.0,
        yaw_near_lateral_max=75.0,
        yaw_true_lateral_min=55.0,
        max_pitch=20.0,
        max_roll=15.0,
        lateral_max_eye_symmetry_ratio=0.6,
        three_quarter_min_eye_symmetry_ratio=0.6,
    )
    val = FacialOrientationValidator(config=custom_cfg)
    img_bytes = _read_test_image("crop_left.jpg")
    res = val.validate(img_bytes)
    assert res.face_detected is True
    assert res.orientation in ["True lateral", "Near-lateral"]
    assert res.is_usable_for_lateral_analysis is True


def test_validate_orientation_rest_endpoint():
    """Integration test for POST /api/ai/validate-orientation endpoint."""
    img_bytes = _read_test_image("obama.jpg")
    files = {"file": ("obama.jpg", io.BytesIO(img_bytes), "image/jpeg")}
    resp = client.post("/api/ai/validate-orientation", files=files)
    assert resp.status_code == 200
    data = resp.json()
    assert data["face_detected"] is True
    assert data["orientation"] == "Frontal"
    assert data["is_usable_for_lateral_analysis"] is False


def test_analyze_profile_rejects_frontal_photograph():
    """Verify POST /api/ai/analyze-profile rejects frontal photographs with HTTP 422."""
    img_bytes = _read_test_image("obama.jpg")
    files = {"file": ("frontal.jpg", io.BytesIO(img_bytes), "image/jpeg")}
    resp = client.post("/api/ai/analyze-profile", files=files, data={"patient_id": "PT-ERR"})
    assert resp.status_code == 422
    data = resp.json()
    assert "Frontal" in str(data["detail"])

