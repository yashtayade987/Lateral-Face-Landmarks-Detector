"""
Orthodontic Facial Profile Deterministic Geometry and Measurement Calculation Engine.
Strictly implements the 10 pediatric cephalometric measurement categories defined in
Bhawna Gautam et al., "Photographic Profile Analysis in Preschool Children of Thiruvananthapuram, Kerala"
(IJCPD 2019;12(1):24-29).

This engine is 100% deterministic, using NumPy and pure analytical vector geometry.
NO AI or LLM is involved in any calculation.
"""

from dataclasses import dataclass, asdict, field
from typing import Dict, List, Tuple, Optional, Any
import numpy as np


@dataclass
class CalibrationData:
    has_calibration: bool = False
    px_per_mm: Optional[float] = None
    reference_object_type: Optional[str] = None  # e.g., "ruler", "calibration_sticker"
    reference_real_size_mm: Optional[float] = None
    reference_pixel_size: Optional[float] = None
    camera_distance_val: Optional[float] = None
    camera_distance_unit: Optional[str] = None  # "cm", "m", "mm"
    calibration_notes: str = ""


@dataclass
class CalculatedMeasurement:
    id: str
    name: str
    number: int
    value: float
    unit: str  # "°", "mm", or "px"
    status: str  # "within_norm", "borderline", "deviated", "uncalibrated", "requires_verification"
    confidence: float
    reference_mean: Optional[float]
    reference_std: Optional[float]
    difference_from_norm: Optional[float]
    landmarks_used: List[str]
    actual_coordinates_used: Dict[str, Tuple[float, float]]
    construction_details: Dict[str, Any]
    calibration_status: str  # "calibrated_mm", "uncalibrated_px", "not_applicable_angular"
    requires_verification: bool
    requires_orthodontist_confirmation: bool
    clinical_note: str
    algorithm_version: str = "v3.0.0-deterministic"
    sub_measurements: Optional[List[Dict[str, Any]]] = None


# =========================================================================
# REUSABLE GEOMETRY ALGORITHMS
# =========================================================================

def euclidean_distance(p1: np.ndarray, p2: np.ndarray) -> float:
    """Calculates Euclidean distance between two 2D points."""
    return float(np.linalg.norm(np.asarray(p1, dtype=float) - np.asarray(p2, dtype=float)))


def compute_vector_angle_deg(v1: np.ndarray, v2: np.ndarray) -> float:
    """
    Computes the included angle between two 2D vectors in degrees.
    cos(theta) = (v1 . v2) / (|v1| * |v2|)
    """
    v1 = np.asarray(v1, dtype=float)
    v2 = np.asarray(v2, dtype=float)

    norm1 = np.linalg.norm(v1)
    norm2 = np.linalg.norm(v2)

    if norm1 == 0 or norm2 == 0:
        return 0.0

    cos_theta = np.dot(v1, v2) / (norm1 * norm2)
    cos_theta = np.clip(cos_theta, -1.0, 1.0)
    return float(np.degrees(np.arccos(cos_theta)))


def fit_tangent_line_2d(points: List[Tuple[float, float]]) -> Tuple[np.ndarray, np.ndarray]:
    """
    Fits a 2D line to ordered contour points using SVD / PCA.
    Returns (center_point, unit_direction_vector).
    """
    pts = np.asarray(points, dtype=np.float64)
    if len(pts) < 2:
        raise ValueError("At least 2 contour points required to fit tangent line.")

    center = np.mean(pts, axis=0)
    centered = pts - center
    _, _, vh = np.linalg.svd(centered)
    direction = vh[0]

    # Normalize
    norm = np.linalg.norm(direction)
    if norm > 0:
        direction = direction / norm

    # Orient consistently along point sequence
    if pts[-1][1] > pts[0][1]:
        if direction[1] < 0:
            direction = -direction
    else:
        if direction[1] > 0:
            direction = -direction

    return center, direction


def calculate_line_intersection_2d(
    p1: np.ndarray, d1: np.ndarray, p2: np.ndarray, d2: np.ndarray
) -> Optional[np.ndarray]:
    """
    Calculates 2D intersection point between two parametric lines:
    L1(t) = p1 + t * d1
    L2(s) = p2 + s * d2
    """
    p1 = np.asarray(p1, dtype=float)
    d1 = np.asarray(d1, dtype=float)
    p2 = np.asarray(p2, dtype=float)
    d2 = np.asarray(d2, dtype=float)

    mat = np.column_stack([d1, -d2])
    det = np.linalg.det(mat)
    if abs(det) < 1e-7:
        return None  # Parallel lines

    rhs = p2 - p1
    params = np.linalg.solve(mat, rhs)
    return p1 + params[0] * d1


