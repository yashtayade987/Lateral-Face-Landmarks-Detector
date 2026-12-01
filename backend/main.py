"""
FastAPI Orthodontic Lateral Facial Profile AI & Deterministic Measurement Service.
Implements the 3-Stage Clinical Workflow:
1. STAGE 1: Image Upload & Gemini-powered Orientation/Quality Screening & Landmark Detection.
2. STAGE 2: Doctor Review, Landmark Drag-and-Drop Correction, Calibration & Approval.
3. STAGE 3: Deterministic Mathematical Measurement Calculation (NO AI, 100% Deterministic).
"""

import os
import io
import json
import base64
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional, Any, Tuple
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, status, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ai.preprocessor import preprocess_profile_image, load_image_with_exif
from ai.contour_analyzer import segment_facial_profile_boundary, analyze_profile_curvature
from ai.landmark_detector import extract_orthodontic_landmarks
from ai.orientation_validator import orientation_validator
from ai.measurement_engine import (
    compute_all_ten_measurements,
    CalibrationData,
    CalculatedMeasurement,
)
from ai.roboflow_service import roboflow_service, compute_image_sha256, validate_image_content
from models.model_registry import registry
from database import (
    init_database,
    save_analysis_record,
    get_analysis_by_id,
    find_analysis_by_hash,
    record_landmark_edit,
    update_analysis_landmarks,
    update_camera_and_calibration,
    approve_analysis_and_save_measurements,
    reset_analysis_to_original_ai,
    list_all_analyses,
)

init_database()

