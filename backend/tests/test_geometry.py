"""
Unit Tests for Orthodontic Deterministic Geometry and Measurement Calculations.
Tests all 10 pediatric cephalometric measurement categories defined in Gautam et al. (IJCPD 2019):
1. Profile Angle (GLA-SN-POG)
2. Nasolabial Angle (CM-SN-ULA)
3. Nasofrontal Angle (Forehead Tangent vs. Nasal Dorsum)
4. Nasofacial Angle (Facial Plane vs. Nasal Dorsum)
5. Nasomental Angle (Nasal Dorsum vs. Nasal Tip - Pogonion)
6. Mentocervical Angle (Facial Plane vs. Cervical Tangent)
7. Maxillary Sulcus Contour
8. Mandibular Sulcus Contour
9. Throat Length (NTP - ME, pixels & calibrated mm)
10. Subnasale-Pogonion Lip Projections (ULA & LLA, pixels & calibrated mm)
"""

import pytest
import numpy as np
from ai.measurement_engine import (
    euclidean_distance,
    compute_vector_angle_deg,
    fit_tangent_line_2d,
    calculate_line_intersection_2d,
    signed_perpendicular_distance_point_to_line,
    calculate_profile_angle,
    calculate_nasolabial_angle,
    calculate_nasofrontal_angle,
    calculate_nasofacial_angle,
    calculate_nasomental_angle,
    calculate_mentocervical_angle,
    calculate_maxillary_sulcus_contour,
    calculate_mandibular_sulcus_contour,
    calculate_throat_length,
    calculate_lip_projections,
    compute_all_ten_measurements,
    CalibrationData,
)


def test_vector_angle_right_angle():
    """Verify dot product returns exactly 90 degrees for perpendicular vectors."""
    v1 = np.array([1.0, 0.0])
    v2 = np.array([0.0, 1.0])
    assert pytest.approx(compute_vector_angle_deg(v1, v2), 0.01) == 90.0


def test_vector_angle_straight_line():
    """Verify dot product returns exactly 180 degrees for opposite collinear vectors."""
    v1 = np.array([1.0, 0.0])
    v2 = np.array([-1.0, 0.0])
    assert pytest.approx(compute_vector_angle_deg(v1, v2), 0.01) == 180.0


def test_euclidean_distance():
    """Verify Pythagorean distance calculation."""
    p1 = np.array([0.0, 0.0])
    p2 = np.array([3.0, 4.0])
    assert pytest.approx(euclidean_distance(p1, p2), 0.001) == 5.0


def test_signed_perpendicular_distance():
    """Verify signed perpendicular distance to vertical line."""
    p_start = np.array([100.0, 100.0])
    p_end = np.array([100.0, 300.0])
    pt_right = np.array([120.0, 200.0])  # Anterior/protrusive (x > line)
    pt_left = np.array([80.0, 200.0])    # Posterior/retrusive (x < line)

    dist_right = signed_perpendicular_distance_point_to_line(pt_right, p_start, p_end)
    dist_left = signed_perpendicular_distance_point_to_line(pt_left, p_start, p_end)

    assert dist_right > 0.0
    assert dist_left < 0.0
    assert pytest.approx(abs(dist_right), 0.1) == 20.0
    assert pytest.approx(abs(dist_left), 0.1) == 20.0


def test_profile_angle_calculation():
    """
    Test Measurement #1: Profile Angle (GLA-SN-POG).
    Vertex at SN=(100, 200), GLA=(110, 100), POG=(115, 300).
    """
    gla_pt = (110.0, 100.0)
    sn_pt = (100.0, 200.0)
    pog_pt = (115.0, 300.0)

    res = calculate_profile_angle(gla_pt, sn_pt, pog_pt)
    assert res.id == "profile_angle"
    assert res.number == 1
    assert res.unit == "°"
    assert 160.0 <= res.value <= 175.0
    assert res.landmarks_used == ["GLA", "SN", "POG"]
    assert res.status in ["within_norm", "borderline", "deviated"]


def test_nasolabial_angle_calculation():
    """
    Test Measurement #2: Nasolabial Angle (CM-SN-ULA).
    Vertex at SN=(100, 200), CM=(120, 185), ULA=(115, 230).
    """
    cm_pt = (120.0, 185.0)
    sn_pt = (100.0, 200.0)
    ula_pt = (115.0, 230.0)

    res = calculate_nasolabial_angle(cm_pt, sn_pt, ula_pt)
    assert res.id == "nasolabial_angle"
    assert res.number == 2
    assert res.unit == "°"
    assert 85.0 <= res.value <= 125.0
    assert res.landmarks_used == ["CM", "SN", "ULA"]


def test_nasofrontal_angle_calculation():
    """Test Measurement #3: Nasofrontal Angle."""
    gla_pt = (100.0, 80.0)
    n_pt = (90.0, 130.0)
    forehead_contour = [(105.0, 60.0), (102.0, 80.0), (97.0, 105.0), (90.0, 130.0)]
    nasal_dorsum_contour = [(90.0, 130.0), (100.0, 155.0), (112.0, 180.0), (120.0, 200.0)]

    res = calculate_nasofrontal_angle(gla_pt, n_pt, forehead_contour, nasal_dorsum_contour)
    assert res.id == "nasofrontal_angle"
    assert res.number == 3
    assert res.unit == "°"
    assert 115.0 <= res.value <= 155.0


