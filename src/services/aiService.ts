/**
 * Client service for CephaMetrics Orthodontic AI Inference Engine & Roboflow API.
 * Uses relative /api paths by default so it seamlessly works on Vercel Serverless Functions
 * as well as local Vite dev proxy -> FastAPI backend.
 */

export function resolveApiBase(): string {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  // Guard against localhost/127.0.0.1 env values baked into production/LAN builds
  const isLocalTarget = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(raw);
  if (isLocalTarget && typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return '';
    }
  }
  return raw;
}

const API_BASE = resolveApiBase();
const AI_API_BASE = `${API_BASE}/api/ai`;
const ANALYSIS_API_BASE = `${API_BASE}/api/analysis`;

export interface RoboflowConfigInfo {
  is_configured: boolean;
  api_url: string;
  workspace_name: string;
  workflow_id: string;
  model_id: string;
  model_version: string;
  confidence_threshold?: number;
}

export interface AIModelInfo {
  model_id: string;
  architecture: string;
  provenance: string;
  weights_path?: string | null;
  is_deep_learning_active?: boolean;
  training_dataset?: string;
  target_landmarks?: string[];
  license?: string;
  disclaimer?: string;
}

export interface AILandmark {
  id: string;
  name: string;
  x: number;
  y: number;
  x_normalized?: number;
  y_normalized?: number;
  confidence: number;
  status: 'detected' | 'corrected' | 'low_confidence' | 'uncertain' | 'missing';
  visibility?: 'visible' | 'partially_occluded' | 'occluded';
  is_uncertain?: boolean;
  is_ai_detected?: boolean;
  is_manually_corrected?: boolean;
  anatomical_description?: string;
}

export interface AIMeasurement {
  id: string;
  name: string;
  number: number;
  value: number;
  unit: string;
  status: 'within_norm' | 'borderline' | 'deviated' | 'expert_corrected';
  confidence: number;
  reference_mean: number;
  reference_std: number;
  difference: number;
  landmarks_used: string[];
  construction_details: any;
  requires_verification: boolean;
  clinical_note: string;
}

export interface AnalysisValidationResult {
  face_detected: boolean;
  orientation: string;
  is_valid: boolean;
  quality_score?: number;
  rejection_reasons?: string[];
  warnings?: string[];
  instructions_for_better_photograph?: string[];
}