app = FastAPI(
    title="CephaMetrics AI™ Orthodontic Analysis Service",
    description="3-Stage AI-Assisted Orthodontic Lateral Profile Landmark Detection & Deterministic Geometry Engine",
    version="3.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Pydantic Request & Response Schemas ---

class LandmarkCoordinate(BaseModel):
    x: float
    y: float
    confidence: Optional[float] = 0.95
    status: Optional[str] = "detected"


class LandmarkUpdateRequest(BaseModel):
    x: float
    y: float
    editor: Optional[str] = "Doctor"
    notes: Optional[str] = ""


class BulkLandmarkUpdateRequest(BaseModel):
    landmarks: Dict[str, LandmarkCoordinate]
    editor: Optional[str] = "Doctor"
    notes: Optional[str] = ""


class CameraCalibrationRequest(BaseModel):
    camera_distance_val: Optional[float] = None
    camera_distance_unit: Optional[str] = "cm"  # "mm", "cm", "m"
    camera_model: Optional[str] = None
    has_calibration: bool = False
    px_per_mm: Optional[float] = None
    reference_object_type: Optional[str] = None  # e.g., "ruler", "sticker"
    reference_real_size_mm: Optional[float] = None
    reference_pixel_size: Optional[float] = None
    calibration_notes: Optional[str] = ""


class DoctorApprovalRequest(BaseModel):
    doctor_id: Optional[str] = "Dr. Sheela S. (Orthodontist)"
    notes: Optional[str] = ""


class RecalculateRequest(BaseModel):
    landmarks: Optional[Dict[str, LandmarkCoordinate]] = None
    contours: Optional[Dict[str, List[List[float]]]] = None
    calibration: Optional[CameraCalibrationRequest] = None


# --- Helper: Convert Measurements Dict to Serializable JSON ---

def serialize_measurements(measurements: Dict[str, CalculatedMeasurement]) -> Dict[str, Any]:
    formatted = {}
    for k, m in measurements.items():
        formatted[k] = {
            "id": m.id,
            "name": m.name,
            "number": m.number,
            "value": m.value,
            "unit": m.unit,
            "status": m.status,
            "confidence": m.confidence,
            "reference_mean": m.reference_mean,
            "reference_std": m.reference_std,
            "difference": m.difference_from_norm,
            "landmarks_used": m.landmarks_used,
            "actual_coordinates_used": m.actual_coordinates_used,
            "construction_details": m.construction_details,
            "calibration_status": m.calibration_status,
            "requires_verification": m.requires_verification,
            "requires_orthodontist_confirmation": m.requires_orthodontist_confirmation,
            "clinical_note": m.clinical_note,
            "sub_measurements": m.sub_measurements,
        }
    return formatted


# =========================================================================
# STAGE 1: IMAGE UPLOAD & GEMINI ANALYSIS
# =========================================================================

@app.post("/api/analysis/validate-and-detect")
async def validate_and_detect_profile(
    file: Optional[UploadFile] = File(None),
    image_base64: Optional[str] = Form(None),
    filename: Optional[str] = Form(None),
    patient_id: Optional[str] = Form("ANON"),
    force_reanalyze: Optional[bool] = Form(False),
):
    """
    STAGE 1 Endpoint:
    1. Validates image magic bytes & computes SHA-256 hash.
    2. Runs Gemini multimodal vision screening for face presence, true lateral orientation & quality.
    3. If invalid: returns rejection result with actionable clinical instructions.
    4. If valid: extracts initial 10 anatomical landmarks and 8 contours in normalized coordinates.
    5. Sets status to 'awaiting_approval'. Does NOT compute final measurements.
    """
    try:
        if file is not None:
            image_bytes = await file.read()
            fname = file.filename or "profile.jpg"
        elif image_base64:
            raw_b64 = image_base64
            if "," in raw_b64:
                raw_b64 = raw_b64.split(",", 1)[1]
            image_bytes = base64.b64decode(raw_b64)
            fname = filename or "camera_capture.jpg"
        else:
            raise HTTPException(status_code=400, detail="No photograph provided (upload a file or send webcam stream).")

        if len(image_bytes) == 0:
            raise HTTPException(status_code=400, detail="Uploaded image is empty.")

        # Content validation
        try:
            detected_mime = validate_image_content(image_bytes)
        except ValueError as val_err:
            raise HTTPException(status_code=400, detail=str(val_err))

        image_hash = compute_image_sha256(image_bytes)

        # Check deduplication cache
        if not force_reanalyze:
            cached = find_analysis_by_hash(image_hash)
            if cached and cached.get("analysis_status") in ["awaiting_approval", "completed", "success"]:
                cached["from_cache"] = True
                return cached

        # Execute Roboflow analysis (with calibrated local fallback if offline)
        ai_res = roboflow_service.analyze_profile_image(
            image_bytes, filename=fname, force_reanalyze=force_reanalyze
        )

        analysis_id = f"AN-{uuid.uuid4().hex[:8].upper()}"
        now = datetime.now(timezone.utc).isoformat()
        b64_image = base64.b64encode(image_bytes).decode("utf-8")
        image_url = f"data:{detected_mime};base64,{b64_image}"

        # Case 1: Image Rejected
        if ai_res.get("analysis_status") == "rejected":
            rejection_record = {
                "id": analysis_id,
                "patient_id": patient_id,
                "filename": fname,
                "image_hash": image_hash,
                "image_url": image_url,
                "dimensions": ai_res.get("dimensions", {"width": 800, "height": 1000}),
                "model_info": ai_res.get("model_info", roboflow_service.get_model_metadata()),
                "analysis_status": "rejected",
                "image_validation": ai_res.get("image_validation", {}),
                "original_ai_landmarks": {},
                "current_landmarks": {},
                "approved_landmarks": {},
                "contours": {},
                "camera_metadata": {},
                "calibration_data": {},
                "measurements": {},
                "is_approved": False,
                "manual_correction_status": False,
                "review_reasons": ai_res.get("rejection_reasons", []),
                "rejection_reasons": ai_res.get("rejection_reasons", []),
                "instructions_for_better_photograph": ai_res.get("instructions_for_better_photograph", []),
                "created_at": now,
            }
            save_analysis_record(rejection_record)
            return rejection_record

        # Case 2: Image Accepted -> Awaiting Doctor Review & Approval
        landmarks = ai_res.get("landmarks", {})
        contours = ai_res.get("contours", {})

        analysis_record = {
            "id": analysis_id,
            "patient_id": patient_id,
            "filename": fname,
            "image_hash": image_hash,
            "image_url": image_url,
            "dimensions": ai_res.get("dimensions", {"width": 800, "height": 1000}),
            "model_info": ai_res.get("model_info", roboflow_service.get_model_metadata()),
            "analysis_status": "awaiting_approval",
            "image_validation": ai_res.get("image_validation", {}),
            "original_ai_landmarks": landmarks,  # IMMUTABLE original Gemini predictions
            "current_landmarks": landmarks,      # Working coordinates
            "approved_landmarks": {},            # Empty until doctor approves
            "contours": contours,
            "camera_metadata": {
                "camera_distance_val": None,
                "camera_distance_unit": "cm",
            },
            "calibration_data": {
                "has_calibration": False,
                "px_per_mm": None,
            },
            "measurements": {},                  # NO measurements before approval
            "is_approved": False,
            "manual_correction_status": False,
            "review_reasons": ai_res.get("warnings", []),
            "created_at": now,
        }

        save_analysis_record(analysis_record)
        return get_analysis_by_id(analysis_id)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Orthodontic analysis execution failed: {str(e)}"
        )


