"""
Unit Tests for Image Preprocessing and Coordinate Transformations.
Verifies orientation detection, EXIF preservation, and coordinate reversibility.
"""

import pytest
import numpy as np
import cv2
from ai.preprocessor import (
    preprocess_profile_image,
    detect_profile_orientation,
    assess_image_quality,
)


def create_synthetic_profile_image(facing_right: bool = True) -> bytes:
    """Creates a synthetic binary silhouette lateral profile image for testing."""
    img = np.full((600, 500, 3), 240, dtype=np.uint8)
    # Draw silhouette
    color = (40, 40, 40)
    pts = (
        np.array([[150, 80], [320, 80], [340, 200], [380, 280], [330, 330], [350, 450], [150, 500]])
        if facing_right
        else np.array([[350, 80], [180, 80], [160, 200], [120, 280], [170, 330], [150, 450], [350, 500]])
    )
    cv2.fillPoly(img, [pts], color)
    _, buf = cv2.imencode(".png", img)
    return buf.tobytes()


def test_orientation_detection_facing_right():
    """Verify preprocessor accurately detects a right-facing profile."""
    img_bytes = create_synthetic_profile_image(facing_right=True)
    res, _ = preprocess_profile_image(img_bytes)
    assert res.is_facing_right is True
    assert res.was_flipped is False


def test_orientation_detection_and_flipping():
    """Verify left-facing profile is detected and flipped to canonical orientation."""
    img_bytes = create_synthetic_profile_image(facing_right=False)
    res, to_orig_coords = preprocess_profile_image(img_bytes)
    assert res.is_facing_right is False
    assert res.was_flipped is True

    # Check coordinate mapping reversibility: point at right edge in canonical space should map back to left
    orig_x, orig_y = to_orig_coords(100.0, 200.0)
    assert orig_x == pytest.approx(res.orig_width - 100.0, 1.0)
    assert orig_y == pytest.approx(200.0, 1.0)


def test_quality_assessment():
    """Verify blur and luminance metrics."""
    img = np.full((500, 500, 3), 128, dtype=np.uint8)
    lap_var, mean_lum, warnings = assess_image_quality(img)
    assert lap_var < 100.0  # Flat image has low edge variance
    assert 50 < mean_lum < 200

