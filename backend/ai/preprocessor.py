"""
Image Preprocessing and Orientation Normalization Module.
Handles EXIF orientation, quality verification, lateral profile orientation detection,
and coordinate transformation mapping between canonical inference space and original image coordinates.
"""

import io
from dataclasses import dataclass
from typing import Tuple, Callable, Optional, Dict, Any, List
import numpy as np
import cv2
from PIL import Image, ImageOps


@dataclass
class PreprocessingResult:
    orig_width: int
    orig_height: int
    canonical_width: int
    canonical_height: int
    scale: float
    is_facing_right: bool
    was_flipped: bool
    blur_score: float
    brightness_score: float
    quality_warnings: List[str]
    canonical_image: np.ndarray


def load_image_with_exif(image_bytes: bytes) -> np.ndarray:
    """
    Decodes image bytes and normalizes orientation based on EXIF metadata.
    Returns RGB numpy ndarray.
    """
    pil_img = Image.open(io.BytesIO(image_bytes))
    try:
        pil_img = ImageOps.exif_transpose(pil_img)
    except Exception:
        pass

    if pil_img.mode != "RGB":
        pil_img = pil_img.convert("RGB")

    return np.array(pil_img)


def detect_profile_orientation(image_rgb: np.ndarray) -> bool:
    """
    Detects whether the facial profile is facing right or left.
    Returns True if facing right, False if facing left.
    Uses edge distribution and silhouette center-of-mass analysis across sagittal halves.
    """
    gray = cv2.cvtColor(image_rgb, cv2.COLOR_RGB2GRAY)
    h, w = gray.shape

    # Focus on central vertical 60% of the face (avoiding crown and lower neck)
    roi = gray[int(h * 0.2) : int(h * 0.8), :]
    roi_h, roi_w = roi.shape
    mid = roi_w // 2

    # Smooth and compute horizontal gradients / Otsu foreground
    blurred = cv2.GaussianBlur(roi, (7, 7), 0)
    _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

    # Calculate horizontal center of mass of the facial foreground
    moments = cv2.moments(thresh)
    if moments["m00"] > 0:
        cx = moments["m10"] / moments["m00"]
    else:
        cx = mid

    # Canny edge density on left vs right halves
    edges = cv2.Canny(blurred, 50, 150)
    left_edges = np.sum(edges[:, :mid])
    right_edges = np.sum(edges[:, mid:])

    # Find the anterior profile contour boundary (furthest outward edge)
    # If facing right, the profile contour extends towards higher X.
    # If cx < mid and right side has distinctive facial silhouette edges, facing right.
    if right_edges > left_edges * 1.15:
        return True
    elif left_edges > right_edges * 1.15:
        return False

    return bool(cx <= mid)


def assess_image_quality(image_rgb: np.ndarray) -> Tuple[float, float, List[str]]:
    """
    Assesses blur (Laplacian variance) and luminance/contrast.
    Returns (blur_score, brightness_score, quality_warnings).
    """
    gray = cv2.cvtColor(image_rgb, cv2.COLOR_RGB2GRAY)
    h, w = gray.shape
    warnings = []

    if w < 400 or h < 300:
        warnings.append(f"Low resolution photograph ({w}x{h}px). Recommended minimum: 800x600px.")

    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    mean_lum = float(np.mean(gray))
    std_lum = float(np.std(gray))

    if laplacian_var < 100.0:
        warnings.append(f"Possible motion or defocus blur detected (blur index: {laplacian_var:.1f}).")

    if mean_lum < 50.0:
        warnings.append("Underexposed photograph; facial contour details may be obscured by shadows.")
    elif mean_lum > 210.0:
        warnings.append("Overexposed photograph; facial soft-tissue boundary may be washed out.")

    if std_lum < 25.0:
        warnings.append("Low contrast image; soft-tissue edge segmentation may have reduced precision.")

    return round(laplacian_var, 1), round(mean_lum, 1), warnings


def preprocess_profile_image(
    image_bytes: bytes, target_max_dim: int = 1024
) -> Tuple[PreprocessingResult, Callable[[float, float], Tuple[float, float]]]:
    """
    Full preprocessing pipeline:
    1. EXIF orientation correction
    2. Quality inspection
    3. Profile orientation detection (ensures canonical right-facing orientation)
    4. Proportional scaling to inference space without distortion
    5. Returns result and canonical_to_original coordinate mapping function.
    """
    orig_img = load_image_with_exif(image_bytes)
    h, w, _ = orig_img.shape

    blur_score, brightness_score, warnings = assess_image_quality(orig_img)

    facing_right = bool(detect_profile_orientation(orig_img))
    was_flipped = not facing_right

    if was_flipped:
        canonical_img = cv2.flip(orig_img, 1)
    else:
        canonical_img = orig_img.copy()

    # Scaling to target inference dimension
    max_dim = max(h, w)
    if max_dim > target_max_dim:
        scale = target_max_dim / float(max_dim)
        new_w = int(round(w * scale))
        new_h = int(round(h * scale))
        canonical_resized = cv2.resize(canonical_img, (new_w, new_h), interpolation=cv2.INTER_AREA)
    else:
        scale = 1.0
        canonical_resized = canonical_img

    can_h, can_w, _ = canonical_resized.shape

    def canonical_to_original(cx: float, cy: float) -> Tuple[float, float]:
        """
        Maps coordinates from canonical inference image back to original image pixel coordinates.
        """
        rx = cx / scale
        ry = cy / scale
        if was_flipped:
            rx = float(w) - rx
        return (float(round(rx, 2)), float(round(ry, 2)))

    result = PreprocessingResult(
        orig_width=w,
        orig_height=h,
        canonical_width=can_w,
        canonical_height=can_h,
        scale=scale,
        is_facing_right=facing_right,
        was_flipped=was_flipped,
        blur_score=blur_score,
        brightness_score=brightness_score,
        quality_warnings=warnings,
        canonical_image=canonical_resized,
    )

    return result, canonical_to_original