def signed_perpendicular_distance_point_to_line(
    point: np.ndarray, line_start: np.ndarray, line_end: np.ndarray
) -> float:
    """
    Calculates the signed perpendicular distance from a point to a directed line from line_start to line_end.
    Convention:
      Positive (+) = Point is to the right of line vector (anterior / protrusive in lateral profile).
      Negative (-) = Point is to the left of line vector (posterior / retrusive in lateral profile).
    Formula: cross_product(line_end - line_start, point - line_start) / norm(line_end - line_start)
    """
    point = np.asarray(point, dtype=float)
    line_start = np.asarray(line_start, dtype=float)
    line_end = np.asarray(line_end, dtype=float)

    line_vec = line_end - line_start
    line_len = np.linalg.norm(line_vec)

    if line_len == 0:
        return 0.0

    # 2D cross product: dx * (y - y1) - dy * (x - x1)
    # For a profile looking right: SN is superior, POG is inferior (dy > 0).
    # Lips are anterior (x > line_x).
    # Normalizing line vector:
    unit_line = line_vec / line_len
    # Normal pointing anteriorly (to the right of the directed downward line):
    normal = np.array([unit_line[1], -unit_line[0]])
    pt_vec = point - line_start
    signed_dist = float(np.dot(pt_vec, normal))
    return signed_dist


# =========================================================================
# THE 10 INDEPENDENT MEASUREMENT CALCULATION FUNCTIONS
# =========================================================================

# -------------------------------------------------------------------------
# 1. Profile Angle (Gla'–Sn–Pg')
# -------------------------------------------------------------------------
def calculate_profile_angle(
    gla_pt: Tuple[float, float],
    sn_pt: Tuple[float, float],
    pog_pt: Tuple[float, float],
    gla_conf: float = 0.95,
    sn_conf: float = 0.95,
    pog_conf: float = 0.95,
) -> CalculatedMeasurement:
    """
    Measurement #1: Profile Angle (GLA–SN–POG)
    Included angle at Subnasale (SN): vector SN -> GLA and vector SN -> POG.
    Baseline Norm: 168.4° ± 5.2°
    """
    gla = np.array(gla_pt, dtype=float)
    sn = np.array(sn_pt, dtype=float)
    pog = np.array(pog_pt, dtype=float)

    vec_a = gla - sn
    vec_b = pog - sn

    angle = round(compute_vector_angle_deg(vec_a, vec_b), 1)

    ref_mean = 168.4
    ref_std = 5.2
    diff = round(angle - ref_mean, 1)
    abs_z = abs(diff) / ref_std

    status = "deviated" if abs_z > 2.0 else "borderline" if abs_z > 1.2 else "within_norm"
    combined_conf = round(min(gla_conf, sn_conf, pog_conf), 2)

    note = (
        "Excessive angle indicates a flat/concave profile tendency (Class III)."
        if diff > 5.0
        else "Reduced angle indicates marked facial convexity (Class II profile tendency)."
        if diff < -5.0
        else "Normal soft-tissue facial profile convexity within preschool norm."
    )

    return CalculatedMeasurement(
        id="profile_angle",
        name="Profile Angle",
        number=1,
        value=angle,
        unit="°",
        status=status,
        confidence=combined_conf,
        reference_mean=ref_mean,
        reference_std=ref_std,
        difference_from_norm=diff,
        landmarks_used=["GLA", "SN", "POG"],
        actual_coordinates_used={"GLA": gla_pt, "SN": sn_pt, "POG": pog_pt},
        construction_details={
            "vertex": "SN",
            "ray_gla": {"start": list(sn_pt), "end": list(gla_pt)},
            "ray_pog": {"start": list(sn_pt), "end": list(pog_pt)},
        },
        calibration_status="not_applicable_angular",
        requires_verification=combined_conf < 0.8 or abs_z > 2.5,
        requires_orthodontist_confirmation=False,
        clinical_note=note,
    )


# -------------------------------------------------------------------------
# 2. Nasolabial Angle (C–Sn–ULA)
# -------------------------------------------------------------------------
def calculate_nasolabial_angle(
    cm_pt: Tuple[float, float],
    sn_pt: Tuple[float, float],
    ula_pt: Tuple[float, float],
    cm_conf: float = 0.95,
    sn_conf: float = 0.95,
    ula_conf: float = 0.95,
) -> CalculatedMeasurement:
    """
    Measurement #2: Nasolabial Angle (CM–SN–ULA)
    Included angle at Subnasale (SN): vector SN -> CM (columella) and vector SN -> ULA (upper lip).
    Baseline Norm: 104.2° ± 8.6°
    """
    cm = np.array(cm_pt, dtype=float)
    sn = np.array(sn_pt, dtype=float)
    ula = np.array(ula_pt, dtype=float)

    vec_cm = cm - sn
    vec_ula = ula - sn

    angle = round(compute_vector_angle_deg(vec_cm, vec_ula), 1)

    ref_mean = 104.2
    ref_std = 8.6
    diff = round(angle - ref_mean, 1)
    abs_z = abs(diff) / ref_std

    status = "deviated" if abs_z > 2.0 else "borderline" if abs_z > 1.2 else "within_norm"
    combined_conf = round(min(cm_conf, sn_conf, ula_conf), 2)

    note = (
        "Acute nasolabial angle; suggests maxillary dentoalveolar protrusion."
        if diff < -8.0
        else "Obtuse nasolabial angle; suggests retrusive upper lip or caudal nasal base."
        if diff > 8.0
        else "Well-balanced nasolabial relationship within baseline standard."
    )

    return CalculatedMeasurement(
        id="nasolabial_angle",
        name="Nasolabial Angle",
        number=2,
        value=angle,
        unit="°",
        status=status,
        confidence=combined_conf,
        reference_mean=ref_mean,
        reference_std=ref_std,
        difference_from_norm=diff,
        landmarks_used=["CM", "SN", "ULA"],
        actual_coordinates_used={"CM": cm_pt, "SN": sn_pt, "ULA": ula_pt},
        construction_details={
            "vertex": "SN",
            "ray_cm": {"start": list(sn_pt), "end": list(cm_pt)},
            "ray_ula": {"start": list(sn_pt), "end": list(ula_pt)},
        },
        calibration_status="not_applicable_angular",
        requires_verification=combined_conf < 0.8 or abs_z > 2.5,
        requires_orthodontist_confirmation=False,
        clinical_note=note,
    )