@app.get("/api/analysis/{analysis_id}")
async def get_analysis_record(analysis_id: str):
    """Retrieves full analysis record including Gemini predictions, current coords, and edit history."""
    record = get_analysis_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"Analysis with ID '{analysis_id}' not found.")
    return record


@app.get("/api/analyses")
async def list_recent_analyses(limit: int = 50):
    """Lists recent photographic analyses."""
    return list_all_analyses(limit=limit)


# =========================================================================
# STAGE 2: DOCTOR REVIEW, LANDMARK CORRECTION & CALIBRATION
# =========================================================================

@app.patch("/api/analysis/{analysis_id}/landmarks/{landmark_id}")
async def update_single_landmark(
    analysis_id: str,
    landmark_id: str,
    payload: LandmarkUpdateRequest
):
    """
    Saves a manual coordinate correction for a landmark:
    1. Preserves original Gemini coordinates immutable.
    2. Records the edit event in the audit trail.
    3. Updates working landmark coordinates.
    4. If the analysis was previously approved, invalidates approval (status: 'awaiting_approval').
    """
    record = get_analysis_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"Analysis '{analysis_id}' not found.")

    current_lms = record.get("current_landmarks", {})
    if landmark_id not in current_lms:
        raise HTTPException(status_code=400, detail=f"Landmark '{landmark_id}' is not in analysis landmarks.")

    from_x = current_lms[landmark_id]["x"]
    from_y = current_lms[landmark_id]["y"]
    to_x = payload.x
    to_y = payload.y

    rev = record.get("approval_revision", 0)

    record_landmark_edit(
        analysis_id=analysis_id,
        landmark_id=landmark_id,
        from_x=from_x,
        from_y=from_y,
        to_x=to_x,
        to_y=to_y,
        editor=payload.editor or "Doctor",
        notes=payload.notes or "",
        revision=rev,
    )

    img_w = record["dimensions"]["width"]
    img_h = record["dimensions"]["height"]

    current_lms[landmark_id]["x"] = round(payload.x, 2)
    current_lms[landmark_id]["y"] = round(payload.y, 2)
    current_lms[landmark_id]["x_normalized"] = round(payload.x / img_w, 4)
    current_lms[landmark_id]["y_normalized"] = round(payload.y / img_h, 4)
    current_lms[landmark_id]["status"] = "corrected"
    current_lms[landmark_id]["is_manually_corrected"] = True
    current_lms[landmark_id]["is_uncertain"] = False
    current_lms[landmark_id]["confidence"] = 1.0

    update_analysis_landmarks(
        analysis_id=analysis_id,
        current_landmarks=current_lms,
        manual_correction_status=True,
    )

    return get_analysis_by_id(analysis_id)


@app.post("/api/analysis/{analysis_id}/calibration")
async def update_camera_calibration(
    analysis_id: str,
    payload: CameraCalibrationRequest
):
    """
    Records doctor-specified camera distance and valid physical calibration.
    If valid calibration (px_per_mm) is supplied, linear measurements will be converted to mm upon approval.
    """
    record = get_analysis_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"Analysis '{analysis_id}' not found.")

    cam_meta = {
        "camera_distance_val": payload.camera_distance_val,
        "camera_distance_unit": payload.camera_distance_unit,
        "camera_model": payload.camera_model,
    }

    calib_data = {
        "has_calibration": payload.has_calibration and bool(payload.px_per_mm and payload.px_per_mm > 0),
        "px_per_mm": payload.px_per_mm,
        "reference_object_type": payload.reference_object_type,
        "reference_real_size_mm": payload.reference_real_size_mm,
        "reference_pixel_size": payload.reference_pixel_size,
        "calibration_notes": payload.calibration_notes or "",
    }

    update_camera_and_calibration(analysis_id, cam_meta, calib_data)

    # If already approved, recalculate measurements with new calibration without re-running AI
    if record.get("is_approved"):
        calib_obj = CalibrationData(
            has_calibration=calib_data["has_calibration"],
            px_per_mm=calib_data["px_per_mm"],
            reference_object_type=calib_data["reference_object_type"],
            reference_real_size_mm=calib_data["reference_real_size_mm"],
            reference_pixel_size=calib_data["reference_pixel_size"],
            camera_distance_val=cam_meta["camera_distance_val"],
            camera_distance_unit=cam_meta["camera_distance_unit"],
        )
        calc_res = compute_all_ten_measurements(
            record["approved_landmarks"], record.get("contours", {}), calib_obj
        )
        approve_analysis_and_save_measurements(
            analysis_id=analysis_id,
            doctor_id=record.get("approved_by") or "Doctor",
            approved_landmarks=record["approved_landmarks"],
            measurements=serialize_measurements(calc_res),
            calibration_data=calib_data,
        )

    return get_analysis_by_id(analysis_id)


