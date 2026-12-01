"""
Facial Profile Boundary Contour Segmentation and Differential Geometry Module.
Extracts the continuous anterior soft-tissue profile silhouette and evaluates
curvature extrema, local tangents, and ordered contour segments.
"""

from dataclasses import dataclass
from typing import List, Tuple, Optional
import numpy as np
import cv2
from scipy.signal import savgol_filter


@dataclass
class ProfileContour:
    points: np.ndarray  # (N, 2) array of (x, y) coordinates
    x_coords: np.ndarray
    y_coords: np.ndarray
    curvature: np.ndarray
    tangents: np.ndarray


def segment_facial_profile_boundary(canonical_rgb: np.ndarray) -> np.ndarray:
    """
    Segments the anterior soft-tissue boundary of the facial profile.
    Assumes image is canonical right-facing.
    Returns (N, 2) ordered contour coordinates from forehead down to neck.
    """
    h, w, _ = canonical_rgb.shape
    gray = cv2.cvtColor(canonical_rgb, cv2.COLOR_RGB2GRAY)

    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)
    denoised = cv2.bilateralFilter(enhanced, 9, 75, 75)

    # Use adaptive threshold and Canny edges to locate facial boundary
    thresh = cv2.adaptiveThreshold(
        denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 21, 3
    )

    # Morphological closing to seal small boundary gaps
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)

    # Scan horizontally across vertical rows in the facial region (y: 10% to 90%)
    # For a right-facing profile, the profile silhouette is the rightmost foreground edge
    y_start = int(h * 0.10)
    y_end = int(h * 0.90)
    step = 2

    sampled_points = []
    edges = cv2.Canny(denoised, 30, 100)

    for y in range(y_start, y_end, step):
        row_edges = np.where(edges[y, :] > 0)[0]
        if len(row_edges) > 0:
            # Rightmost edge point
            x = float(row_edges[-1])
            sampled_points.append([x, float(y)])
        else:
            row_closed = np.where(closed[y, :] > 0)[0]
            if len(row_closed) > 0:
                x = float(row_closed[-1])
                sampled_points.append([x, float(y)])

    if len(sampled_points) < 20:
        # Fallback to general contour extraction
        contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        if contours:
            largest = max(contours, key=cv2.contourArea)
            pts = largest.reshape(-1, 2)
            pts = pts[np.argsort(pts[:, 1])]  # sort by y
            return pts.astype(np.float64)
        else:
            # Synthetic line fallback
            ys = np.linspace(y_start, y_end, 50)
            xs = np.full_like(ys, w * 0.6)
            return np.column_stack([xs, ys]).astype(np.float64)

    pts = np.array(sampled_points, dtype=np.float64)

    # Remove outliers using median filtering along x
    x_smooth = pts[:, 0].copy()
    for i in range(1, len(x_smooth) - 1):
        window = pts[max(0, i - 3) : min(len(pts), i + 4), 0]
        x_smooth[i] = np.median(window)

    pts[:, 0] = x_smooth
    return pts


def analyze_profile_curvature(contour_points: np.ndarray) -> ProfileContour:
    """
    Computes smoothed coordinates, differential curvature, and unit tangent vectors.
    """
    x = contour_points[:, 0]
    y = contour_points[:, 1]
    n = len(y)

    win_len = min(21, n - 1 if (n - 1) % 2 != 0 else n - 2)
    win_len = max(5, win_len)

    try:
        x_smooth = savgol_filter(x, win_len, 3)
        y_smooth = savgol_filter(y, win_len, 3)
        dx = savgol_filter(x, win_len, 3, deriv=1)
        dy = savgol_filter(y, win_len, 3, deriv=1)
        ddx = savgol_filter(x, win_len, 3, deriv=2)
        ddy = savgol_filter(y, win_len, 3, deriv=2)
    except Exception:
        x_smooth = x
        y_smooth = y
        dx = np.gradient(x)
        dy = np.gradient(y)
        ddx = np.gradient(dx)
        ddy = np.gradient(dy)

    # Curvature formula for parametric 2D curve: k = (dx*ddy - dy*ddx) / (dx^2 + dy^2)^(1.5)
    denom = (dx**2 + dy**2) ** 1.5
    denom = np.where(denom == 0, 1e-6, denom)
    curvature = (dx * ddy - dy * ddx) / denom

    tangent_norm = np.sqrt(dx**2 + dy**2)
    tangent_norm = np.where(tangent_norm == 0, 1e-6, tangent_norm)
    tangents = np.column_stack([dx / tangent_norm, dy / tangent_norm])

    smoothed_pts = np.column_stack([x_smooth, y_smooth])

    return ProfileContour(
        points=smoothed_pts,
        x_coords=x_smooth,
        y_coords=y_smooth,
        curvature=curvature,
        tangents=tangents,
    )


def extract_contour_segment(
    contour: ProfileContour, y_min: float, y_max: float, sample_count: int = 15
) -> List[Tuple[float, float]]:
    """
    Extracts an ordered segment of contour points between y_min and y_max,
    resampled to sample_count points.
    """
    mask = (contour.y_coords >= y_min) & (contour.y_coords <= y_max)
    pts = contour.points[mask]

    if len(pts) == 0:
        return []

    if len(pts) <= sample_count:
        return [(float(round(p[0], 2)), float(round(p[1], 2))) for p in pts]

    # Uniform resampling along contour indices
    indices = np.linspace(0, len(pts) - 1, sample_count, dtype=int)
    sampled = pts[indices]
    return [(float(round(p[0], 2)), float(round(p[1], 2))) for p in sampled]