def test_nasofacial_angle_calculation():
    """Test Measurement #4: Nasofacial Angle."""
    gla_pt = (100.0, 80.0)
    pog_pt = (105.0, 300.0)
    n_pt = (90.0, 130.0)
    nt_pt = (130.0, 190.0)

    res = calculate_nasofacial_angle(gla_pt, pog_pt, n_pt, nt_pt)
    assert res.id == "nasofacial_angle"
    assert res.number == 4
    assert res.unit == "°"
    assert 25.0 <= res.value <= 48.0


def test_nasomental_angle_calculation():
    """Test Measurement #5: Nasomental Angle."""
    n_pt = (90.0, 130.0)
    nt_pt = (130.0, 190.0)
    pog_pt = (105.0, 300.0)

    res = calculate_nasomental_angle(n_pt, nt_pt, pog_pt)
    assert res.id == "nasomental_angle"
    assert res.number == 5
    assert res.unit == "°"
    assert 115.0 <= res.value <= 145.0


def test_mentocervical_angle_calculation():
    """Test Measurement #6: Mentocervical Angle."""
    gla_pt = (100.0, 80.0)
    pog_pt = (105.0, 300.0)
    me_pt = (98.0, 330.0)
    ntp_pt = (40.0, 340.0)

    res = calculate_mentocervical_angle(gla_pt, pog_pt, me_pt, ntp_pt)
    assert res.id == "mentocervical_angle"
    assert res.number == 6
    assert res.unit == "°"
    assert 70.0 <= res.value <= 105.0


def test_sulcus_contour_measurements():
    """Test Measurements #7 & #8: Maxillary and Mandibular Sulcus Contours."""
    sn_pt = (100.0, 200.0)
    ula_pt = (115.0, 230.0)
    lla_pt = (112.0, 255.0)
    pog_pt = (105.0, 300.0)

    m7 = calculate_maxillary_sulcus_contour(sn_pt, ula_pt)
    assert m7.id == "maxillary_sulcus_contour"
    assert m7.number == 7
    assert m7.requires_orthodontist_confirmation is True

    m8 = calculate_mandibular_sulcus_contour(lla_pt, pog_pt)
    assert m8.id == "mandibular_sulcus_contour"
    assert m8.number == 8
    assert m8.requires_orthodontist_confirmation is True


def test_throat_length_calibration():
    """Test Measurement #9: Throat Length in pixels and calibrated mm."""
    ntp_pt = (40.0, 340.0)
    me_pt = (100.0, 340.0)  # Exactly 60 pixels horizontal distance

    # Uncalibrated: returns px
    res_uncalib = calculate_throat_length(ntp_pt, me_pt, calibration=None)
    assert res_uncalib.id == "throat_length"
    assert res_uncalib.unit == "px"
    assert pytest.approx(res_uncalib.value, 0.1) == 60.0
    assert res_uncalib.status == "uncalibrated"

    # Calibrated: with 1.5 px/mm -> 60 / 1.5 = 40.0 mm
    calib = CalibrationData(has_calibration=True, px_per_mm=1.5)
    res_calib = calculate_throat_length(ntp_pt, me_pt, calibration=calib)
    assert res_calib.unit == "mm"
    assert pytest.approx(res_calib.value, 0.1) == 40.0
    assert res_calib.status in ["within_norm", "borderline", "deviated"]


def test_lip_projections_calibration():
    """Test Measurement #10: Lip Projections with separate upper and lower lip values."""
    sn_pt = (100.0, 200.0)
    pog_pt = (100.0, 300.0)
    ula_pt = (115.0, 230.0)  # +15 px anterior
    lla_pt = (110.0, 260.0)  # +10 px anterior

    calib = CalibrationData(has_calibration=True, px_per_mm=3.0)
    res = calculate_lip_projections(sn_pt, pog_pt, ula_pt, lla_pt, calibration=calib)

    assert res.id == "lip_projections"
    assert res.sub_measurements is not None
    assert len(res.sub_measurements) == 2

    upper_sub = res.sub_measurements[0]
    lower_sub = res.sub_measurements[1]

    # Upper: 15 / 3.0 = 5.0 mm; Lower: 10 / 3.0 = 3.3 mm
    assert pytest.approx(upper_sub["value"], 0.1) == 5.0
    assert pytest.approx(lower_sub["value"], 0.1) == 3.3


def test_compute_all_ten_measurements():
    """Verify master dispatcher produces all 10 distinct measurement categories."""
    landmarks = {
        "GLA": {"x": 100.0, "y": 80.0},
        "N": {"x": 90.0, "y": 130.0},
        "NT": {"x": 130.0, "y": 190.0},
        "CM": {"x": 115.0, "y": 195.0},
        "SN": {"x": 100.0, "y": 200.0},
        "ULA": {"x": 115.0, "y": 230.0},
        "LLA": {"x": 110.0, "y": 255.0},
        "POG": {"x": 105.0, "y": 300.0},
        "ME": {"x": 98.0, "y": 330.0},
        "NTP": {"x": 40.0, "y": 340.0},
    }

    all_meas = compute_all_ten_measurements(landmarks)
    assert len(all_meas) == 10

    expected_ids = [
        "profile_angle",
        "nasolabial_angle",
        "nasofrontal_angle",
        "nasofacial_angle",
        "nasomental_angle",
        "mentocervical_angle",
        "maxillary_sulcus_contour",
        "mandibular_sulcus_contour",
        "throat_length",
        "lip_projections",
    ]
    for m_id in expected_ids:
        assert m_id in all_meas
        assert all_meas[m_id].value is not None