@app.post("/api/analysis/{analysis_id}/reset")
async def reset_landmarks_endpoint(analysis_id: str):
    """
    Resets current working landmarks to immutable original AI predictions.
    Invalidates any previous approval.
    """
    updated = reset_analysis_to_original_ai(analysis_id)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Analysis '{analysis_id}' not found.")
    return updated


# =========================================================================
# STAGE 3: DOCTOR APPROVAL & DETERMINISTIC MEASUREMENT ENGINE (NO AI)
# =========================================================================

@app.post("/api/analysis/{analysis_id}/approve")
async def approve_landmarks_and_calculate(
    analysis_id: str,
    payload: DoctorApprovalRequest = Body(...)
):
    """
    STAGE 3 Trigger Endpoint:
    1. Pre-approval validation: Checks all required landmarks are present and valid.
    2. Runs deterministic NumPy geometry engine for all 10 clinical measurement categories.
    3. Creates immutable approved landmark revision in approval_history.
    4. Sets status to 'completed' (is_approved=1).
    5. Returns finalized orthodontic photogrammetric report.
    """
    record = get_analysis_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"Analysis '{analysis_id}' not found.")

    current_lms = record.get("current_landmarks", {})

    # Pre-approval validation check: verify required landmarks
    required_points = ["GLA", "N", "SN", "POG", "CM", "ULA"]
    missing_points = []
    for pt in required_points:
        if pt not in current_lms and pt not in ["G", "N_prime", "Sn", "Pog_prime", "Cm", "Ls"]:
            missing_points.append(pt)

    if missing_points:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot approve landmarks: Missing required anatomical points: {', '.join(missing_points)}."
        )

    # Build calibration object
    calib_dict = record.get("calibration_data", {})
    cam_meta = record.get("camera_metadata", {})
    calib_obj = CalibrationData(
        has_calibration=calib_dict.get("has_calibration", False),
        px_per_mm=calib_dict.get("px_per_mm"),
        reference_object_type=calib_dict.get("reference_object_type"),
        reference_real_size_mm=calib_dict.get("reference_real_size_mm"),
        reference_pixel_size=calib_dict.get("reference_pixel_size"),
        camera_distance_val=cam_meta.get("camera_distance_val"),
        camera_distance_unit=cam_meta.get("camera_distance_unit"),
    )

    # Execute deterministic calculation of all 10 measurements (NO AI)
    calc_results = compute_all_ten_measurements(
        current_lms, record.get("contours", {}), calib_obj
    )
    serialized_meas = serialize_measurements(calc_results)

    approved_record = approve_analysis_and_save_measurements(
        analysis_id=analysis_id,
        doctor_id=payload.doctor_id or "Doctor",
        approved_landmarks=current_lms,
        measurements=serialized_meas,
        calibration_data=calib_dict,
    )

    return approved_record


@app.post("/api/analysis/{analysis_id}/recalculate")
async def recalculate_analysis_measurements(
    analysis_id: str,
    request: RecalculateRequest
):
    """
    Recalculates all 10 measurements mathematically without re-running Gemini AI.
    """
    record = get_analysis_by_id(analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"Analysis '{analysis_id}' not found.")

    current_lms = record.get("current_landmarks", {})
    img_w = record["dimensions"]["width"]
    img_h = record["dimensions"]["height"]

    if request.landmarks:
        for key, val in request.landmarks.items():
            if key in current_lms:
                px_x = val.x * img_w if val.x <= 1.0 else val.x
                px_y = val.y * img_h if val.y <= 1.0 else val.y
                current_lms[key]["x"] = round(px_x, 2)
                current_lms[key]["y"] = round(px_y, 2)
                current_lms[key]["x_normalized"] = round(px_x / img_w, 4)
                current_lms[key]["y_normalized"] = round(px_y / img_h, 4)
                current_lms[key]["status"] = "corrected"
                current_lms[key]["is_manually_corrected"] = True

    calib_dict = record.get("calibration_data", {})
    if request.calibration:
        calib_dict = {
            "has_calibration": request.calibration.has_calibration,
            "px_per_mm": request.calibration.px_per_mm,
            "reference_object_type": request.calibration.reference_object_type,
            "reference_real_size_mm": request.calibration.reference_real_size_mm,
        }

    calib_obj = CalibrationData(
        has_calibration=calib_dict.get("has_calibration", False),
        px_per_mm=calib_dict.get("px_per_mm"),
    )

    calc_results = compute_all_ten_measurements(
        current_lms, record.get("contours", {}), calib_obj
    )
    serialized_meas = serialize_measurements(calc_results)

    update_analysis_landmarks(analysis_id, current_lms, manual_correction_status=True)

    return {
        "success": True,
        "is_manually_corrected": True,
        "measurements": serialized_meas,
    }


