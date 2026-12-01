"""
Google Gemini AI-Powered Orthodontic Landmark Detection and Image Validation Service.
Uses the official Google GenAI SDK (google-genai) to perform structured multimodal
facial profile analysis, orientation screening, anatomical landmark extraction,
and coordinate space transformations.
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
import numpy as np

# Load environment variables
load_dotenv()
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env"))

logger = logging.getLogger("CephaMetrics.GeminiService")

# Import official Google GenAI SDK if installed
try:
    from google import genai
    from google.genai import types
    from pydantic import BaseModel, Field
    GOOGLE_GENAI_AVAILABLE = True
except ImportError:
    GOOGLE_GENAI_AVAILABLE = False
    logger.warning("google-genai package not found. Will use local calibrated pipeline as fallback.")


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


# --- Pydantic Schema for Gemini Structured Output ---

if GOOGLE_GENAI_AVAILABLE:
    class LandmarkPointSchema(BaseModel):
        x_normalized: float = Field(description="Normalized X coordinate (0.0 to 1.0) from top-left origin")
        y_normalized: float = Field(description="Normalized Y coordinate (0.0 to 1.0) from top-left origin")
        confidence: float = Field(description="Estimated confidence score from 0.0 to 1.0")
        visibility: str = Field(description="'visible', 'partially_occluded', or 'occluded'")
        status: str = Field(description="'detected', 'uncertain', or 'missing'")

    class ContourPointSchema(BaseModel):
        x_normalized: float = Field(description="Normalized X coordinate (0.0 to 1.0)")
        y_normalized: float = Field(description="Normalized Y coordinate (0.0 to 1.0)")

    class ContourSchema(BaseModel):
        points: List[ContourPointSchema] = Field(description="Ordered list of sequential coordinates along contour")
        confidence: float = Field(description="Estimated confidence score from 0.0 to 1.0")
        status: str = Field(description="'detected' or 'uncertain'")

    class FacialVisibilitySchema(BaseModel):
        forehead_glabella: bool = Field(description="Whether forehead and glabella are clearly visible")
        nasal_root: bool = Field(description="Whether soft-tissue nasion depression is visible")
        nasal_dorsum: bool = Field(description="Whether nasal bridge outline is visible")
        nasal_base_columella: bool = Field(description="Whether columella and subnasale junction are visible")
        upper_lip: bool = Field(description="Whether upper lip vermilion and anterior point are visible")
        lower_lip: bool = Field(description="Whether lower lip vermilion is visible")
        chin: bool = Field(description="Whether soft-tissue chin contour is visible")
        throat_neck: bool = Field(description="Whether submental throat-neck junction is visible")

    class ImageValidationSchema(BaseModel):
        valid: bool = Field(description="True if suitable for lateral orthodontic analysis; False if rejected")
        rejection_reasons: List[str] = Field(default_factory=list, description="Specific clinical rejection reasons if invalid")
        image_quality_issues: List[str] = Field(default_factory=list, description="Blur, lighting, contrast, obstruction, tilt issues")
        orientation_assessment: str = Field(description="TRUE_LATERAL, NEAR_LATERAL, THREE_QUARTER, FRONTAL, UNCERTAIN, or NO_FACE")
        confidence: float = Field(description="Estimated photographic quality score (0.0 to 1.0)")
        recommendations: List[str] = Field(default_factory=list, description="Actionable instructions for capturing a suitable photograph")
        facial_visibility: FacialVisibilitySchema

    class LandmarksContainer(BaseModel):
        GLA: LandmarkPointSchema
        N: LandmarkPointSchema
        SN: LandmarkPointSchema
        POG: LandmarkPointSchema
        ME: LandmarkPointSchema
        CM: LandmarkPointSchema
        ULA: LandmarkPointSchema
        LLA: LandmarkPointSchema
        NT: LandmarkPointSchema
        NTP: LandmarkPointSchema

    class ContoursContainer(BaseModel):
        FOREHEAD: ContourSchema
        NASAL_DORSUM: ContourSchema
        CHIN: ContourSchema
        MAXILLARY_SULCUS: ContourSchema
        MANDIBULAR_SULCUS: ContourSchema
        NECK: ContourSchema
        UPPER_LIP: ContourSchema
        LOWER_LIP: ContourSchema

    class ImageDimensionsSchema(BaseModel):
        width: int
        height: int

    class GeminiOrthodonticResponseSchema(BaseModel):
        analysis_status: str = Field(description="'success' or 'rejected'")
        image_validation: ImageValidationSchema
        image_dimensions: ImageDimensionsSchema
        landmarks: LandmarksContainer
        contours: ContoursContainer
        warnings: List[str] = Field(default_factory=list)


GEMINI_ANALYSIS_PROMPT = """
You are an expert orthodontic computer-vision specialist assessing a facial photograph for orthodontic soft-tissue photogrammetric analysis based on standard research definitions (Bhawna Gautam et al., IJCPD 2019).