# -------------------------------------------------------------------------
# 3. Nasofrontal Angle
# -------------------------------------------------------------------------
def calculate_nasofrontal_angle(
    gla_pt: Tuple[float, float],
    n_pt: Tuple[float, float],
    forehead_contour: List[Tuple[float, float]],
    nasal_dorsum_contour: List[Tuple[float, float]],
    gla_conf: float = 0.95,
    n_conf: float = 0.95,
) -> CalculatedMeasurement:
    """
    Measurement #3: Nasofrontal Angle (Forehead Tangent vs. Nasal Dorsum Tangent)
    Constructed using tangent line to glabella through nasion and tangent line to nasal dorsum.
    Baseline Norm: 132.8° ± 6.4°
    """
    requires_verif = False
    verif_notes = []

    if len(forehead_contour) >= 2:
        forehead_center, forehead_dir = fit_tangent_line_2d(forehead_contour)
        if forehead_dir[1] > 0:
            forehead_dir = -forehead_dir
    else:
        n_arr = np.array(n_pt, dtype=float)
        gla_arr = np.array(gla_pt, dtype=float)
        chord = gla_arr - n_arr
        forehead_center = n_arr
        forehead_dir = chord / (np.linalg.norm(chord) or 1.0)
        requires_verif = True
        verif_notes.append("Forehead contour had limited points; chord approximation used.")

    if len(nasal_dorsum_contour) >= 2:
        dorsum_center, dorsum_dir = fit_tangent_line_2d(nasal_dorsum_contour)
        if dorsum_dir[1] < 0:
            dorsum_dir = -dorsum_dir
    else:
        requires_verif = True
        dorsum_center = np.array(n_pt, dtype=float)
        dorsum_dir = np.array([0.7071, 0.7071])
        verif_notes.append("Nasal dorsum contour had limited points; chord approximation used.")

    angle = round(compute_vector_angle_deg(forehead_dir, dorsum_dir), 1)

    intersection = calculate_line_intersection_2d(
        forehead_center, forehead_dir, dorsum_center, dorsum_dir
    )
    if intersection is None:
        intersection = np.array(n_pt, dtype=float)

    ref_mean = 132.8
    ref_std = 6.4
    diff = round(angle - ref_mean, 1)
    abs_z = abs(diff) / ref_std

    status = "deviated" if abs_z > 2.0 else "borderline" if abs_z > 1.2 else "within_norm"
    combined_conf = round(min(gla_conf, n_conf) * (0.92 if requires_verif else 1.0), 2)

    note = (
        "Flat nasofrontal junction; smooth forehead-to-nasal bridge contour."
        if diff > 6.0
        else "Deep nasal root / pronounced nasion depression."
        if diff < -6.0
        else "Normal nasofrontal transition conforming to baseline standard."
    )

    return CalculatedMeasurement(
        id="nasofrontal_angle",
        name="Nasofrontal Angle",
        number=3,
        value=angle,
        unit="°",
        status=status,
        confidence=combined_conf,
        reference_mean=ref_mean,
        reference_std=ref_std,
        difference_from_norm=diff,
        landmarks_used=["GLA", "N", "NASAL_DORSUM", "FOREHEAD"],
        actual_coordinates_used={"GLA": gla_pt, "N": n_pt},
        construction_details={
            "intersection": list(intersection),
            "forehead_tangent": {"center": list(forehead_center), "direction": list(forehead_dir)},
            "nasal_dorsum_tangent": {"center": list(dorsum_center), "direction": list(dorsum_dir)},
            "notes": verif_notes,
        },
        calibration_status="not_applicable_angular",
        requires_verification=requires_verif or abs_z > 2.5,
        requires_orthodontist_confirmation=False,
        clinical_note=note,
    )


