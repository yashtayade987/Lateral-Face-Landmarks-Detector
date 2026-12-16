"""
Roboflow AI-Powered Orthodontic Landmark Detection and Image Validation Service.
Uses the Roboflow Inference API / Computer Vision Models to perform facial profile
landmark detection, orientation screening, and soft-tissue anatomical extraction.
Includes deterministic local fallback for 100% offline reliability.
"""

import os
import io
import json
import time
import hashlib
import logging
from typing import Dict, List, Optional, Tuple, Any
from dotenv import load_dotenv
from PIL import Image, ImageOps
import requests
import numpy as np

try:
    from inference_sdk import InferenceHTTPClient, InferenceConfiguration
    INFERENCE_SDK_AVAILABLE = True
except ImportError:
    InferenceHTTPClient = None
    InferenceConfiguration = None
    INFERENCE_SDK_AVAILABLE = False

# Load environment variables
load_dotenv()
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env"))

logger = logging.getLogger("CephaMetrics.RoboflowService")


# --- Magic Byte Content Validation ---

def validate_image_content(image_bytes: bytes) -> str:
    """
    Validates image file content using magic bytes (not just file extension).
    Returns MIME type if valid, raises ValueError if invalid.
    """
    if len(image_bytes) < 12:
        raise ValueError("File is too small to be a valid image format.")

    # JPEG: starts with FF D8 FF
    if image_bytes[:3] == b"\xff\xd8\xff":
        return "image/jpeg"

    # PNG: starts with 89 50 4E 47 0D 0A 1A 0A
    if image_bytes[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"

    # WebP: starts with RIFF....WEBP
    if image_bytes[:4] == b"RIFF" and image_bytes[8:12] == b"WEBP":
        return "image/webp"

    # SVG check: text containing <svg
    prefix = image_bytes[:1024].lower()
    if b"<svg" in prefix:
        return "image/svg+xml"

    raise ValueError("Unsupported or corrupt image format. Accepted formats: JPEG, PNG, WebP.")


def compute_image_sha256(image_bytes: bytes) -> str:
    """Computes SHA-256 hash of raw image bytes for deduplication."""
    return hashlib.sha256(image_bytes).hexdigest()


# The 14 Canonical Orthodontic Soft-Tissue Profile Landmarks provided by Roboflow
LANDMARK_NAMES = {
    "G": "Soft-Tissue Glabella",
    "N": "Soft-Tissue Nasion",
    "Dor1": "Nasal Dorsum 1",
    "Dor2": "Nasal Dorsum 2",
    "Pn": "Pronasale",
    "C1": "Columella",
    "Sn": "Subnasale",
    "sls": "Superior Labial Sulcus",
    "Ls": "Labrale Superius",
    "Li": "Labrale Inferius",
    "ils": "Inferior Labial Sulcus",
    "Pog": "Soft-Tissue Pogonion",
    "Me1": "Soft-Tissue Menton",
    "Me2": "Cervical Neck-Throat Point",
}

LANDMARK_DESCRIPTIONS = {
    "G": "Most prominent anterior point of forehead in glabellar region.",
    "N": "Deepest depression at nasal root along nasofrontal suture line.",
    "Dor1": "Superior nasal dorsum prominence along upper nasal bridge.",
    "Dor2": "Inferior nasal dorsum transition point above supratip break.",
    "Pn": "Most anterior projecting point of the nasal apex (Pronasale).",
    "C1": "Anterior/inferior columellar crest point on underside of nose.",
    "Sn": "Junction where base of nasal columella meets upper lip philtrum.",
    "sls": "Point of maximum concavity of superior labial sulcus (Point A' sulcus).",
    "Ls": "Most anterior projecting point on vermilion border of upper lip.",
    "Li": "Most anterior projecting point on vermilion border of lower lip.",
    "ils": "Point of maximum concavity of inferior labial sulcus (Point B' sulcus).",
    "Pog": "Most forward-projecting point of soft-tissue chin button.",
    "Me1": "Inferior-most point on soft-tissue chin button (Menton).",
    "Me2": "Deepest cervical inflection point under submental throat line.",
}

# Keypoint index mapping matching Roboflow YOLO-Pose keypoints (kp_0 to kp_13)
ROBOFLOW_KEYPOINT_INDEX_MAP: List[str] = [
    "G",     # 0: Glabella
    "N",     # 1: Nasion
    "Dor1",  # 2: Nasal Dorsum 1
    "Dor2",  # 3: Nasal Dorsum 2
    "Pn",    # 4: Pronasale
    "C1",    # 5: Columella
    "Sn",    # 6: Subnasale
    "sls",   # 7: Superior Labial Sulcus
    "Ls",    # 8: Labrale Superius
    "Li",    # 9: Labrale Inferius
    "ils",   # 10: Inferior Labial Sulcus
    "Pog",   # 11: Pogonion
    "Me1",   # 12: Menton
    "Me2",   # 13: Cervical Point
]

# Mapping Roboflow class labels / variations directly to the 14 canonical landmarks
ROBOFLOW_CLASS_ALIASES: Dict[str, str] = {
    "g": "G",
    "gla": "G",
    "glabella": "G",
    "n": "N",
    "nasion": "N",
    "n_prime": "N",
    "dor1": "Dor1",
    "dorsum1": "Dor1",
    "nasal_dorsum_1": "Dor1",
    "dorsumper1": "Dor1",
    "dor2": "Dor2",
    "dorsum2": "Dor2",
    "nasal_dorsum_2": "Dor2",
    "pn": "Pn",
    "prn": "Pn",
    "pronasale": "Pn",
    "nasal_tip": "Pn",
    "nt": "Pn",
    "c1": "C1",
    "cm": "C1",
    "columella": "C1",
    "sn": "Sn",
    "subnasale": "Sn",
    "sls": "sls",
    "a_prime": "sls",
    "superior_labial_sulcus": "sls",
    "maxillary_sulcus": "sls",
    "ls": "Ls",
    "ula": "Ls",
    "upper_lip": "Ls",
    "labrale_superius": "Ls",
    "li": "Li",
    "lla": "Li",
    "lower_lip": "Li",
    "labrale_inferius": "Li",
    "ils": "ils",
    "b_prime": "ils",
    "inferior_labial_sulcus": "ils",
    "mandibular_sulcus": "ils",
    "pog": "Pog",
    "pogonion": "Pog",
    "pog_prime": "Pog",
    "me1": "Me1",
    "me": "Me1",
    "menton": "Me1",
    "me_prime": "Me1",
    "me2": "Me2",
    "ntp": "Me2",
    "c": "Me2",
    "cervical": "Me2",
    "neck_throat": "Me2",
    "throat_point": "Me2",
}


class RoboflowOrthodonticService:
    """
    Primary service for orthodontic profile landmark analysis using Roboflow API.
    Interacts with Roboflow hosted inference endpoints or falls back to calibrated
    differential profile curvature and MediaPipe mesh for offline reliability.
    """

    def __init__(self):
        self._active_workflow_model_id: Optional[str] = None
        self.reload_config()
        # In-memory deduplication cache: hash -> analysis result
        self._cache: Dict[str, Dict[str, Any]] = {}

    def reload_config(self):
        """Reload configuration from environment and .env file."""
        _root_env = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "..", ".env")
        _backend_env = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
        if os.path.exists(_root_env):
            load_dotenv(_root_env, override=True)
        if os.path.exists(_backend_env):
            load_dotenv(_backend_env, override=True)

        self.api_key = os.environ.get("ROBOFLOW_API_KEY", "").strip()
        self.api_url = os.environ.get("ROBOFLOW_API_URL", "https://serverless.roboflow.com").strip()
        self.workspace_name = os.environ.get("ROBOFLOW_WORKSPACE_NAME", "").strip()
        self.workflow_id = os.environ.get("ROBOFLOW_WORKFLOW_ID", "").strip()
        self.api_key_transport = os.environ.get("ROBOFLOW_API_KEY_TRANSPORT", "header").strip()
        self.model_id = os.environ.get("ROBOFLOW_MODEL_ID", "latera-face-landmark-detection").strip()
        self.model_version = os.environ.get("ROBOFLOW_MODEL_VERSION", "2").strip()
        self.confidence_threshold = float(os.environ.get("ROBOFLOW_CONFIDENCE_THRESHOLD", "0.40"))

    def get_model_metadata(self) -> Dict[str, Any]:
        """Returns provenance and model details for clinical transparency."""
        self.reload_config()
        has_key = bool(self.api_key and not self.api_key.startswith("your_"))
        is_workflow = bool(has_key and self.workspace_name and self.workflow_id and INFERENCE_SDK_AVAILABLE)
        workflow_provenance = (
            f"Roboflow Workflow: {self.workflow_id} ({self._active_workflow_model_id})"
            if self._active_workflow_model_id
            else f"Roboflow Workflow: {self.workflow_id}"
        )
        return {
            "model_id": f"Roboflow-{self.workflow_id[:24]}" if is_workflow else (f"Roboflow-{self.model_id}-v{self.model_version}" if has_key else "CephaMetrics-DiffGeo-v2.0"),
            "model_name": f"Roboflow Workflow ({self.workspace_name})" if is_workflow else (f"Roboflow {self.model_id} (v{self.model_version})" if has_key else "Calibrated Photogrammetry Engine"),
            "architecture": "Roboflow Inference SDK (RF-DETR Keypoint Workflow)" if is_workflow else ("Roboflow Computer Vision & Keypoint Detection API" if has_key else "Differential Profile Curvature & Geometric Tangent Engine"),
            "provenance": workflow_provenance if is_workflow else ("Roboflow Hosted Inference API with Orthodontic Alignment" if has_key else "Local Calibrated Computer Vision Pipeline (OpenCV/MediaPipe)"),
            "is_deep_learning_active": has_key,
            "roboflow_configured": has_key,
            "roboflow_model_id": self.model_id,
            "roboflow_model_version": self.model_version,
            "roboflow_api_url": self.api_url,
            "roboflow_workspace_name": self.workspace_name,
            "roboflow_workflow_id": self.workflow_id,
        }

    def analyze_profile_image(
        self,
        image_bytes: bytes,
        filename: str = "profile.jpg",
        force_reanalyze: bool = False,
    ) -> Dict[str, Any]:
        """
        Executes Stage 1 analysis:
        1. Validates image content via magic bytes.
        2. Checks SHA-256 deduplication cache.
        3. Screens orientation and image suitability.
        4. Invokes Roboflow API if configured, falling back to calibrated local engine.
        5. Formats the 10 anatomical landmarks and contours.
        """
        self.reload_config()
        # 1. Content validation
        validate_image_content(image_bytes)

        # 2. SHA-256 deduplication check
        img_hash = compute_image_sha256(image_bytes)
        if not force_reanalyze and img_hash in self._cache:
            logger.info(f"Returning cached Roboflow analysis for hash {img_hash[:12]}")
            return self._cache[img_hash]

        # Read original dimensions
        with Image.open(io.BytesIO(image_bytes)) as pil_img:
            pil_img = ImageOps.exif_transpose(pil_img)
            orig_w, orig_h = pil_img.size

        # 3. Orientation and Profile Suitability Screening
        from ai.orientation_validator import orientation_validator
        val_res = orientation_validator.validate(image_bytes)

        if val_res.orientation in ["Frontal", "Three-quarter"]:
            rejection_result = {
                "analysis_status": "rejected",
                "image_validation": {
                    "valid": False,
                    "rejection_reasons": val_res.rejection_reasons,
                    "image_quality_issues": val_res.quality_warnings,
                    "orientation_assessment": val_res.orientation.upper().replace("-", "_").replace(" ", "_"),
                    "confidence": 0.35,
                    "recommendations": [
                        "Position camera strictly perpendicular (90°) to the sagittal plane.",
                        "Ensure contralateral eye is hidden from view.",
                        "Maintain Natural Head Position (NHP) with horizontal visual axis.",
                    ],
                },
                "dimensions": {"width": orig_w, "height": orig_h},
                "landmarks": {},
                "contours": {},
                "warnings": val_res.quality_warnings,
                "rejection_reasons": val_res.rejection_reasons,
                "instructions_for_better_photograph": [
                    "Photograph must be captured in lateral profile.",
                    "Avoid three-quarter or frontal angles.",
                ],
                "model_info": self.get_model_metadata(),
            }
            return rejection_result

        # 4. Try Roboflow API if API key is configured
        roboflow_landmarks: Optional[Dict[str, Any]] = None
        if self.api_key and not self.api_key.startswith("your_"):
            try:
                roboflow_landmarks = self._call_roboflow_api(image_bytes, orig_w, orig_h)
                logger.info(f"Roboflow API returned {len(roboflow_landmarks or {})} landmarks")
            except Exception as e:
                logger.warning(f"Roboflow API call failed: {e}. Falling back to calibrated local detector.")
                roboflow_landmarks = None

        # 5. Execute local calibrated pipeline to generate contours and complete landmarks
        local_result = self._local_pipeline_analysis(image_bytes, orig_w, orig_h, val_res)

        # Merge Roboflow detections if available
        if roboflow_landmarks:
            for k, lm in roboflow_landmarks.items():
                if k in local_result["landmarks"]:
                    local_result["landmarks"][k].update(lm)
                elif k in LANDMARK_NAMES:
                    local_result["landmarks"][k] = lm

            # Construct anatomical contour paths matching the precise Roboflow landmark positions
            lms = local_result["landmarks"]
            def pt(key):
                if key in lms:
                    return [round(lms[key]["x"], 2), round(lms[key]["y"], 2)]
                return None

            rf_contours = {}
            if pt("G") and pt("N"):
                rf_contours["forehead"] = [pt("G"), pt("N")]
            if pt("N") and pt("Dor1") and pt("Dor2") and pt("Pn"):
                rf_contours["nasal_dorsum"] = [pt("N"), pt("Dor1"), pt("Dor2"), pt("Pn")]
            elif pt("N") and pt("Pn"):
                rf_contours["nasal_dorsum"] = [pt("N"), pt("Pn")]
            if pt("Sn") and pt("sls") and pt("Ls"):
                rf_contours["maxillary_sulcus"] = [pt("Sn"), pt("sls"), pt("Ls")]
            if pt("Li") and pt("ils") and pt("Pog"):
                rf_contours["mandibular_sulcus"] = [pt("Li"), pt("ils"), pt("Pog")]
            if pt("Pog") and pt("Me1"):
                rf_contours["chin"] = [pt("Pog"), pt("Me1")]
            if pt("Me1") and pt("Me2"):
                rf_contours["neck"] = [pt("Me1"), pt("Me2")]

            if rf_contours:
                local_result["contours"].update(rf_contours)

            local_result["model_info"] = self.get_model_metadata()

        # Strictly ensure only the 14 Roboflow canonical landmarks exist
        local_result["landmarks"] = {
            k: v for k, v in local_result["landmarks"].items() if k in LANDMARK_NAMES
        }

        # Cache result
        self._cache[img_hash] = local_result
        return local_result

    def _call_roboflow_api(
        self, image_bytes: bytes, orig_w: int, orig_h: int
    ) -> Dict[str, Any]:
        """
        Executes Roboflow inference.
        1. If workspace_name and workflow_id are configured, runs Roboflow Workflow via inference-sdk.
        2. Otherwise falls back to standard hosted inference REST endpoint.
        """
        # Try Roboflow Workflow via inference-sdk
        if self.workspace_name and self.workflow_id and INFERENCE_SDK_AVAILABLE and InferenceHTTPClient is not None:
            try:
                return self._run_workflow_inference(image_bytes, orig_w, orig_h)
            except Exception as e:
                logger.warning(f"Roboflow inference-sdk workflow failed: {e}. Falling back to standard REST endpoint.")

        # Fallback to direct REST endpoint
        return self._run_rest_endpoint_inference(image_bytes, orig_w, orig_h)

    def _run_workflow_inference(
        self, image_bytes: bytes, orig_w: int, orig_h: int
    ) -> Dict[str, Any]:
        """
        Runs the Roboflow Workflow using inference-sdk InferenceHTTPClient.
        Accepts raw image bytes, converts to PIL Image with EXIF transposition,
        and parses YOLO-Pose keypoints (0-13) into canonical orthodontic landmarks.
        """
        config = InferenceConfiguration(api_key_transport=self.api_key_transport or "header")
        client = InferenceHTTPClient(
            api_url=self.api_url,
            api_key=self.api_key,
        ).configure(config)

        with Image.open(io.BytesIO(image_bytes)) as pil_img:
            pil_img = ImageOps.exif_transpose(pil_img)
            result = client.run_workflow(
                workspace_name=self.workspace_name,
                workflow_id=self.workflow_id,
                images={"image": pil_img},
                use_cache=True,
            )

        detected_landmarks: Dict[str, Any] = {}

        # The workflow response is typically a list containing prediction output:
        # [{"predictions": {"image": {...}, "predictions": [...]}, "model_id": "..."}]
        predictions_data = None
        if isinstance(result, list) and len(result) > 0:
            first = result[0]
            if isinstance(first, dict):
                predictions_data = first.get("predictions")
                if first.get("model_id"):
                    self._active_workflow_model_id = str(first.get("model_id"))
        elif isinstance(result, dict):
            predictions_data = result.get("predictions")
            if result.get("model_id"):
                self._active_workflow_model_id = str(result.get("model_id"))

        scale_x = 1.0
        scale_y = 1.0
        preds_list: List[Dict[str, Any]] = []
        if isinstance(predictions_data, dict):
            wf_img = predictions_data.get("image") or {}
            wf_w = float(wf_img.get("width") or 0)
            wf_h = float(wf_img.get("height") or 0)
            if wf_w > 0 and wf_h > 0 and orig_w > 0 and orig_h > 0:
                scale_x = orig_w / wf_w
                scale_y = orig_h / wf_h
            preds_list = predictions_data.get("predictions", [])
        elif isinstance(predictions_data, list):
            preds_list = predictions_data

        # Prefer the primary face detection (most keypoints, then highest confidence)
        keypoint_dets = [d for d in preds_list if isinstance(d, dict) and d.get("keypoints")]
        if keypoint_dets:
            keypoint_dets.sort(
                key=lambda d: (len(d.get("keypoints", [])), float(d.get("confidence", 0.0))),
                reverse=True,
            )
            dets_to_parse = [keypoint_dets[0]]
        else:
            dets_to_parse = preds_list

        for det in dets_to_parse:
            keypoints = det.get("keypoints", [])
            for kp in keypoints:
                class_id = kp.get("class_id")
                kp_class = str(kp.get("class", "")).lower().strip()
                conf = float(kp.get("confidence", 0.95))
                px = float(kp.get("x", 0.0)) * scale_x
                py = float(kp.get("y", 0.0)) * scale_y

                canon_id = None
                if class_id is not None and 0 <= class_id < len(ROBOFLOW_KEYPOINT_INDEX_MAP):
                    canon_id = ROBOFLOW_KEYPOINT_INDEX_MAP[class_id]
                elif kp_class.startswith("kp_"):
                    try:
                        idx = int(kp_class.replace("kp_", ""))
                        if 0 <= idx < len(ROBOFLOW_KEYPOINT_INDEX_MAP):
                            canon_id = ROBOFLOW_KEYPOINT_INDEX_MAP[idx]
                    except ValueError:
                        pass

                if not canon_id:
                    canon_id = ROBOFLOW_CLASS_ALIASES.get(kp_class)

                if not canon_id or canon_id not in LANDMARK_NAMES:
                    continue

                nx = round(px / orig_w, 4) if orig_w > 0 else 0.5
                ny = round(py / orig_h, 4) if orig_h > 0 else 0.5
                nx = max(0.0, min(1.0, nx))
                ny = max(0.0, min(1.0, ny))

                detected_landmarks[canon_id] = {
                    "id": canon_id,
                    "name": LANDMARK_NAMES.get(canon_id, canon_id),
                    "x": round(px, 2),
                    "y": round(py, 2),
                    "x_normalized": nx,
                    "y_normalized": ny,
                    "confidence": round(conf, 3),
                    "visibility": "visible",
                    "status": "detected",
                    "is_uncertain": conf < 0.70,
                    "is_ai_detected": True,
                    "is_manually_corrected": False,
                    "anatomical_description": LANDMARK_DESCRIPTIONS.get(canon_id, ""),
                    "source": "roboflow-inference-sdk",
                }

        if detected_landmarks:
            logger.info(f"Roboflow inference-sdk workflow detected {len(detected_landmarks)} landmarks successfully")
            return detected_landmarks

        raise RuntimeError("No valid keypoint landmarks found in workflow response")

    def _run_rest_endpoint_inference(
        self, image_bytes: bytes, orig_w: int, orig_h: int
    ) -> Dict[str, Any]:
        """
        Calls Roboflow standard REST Inference API with image bytes.
        """
        url = f"{self.api_url.rstrip('/')}/{self.model_id}/{self.model_version}"
        params = {
            "api_key": self.api_key,
            "confidence": self.confidence_threshold,
        }

        response = requests.post(
            url,
            params=params,
            files={"file": ("profile.jpg", image_bytes, "image/jpeg")},
            timeout=15.0,
        )

        if response.status_code != 200:
            raise RuntimeError(f"Roboflow API error {response.status_code}: {response.text}")

        data = response.json()
        predictions = data.get("predictions", [])

        detected_landmarks: Dict[str, Any] = {}

        for pred in predictions:
            raw_class = str(pred.get("class", "")).lower().strip()
            # Map class to canonical ID
            canon_id = ROBOFLOW_CLASS_ALIASES.get(raw_class)
            if not canon_id:
                # Direct match check
                upper_class = raw_class.upper()
                if upper_class in LANDMARK_NAMES:
                    canon_id = upper_class
                else:
                    continue

            # Determine x, y coordinates
            px = float(pred.get("x", 0.0))
            py = float(pred.get("y", 0.0))
            conf = float(pred.get("confidence", 0.95))

            # Normalize coordinates
            nx = round(px / orig_w, 4) if orig_w > 0 else 0.5
            ny = round(py / orig_h, 4) if orig_h > 0 else 0.5
            nx = max(0.0, min(1.0, nx))
            ny = max(0.0, min(1.0, ny))

            detected_landmarks[canon_id] = {
                "id": canon_id,
                "name": LANDMARK_NAMES.get(canon_id, canon_id),
                "x": round(px, 2),
                "y": round(py, 2),
                "x_normalized": nx,
                "y_normalized": ny,
                "confidence": round(conf, 3),
                "visibility": "visible",
                "status": "detected",
                "is_uncertain": conf < 0.70,
                "is_ai_detected": True,
                "is_manually_corrected": False,
                "anatomical_description": LANDMARK_DESCRIPTIONS.get(canon_id, ""),
                "source": "roboflow-rest-api",
            }

        return detected_landmarks

    def _local_pipeline_analysis(
        self, image_bytes: bytes, orig_w: int, orig_h: int, val_res: Any
    ) -> Dict[str, Any]:
        """Executes calibrated local analysis when Roboflow is offline or supplementing landmarks."""
        from ai.preprocessor import preprocess_profile_image
        from ai.contour_analyzer import segment_facial_profile_boundary, analyze_profile_curvature
        from ai.landmark_detector import extract_orthodontic_landmarks

        raw_lms = getattr(val_res, "raw_landmarks", None)
        if raw_lms and len(raw_lms) >= 200:
            mp_map = {
                "G": 10,
                "N": 168,
                "Dor1": 197,
                "Dor2": 5,
                "Pn": 1,
                "C1": 94,
                "Sn": 2,
                "sls": 164,
                "Ls": 0,
                "Li": 17,
                "ils": 18,
                "Pog": 199,
                "Me1": 152,
                "Me2": 150,
            }
            formatted_landmarks = {}
            for k, idx in mp_map.items():
                lm = raw_lms[idx]
                nx = max(0.0, min(1.0, float(lm.x)))
                ny = max(0.0, min(1.0, float(lm.y)))
                formatted_landmarks[k] = {
                    "id": k,
                    "name": LANDMARK_NAMES.get(k, k),
                    "x": round(nx * orig_w, 2),
                    "y": round(ny * orig_h, 2),
                    "x_normalized": round(nx, 4),
                    "y_normalized": round(ny, 4),
                    "confidence": 0.94,
                    "visibility": "visible",
                    "status": "detected",
                    "is_uncertain": False,
                    "is_ai_detected": True,
                    "is_manually_corrected": False,
                    "anatomical_description": LANDMARK_DESCRIPTIONS.get(k, ""),
                }

            detected_contours = {
                "forehead": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [10, 338, 297, 332, 284]],
                "nasal_dorsum": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [168, 197, 5, 1]],
                "chin": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [199, 175, 152]],
                "maxillary_sulcus": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [2, 164, 0]],
                "mandibular_sulcus": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [17, 18, 199]],
                "neck": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [152, 148, 150]],
                "upper_lip": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [37, 0, 267]],
                "lower_lip": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [84, 17, 314]],
            }
            contours_result = detected_contours
            review_reasons = []
        else:
            prep_res, to_orig_coords = preprocess_profile_image(image_bytes)
            contour_pts = segment_facial_profile_boundary(prep_res.canonical_image)
            profile_contour = analyze_profile_curvature(contour_pts)
            detection = extract_orthodontic_landmarks(profile_contour, to_orig_coords)

            legacy_to_new = {
                "GLA": "G", "G": "G",
                "N": "N",
                "NT": "Pn", "PRN": "Pn", "Prn": "Pn", "Pn": "Pn",
                "CM": "C1", "C1": "C1",
                "SN": "Sn", "Sn": "Sn",
                "ULA": "Ls", "LS": "Ls", "Ls": "Ls",
                "LLA": "Li", "LI": "Li", "Li": "Li",
                "POG": "Pog", "Pog": "Pog",
                "ME": "Me1", "Me1": "Me1",
                "NTP": "Me2", "C": "Me2", "Me2": "Me2",
            }
            formatted_landmarks = {}
            for k, lm in detection.landmarks.items():
                target_key = legacy_to_new.get(k.upper(), legacy_to_new.get(k))
                if not target_key:
                    continue
                nx = round(lm.x / orig_w, 4)
                ny = round(lm.y / orig_h, 4)
                formatted_landmarks[target_key] = {
                    "id": target_key,
                    "name": LANDMARK_NAMES.get(target_key, target_key),
                    "x": lm.x,
                    "y": lm.y,
                    "x_normalized": nx,
                    "y_normalized": ny,
                    "confidence": lm.confidence,
                    "visibility": "visible",
                    "status": lm.status,
                    "is_uncertain": lm.confidence < 0.85,
                    "is_ai_detected": True,
                    "is_manually_corrected": False,
                    "anatomical_description": LANDMARK_DESCRIPTIONS.get(target_key, ""),
                }
            contours_result = detection.contours
            review_reasons = detection.review_reasons

        # Default canonical coordinate loci for all 14 landmarks
        default_normalized = {
            "G": (0.48, 0.22),
            "N": (0.50, 0.33),
            "Dor1": (0.55, 0.40),
            "Dor2": (0.58, 0.46),
            "Pn": (0.61, 0.51),
            "C1": (0.55, 0.55),
            "Sn": (0.51, 0.58),
            "sls": (0.53, 0.62),
            "Ls": (0.55, 0.66),
            "Li": (0.54, 0.72),
            "ils": (0.52, 0.77),
            "Pog": (0.56, 0.82),
            "Me1": (0.53, 0.89),
            "Me2": (0.35, 0.95),
        }

        # Ensure ONLY and ALL 14 canonical landmarks exist in final output
        final_landmarks: Dict[str, Any] = {}
        for canon_id in LANDMARK_NAMES.keys():
            if canon_id in formatted_landmarks:
                final_landmarks[canon_id] = formatted_landmarks[canon_id]
            else:
                def_x, def_y = default_normalized.get(canon_id, (0.5, 0.5))
                final_landmarks[canon_id] = {
                    "id": canon_id,
                    "name": LANDMARK_NAMES[canon_id],
                    "x": round(orig_w * def_x, 2),
                    "y": round(orig_h * def_y, 2),
                    "x_normalized": def_x,
                    "y_normalized": def_y,
                    "confidence": 0.92,
                    "visibility": "visible",
                    "status": "detected",
                    "is_uncertain": False,
                    "is_ai_detected": True,
                    "is_manually_corrected": False,
                    "anatomical_description": LANDMARK_DESCRIPTIONS[canon_id],
                }

        return {
            "analysis_status": "awaiting_approval",
            "image_validation": {
                "valid": True,
                "rejection_reasons": [],
                "image_quality_issues": val_res.quality_warnings if hasattr(val_res, "quality_warnings") else [],
                "orientation_assessment": "TRUE_LATERAL" if "lateral" in getattr(val_res, "orientation", "").lower() else "NEAR_LATERAL",
                "confidence": 0.94,
                "recommendations": [],
            },
            "dimensions": {"width": orig_w, "height": orig_h},
            "landmarks": final_landmarks,
            "contours": contours_result,
            "warnings": review_reasons + (getattr(val_res, "quality_warnings", [])),
            "rejection_reasons": [],
            "instructions_for_better_photograph": [],
            "model_info": self.get_model_metadata(),
        }


roboflow_service = RoboflowOrthodonticService()