export interface AnalysisApiResponse {
  id: string;
  patient_id: string;
  filename: string;
  image_url?: string;
  dimensions: { width: number; height: number };
  model_info: AIModelInfo;
  analysis_status: 'success' | 'rejected' | 'failed';
  status?: string;
  is_approved?: boolean;
  approved_by?: string;
  approved_at?: string;
  approval_revision?: number;
  camera_metadata?: any;
  calibration_data?: any;
  image_validation?: AnalysisValidationResult;
  original_ai_landmarks?: Record<string, AILandmark>;
  current_landmarks?: Record<string, AILandmark>;
  landmarks?: Record<string, AILandmark>;
  contours?: Record<string, [number, number][]>;
  measurements?: Record<string, AIMeasurement>;
  manual_correction_status?: boolean;
  review_reasons?: string[];
  rejection_reasons?: string[];
  instructions_for_better_photograph?: string[];
  edit_history?: any[];
  from_cache?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AIAnalyzeResponse {
  success: boolean;
  patient_id: string;
  filename: string;
  dimensions: { width: number; height: number };
  orientation: {
    detected_facing_right: boolean;
    canonical_corrected: boolean;
  };
  quality_assessment: {
    blur_score: number;
    brightness_score: number;
    warnings: string[];
  };
  landmarks: Record<string, AILandmark>;
  contours: Record<string, [number, number][]>;
  measurements: Record<string, AIMeasurement>;
  model_info: AIModelInfo;
}

export interface RecalculateResult {
  success: boolean;
  is_manually_corrected: boolean;
  measurements: Record<
    string,
    {
      id: string;
      name: string;
      value: number;
      unit: string;
      status: string;
      difference: number;
      construction_details: any;
    }
  >;
}

export const aiService = {
  /**
   * Check if backend service is online
   */
  async checkHealth(): Promise<boolean> {
    try {
      const res = await fetch(`${AI_API_BASE}/health`, { method: 'GET' });
      if (res.ok) return true;
    } catch {
      // Retry once in case of serverless cold start or transient mobile wakeup
    }
    try {
      const retryRes = await fetch(`${AI_API_BASE}/health`, { method: 'GET' });
      return retryRes.ok;
    } catch {
      return false;
    }
  },

  /**
   * Get active Roboflow configuration status (without exposing secret API key)
   */
  async getRoboflowConfig(): Promise<RoboflowConfigInfo | null> {
    try {
      const res = await fetch(`${AI_API_BASE}/roboflow-config`, { method: 'GET' });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  /**
   * Get model metadata and provenance
   */
  async getModelInfo(): Promise<AIModelInfo | null> {
    try {
      const res = await fetch(`${AI_API_BASE}/model-info`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  /**
   * Primary Roboflow-powered analysis: validates image, extracts landmarks & awaits verification.
   * Automatically compresses oversized images (>3MB) so Vercel serverless payload stays under 4.5MB.
   */
  async validateAndDetect(
    imageSource: File | Blob | string,
    filename: string = 'profile.jpg',
    patientId: string = 'ANON',
    forceReanalyze: boolean = false
  ): Promise<AnalysisApiResponse> {
    const buildFormData = (mode: 'file' | 'base64', payloadData: Blob | string): FormData => {
      const fd = new FormData();
      fd.append('patient_id', patientId);
      if (forceReanalyze) {
        fd.append('force_reanalyze', 'true');
      }
      if (mode === 'base64' || typeof payloadData === 'string') {
        fd.append('image_base64', String(payloadData));
        fd.append('filename', filename);
      } else {
        fd.append('file', payloadData, filename);
      }
      return fd;
    };

    let uploadBlob: Blob | null = null;
    if (typeof imageSource !== 'string') {
      uploadBlob = imageSource;
      const isSupportedMime = ['image/jpeg', 'image/png', 'image/webp'].includes(uploadBlob.type);
      if (uploadBlob.size > 700 * 1024 || !isSupportedMime) {
        try {
          uploadBlob = await downscaleImageBlob(uploadBlob, 1400, 0.86);
        } catch {
          // Fall back to original blob if browser canvas conversion fails
        }
      }
      // Clone into a fresh in-memory Blob so iOS Safari never holds a stale OS photo/camera file handle
      try {
        const buf = await uploadBlob.arrayBuffer();
        uploadBlob = new Blob([buf], { type: uploadBlob.type || 'image/jpeg' });
      } catch {
        // Keep uploadBlob as-is if arrayBuffer read is not needed
      }
    }

    let res: Response;
    try {
      const formData =
        typeof imageSource === 'string'
          ? buildFormData('base64', imageSource)
          : buildFormData('file', uploadBlob!);
      res = await fetch(`${ANALYSIS_API_BASE}/validate-and-detect`, {
        method: 'POST',
        body: formData,
      });
    } catch (firstErr: any) {
      // Retry once via plain base64 FormData (avoids iOS WebKit multipart Blob streaming issues & cold starts)
      try {
        await new Promise((r) => setTimeout(r, 350));
        const b64Payload =
          typeof imageSource === 'string'
            ? imageSource
            : await blobToDataUrl(uploadBlob!);
        const retryForm = buildFormData('base64', b64Payload);
        res = await fetch(`${ANALYSIS_API_BASE}/validate-and-detect`, {
          method: 'POST',
          body: retryForm,
        });
      } catch (retryErr: any) {
        const msg = String(retryErr?.message || firstErr?.message || '');
        if (msg.includes('Load failed') || msg.includes('Failed to fetch')) {
          throw new Error(
            'Could not upload photograph to the AI server (connection reset or image too large). Please check your connection and try again.'
          );
        }
        throw retryErr;
      }
    }

    if (!res.ok) {
      const errText = await res.text();
      let parsedErr: any;
      try {
        parsedErr = JSON.parse(errText);
      } catch {
        parsedErr = { detail: errText };
      }
      throw new Error(parsedErr.detail || `Analysis request failed with status ${res.status}`);
    }

    return await res.json();
  },

  /**
   * Updates a single landmark with new coordinates, preserving original Gemini coords.
   */
  async patchLandmark(
    analysisId: string,
    landmarkId: string,
    coords: { x: number; y: number; editor?: string; notes?: string }
  ): Promise<AnalysisApiResponse> {
    const res = await fetch(`${ANALYSIS_API_BASE}/${analysisId}/landmarks/${landmarkId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        x: coords.x,
        y: coords.y,
        editor: coords.editor || 'Clinician',
        notes: coords.notes || '',
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Failed to update landmark position: ${err}`);
    }

    return await res.json();
  },

  /**
   * Resets landmarks back to original immutable Gemini predictions.
   */
  async resetLandmarksToGemini(analysisId: string): Promise<AnalysisApiResponse> {
    const res = await fetch(`${ANALYSIS_API_BASE}/${analysisId}/reset`, {
      method: 'POST',
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Failed to reset landmarks: ${err}`);
    }

    return await res.json();
  },

  /**
   * Stage 2 -> Stage 3: Approves landmarks and triggers deterministic calculations of all 10 measurements.
   */
  async approveLandmarks(
    analysisId: string,
    doctorId: string = 'Doctor',
    notes: string = ''
  ): Promise<AnalysisApiResponse> {
    const res = await fetch(`${ANALYSIS_API_BASE}/${analysisId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        doctor_id: doctorId,
        notes: notes,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Failed to approve landmarks: ${err}`);
    }

    return await res.json();
  },

  /**
   * Saves camera distance and physical millimeter calibration data.
   */
  async saveCalibration(
    analysisId: string,
    calibration: {
      distance?: number;
      distance_unit?: 'mm' | 'cm' | 'm';
      pixel_per_mm?: number;
      reference_object_type?: string;
      reference_object_size_mm?: number;
      reference_pixel_length?: number;
    }
  ): Promise<AnalysisApiResponse> {
    const res = await fetch(`${ANALYSIS_API_BASE}/${analysisId}/calibration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(calibration),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Failed to save calibration: ${err}`);
    }

    return await res.json();
  },

  /**
   * Triggers deterministic recalculation of all 10 measurements without AI.
   */
  async recalculateAnalysis(analysisId: string): Promise<AnalysisApiResponse> {
    const res = await fetch(`${ANALYSIS_API_BASE}/${analysisId}/recalculate`, {
      method: 'POST',
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Failed to recalculate analysis: ${err}`);
    }

    return await res.json();
  },

  /**
   * Retrieves an analysis record by ID
   */
  async getAnalysisById(analysisId: string): Promise<AnalysisApiResponse | null> {
    try {
      const res = await fetch(`${ANALYSIS_API_BASE}/${analysisId}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  /**
   * Recalculates Profile, Nasolabial, and Nasofrontal Angles after manual landmark repositioning
   */
  async recalculateMeasurements(
    landmarks: Record<string, { x: number; y: number }>,
    imageDimensions: { width: number; height: number },
    contours?: Record<string, [number, number][]>
  ): Promise<RecalculateResult> {
    const aliasMapping: Record<string, string[]> = {
      'GLA': ['GLA', 'G'],
      'N': ['N', 'N_prime'],
      'SN': ['SN', 'Sn'],
      'POG': ['POG', 'Pog_prime'],
      'CM': ['CM', 'Cm'],
      'ULA': ['ULA', 'Ls']
    };

    const payloadLandmarks: Record<string, { x: number; y: number }> = {};
    for (const [canon, aliases] of Object.entries(aliasMapping)) {
      for (const a of aliases) {
        if (landmarks[a]) {
          const rawX = landmarks[a].x;
          const rawY = landmarks[a].y;
          const x = rawX <= 1.0 ? rawX * imageDimensions.width : rawX;
          const y = rawY <= 1.0 ? rawY * imageDimensions.height : rawY;
          payloadLandmarks[canon] = { x, y };
          break;
        }
      }
    }

    const res = await fetch(`${AI_API_BASE}/recalculate-measurements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        landmarks: payloadLandmarks,
        contours: contours || {}
      })
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Recalculation error: ${err}`);
    }

    return await res.json();
  },

  /**
   * Legacy analyze profile endpoint
   */
  async analyzeProfile(file: File | Blob, filename: string, patientId: string = 'ANON'): Promise<AIAnalyzeResponse> {
    const formData = new FormData();
    formData.append('file', file, filename);
    formData.append('patient_id', patientId);

    const res = await fetch(`${AI_API_BASE}/analyze-profile`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`AI inference failed (${res.status}): ${errorText}`);
    }

    return await res.json();
  },

  /**
   * Save expert clinician annotation
   */
  async saveAnnotation(payload: {
    patient_id: string;
    image_filename: string;
    landmarks: Record<string, any>;
    contours?: Record<string, any>;
    evaluator_id?: string;
    notes?: string;
  }): Promise<{ success: boolean; annotation_id: string; message: string }> {
    const res = await fetch(`${AI_API_BASE}/annotations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Annotation storage error: ${err}`);
    }

    return await res.json();
  }
};

async function downscaleImageBlob(blob: Blob, maxEdge: number, quality: number): Promise<Blob> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return blob;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const compressed = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((out) => resolve(out), 'image/jpeg', quality)
    );
    return compressed || blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to encode photograph'));
    reader.readAsDataURL(blob);
  });
}