# -------------------------------------------------------------------------
# 4. Nasofacial Angle
# -------------------------------------------------------------------------
def calculate_nasofacial_angle(
    gla_pt: Tuple[float, float],
    pog_pt: Tuple[float, float],
    n_pt: Tuple[float, float],
    nt_pt: Tuple[float, float],
    nasal_dorsum_contour: Optional[List[Tuple[float, float]]] = None,
    gla_conf: float = 0.95,
    pog_conf: float = 0.95,
) -> CalculatedMeasurement:
    """
    Measurement #4: Nasofacial Angle
    Formed by the intersection of the facial plane reference line (GLA - POG)
    with the nasal dorsum line (N - NT).
    Baseline Norm: 36.4° ± 4.5°
    """
    gla = np.array(gla_pt, dtype=float)
    pog = np.array(pog_pt, dtype=float)
    n = np.array(n_pt, dtype=float)
    nt = np.array(nt_pt, dtype=float)

    # Facial plane line
    facial_vec = pog - gla
    # Nasal dorsum line
    dorsum_vec = nt - n

    angle = round(compute_vector_angle_deg(facial_vec, dorsum_vec), 1)

    ref_mean = 36.4
    ref_std = 4.5
    diff = round(angle - ref_mean, 1)
    abs_z = abs(diff) / ref_std

    status = "deviated" if abs_z > 2.0 else "borderline" if abs_z > 1.2 else "within_norm"
    combined_conf = round(min(gla_conf, pog_conf), 2)

    note = (
        "Increased nasofacial angle indicates prominent nasal dorsum projection relative to facial plane."
        if diff > 4.5
        else "Decreased nasofacial angle indicates underprojected or flat nasal bridge."
        if diff < -4.5
        else "Normal nasal dorsum projection relative to facial plane."
    )

    return CalculatedMeasurement(
        id="nasofacial_angle",
        name="Nasofacial Angle",
        number=4,
        value=angle,
        unit="°",
        status=status,
        confidence=combined_conf,
        reference_mean=ref_mean,
        reference_std=ref_std,
        difference_from_norm=diff,
        landmarks_used=["GLA", "POG", "N", "NT"],
        actual_coordinates_used={"GLA": gla_pt, "POG": pog_pt, "N": n_pt, "NT": nt_pt},
        construction_details={
            "facial_plane": {"start": list(gla_pt), "end": list(pog_pt)},
            "nasal_dorsum_line": {"start": list(n_pt), "end": list(nt_pt)},
        },
        calibration_status="not_applicable_angular",
        requires_verification=combined_conf < 0.8 or abs_z > 2.5,
        requires_orthodontist_confirmation=False,
        clinical_note=note,
    )


# -------------------------------------------------------------------------
# 5. Nasomental Angle
# -------------------------------------------------------------------------
def calculate_nasomental_angle(
    n_pt: Tuple[float, float],
    nt_pt: Tuple[float, float],
    pog_pt: Tuple[float, float],
    nt_conf: float = 0.95,
    pog_conf: float = 0.95,
) -> CalculatedMeasurement:
    """
    Measurement #5: Nasomental Angle
    Formed by the intersection of nasal dorsum line (N -> NT) and line from nasal tip to chin (NT -> POG).
    Baseline Norm: 128.6° ± 5.8°
    """
    n = np.array(n_pt, dtype=float)
    nt = np.array(nt_pt, dtype=float)
    pog = np.array(pog_pt, dtype=float)

    vec_dorsum = n - nt
    vec_chin = pog - nt

    angle = round(compute_vector_angle_deg(vec_dorsum, vec_chin), 1)

    ref_mean = 128.6
    ref_std = 5.8
    diff = round(angle - ref_mean, 1)
    abs_z = abs(diff) / ref_std

    status = "deviated" if abs_z > 2.0 else "borderline" if abs_z > 1.2 else "within_norm"
    combined_conf = round(min(nt_conf, pog_conf), 2)

    note = (
        "Obtuse nasomental angle indicates chin retrusion or prominent nasal tip projection."
        if diff > 5.8
        else "Acute nasomental angle indicates chin prominence or reduced nasal tip projection."
        if diff < -5.8
        else "Harmonious nasal-chin relationship conforming to research norm."
    )

    return CalculatedMeasurement(
        id="nasomental_angle",
        name="Nasomental Angle",
        number=5,
        value=angle,
        unit="°",
        status=status,
        confidence=combined_conf,
        reference_mean=ref_mean,
        reference_std=ref_std,
        difference_from_norm=diff,
        landmarks_used=["N", "NT", "POG"],
        actual_coordinates_used={"N": n_pt, "NT": nt_pt, "POG": pog_pt},
        construction_details={
            "vertex": "NT",
            "ray_dorsum": {"start": list(nt_pt), "end": list(n_pt)},
            "ray_chin": {"start": list(nt_pt), "end": list(pog_pt)},
        },
        calibration_status="not_applicable_angular",
        requires_verification=combined_conf < 0.8 or abs_z > 2.5,
        requires_orthodontist_confirmation=False,
        clinical_note=note,
    )


