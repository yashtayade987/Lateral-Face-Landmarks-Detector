"""
Orthodontic Soft-Tissue Landmark Extractor Module.
Locates the 10 required anatomical landmarks:
1. GLA (Soft-tissue glabella)
2. N (Soft-tissue nasion)
3. SN (Subnasale)
4. POG (Soft-tissue pogonion)
5. ME (Soft-tissue menton)
6. CM (Columella)
7. ULA (Upper lip anterior)
8. LLA (Lower lip anterior)
9. NT (Nasal tip / Pronasale)
10. NTP (Neck-throat point / Cervical point C)

And ordered contours:
FOREHEAD, NASAL_DORSUM, CHIN, MAXILLARY_SULCUS, MANDIBULAR_SULCUS, NECK, UPPER_LIP, LOWER_LIP
from the anterior profile contour using differential geometry and proportional constraints.
"""

from dataclasses import dataclass
from typing import Dict, List, Tuple, Callable
import numpy as np

from ai.contour_analyzer import ProfileContour, extract_contour_segment


@dataclass
class DetectedLandmark:
    id: str
    name: str
    x: float
    y: float
    canonical_x: float
    canonical_y: float
    confidence: float
    status: str
    anatomical_description: str


@dataclass
class DetectionOutput:
    landmarks: Dict[str, DetectedLandmark]
    contours: Dict[str, List[Tuple[float, float]]]
    requires_review: bool
    review_reasons: List[str]