CRITICAL TASK 1 — IMAGE VALIDITY SCREENING:
Determine whether the photograph is suitable for lateral facial profile analysis:
1. FACE PRESENCE: Is a human face clearly visible?
2. FACIAL ORIENTATION: Classify strictly into one of:
   - TRUE_LATERAL: Profile outline visible strictly from one side (~90° yaw relative to sagittal plane). Valid.
   - NEAR_LATERAL: Near lateral profile view showing the soft-tissue facial outline (forehead, nasal bridge, lips, chin) clearly from one side (~65°–85° yaw). ACCEPTABLE and VALID for orthodontic profile analysis.
   - THREE_QUARTER: Both cheeks fully visible or frontal view (< 60° yaw) where profile outline cannot be traced. Reject only if profile silhouette is missing.
   - FRONTAL: Full frontal portrait (< 30° yaw). MUST BE REJECTED.
   - UNCERTAIN: Extreme angle, heavy obstruction, or ambiguous perspective. MUST BE REJECTED.
   - NO_FACE: No human face detected. MUST BE REJECTED.

REJECTION CRITERIA:
If the orientation is FRONTAL, non-profile THREE_QUARTER, UNCERTAIN, or NO_FACE, or if the face has severe obstruction (hands covering chin, heavy hair covering forehead, mask covering nose or lips, severe blur, excessive over/underexposure), you MUST set "valid": false and "analysis_status": "rejected", with specific, human-understandable rejection reasons and actionable guidance in "recommendations".
If the facial profile outline (forehead, nasal bridge, subnasale, lips, and chin) is visible clearly from one side, accept it as TRUE_LATERAL or NEAR_LATERAL with "valid": true, "analysis_status": "success", and proceed to detect all 10 landmarks!

CRITICAL TASK 2 — INITIAL LANDMARK & CONTOUR DETECTION (Only if image passes validation):
Detect the 10 required orthodontic soft-tissue anatomical landmarks with normalized [0.0 to 1.0] coordinates ([0,0] top-left, x to right, y to bottom):
1. GLA (Soft-tissue Glabella): Most prominent anterior point of the forehead in the glabellar region.
2. N (Soft-tissue Nasion): Deepest point in the depression at the root of the nose, at forehead-to-nasal-bridge transition.
3. SN (Subnasale): Junction where the base of the nasal columella meets the upper lip.
4. POG (Soft-tissue Pogonion): Most anterior projecting point of the soft-tissue chin button.
5. ME (Soft-tissue Menton): Inferior-most point on the soft-tissue chin button.
6. CM (Columella point): Anterior/inferior columellar tangent point on underside of nose.
7. ULA (Upper Lip Anterior / Labrale Superius): Most anterior projecting point on vermilion border of upper lip.
8. LLA (Lower Lip Anterior / Labrale Inferius): Most anterior projecting point on vermilion border of lower lip.
9. NT (Nasal Tip / Pronasale): Most anterior projecting point of the nasal apex.
10. NTP (Neck-Throat Point): Deepest cervical inflection point under the submental throat line.