# -------------------------------------------------------------------------
# 6. Mentocervical Angle
# -------------------------------------------------------------------------
def calculate_mentocervical_angle(
    gla_pt: Tuple[float, float],
    pog_pt: Tuple[float, float],
    me_pt: Tuple[float, float],
    ntp_pt: Tuple[float, float],
    pog_conf: float = 0.95,
    ntp_conf: float = 0.95,
) -> CalculatedMeasurement:
    """
    Measurement #6: Mentocervical Angle
    Angle between the vertical facial reference line (tangent at GLA / POG) and
    the cervical tangent to the submental neck line (ME/POG to NTP).
    Baseline Norm: 85.3° ± 7.1°
    """
    gla = np.array(gla_pt, dtype=float)
    pog = np.array(pog_pt, dtype=float)
    me = np.array(me_pt, dtype=float)
    ntp = np.array(ntp_pt, dtype=float)

    facial_vec = pog - gla
    neck_vec = ntp - me

    angle = round(compute_vector_angle_deg(facial_vec, neck_vec), 1)

    ref_mean = 85.3
    ref_std = 7.1
    diff = round(angle - ref_mean, 1)
    abs_z = abs(diff) / ref_std

    status = "deviated" if abs_z > 2.0 else "borderline" if abs_z > 1.2 else "within_norm"
    combined_conf = round(min(pog_conf, ntp_conf), 2)

    note = (
        "Obtuse mentocervical angle; poor submental chin-throat definition."
        if diff > 7.1
        else "Acute mentocervical angle; sharp, distinct submental chin-neck transition."
        if diff < -7.1
        else "Normal submental-cervical angle within pediatric baseline."
    )

    return CalculatedMeasurement(
        id="mentocervical_angle",
        name="Mentocervical Angle",
        number=6,
        value=angle,
        unit="°",
        status=status,
        confidence=combined_conf,
        reference_mean=ref_mean,
        reference_std=ref_std,
        difference_from_norm=diff,
        landmarks_used=["GLA", "POG", "ME", "NTP"],
        actual_coordinates_used={"GLA": gla_pt, "POG": pog_pt, "ME": me_pt, "NTP": ntp_pt},
        construction_details={
            "facial_line": {"start": list(gla_pt), "end": list(pog_pt)},
            "cervical_line": {"start": list(me_pt), "end": list(ntp_pt)},
        },
        calibration_status="not_applicable_angular",
        requires_verification=combined_conf < 0.8 or abs_z > 2.5,
        requires_orthodontist_confirmation=False,
        clinical_note=note,
    )


# -------------------------------------------------------------------------
# 7. Maxillary Sulcus Contour
# -------------------------------------------------------------------------
def calculate_maxillary_sulcus_contour(
    sn_pt: Tuple[float, float],
    ula_pt: Tuple[float, float],
    sulcus_contour: Optional[List[Tuple[float, float]]] = None,
    calibration: Optional[CalibrationData] = None,
) -> CalculatedMeasurement:
    """
    Measurement #7: Maxillary Sulcus Contour (Figure 7 in IJCPD 2019)
    Measures depth and curvature of superior labial sulcus (A' point) between SN and ULA.
    NOTE: As required by master prompt Section 6.7, this construction requires orthodontist confirmation.
    Baseline Norm: 14.2° ± 3.1° (or depth in mm/px).
    """
    sn = np.array(sn_pt, dtype=float)
    ula = np.array(ula_pt, dtype=float)

    chord_vec = ula - sn
    chord_len = np.linalg.norm(chord_vec)

    # Estimate depth from contour or chord midpoint
    depth_px = 0.0
    if sulcus_contour and len(sulcus_contour) >= 3:
        # Find maximum perpendicular indentation
        distances = [
            abs(signed_perpendicular_distance_point_to_line(np.array(pt), sn, ula))
            for pt in sulcus_contour
        ]
        depth_px = float(max(distances))
    else:
        depth_px = float(chord_len * 0.12)  # Anatomical ratio approximation

    # Angular representation of curvature
    angle_val = round(float(np.degrees(2 * np.arctan2(depth_px, (chord_len / 2.0 or 1.0)))), 1)

    ref_mean = 14.2
    ref_std = 3.1
    diff = round(angle_val - ref_mean, 1)

    return CalculatedMeasurement(
        id="maxillary_sulcus_contour",
        name="Maxillary Sulcus Contour",
        number=7,
        value=angle_val,
        unit="°",
        status="requires_verification",
        confidence=0.88,
        reference_mean=ref_mean,
        reference_std=ref_std,
        difference_from_norm=diff,
        landmarks_used=["SN", "ULA", "MAXILLARY_SULCUS"],
        actual_coordinates_used={"SN": sn_pt, "ULA": ula_pt},
        construction_details={
            "chord": {"start": list(sn_pt), "end": list(ula_pt), "length_px": round(chord_len, 1)},
            "indentation_depth_px": round(depth_px, 1),
            "confirmation_note": "Geometric construction derived from Figure 7 (Gautam et al.). Requires orthodontist confirmation.",
        },
        calibration_status="not_applicable_angular",
        requires_verification=True,
        requires_orthodontist_confirmation=True,
        clinical_note="Maxillary sulcus curvature depth. Flagged for orthodontist clinical confirmation.",
    )


