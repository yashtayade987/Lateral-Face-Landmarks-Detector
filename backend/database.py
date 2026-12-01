"""
CephaMetrics AI - Persistent Database Layer using SQLite.
Stores analyses, original immutable Gemini predictions, current coordinates,
approved coordinates, manual edit history, approval history, camera metadata,
calibration records, and deterministic measurements.
"""

import sqlite3
import json
import os
from datetime import datetime, timezone
from typing import Dict, List, Optional, Any, Tuple

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "cephametrix.db")


def _utc_now_str() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_db_connection() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_database() -> None:
    """Creates SQLite database schema if not present."""
    with get_db_connection() as conn:
        cursor = conn.cursor()

        # Analyses Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS analyses (
                id TEXT PRIMARY KEY,
                patient_id TEXT NOT NULL,
                filename TEXT NOT NULL,
                image_hash TEXT NOT NULL,
                image_url TEXT,
                original_width INTEGER NOT NULL,
                original_height INTEGER NOT NULL,
                processed_width INTEGER,
                processed_height INTEGER,
                scaling_factor REAL DEFAULT 1.0,
                exif_orientation INTEGER DEFAULT 1,
                model_id TEXT NOT NULL,
                model_architecture TEXT,
                model_provenance TEXT,
                analysis_status TEXT NOT NULL, -- 'uploaded', 'validating', 'awaiting_approval', 'approved', 'completed', 'rejected', 'failed'
                image_validation TEXT,          -- JSON
                original_ai_landmarks TEXT,     -- JSON (IMMUTABLE original Gemini predictions)
                current_landmarks TEXT,         -- JSON (editable / working coordinates)
                approved_landmarks TEXT,        -- JSON (approved coordinates used for calculations)
                contours TEXT,                  -- JSON (ordered contour coordinate arrays)
                camera_metadata TEXT,           -- JSON (distance, units, device)
                calibration_data TEXT,          -- JSON (scale, px_per_mm, reference marker)
                measurements TEXT,              -- JSON (10 deterministic calculation results)
                is_approved INTEGER DEFAULT 0,  -- 0 = unapproved, 1 = approved
                approved_by TEXT,
                approved_at TEXT,
                approval_revision INTEGER DEFAULT 0,
                manual_correction_status INTEGER DEFAULT 0, -- 0 = false, 1 = true
                review_reasons TEXT,            -- JSON
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
        """)

        # Landmark Edit History Table (Traceability)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS landmark_edits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                analysis_id TEXT NOT NULL,
                landmark_id TEXT NOT NULL,
                from_x REAL NOT NULL,
                from_y REAL NOT NULL,
                to_x REAL NOT NULL,
                to_y REAL NOT NULL,
                editor TEXT DEFAULT 'Doctor',
                notes TEXT,
                revision INTEGER DEFAULT 0,
                timestamp TEXT NOT NULL,
                FOREIGN KEY (analysis_id) REFERENCES analyses (id) ON DELETE CASCADE
            );
        """)

        # Approval Revision History Table (Preserves every approved revision)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS approval_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                analysis_id TEXT NOT NULL,
                revision INTEGER NOT NULL,
                approved_by TEXT NOT NULL,
                approved_landmarks TEXT NOT NULL,
                measurements TEXT NOT NULL,
                calibration_data TEXT,
                approved_at TEXT NOT NULL,
                FOREIGN KEY (analysis_id) REFERENCES analyses (id) ON DELETE CASCADE
            );
        """)

        # Deduplication Index
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_analyses_hash ON analyses(image_hash);
        """)

        # Migration: ensure newly added columns exist in older SQLite DBs
        cursor.execute("PRAGMA table_info(analyses);")
        existing_cols = {row["name"] for row in cursor.fetchall()}

        new_columns = [
            ("approved_landmarks", "TEXT"),
            ("camera_metadata", "TEXT"),
            ("calibration_data", "TEXT"),
            ("is_approved", "INTEGER DEFAULT 0"),
            ("approved_by", "TEXT"),
            ("approved_at", "TEXT"),
            ("approval_revision", "INTEGER DEFAULT 0"),
        ]

        for col_name, col_type in new_columns:
            if col_name not in existing_cols:
                cursor.execute(f"ALTER TABLE analyses ADD COLUMN {col_name} {col_type};")

        # Migration: ensure landmark_edits has revision column
        cursor.execute("PRAGMA table_info(landmark_edits);")
        existing_edits_cols = {row["name"] for row in cursor.fetchall()}
        if "revision" not in existing_edits_cols:
            cursor.execute("ALTER TABLE landmark_edits ADD COLUMN revision INTEGER DEFAULT 0;")

        conn.commit()