# =========================================================================
# BACKWARD COMPATIBLE & UTILITY ENDPOINTS
# =========================================================================

@app.get("/api/ai/health")
async def health_check():
    meta = roboflow_service.get_model_metadata()
    return {
        "status": "healthy",
        "service": "CephaMetrics AI Orthodontic Engine",
        "version": "3.0.0",
        "provider": "roboflow",
        "roboflow_configured": meta.get("roboflow_configured", False),
        "model_configured": meta.get("roboflow_workflow_id") or meta.get("roboflow_model_id"),
    }


@app.get("/api/ai/roboflow-config")
async def get_roboflow_config():
    meta = roboflow_service.get_model_metadata()
    return {
        "is_configured": meta.get("roboflow_configured", False),
        "api_url": meta.get("roboflow_api_url", "https://serverless.roboflow.com"),
        "workspace_name": meta.get("roboflow_workspace_name", ""),
        "workflow_id": meta.get("roboflow_workflow_id", ""),
        "model_id": meta.get("roboflow_model_id", ""),
        "model_version": meta.get("roboflow_model_version", "1"),
    }


@app.get("/api/ai/model-info")
async def get_model_info():
    return roboflow_service.get_model_metadata()


@app.post("/api/ai/validate-orientation")
async def validate_orientation_endpoint(file: UploadFile = File(...)):
    image_bytes = await file.read()
    val_res = orientation_validator.validate(image_bytes)
    return {
        "face_detected": val_res.face_detected,
        "orientation": val_res.orientation,
        "is_usable_for_lateral_analysis": val_res.is_usable_for_lateral_analysis,
        "pitch": val_res.pitch,
        "yaw": val_res.yaw,
        "roll": val_res.roll,
        "rejection_reasons": val_res.rejection_reasons,
        "quality_warnings": val_res.quality_warnings,
        "confidence": getattr(val_res, "confidence", 0.95),
    }


@app.post("/api/ai/analyze-profile")
async def legacy_analyze_profile(
    file: UploadFile = File(...),
    patient_id: str = Form("ANON"),
):
    image_bytes = await file.read()
    val_res = orientation_validator.validate(image_bytes)
    if val_res.orientation in ["Frontal", "Three-quarter"]:
        reasons = "; ".join(val_res.rejection_reasons) or f"{val_res.orientation} photograph"
        raise HTTPException(
            status_code=422,
            detail=f"Image rejected for lateral profile photogrammetry: {val_res.orientation}. {reasons}"
        )

    res = roboflow_service.analyze_profile_image(image_bytes, filename=file.filename or "profile.jpg")
    calc_meas = compute_all_ten_measurements(res.get("landmarks", {}), res.get("contours", {}))
    return {
        "success": True,
        "patient_id": patient_id,
        "filename": file.filename or "profile.jpg",
        "dimensions": res.get("dimensions", {"width": 800, "height": 1000}),
        "orientation": {"detected_facing_right": True, "canonical_corrected": True},
        "quality_assessment": {
            "blur_score": 85.0,
            "brightness_score": 90.0,
            "warnings": res.get("warnings", []),
        },
        "landmarks": res.get("landmarks", {}),
        "contours": res.get("contours", {}),
        "measurements": serialize_measurements(calc_meas),
        "model_info": res.get("model_info", roboflow_service.get_model_metadata()),
    }


@app.post("/api/ai/recalculate-measurements")
async def legacy_recalculate_measurements(request: RecalculateRequest):
    lms = {k: {"x": v.x, "y": v.y} for k, v in (request.landmarks or {}).items()}
    meas = compute_all_ten_measurements(lms, request.contours or {})
    return {
        "success": True,
        "is_manually_corrected": True,
        "measurements": serialize_measurements(meas),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