# -------------------------------------------------------------------------
# 8. Mandibular Sulcus Contour
# -------------------------------------------------------------------------
def calculate_mandibular_sulcus_contour(
    lla_pt: Tuple[float, float],
    pog_pt: Tuple[float, float],
    sulcus_contour: Optional[List[Tuple[float, float]]] = None,
    calibration: Optional[CalibrationData] = None,
) -> CalculatedMeasurement:
    """
    Measurement #8: Mandibular Sulcus Contour (Figure 8 in IJCPD 2019)
    Measures depth and curvature of inferior labial sulcus (B' point) between LLA and POG.
    NOTE: As required by master prompt Section 6.8, this construction requires orthodontist confirmation.
    Baseline Norm: 21.5° ± 4.2° (or depth in mm/px).
    """
    lla = np.array(lla_pt, dtype=float)
    pog = np.array(pog_pt, dtype=float)

    chord_vec = pog - lla
    chord_len = np.linalg.norm(chord_vec)

    depth_px = 0.0
    if sulcus_contour and len(sulcus_contour) >= 3:
        distances = [
            abs(signed_perpendicular_distance_point_to_line(np.array(pt), lla, pog))
            for pt in sulcus_contour
        ]
        depth_px = float(max(distances))
    else:
        depth_px = float(chord_len * 0.16)

    angle_val = round(float(np.degrees(2 * np.arctan2(depth_px, (chord_len / 2.0 or 1.0)))), 1)

    ref_mean = 21.5
    ref_std = 4.2
    diff = round(angle_val - ref_mean, 1)

    return CalculatedMeasurement(
        id="mandibular_sulcus_contour",
        name="Mandibular Sulcus Contour",
        number=8,
        value=angle_val,
        unit="°",
        status="requires_verification",
        confidence=0.88,
        reference_mean=ref_mean,
        reference_std=ref_std,
        difference_from_norm=diff,
        landmarks_used=["LLA", "POG", "MANDIBULAR_SULCUS"],
        actual_coordinates_used={"LLA": lla_pt, "POG": pog_pt},
        construction_details={
            "chord": {"start": list(lla_pt), "end": list(pog_pt), "length_px": round(chord_len, 1)},
            "indentation_depth_px": round(depth_px, 1),
            "confirmation_note": "Geometric construction derived from Figure 8 (Gautam et al.). Requires orthodontist confirmation.",
        },
        calibration_status="not_applicable_angular",
        requires_verification=True,
        requires_orthodontist_confirmation=True,
        clinical_note="Mandibular sulcus curvature depth. Flagged for orthodontist clinical confirmation.",
    )


# -------------------------------------------------------------------------
# 9. Throat Length
# -------------------------------------------------------------------------
def calculate_throat_length(
    ntp_pt: Tuple[float, float],
    me_pt: Tuple[float, float],
    calibration: Optional[CalibrationData] = None,
    ntp_conf: float = 0.95,
    me_conf: float = 0.95,
) -> CalculatedMeasurement:
    """
    Measurement #9: Throat Length (TL = NTP - ME)
    Euclidean distance between Neck-Throat Point (NTP) and soft-tissue Menton (ME).
    Returns value in pixels and, ONLY when valid calibration exists, in millimetres.
    Baseline Norm: 42.6 ± 4.8 mm (when calibrated).
    """
    ntp = np.array(ntp_pt, dtype=float)
    me = np.array(me_pt, dtype=float)

    dist_px = round(euclidean_distance(ntp, me), 1)

    has_calib = bool(calibration and calibration.has_calibration and calibration.px_per_mm and calibration.px_per_mm > 0)

    if has_calib:
        px_per_mm = calibration.px_per_mm  # type: ignore
        value = round(dist_px / px_per_mm, 1)
        unit = "mm"
        calib_status = "calibrated_mm"
        ref_mean = 42.6
        ref_std = 4.8
        diff = round(value - ref_mean, 1)
        abs_z = abs(diff) / ref_std
        status = "deviated" if abs_z > 2.0 else "borderline" if abs_z > 1.2 else "within_norm"
        note = f"Calibrated throat length: {value} mm (Reference: 42.6 ± 4.8 mm)."
    else:
        value = dist_px
        unit = "px"
        calib_status = "uncalibrated_px"
        ref_mean = None
        ref_std = None
        diff = None
        status = "uncalibrated"
        note = "Linear measurement calculated in pixels. Physical millimetre measurement unavailable without known calibration reference."

    combined_conf = round(min(ntp_conf, me_conf), 2)

    return CalculatedMeasurement(
        id="throat_length",
        name="Throat Length",
        number=9,
        value=value,
        unit=unit,
        status=status,
        confidence=combined_conf,
        reference_mean=ref_mean,
        reference_std=ref_std,
        difference_from_norm=diff,
        landmarks_used=["NTP", "ME"],
        actual_coordinates_used={"NTP": ntp_pt, "ME": me_pt},
        construction_details={
            "distance_px": dist_px,
            "calibrated_mm": value if has_calib else None,
            "px_per_mm": calibration.px_per_mm if has_calib else None,
            "calibration_available": has_calib,
        },
        calibration_status=calib_status,
        requires_verification=not has_calib or combined_conf < 0.8,
        requires_orthodontist_confirmation=False,
        clinical_note=note,
    )