def save_analysis_record(record: Dict[str, Any]) -> str:
    """Inserts or updates an analysis record."""
    init_database()
    now = _utc_now_str()
    record_id = record["id"]

    orig_ai = record.get("original_ai_landmarks", record.get("landmarks", {}))
    curr_lm = record.get("current_landmarks", record.get("landmarks", {}))
    approved_lm = record.get("approved_landmarks", {})
    contours = record.get("contours", {})
    measurements = record.get("measurements", {})
    cam_meta = record.get("camera_metadata", {})
    calib = record.get("calibration_data", {})

    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO analyses (
                id, patient_id, filename, image_hash, image_url,
                original_width, original_height, processed_width, processed_height,
                scaling_factor, exif_orientation, model_id, model_architecture,
                model_provenance, analysis_status, image_validation,
                original_ai_landmarks, current_landmarks, approved_landmarks,
                contours, camera_metadata, calibration_data, measurements,
                is_approved, approved_by, approved_at, approval_revision,
                manual_correction_status, review_reasons,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                current_landmarks=excluded.current_landmarks,
                approved_landmarks=excluded.approved_landmarks,
                contours=excluded.contours,
                camera_metadata=excluded.camera_metadata,
                calibration_data=excluded.calibration_data,
                measurements=excluded.measurements,
                is_approved=excluded.is_approved,
                approved_by=excluded.approved_by,
                approved_at=excluded.approved_at,
                approval_revision=excluded.approval_revision,
                analysis_status=excluded.analysis_status,
                manual_correction_status=excluded.manual_correction_status,
                updated_at=excluded.updated_at;
        """, (
            record_id,
            record.get("patient_id", "ANON"),
            record.get("filename", "profile.jpg"),
            record.get("image_hash", ""),
            record.get("image_url", ""),
            record.get("dimensions", {}).get("width", 800),
            record.get("dimensions", {}).get("height", 1000),
            record.get("processed_dimensions", {}).get("width", 800),
            record.get("processed_dimensions", {}).get("height", 1000),
            record.get("scaling_factor", 1.0),
            record.get("exif_orientation", 1),
            record.get("model_info", {}).get("model_id", "Gemini"),
            record.get("model_info", {}).get("architecture", "Gemini Vision"),
            record.get("model_info", {}).get("provenance", "Google Gemini API"),
            record.get("analysis_status", "awaiting_approval"),
            json.dumps(record.get("image_validation", {})),
            json.dumps(orig_ai),
            json.dumps(curr_lm),
            json.dumps(approved_lm),
            json.dumps(contours),
            json.dumps(cam_meta),
            json.dumps(calib),
            json.dumps(measurements),
            1 if record.get("is_approved", False) else 0,
            record.get("approved_by"),
            record.get("approved_at"),
            record.get("approval_revision", 0),
            1 if record.get("manual_correction_status", False) else 0,
            json.dumps(record.get("review_reasons", [])),
            record.get("created_at", now),
            now,
        ))
        conn.commit()
    return record_id


def get_analysis_by_id(analysis_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves an analysis by ID, unpacking JSON fields."""
    init_database()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM analyses WHERE id = ?", (analysis_id,))
        row = cursor.fetchone()
        if not row:
            return None

        # Fetch edit history
        cursor.execute(
            "SELECT * FROM landmark_edits WHERE analysis_id = ? ORDER BY id ASC",
            (analysis_id,),
        )
        edits = [dict(r) for r in cursor.fetchall()]

        # Fetch approval history
        cursor.execute(
            "SELECT * FROM approval_history WHERE analysis_id = ? ORDER BY revision ASC",
            (analysis_id,),
        )
        approvals = []
        for r in cursor.fetchall():
            d = dict(r)
            try:
                d["approved_landmarks"] = json.loads(d["approved_landmarks"])
                d["measurements"] = json.loads(d["measurements"])
                d["calibration_data"] = json.loads(d["calibration_data"] or "{}")
            except Exception:
                pass
            approvals.append(d)

        data = dict(row)
        data["dimensions"] = {"width": data["original_width"], "height": data["original_height"]}
        data["processed_dimensions"] = {
            "width": data["processed_width"] or data["original_width"],
            "height": data["processed_height"] or data["original_height"],
        }
        data["model_info"] = {
            "model_id": data["model_id"],
            "architecture": data["model_architecture"],
            "provenance": data["model_provenance"],
        }

        # Parse JSON fields
        for field in [
            "image_validation", "original_ai_landmarks", "current_landmarks",
            "approved_landmarks", "contours", "camera_metadata",
            "calibration_data", "measurements", "review_reasons"
        ]:
            try:
                data[field] = json.loads(data[field]) if data.get(field) else {}
            except Exception:
                data[field] = {}

        data["is_approved"] = bool(data.get("is_approved", 0))
        data["manual_correction_status"] = bool(data.get("manual_correction_status", 0))
        data["approval_revision"] = data.get("approval_revision", 0)
        data["edit_history"] = edits
        data["approval_history"] = approvals

        # Convenient aliases for backward-compatible frontend consumption
        data["landmarks"] = data["current_landmarks"]
        data["rejection_reasons"] = data["image_validation"].get("rejection_reasons", [])
        data["instructions_for_better_photograph"] = data["image_validation"].get("recommendations", [])

        return data


def find_analysis_by_hash(image_hash: str) -> Optional[Dict[str, Any]]:
    """Looks up existing analysis by image SHA-256 hash."""
    init_database()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM analyses WHERE image_hash = ? LIMIT 1", (image_hash,))
        row = cursor.fetchone()
        if row:
            return get_analysis_by_id(row["id"])
    return None


def record_landmark_edit(
    analysis_id: str,
    landmark_id: str,
    from_x: float,
    from_y: float,
    to_x: float,
    to_y: float,
    editor: str = "Doctor",
    notes: str = "",
    revision: int = 0,
) -> int:
    """Logs a single landmark move in landmark_edits table."""
    init_database()
    now = _utc_now_str()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO landmark_edits (
                analysis_id, landmark_id, from_x, from_y, to_x, to_y,
                editor, notes, revision, timestamp
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            analysis_id, landmark_id, from_x, from_y, to_x, to_y,
            editor, notes, revision, now
        ))
        conn.commit()
        return cursor.lastrowid or 0


