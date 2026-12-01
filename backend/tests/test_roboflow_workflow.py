"""
Integration Tests for the 3-Stage Orthodontic Analysis Pipeline:
1. Stage 1: Upload / Gemini Analysis (Valid lateral -> awaiting_approval; Frontal/3/4 -> rejected).
2. Stage 2: Doctor Landmark Editing (PATCH, audit history logging).
3. Stage 2: Camera Distance & Scale Calibration.
4. Stage 3: Doctor Approval -> 10 Deterministic Measurements Calculated & Frozen.
5. Approval Invalidation: Modifying landmark after approval revokes approval.
6. Reset to Original AI: Restores immutable Gemini predictions.
"""

import io
import os
import pytest
from starlette.testclient import TestClient
import numpy as np

from main import app
from tests.test_preprocessor import create_synthetic_profile_image

client = TestClient(app)
TEST_DIR = os.path.join(os.path.dirname(__file__), "test_images")


def _get_image_bytes(filename: str) -> bytes:
    path = os.path.join(TEST_DIR, filename)
    if os.path.exists(path):
        with open(path, "rb") as f:
            return f.read()
    return create_synthetic_profile_image(facing_right=True)


def test_stage_1_validate_and_detect_lateral():
    """Verify Stage 1 produces awaiting_approval status with landmarks, without measurements."""
    img_bytes = create_synthetic_profile_image(facing_right=True)
    files = {"file": ("lateral_patient.png", io.BytesIO(img_bytes), "image/png")}
    response = client.post(
        "/api/analysis/validate-and-detect",
        files=files,
        data={"patient_id": "PT-STAGE1-01", "force_reanalyze": "true"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["analysis_status"] == "awaiting_approval"
    assert data["is_approved"] is False
    assert "landmarks" in data
    assert "G" in data["landmarks"]
    assert "Sn" in data["landmarks"]
    assert "Pog" in data["landmarks"]
    assert "Me1" in data["landmarks"]
    assert "Pn" in data["landmarks"]
    assert "Me2" in data["landmarks"]


def test_stage_1_rejects_frontal_image():
    """Verify frontal photograph is rejected in Stage 1 with clear reasons."""
    img_bytes = _get_image_bytes("obama.jpg")
    files = {"file": ("obama.jpg", io.BytesIO(img_bytes), "image/jpeg")}
    response = client.post(
        "/api/analysis/validate-and-detect",
        files=files,
        data={"patient_id": "PT-FRONTAL", "force_reanalyze": "true"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["analysis_status"] == "rejected"
    assert data["image_validation"]["valid"] is False
    assert len(data["rejection_reasons"]) > 0


def test_stage_1_rejects_three_quarter_image():
    """Verify three-quarter photograph is rejected."""
    img_bytes = _get_image_bytes("man_3q.jpg")
    files = {"file": ("man_3q.jpg", io.BytesIO(img_bytes), "image/jpeg")}
    response = client.post(
        "/api/analysis/validate-and-detect",
        files=files,
        data={"patient_id": "PT-3Q", "force_reanalyze": "true"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["analysis_status"] == "rejected"


def test_stage_2_landmark_patch_and_audit():
    """Verify Stage 2 manual edit preserves original AI coords and records edit in audit log."""
    img_bytes = create_synthetic_profile_image(facing_right=True)
    files = {"file": ("patient_patch.png", io.BytesIO(img_bytes), "image/png")}
    create_resp = client.post(
        "/api/analysis/validate-and-detect",
        files=files,
        data={"patient_id": "PT-PATCH", "force_reanalyze": "true"},
    )
    analysis_id = create_resp.json()["id"]

    # PATCH Glabella (G)
    patch_resp = client.patch(
        f"/api/analysis/{analysis_id}/landmarks/G",
        json={"x": 128.0, "y": 95.0, "editor": "Dr. Smith", "notes": "Adjusted to glabellar prominence"},
    )
    assert patch_resp.status_code == 200
    patched_data = patch_resp.json()
    assert patched_data["current_landmarks"]["G"]["x"] == 128.0
    assert patched_data["current_landmarks"]["G"]["is_manually_corrected"] is True
    assert patched_data["manual_correction_status"] is True
    assert len(patched_data["edit_history"]) >= 1


def test_stage_2_calibration_and_stage_3_approval():
    """
    Complete end-to-end flow:
    Upload -> Set Calibration -> Approve Landmarks -> Calculate all 10 Measurements.
    """
    img_bytes = create_synthetic_profile_image(facing_right=True)
    files = {"file": ("patient_approved.png", io.BytesIO(img_bytes), "image/png")}
    create_resp = client.post(
        "/api/analysis/validate-and-detect",
        files=files,
        data={"patient_id": "PT-FULL-FLOW", "force_reanalyze": "true"},
    )
    analysis_id = create_resp.json()["id"]

    # Step 1: Set camera distance & scale calibration
    calib_resp = client.post(
        f"/api/analysis/{analysis_id}/calibration",
        json={
            "camera_distance_val": 150.0,
            "camera_distance_unit": "cm",
            "has_calibration": True,
            "px_per_mm": 2.5,
            "reference_object_type": "ruler",
            "reference_real_size_mm": 10.0,
            "calibration_notes": "10mm reference scale marker",
        },
    )
    assert calib_resp.status_code == 200
    assert calib_resp.json()["calibration_data"]["has_calibration"] is True

    # Step 2: Doctor Approval (Triggers Stage 3)
    approve_resp = client.post(
        f"/api/analysis/{analysis_id}/approve",
        json={"doctor_id": "Dr. Sheela S. (Orthodontist)", "notes": "Approved for clinical record"},
    )
    assert approve_resp.status_code == 200
    approved_data = approve_resp.json()

    assert approved_data["is_approved"] is True
    assert approved_data["analysis_status"] == "completed"
    assert approved_data["approval_revision"] == 1
    assert "measurements" in approved_data
    assert len(approved_data["measurements"]) == 10

    # Verify specific 10 measurements are present
    meas = approved_data["measurements"]
    assert "profile_angle" in meas
    assert "nasolabial_angle" in meas
    assert "nasofrontal_angle" in meas
    assert "nasofacial_angle" in meas
    assert "nasomental_angle" in meas
    assert "mentocervical_angle" in meas
    assert "maxillary_sulcus_contour" in meas
    assert "mandibular_sulcus_contour" in meas
    assert "throat_length" in meas
    assert "lip_projections" in meas

    # Verify linear measurements used calibration
    assert meas["throat_length"]["unit"] == "mm"
    assert meas["lip_projections"]["unit"] == "mm"


def test_post_approval_edit_invalidates_approval():
    """
    Verify rule: If a landmark is modified after approval,
    approval is invalidated (is_approved=0, awaiting_approval).
    """
    img_bytes = create_synthetic_profile_image(facing_right=True)
    files = {"file": ("patient_reedit.png", io.BytesIO(img_bytes), "image/png")}
    create_resp = client.post(
        "/api/analysis/validate-and-detect",
        files=files,
        data={"patient_id": "PT-REEDIT", "force_reanalyze": "true"},
    )
    analysis_id = create_resp.json()["id"]

    # Approve
    client.post(
        f"/api/analysis/{analysis_id}/approve",
        json={"doctor_id": "Dr. Sheela S."},
    )
    approved = client.get(f"/api/analysis/{analysis_id}").json()
    assert approved["is_approved"] is True

    # Edit landmark after approval
    client.patch(
        f"/api/analysis/{analysis_id}/landmarks/Sn",
        json={"x": 105.0, "y": 202.0, "editor": "Dr. Sheela S."},
    )

    re_fetched = client.get(f"/api/analysis/{analysis_id}").json()
    assert re_fetched["is_approved"] is False
    assert re_fetched["analysis_status"] == "awaiting_approval"


def test_reset_to_original_ai():
    """Verify reset restores original AI coordinates."""
    img_bytes = create_synthetic_profile_image(facing_right=True)
    files = {"file": ("patient_reset.png", io.BytesIO(img_bytes), "image/png")}
    create_resp = client.post(
        "/api/analysis/validate-and-detect",
        files=files,
        data={"patient_id": "PT-RESET", "force_reanalyze": "true"},
    )
    analysis_id = create_resp.json()["id"]
    orig_g_x = create_resp.json()["original_ai_landmarks"]["G"]["x"]

    # Move G
    client.patch(
        f"/api/analysis/{analysis_id}/landmarks/G",
        json={"x": 999.0, "y": 888.0},
    )

    # Reset
    reset_resp = client.post(f"/api/analysis/{analysis_id}/reset")
    assert reset_resp.status_code == 200
    reset_data = reset_resp.json()
    assert reset_data["current_landmarks"]["G"]["x"] == orig_g_x
    assert reset_data["manual_correction_status"] is False


def test_approve_with_camera_distance():
    """Verify Stage 3 approval with camera distance input computes mm-calibrated measurements."""
    img_bytes = create_synthetic_profile_image(facing_right=True)
    files = {"file": ("cam_dist_patient.png", io.BytesIO(img_bytes), "image/png")}
    create_resp = client.post(
        "/api/analysis/validate-and-detect",
        files=files,
        data={"patient_id": "PT-CAM-DIST", "force_reanalyze": "true"},
    )
    assert create_resp.status_code == 200
    analysis_id = create_resp.json()["id"]

    # Verify landmarks and supply camera distance (150 cm)
    approve_resp = client.post(
        f"/api/analysis/{analysis_id}/approve",
        json={
            "doctor_id": "Dr. Specialist",
            "notes": "Verified with 150 cm camera distance",
            "camera_distance_val": 150.0,
            "camera_distance_unit": "cm"
        },
    )
    assert approve_resp.status_code == 200
    approved = approve_resp.json()
    assert approved["is_approved"] is True
    assert approved["camera_metadata"]["camera_distance_val"] == 150.0
    assert approved["calibration_data"]["has_calibration"] is True
    assert approved["calibration_data"]["px_per_mm"] is not None
    assert approved["calibration_data"]["px_per_mm"] > 0
    assert len(approved["measurements"]) == 10
    assert approved["measurements"]["throat_length"]["unit"] == "mm"
    assert approved["measurements"]["lip_projections"]["unit"] == "mm"
    assert approved["measurements"]["profile_angle"]["unit"] == "°"