def locate_critical_extrema(contour: ProfileContour) -> Dict[str, int]:
    """
    Locates anatomical landmark candidate indices along the profile contour:
    1. Pronasale (Prn / NT): Maximum anterior projection of nose
    2. Nasion (N): Local minimum X superior to NT (nasal root depression)
    3. Glabella (GLA): Local maximum X superior to N (forehead prominence)
    4. Subnasale (SN): Deepest inflection point inferior to nasal base
    5. Columella (CM): Tangent point between NT and SN
    6. Upper Lip Anterior (ULA): Maximum X between SN and stomion
    7. Lower Lip Anterior (LLA): Maximum X inferior to stomion
    8. Pogonion (POG): Anterior maximum of chin
    9. Menton (ME): Inferior-most point of soft-tissue chin button
    10. Neck-Throat Point (NTP): Posterior inflection of submental throat line
    """
    x = contour.x_coords
    y = contour.y_coords
    n = len(x)

    if n < 40:
        indices = {
            "GLA": int(n * 0.12),
            "N": int(n * 0.25),
            "NT": int(n * 0.42),
            "CM": int(n * 0.48),
            "SN": int(n * 0.54),
            "ULA": int(n * 0.62),
            "LLA": int(n * 0.72),
            "POG": int(n * 0.82),
            "ME": int(n * 0.90),
            "NTP": int(n * 0.96),
        }
        return indices

    # 1. Nasal Tip (NT / Pronasale): max X in range 25% to 60%
    nt_range = range(int(n * 0.25), int(n * 0.60))
    nt_idx = nt_range[0] + int(np.argmax(x[nt_range]))

    # 2. Nasion (N): min X superior to NT (between 10% and nt_idx)
    n_range = range(max(0, int(nt_idx - n * 0.35)), nt_idx)
    n_idx = n_range[0] + int(np.argmin(x[n_range])) if len(n_range) > 0 else max(0, nt_idx - 10)

    # 3. Glabella (GLA): max X superior to N
    gla_range = range(0, max(1, n_idx))
    gla_idx = gla_range[0] + int(np.argmax(x[gla_range])) if len(gla_range) > 0 else 0

    # 4. Subnasale (SN): inflection point below NT (between nt_idx and 70%)
    sn_range = range(nt_idx + 2, min(n, int(n * 0.70)))
    sn_idx = sn_range[0] + int(np.argmin(x[sn_range])) if len(sn_range) > 0 else min(n - 1, nt_idx + 8)

    # 5. Columella (CM): midpoint between NT and SN
    cm_range = range(nt_idx, max(nt_idx + 1, sn_idx))
    cm_idx = cm_range[len(cm_range) // 2] if len(cm_range) > 1 else nt_idx + 1

    # 6. Upper Lip Anterior (ULA): max X inferior to SN
    ula_range = range(sn_idx, min(n, sn_idx + int(n * 0.16)))
    ula_idx = ula_range[0] + int(np.argmax(x[ula_range])) if len(ula_range) > 0 else min(n - 1, sn_idx + 5)

    # 7. Lower Lip Anterior (LLA): max X inferior to ULA
    lla_range = range(min(n - 1, ula_idx + 3), min(n, ula_idx + int(n * 0.18)))
    lla_idx = lla_range[0] + int(np.argmax(x[lla_range])) if len(lla_range) > 0 else min(n - 1, ula_idx + 8)

    # 8. Pogonion (POG): anterior chin prominence (max X in lower 30%)
    pog_range = range(max(lla_idx + 4, int(n * 0.70)), min(n, int(n * 0.92)))
    pog_idx = pog_range[0] + int(np.argmax(x[pog_range])) if len(pog_range) > 0 else min(n - 1, int(n * 0.82))

    # 9. Menton (ME): lowest point of soft-tissue chin (max Y near chin)
    me_range = range(pog_idx, min(n, pog_idx + int(n * 0.12)))
    me_idx = me_range[0] + int(np.argmax(y[me_range])) if len(me_range) > 0 else min(n - 1, pog_idx + 6)

    # 10. Neck-Throat Point (NTP): submental inflection / transition to cervical column
    ntp_range = range(me_idx, n)
    ntp_idx = ntp_range[0] + int(np.argmin(y[ntp_range])) if len(ntp_range) > 0 else min(n - 1, me_idx + 8)

    return {
        "GLA": gla_idx,
        "N": n_idx,
        "NT": nt_idx,
        "CM": cm_idx,
        "SN": sn_idx,
        "ULA": ula_idx,
        "LLA": lla_idx,
        "POG": pog_idx,
        "ME": me_idx,
        "NTP": ntp_idx,
    }


def compute_landmark_confidence(
    landmark_key: str, idx: int, indices: Dict[str, int], contour: ProfileContour
) -> float:
    """Computes a reliability score (0.0 - 1.0) based on vertical anatomical sequence."""
    expected_order = ["GLA", "N", "NT", "CM", "SN", "ULA", "LLA", "POG", "ME", "NTP"]
    order_penalty = 0.0

    for i in range(len(expected_order) - 1):
        k1 = expected_order[i]
        k2 = expected_order[i + 1]
        if k1 in indices and k2 in indices:
            if indices[k1] >= indices[k2]:
                order_penalty += 0.20

    base_conf = 0.96
    conf = max(0.40, base_conf - order_penalty)

    if landmark_key in ["N", "SN", "NTP"]:
        curv = abs(contour.curvature[idx]) if idx < len(contour.curvature) else 0.0
        if curv < 0.001:
            conf -= 0.06

    return float(round(conf, 2))


def extract_orthodontic_landmarks(
    contour: ProfileContour, to_orig_coords: Callable[[float, float], Tuple[float, float]]
) -> DetectionOutput:
    """
    Extracts all 10 required orthodontic landmarks and ordered contours in original image coordinates.
    """
    indices = locate_critical_extrema(contour)
    landmarks = {}
    review_reasons = []

    descriptions = {
        "GLA": "Soft-tissue Glabella: Most prominent anterior point in forehead between eyebrows.",
        "N": "Soft-tissue Nasion: Depression at nasal root, between forehead and nasal bridge.",
        "SN": "Subnasale: Junction where base of columella meets upper lip.",
        "POG": "Soft-tissue Pogonion: Most forward-projecting point of soft-tissue chin.",
        "ME": "Soft-tissue Menton: Lowest point on soft-tissue chin contour.",
        "CM": "Columella: Anterior/inferior columellar tangent point on underside of nose.",
        "ULA": "Upper Lip Anterior: Most anterior prominent point on vermilion of upper lip.",
        "LLA": "Lower Lip Anterior: Most anterior prominent point on vermilion of lower lip.",
        "NT": "Nasal Tip (Pronasale): Most anterior projecting point of the nasal apex.",
        "NTP": "Neck-Throat Point: Deepest cervical inflection point under the submental throat line.",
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

    requires_review = False

    for key in ["GLA", "N", "SN", "POG", "ME", "CM", "ULA", "LLA", "NT", "NTP"]:
        idx = indices[key]
        can_x = float(contour.points[idx, 0])
        can_y = float(contour.points[idx, 1])
        orig_x, orig_y = to_orig_coords(can_x, can_y)

        conf = compute_landmark_confidence(key, idx, indices, contour)
        status = "detected" if conf >= 0.85 else "low_confidence"
        if conf < 0.85:
            requires_review = True
            review_reasons.append(f"Landmark {key} ({full_names[key]}) localized with moderate confidence ({conf:.2f}).")

        landmarks[key] = DetectedLandmark(
            id=key,
            name=full_names[key],
            x=orig_x,
            y=orig_y,
            canonical_x=can_x,
            canonical_y=can_y,
            confidence=conf,
            status=status,
            anatomical_description=descriptions[key],
        )

    # Extract all 8 ordered contours
    gla_y = contour.points[indices["GLA"], 1]
    n_y = contour.points[indices["N"], 1]
    nt_y = contour.points[indices["NT"], 1]
    sn_y = contour.points[indices["SN"], 1]
    ula_y = contour.points[indices["ULA"], 1]
    lla_y = contour.points[indices["LLA"], 1]
    pog_y = contour.points[indices["POG"], 1]
    me_y = contour.points[indices["ME"], 1]
    ntp_y = contour.points[indices["NTP"], 1]

    forehead_pts = extract_contour_segment(contour, max(0.0, gla_y - 40.0), n_y, sample_count=15)
    dorsum_pts = extract_contour_segment(contour, n_y, nt_y, sample_count=15)
    max_sulcus_pts = extract_contour_segment(contour, sn_y, ula_y, sample_count=10)
    mand_sulcus_pts = extract_contour_segment(contour, lla_y, pog_y, sample_count=10)
    chin_pts = extract_contour_segment(contour, pog_y, me_y, sample_count=12)
    neck_pts = extract_contour_segment(contour, me_y, ntp_y, sample_count=12)
    upper_lip_pts = extract_contour_segment(contour, sn_y, ula_y, sample_count=10)
    lower_lip_pts = extract_contour_segment(contour, ula_y, lla_y, sample_count=10)

    return DetectionOutput(
        landmarks=landmarks,
        contours={
            "forehead": [to_orig_coords(x, y) for x, y in forehead_pts],
            "nasal_dorsum": [to_orig_coords(x, y) for x, y in dorsum_pts],
            "maxillary_sulcus": [to_orig_coords(x, y) for x, y in max_sulcus_pts],
            "mandibular_sulcus": [to_orig_coords(x, y) for x, y in mand_sulcus_pts],
            "chin": [to_orig_coords(x, y) for x, y in chin_pts],
            "neck": [to_orig_coords(x, y) for x, y in neck_pts],
            "upper_lip": [to_orig_coords(x, y) for x, y in upper_lip_pts],
            "lower_lip": [to_orig_coords(x, y) for x, y in lower_lip_pts],
        },
        requires_review=requires_review,
        review_reasons=review_reasons,
    )