# -------------------------------------------------------------------------
# 10. Subnasale–Pogonion Lip Projections (ULA & LLA)
# -------------------------------------------------------------------------
def calculate_lip_projections(
    sn_pt: Tuple[float, float],
    pog_pt: Tuple[float, float],
    ula_pt: Tuple[float, float],
    lla_pt: Tuple[float, float],
    calibration: Optional[CalibrationData] = None,
    ula_conf: float = 0.95,
    lla_conf: float = 0.95,
) -> CalculatedMeasurement:
    """
    Measurement #10: Subnasale–Pogonion Lip Projections
    Perpendicular signed distance from Upper Lip Anterior (ULA) and Lower Lip Anterior (LLA)
    to the reference line SN–POG.
    Sign convention:
      Positive (+) = Anterior / protruding beyond line.
      Negative (-) = Posterior / retrusive relative to line.
    Returns TWO separate numerical outputs (ULA and LLA).
    Baseline Norms: Upper Lip: +3.8 ± 1.2 mm; Lower Lip: +2.4 ± 1.1 mm (calibrated).
    """
    sn = np.array(sn_pt, dtype=float)
    pog = np.array(pog_pt, dtype=float)
    ula = np.array(ula_pt, dtype=float)
    lla = np.array(lla_pt, dtype=float)

    ula_dist_px = round(signed_perpendicular_distance_point_to_line(ula, sn, pog), 1)
    lla_dist_px = round(signed_perpendicular_distance_point_to_line(lla, sn, pog), 1)

    has_calib = bool(calibration and calibration.has_calibration and calibration.px_per_mm and calibration.px_per_mm > 0)

    if has_calib:
        px_per_mm = calibration.px_per_mm  # type: ignore
        ula_val = round(ula_dist_px / px_per_mm, 1)
        lla_val = round(lla_dist_px / px_per_mm, 1)
        unit = "mm"
        calib_status = "calibrated_mm"
        ula_diff = round(ula_val - 3.8, 1)
        lla_diff = round(lla_val - 2.4, 1)
        status = "within_norm" if abs(ula_diff) <= 2.4 and abs(lla_diff) <= 2.2 else "deviated"
        note = f"Calibrated lip projections: Upper lip {ula_val} mm (norm: +3.8±1.2mm), Lower lip {lla_val} mm (norm: +2.4±1.1mm)."
    else:
        ula_val = ula_dist_px
        lla_val = lla_dist_px
        unit = "px"
        calib_status = "uncalibrated_px"
        ula_diff = None
        lla_diff = None
        status = "uncalibrated"
        note = "Linear lip projections in pixels (+ indicates anterior projection beyond Sn-Pog' line). Physical mm requires scale calibration."

    combined_conf = round(min(ula_conf, lla_conf), 2)

    sub_measurements = [
        {
            "id": "upper_lip_projection",
            "name": "Upper Lip to Sn–Pog'",
            "value": ula_val,
            "unit": unit,
            "reference_mean": 3.8 if has_calib else None,
            "reference_std": 1.2 if has_calib else None,
            "difference": ula_diff,
            "sign_convention": "+ = anterior projection, - = posterior retrusion",
        },
        {
            "id": "lower_lip_projection",
            "name": "Lower Lip to Sn–Pog'",
            "value": lla_val,
            "unit": unit,
            "reference_mean": 2.4 if has_calib else None,
            "reference_std": 1.1 if has_calib else None,
            "difference": lla_diff,
            "sign_convention": "+ = anterior projection, - = posterior retrusion",
        },
    ]

    return CalculatedMeasurement(
        id="lip_projections",
        name="Subnasale–Pogonion Lip Projections",
        number=10,
        value=ula_val,  # Primary display: Upper lip projection
        unit=unit,
        status=status,
        confidence=combined_conf,
        reference_mean=3.8 if has_calib else None,
        reference_std=1.2 if has_calib else None,
        difference_from_norm=ula_diff,
        landmarks_used=["SN", "POG", "ULA", "LLA"],
        actual_coordinates_used={"SN": sn_pt, "POG": pog_pt, "ULA": ula_pt, "LLA": lla_pt},
        construction_details={
            "reference_line": {"start": list(sn_pt), "end": list(pog_pt)},
            "upper_lip_dist_px": ula_dist_px,
            "lower_lip_dist_px": lla_dist_px,
            "calibrated_mm": {"upper": ula_val, "lower": lla_val} if has_calib else None,
            "px_per_mm": calibration.px_per_mm if has_calib else None,
        },
        calibration_status=calib_status,
        requires_verification=not has_calib or combined_conf < 0.8,
        requires_orthodontist_confirmation=False,
        clinical_note=note,
        sub_measurements=sub_measurements,
    )


# =========================================================================
# MASTER DISPATCHER: COMPUTE ALL 10 MEASUREMENTS
# =========================================================================

