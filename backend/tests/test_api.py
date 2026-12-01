"""
API Endpoint Integration Tests.
Tests health, model info, profile inference, and measurement recalculation.
"""

import io
import os
import pytest
from starlette.testclient import TestClient
import numpy as np
import cv2

from tests.test_preprocessor import create_synthetic_profile_image
from main import app

client = TestClient(app)
TEST_DIR = os.path.join(os.path.dirname(__file__), "test_images")


def test_health_check():
    response = client.get("/api/ai/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "service" in data


def test_model_info():
    response = client.get("/api/ai/model-info")
    assert response.status_code == 200
    data = response.json()
    assert "target_landmarks" in data
    assert "model_id" in data


def test_analyze_profile_endpoint():
    img_bytes = create_synthetic_profile_image(facing_right=True)
    files = {"file": ("test_profile.png", io.BytesIO(img_bytes), "image/png")}
    response = client.post("/api/ai/analyze-profile", files=files, data={"patient_id": "PT-TEST-01"})
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "landmarks" in data
    assert "measurements" in data
    assert "profile_angle" in data["measurements"]
    assert "nasolabial_angle" in data["measurements"]
    assert "nasofrontal_angle" in data["measurements"]


def test_recalculate_measurements_endpoint():
    payload = {
        "landmarks": {
            "GLA": {"x": 110.0, "y": 100.0, "confidence": 1.0, "status": "corrected"},
            "N": {"x": 95.0, "y": 140.0, "confidence": 1.0, "status": "corrected"},
            "SN": {"x": 100.0, "y": 200.0, "confidence": 1.0, "status": "corrected"},
            "POG": {"x": 115.0, "y": 300.0, "confidence": 1.0, "status": "corrected"},
            "CM": {"x": 120.0, "y": 185.0, "confidence": 1.0, "status": "corrected"},
            "ULA": {"x": 115.0, "y": 230.0, "confidence": 1.0, "status": "corrected"},
        },
        "contours": {
            "forehead": [[110.0, 90.0], [105.0, 110.0], [95.0, 140.0]],
            "nasal_dorsum": [[95.0, 140.0], [110.0, 160.0], [125.0, 180.0]],
        },
    }
    response = client.post("/api/ai/recalculate-measurements", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["is_manually_corrected"] is True
    assert "profile_angle" in data["measurements"]
    assert "nasolabial_angle" in data["measurements"]
    assert "nasofrontal_angle" in data["measurements"]