def update_analysis_landmarks(
    analysis_id: str,
    current_landmarks: Dict[str, Any],
    manual_correction_status: bool = True,
) -> bool:
    """
    Updates current working landmark coordinates.
    CRITICAL: If the analysis was previously approved, modifying a landmark
    invalidates the approval (is_approved=0, analysis_status='awaiting_approval').
    """
    init_database()
    now = _utc_now_str()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE analyses SET
                current_landmarks = ?,
                manual_correction_status = ?,
                is_approved = 0,
                analysis_status = 'awaiting_approval',
                updated_at = ?
            WHERE id = ?;
        """, (
            json.dumps(current_landmarks),
            1 if manual_correction_status else 0,
            now,
            analysis_id,
        ))
        conn.commit()
        return cursor.rowcount > 0


def update_camera_and_calibration(
    analysis_id: str,
    camera_metadata: Dict[str, Any],
    calibration_data: Dict[str, Any],
) -> bool:
    """Updates camera distance, units, and calibration scaling."""
    init_database()
    now = _utc_now_str()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE analyses SET
                camera_metadata = ?,
                calibration_data = ?,
                updated_at = ?
            WHERE id = ?;
        """, (
            json.dumps(camera_metadata),
            json.dumps(calibration_data),
            now,
            analysis_id,
        ))
        conn.commit()
        return cursor.rowcount > 0


def approve_analysis_and_save_measurements(
    analysis_id: str,
    doctor_id: str,
    approved_landmarks: Dict[str, Any],
    measurements: Dict[str, Any],
    calibration_data: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Approves the landmark positions, freezes the revision, and saves the deterministic measurements.
    """
    init_database()
    now = _utc_now_str()

    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT approval_revision FROM analyses WHERE id = ?", (analysis_id,))
        row = cursor.fetchone()
        cur_rev = (row["approval_revision"] if row else 0) + 1

        calib_json = json.dumps(calibration_data or {})

        # Record in approval_history
        cursor.execute("""
            INSERT INTO approval_history (
                analysis_id, revision, approved_by, approved_landmarks,
                measurements, calibration_data, approved_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?);
        """, (
            analysis_id, cur_rev, doctor_id,
            json.dumps(approved_landmarks), json.dumps(measurements),
            calib_json, now
        ))

        # Update analyses record
        cursor.execute("""
            UPDATE analyses SET
                approved_landmarks = ?,
                current_landmarks = ?,
                measurements = ?,
                calibration_data = ?,
                is_approved = 1,
                approved_by = ?,
                approved_at = ?,
                approval_revision = ?,
                analysis_status = 'completed',
                updated_at = ?
            WHERE id = ?;
        """, (
            json.dumps(approved_landmarks),
            json.dumps(approved_landmarks),
            json.dumps(measurements),
            calib_json,
            doctor_id,
            now,
            cur_rev,
            now,
            analysis_id,
        ))
        conn.commit()

    return get_analysis_by_id(analysis_id) or {}


def reset_analysis_to_original_ai(analysis_id: str) -> Optional[Dict[str, Any]]:
    """
    Resets current working coordinates back to the original immutable Gemini predictions.
    Invalidates any existing approval.
    """
    init_database()
    now = _utc_now_str()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT original_ai_landmarks FROM analyses WHERE id = ?", (analysis_id,))
        row = cursor.fetchone()
        if not row or not row["original_ai_landmarks"]:
            return None

        orig_json = row["original_ai_landmarks"]

        cursor.execute("""
            UPDATE analyses SET
                current_landmarks = ?,
                approved_landmarks = '{}',
                measurements = '{}',
                is_approved = 0,
                manual_correction_status = 0,
                analysis_status = 'awaiting_approval',
                updated_at = ?
            WHERE id = ?;
        """, (orig_json, now, analysis_id))
        conn.commit()

    return get_analysis_by_id(analysis_id)


def list_all_analyses(limit: int = 50) -> List[Dict[str, Any]]:
    """Returns list of recent analyses."""
    init_database()
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM analyses ORDER BY created_at DESC LIMIT ?", (limit,))
        ids = [row["id"] for row in cursor.fetchall()]
        results = []
        for aid in ids:
            rec = get_analysis_by_id(aid)
            if rec:
                results.append(rec)
        return results