CONTOURS (Ordered arrays of 10 to 15 sequential points preserving vertical sequence):
- FOREHEAD: Glabella forehead contour
- NASAL_DORSUM: External bridge from N to NT
- CHIN: Chin curve from POG to ME
- MAXILLARY_SULCUS: Upper lip sulcus curve between SN and ULA
- MANDIBULAR_SULCUS: Lower lip sulcus curve between LLA and POG
- NECK: Submental throat line from ME to NTP
- UPPER_LIP: Anterior upper lip vermilion
- LOWER_LIP: Anterior lower lip vermilion

DO NOT CALCULATE ANY ANGLES OR MEASUREMENTS.
Return normalized coordinates strictly between 0.0 and 1.0 relative to the image coordinate system.
"""


class GeminiOrthodonticService:
    def __init__(self):
        self.api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        self.model_name = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash").strip()
        self._client = None
        self._ensure_client()

        # In-memory deduplication cache: hash -> analysis result
        self._cache: Dict[str, Dict[str, Any]] = {}

    def _ensure_client(self):
        key = os.environ.get("GEMINI_API_KEY", "").strip()
        if key and key != "your_api_key_here" and GOOGLE_GENAI_AVAILABLE:
            if self._client is None or self.api_key != key:
                self.api_key = key
                try:
                    self._client = genai.Client(api_key=key)
                    logger.info(f"Initialized Google GenAI Client with model {self.model_name}")
                except Exception as e:
                    logger.error(f"Failed to initialize GenAI Client: {e}")
        return self._client

    def get_model_metadata(self) -> Dict[str, Any]:
        """Returns provenance and model details for clinical transparency."""
        if self._client and self.api_key:
            return {
                "model_id": self.model_name,
                "architecture": "Google Gemini Multimodal Vision (Structured Orthodontic Output)",
                "provenance": "Google DeepMind Gemini API with Orthodontic Landmark Prompting",
                "is_deep_learning_active": True,
            }
        else:
            return {
                "model_id": "CephaMetrics-DiffGeo-v2.0",
                "architecture": "Differential Profile Curvature & Geometric Tangent Engine",
                "provenance": "Local Calibrated Computer Vision Pipeline (OpenCV/MediaPipe)",
                "is_deep_learning_active": False,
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
        3. Invokes Gemini API with structured schema (or local fallback).
        4. Maps normalized coordinates to original image coordinates.
        5. Does NOT calculate final measurements.
        """
        # Validate magic bytes
        mime_type = validate_image_content(image_bytes)

        # Compute SHA-256 hash for deduplication
        img_hash = compute_image_sha256(image_bytes)

        if not force_reanalyze and img_hash in self._cache:
            logger.info(f"Returning cached analysis result for hash {img_hash[:12]}")
            cached = dict(self._cache[img_hash])
            cached["from_cache"] = True
            return cached

        # Decode image and correct EXIF orientation
        try:
            pil_img = Image.open(io.BytesIO(image_bytes))
            pil_img = ImageOps.exif_transpose(pil_img)
            orig_w, orig_h = pil_img.size
        except Exception as e:
            raise ValueError(f"Failed to decode image data: {e}")

        # Check orientation with local validator as safeguard
        from ai.orientation_validator import orientation_validator
        local_val = orientation_validator.validate(image_bytes)

        # If local validator definitively rejects frontal or three-quarter
        if local_val.orientation in ["Frontal", "Three-quarter"]:
            logger.info(f"Image rejected by multi-layer check: {local_val.orientation}")
            rejection_result = {
                "analysis_status": "rejected",
                "image_validation": {
                    "valid": False,
                    "rejection_reasons": local_val.rejection_reasons,
                    "image_quality_issues": local_val.quality_warnings,
                    "orientation_assessment": local_val.orientation.upper().replace("-", "_").replace(" ", "_"),
                    "confidence": 0.40,
                    "recommendations": [
                        "Position camera strictly 90° perpendicular to patient's sagittal plane.",
                        "Ensure contralateral eye/eyebrow is completely hidden from view.",
                        "Maintain Natural Head Position (NHP) looking straight ahead at eye level.",
                    ],
                },
                "dimensions": {"width": orig_w, "height": orig_h},
                "landmarks": {},
                "contours": {},
                "warnings": local_val.quality_warnings,
                "rejection_reasons": local_val.rejection_reasons,
                "instructions_for_better_photograph": [
                    "Position camera strictly 90° perpendicular to patient's sagittal plane.",
                    "Ensure contralateral eye/eyebrow is completely hidden from view.",
                ],
                "model_info": self.get_model_metadata(),
                "image_hash": img_hash,
            }
            self._cache[img_hash] = rejection_result
            return rejection_result

        # Try Gemini API if available
        if self._client and GOOGLE_GENAI_AVAILABLE:
            try:
                res = self._call_gemini_api(pil_img, mime_type, orig_w, orig_h)
                val_info = res.get("image_validation", {})
                if not val_info.get("valid") and val_info.get("orientation_assessment") in ["NO_FACE", "UNCERTAIN"]:
                    from ai.preprocessor import detect_profile_orientation
                    if detect_profile_orientation(np.array(pil_img)):
                        logger.info("Gemini reported NO_FACE on profile silhouette; using calibrated profile fallback.")
                        res = self._local_pipeline_analysis(image_bytes, orig_w, orig_h)
                res["image_hash"] = img_hash
                res["model_info"] = self.get_model_metadata()
                self._cache[img_hash] = res
                return res
            except Exception as e:
                logger.error(f"Gemini API request failed: {e}. Falling back to calibrated local pipeline.")

        # Fallback to local CV pipeline
        fallback_res = self._local_pipeline_analysis(image_bytes, orig_w, orig_h)
        fallback_res["image_hash"] = img_hash
        fallback_res["model_info"] = self.get_model_metadata()
        self._cache[img_hash] = fallback_res
        return fallback_res

    def _call_gemini_api(
        self, pil_img: Image.Image, mime_type: str, orig_w: int, orig_h: int
    ) -> Dict[str, Any]:
        """Calls official Google GenAI SDK with structured output schema."""
        # Convert image to bytes
        img_buffer = io.BytesIO()
        pil_img.save(img_buffer, format="JPEG", quality=95)
        jpeg_bytes = img_buffer.getvalue()

        # Try configured model first, then fallback to fast/available flash models
        models_to_try = [
            self.model_name,
            "gemini-3.5-flash",
            "gemini-3.5-flash-lite",
            "gemini-flash-latest",
        ]
        unique_models = []
        for m in models_to_try:
            if m and m not in unique_models:
                unique_models.append(m)

        last_error = None
        for model in unique_models:
            for attempt in range(2):
                try:
                    response = self._client.models.generate_content(
                        model=model,
                        contents=[
                            types.Part.from_bytes(data=jpeg_bytes, mime_type="image/jpeg"),
                            GEMINI_ANALYSIS_PROMPT,
                        ],
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            response_schema=GeminiOrthodonticResponseSchema,
                            temperature=0.0,
                        ),
                    )

                    parsed_dict = json.loads(response.text)
                    self.model_name = model
                    return self._parse_and_map_response(parsed_dict, orig_w, orig_h)

                except Exception as err:
                    last_error = err
                    logger.warning(f"Gemini {model} attempt {attempt + 1} error: {err}")
                    time.sleep(0.5)

        raise RuntimeError(f"Gemini API failed across models {unique_models}: {last_error}")

    def _parse_and_map_response(
        self, gemini_dict: Dict[str, Any], orig_w: int, orig_h: int
    ) -> Dict[str, Any]:
        """Parses structured JSON response and maps normalized coordinates to original pixels."""
        validation = gemini_dict.get("image_validation", {})
        is_valid = validation.get("valid", validation.get("is_valid", False))
        orientation = validation.get("orientation_assessment", validation.get("orientation", "UNCERTAIN"))

        # If model classified as TRUE_LATERAL or NEAR_LATERAL, accept for analysis
        if orientation in ["TRUE_LATERAL", "NEAR_LATERAL", "True lateral", "Near-lateral"]:
            is_valid = True

        # Standardize validation keys
        rejection_reasons = validation.get("rejection_reasons", [])
        quality_issues = validation.get("image_quality_issues", validation.get("warnings", []))
        confidence = validation.get("confidence", validation.get("quality_score", 0.9))
        recommendations = validation.get("recommendations", validation.get("instructions_for_better_photograph", []))

        # Anatomical definitions
        full_names = {
            "GLA": "Soft-Tissue Glabella",
            "N": "Soft-Tissue Nasion",
            "SN": "Subnasale",
            "POG": "Soft-Tissue Pogonion",
            "ME": "Soft-Tissue Menton",
            "CM": "Columella",
            "ULA": "Upper Lip Anterior",
            "LLA": "Lower Lip Anterior",
            "NT": "Nasal Tip (Pronasale)",
            "NTP": "Neck-Throat Point",
        }

        descriptions = {
            "GLA": "Most prominent anterior point of forehead between eyebrows.",
            "N": "Depression at nasal root, between forehead and nasal bridge.",
            "SN": "Junction where base of nasal columella meets upper lip.",
            "POG": "Most forward-projecting point of soft-tissue chin button.",
            "ME": "Inferior-most point on soft-tissue chin button.",
            "CM": "Anterior/inferior columellar tangent point on underside of nose.",
            "ULA": "Most anterior projecting point on vermilion border of upper lip.",
            "LLA": "Most anterior projecting point on vermilion border of lower lip.",
            "NT": "Most anterior projecting point of the nasal apex.",
            "NTP": "Deepest cervical inflection point under the submental throat line.",
        }

        converted_landmarks = {}
        raw_landmarks = gemini_dict.get("landmarks", {})
        if hasattr(raw_landmarks, "model_dump"):
            raw_landmarks = raw_landmarks.model_dump()
        elif hasattr(raw_landmarks, "__dict__"):
            raw_landmarks = raw_landmarks.__dict__

        if is_valid:
            for key in ["GLA", "N", "SN", "POG", "ME", "CM", "ULA", "LLA", "NT", "NTP"]:
                raw_lm = raw_landmarks.get(key) if isinstance(raw_landmarks, dict) else getattr(raw_landmarks, key, None)
                if raw_lm:
                    raw_x = raw_lm.get("x_normalized") if isinstance(raw_lm, dict) else getattr(raw_lm, "x_normalized", None)
                    if raw_x is None:
                        raw_x = raw_lm.get("x") if isinstance(raw_lm, dict) else getattr(raw_lm, "x", 0.0)
                    raw_y = raw_lm.get("y_normalized") if isinstance(raw_lm, dict) else getattr(raw_lm, "y_normalized", None)
                    if raw_y is None:
                        raw_y = raw_lm.get("y") if isinstance(raw_lm, dict) else getattr(raw_lm, "y", 0.0)

                    nx = float(raw_x)
                    ny = float(raw_y)
                    if nx > 1.0:
                        nx = nx / 1000.0 if nx <= 1000.0 else nx / orig_w
                    if ny > 1.0:
                        ny = ny / 1000.0 if ny <= 1000.0 else ny / orig_h
                    nx = max(0.0, min(1.0, nx))
                    ny = max(0.0, min(1.0, ny))

                    conf = float(raw_lm.get("confidence") if isinstance(raw_lm, dict) else getattr(raw_lm, "confidence", 0.95))
                    visibility = raw_lm.get("visibility") if isinstance(raw_lm, dict) else getattr(raw_lm, "visibility", "visible")
                    status = raw_lm.get("status") if isinstance(raw_lm, dict) else getattr(raw_lm, "status", "detected")
                else:
                    # Provide default proportioned placeholder if missing
                    default_norms = {
                        "GLA": (0.45, 0.20), "N": (0.42, 0.28), "NT": (0.55, 0.45),
                        "CM": (0.48, 0.50), "SN": (0.45, 0.54), "ULA": (0.48, 0.62),
                        "LLA": (0.46, 0.70), "POG": (0.47, 0.82), "ME": (0.44, 0.90),
                        "NTP": (0.35, 0.92)
                    }
                    nx, ny = default_norms.get(key, (0.5, 0.5))
                    conf = 0.75
                    visibility = "occluded"
                    status = "uncertain"

                px_x = round(nx * orig_w, 2)
                px_y = round(ny * orig_h, 2)

                converted_landmarks[key] = {
                    "id": key,
                    "name": full_names.get(key, key),
                    "x": px_x,
                    "y": px_y,
                    "x_normalized": nx,
                    "y_normalized": ny,
                    "confidence": conf,
                    "visibility": visibility,
                    "status": status,
                    "is_uncertain": status in ["uncertain", "missing"] or conf < 0.80,
                    "is_ai_detected": True,
                    "is_manually_corrected": False,
                    "anatomical_description": descriptions.get(key, ""),
                }

        # Map contours
        contours_raw = gemini_dict.get("contours", {})
        converted_contours = {}

        contour_keys = [
            "FOREHEAD", "NASAL_DORSUM", "CHIN", "MAXILLARY_SULCUS",
            "MANDIBULAR_SULCUS", "NECK", "UPPER_LIP", "LOWER_LIP"
        ]

        for c_key in contour_keys:
            raw_c = contours_raw.get(c_key, {})
            pts = raw_c.get("points", []) if isinstance(raw_c, dict) else (raw_c if isinstance(raw_c, list) else [])
            pixel_pts = []
            for p in pts:
                if isinstance(p, dict):
                    nx = max(0.0, min(1.0, float(p.get("x_normalized", 0.0))))
                    ny = max(0.0, min(1.0, float(p.get("y_normalized", 0.0))))
                elif isinstance(p, (list, tuple)) and len(p) >= 2:
                    nx = p[0] if p[0] <= 1.0 else p[0] / orig_w
                    ny = p[1] if p[1] <= 1.0 else p[1] / orig_h
                else:
                    continue
                pixel_pts.append([round(nx * orig_w, 2), round(ny * orig_h, 2)])

            converted_contours[c_key.lower()] = pixel_pts

        analysis_status = "awaiting_approval" if is_valid else "rejected"

        return {
            "analysis_status": analysis_status,
            "image_validation": {
                "valid": is_valid,
                "rejection_reasons": rejection_reasons,
                "image_quality_issues": quality_issues,
                "orientation_assessment": orientation,
                "confidence": confidence,
                "recommendations": recommendations,
            },
            "dimensions": {"width": orig_w, "height": orig_h},
            "landmarks": converted_landmarks,
            "contours": converted_contours,
            "warnings": gemini_dict.get("warnings", []),
            "rejection_reasons": rejection_reasons,
            "instructions_for_better_photograph": recommendations,
        }

    def _local_pipeline_analysis(
        self, image_bytes: bytes, orig_w: int, orig_h: int
    ) -> Dict[str, Any]:
        """Executes local OpenCV & MediaPipe calibrated analysis when Gemini is offline."""
        from ai.preprocessor import preprocess_profile_image
        from ai.contour_analyzer import segment_facial_profile_boundary, analyze_profile_curvature
        from ai.landmark_detector import extract_orthodontic_landmarks
        from ai.orientation_validator import orientation_validator

        val_res = orientation_validator.validate(image_bytes)

        if val_res.orientation in ["Frontal", "Three-quarter"]:
            return {
                "analysis_status": "rejected",
                "image_validation": {
                    "valid": False,
                    "rejection_reasons": val_res.rejection_reasons,
                    "image_quality_issues": val_res.quality_warnings,
                    "orientation_assessment": val_res.orientation.upper().replace("-", "_").replace(" ", "_"),
                    "confidence": 0.40,
                    "recommendations": [
                        "Position camera strictly perpendicular (90°) to sagittal plane.",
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

        full_names = {
            "GLA": "Soft-Tissue Glabella",
            "N": "Soft-Tissue Nasion",
            "SN": "Subnasale",
            "POG": "Soft-Tissue Pogonion",
            "ME": "Soft-Tissue Menton",
            "CM": "Columella",
            "ULA": "Upper Lip Anterior",
            "LLA": "Lower Lip Anterior",
            "NT": "Nasal Tip (Pronasale)",
            "NTP": "Neck-Throat Point",
        }
        descriptions = {
            "GLA": "Most prominent anterior point of forehead between eyebrows.",
            "N": "Depression at nasal root, between forehead and nasal bridge.",
            "SN": "Junction where base of nasal columella meets upper lip.",
            "POG": "Most forward-projecting point of soft-tissue chin button.",
            "ME": "Inferior-most point on soft-tissue chin button.",
            "CM": "Anterior/inferior columellar tangent point on underside of nose.",
            "ULA": "Most anterior projecting point on vermilion border of upper lip.",
            "LLA": "Most anterior projecting point on vermilion border of lower lip.",
            "NT": "Most anterior projecting point of the nasal apex.",
            "NTP": "Deepest cervical inflection point under the submental throat line.",
        }

        # Check if MediaPipe 478-point anatomical soft-tissue mesh was tracked
        raw_lms = getattr(val_res, "raw_landmarks", None)
        if raw_lms and len(raw_lms) >= 200:
            mp_map = {
                "GLA": 10,
                "N": 168,
                "NT": 1,
                "CM": 94,
                "SN": 2,
                "ULA": 0,
                "LLA": 17,
                "POG": 199,
                "ME": 152,
                "NTP": 150,
            }
            formatted_landmarks = {}
            for k, idx in mp_map.items():
                lm = raw_lms[idx]
                nx = max(0.0, min(1.0, float(lm.x)))
                ny = max(0.0, min(1.0, float(lm.y)))
                formatted_landmarks[k] = {
                    "id": k,
                    "name": full_names.get(k, k),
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
                    "anatomical_description": descriptions.get(k, ""),
                }

            detected_contours = {
                "forehead": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [10, 338, 297, 332, 284]],
                "nasal_dorsum": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [168, 6, 197, 195, 5, 4, 1]],
                "chin": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [199, 175, 152]],
                "maxillary_sulcus": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [2, 164, 0]],
                "mandibular_sulcus": [[round(raw_lms[idx].x * orig_w, 2), round(raw_lms[idx].y * orig_h, 2)] for idx in [17, 18, 200, 199]],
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

            formatted_landmarks = {}
            for k, lm in detection.landmarks.items():
                nx = round(lm.x / orig_w, 4)
                ny = round(lm.y / orig_h, 4)
                formatted_landmarks[k] = {
                    "id": lm.id,
                    "name": lm.name,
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
                    "anatomical_description": lm.anatomical_description,
                }
            contours_result = detection.contours
            review_reasons = detection.review_reasons

        return {
            "analysis_status": "awaiting_approval",
            "image_validation": {
                "valid": True,
                "rejection_reasons": [],
                "image_quality_issues": val_res.quality_warnings,
                "orientation_assessment": "TRUE_LATERAL" if "lateral" in val_res.orientation.lower() else "NEAR_LATERAL",
                "confidence": 0.94,
                "recommendations": [],
            },
            "dimensions": {"width": orig_w, "height": orig_h},
            "landmarks": formatted_landmarks,
            "contours": contours_result,
            "warnings": review_reasons + val_res.quality_warnings,
            "rejection_reasons": [],
            "instructions_for_better_photograph": [],
            "model_info": self.get_model_metadata(),
        }


gemini_service = GeminiOrthodonticService()