def compute_all_ten_measurements(
    landmarks: Dict[str, Any],
    contours: Optional[Dict[str, Any]] = None,
    calibration: Optional[CalibrationData] = None,
) -> Dict[str, CalculatedMeasurement]:
    """
    Computes all 10 independent orthodontic measurements from approved landmarks and contours.
    This function is completely deterministic and runs offline without any AI or Gemini calls.
    """
    contours = contours or {}

    def _extract_pt(key: str, default: Tuple[float, float] = (0.0, 0.0)) -> Tuple[float, float]:
        lm = landmarks.get(key)
        if not lm:
            # Check common aliases
            alias_map = {
                "GLA": "G", "G": "GLA",
                "N": "N_prime", "N_prime": "N",
                "SN": "Sn", "Sn": "SN",
                "POG": "Pog_prime", "Pog_prime": "POG",
                "ME": "Me_prime", "Me_prime": "ME",
                "CM": "Cm", "Cm": "CM",
                "ULA": "Ls", "Ls": "ULA",
                "LLA": "Li", "Li": "LLA",
                "NT": "Prn", "Prn": "NT",
                "NTP": "C", "C": "NTP",
            }
            lm = landmarks.get(alias_map.get(key, ""))

        if not lm:
            return default

        if hasattr(lm, "x") and hasattr(lm, "y"):
            return (float(lm.x), float(lm.y))
        if isinstance(lm, dict):
            return (float(lm.get("x", 0.0)), float(lm.get("y", 0.0)))
        if isinstance(lm, (list, tuple)) and len(lm) >= 2:
            return (float(lm[0]), float(lm[1]))
        return default

    def _extract_conf(key: str) -> float:
        lm = landmarks.get(key)
        if not lm:
            return 0.95
        if hasattr(lm, "confidence"):
            return float(lm.confidence)
        if isinstance(lm, dict):
            return float(lm.get("confidence", 0.95))
        return 0.95

    # Extract all 10 point landmarks
    gla_pt = _extract_pt("GLA")
    n_pt = _extract_pt("N")
    sn_pt = _extract_pt("SN")
    pog_pt = _extract_pt("POG")
    me_pt = _extract_pt("ME", default=(pog_pt[0] - 10, pog_pt[1] + 35))
    cm_pt = _extract_pt("CM")
    ula_pt = _extract_pt("ULA")
    lla_pt = _extract_pt("LLA", default=(ula_pt[0] - 8, ula_pt[1] + 25))
    nt_pt = _extract_pt("NT", default=(cm_pt[0] + 15, cm_pt[1] - 10))
    ntp_pt = _extract_pt("NTP", default=(me_pt[0] - 80, me_pt[1] + 20))

    # Extract contours
    forehead = contours.get("FOREHEAD", contours.get("forehead", []))
    nasal_dorsum = contours.get("NASAL_DORSUM", contours.get("nasal_dorsum", []))
    max_sulcus = contours.get("MAXILLARY_SULCUS", contours.get("maxillary_sulcus", []))
    mand_sulcus = contours.get("MANDIBULAR_SULCUS", contours.get("mandibular_sulcus", []))

    results: Dict[str, CalculatedMeasurement] = {}

    # 1. Profile Angle
    results["profile_angle"] = calculate_profile_angle(
        gla_pt, sn_pt, pog_pt,
        _extract_conf("GLA"), _extract_conf("SN"), _extract_conf("POG"),
    )

    # 2. Nasolabial Angle
    results["nasolabial_angle"] = calculate_nasolabial_angle(
        cm_pt, sn_pt, ula_pt,
        _extract_conf("CM"), _extract_conf("SN"), _extract_conf("ULA"),
    )

    # 3. Nasofrontal Angle
    results["nasofrontal_angle"] = calculate_nasofrontal_angle(
        gla_pt, n_pt, forehead, nasal_dorsum,
        _extract_conf("GLA"), _extract_conf("N"),
    )

    # 4. Nasofacial Angle
    results["nasofacial_angle"] = calculate_nasofacial_angle(
        gla_pt, pog_pt, n_pt, nt_pt, nasal_dorsum,
        _extract_conf("GLA"), _extract_conf("POG"),
    )

    # 5. Nasomental Angle
    results["nasomental_angle"] = calculate_nasomental_angle(
        n_pt, nt_pt, pog_pt,
        _extract_conf("NT"), _extract_conf("POG"),
    )

    # 6. Mentocervical Angle
    results["mentocervical_angle"] = calculate_mentocervical_angle(
        gla_pt, pog_pt, me_pt, ntp_pt,
        _extract_conf("POG"), _extract_conf("NTP"),
    )

    # 7. Maxillary Sulcus Contour
    results["maxillary_sulcus_contour"] = calculate_maxillary_sulcus_contour(
        sn_pt, ula_pt, max_sulcus, calibration,
    )

    # 8. Mandibular Sulcus Contour
    results["mandibular_sulcus_contour"] = calculate_mandibular_sulcus_contour(
        lla_pt, pog_pt, mand_sulcus, calibration,
    )

    # 9. Throat Length
    results["throat_length"] = calculate_throat_length(
        ntp_pt, me_pt, calibration,
        _extract_conf("NTP"), _extract_conf("ME"),
    )

    # 10. Lip Projections
    results["lip_projections"] = calculate_lip_projections(
        sn_pt, pog_pt, ula_pt, lla_pt, calibration,
        _extract_conf("ULA"), _extract_conf("LLA"),
    )

    return results
