export interface RoboflowConfig {
  apiKey: string;
  apiUrl: string;
  workspaceName: string;
  workflowId: string;
  apiKeyTransport: string;
  modelId: string;
  modelVersion: string;
  confidenceThreshold: number;
}

export const LANDMARK_NAMES: Record<string, string> = {
  G: 'Soft-Tissue Glabella',
  N: 'Soft-Tissue Nasion',
  Dor1: 'Nasal Dorsum 1',
  Dor2: 'Nasal Dorsum 2',
  Pn: 'Pronasale',
  C1: 'Columella',
  Sn: 'Subnasale',
  sls: 'Superior Labial Sulcus',
  Ls: 'Labrale Superius',
  Li: 'Labrale Inferius',
  ils: 'Inferior Labial Sulcus',
  Pog: 'Soft-Tissue Pogonion',
  Me1: 'Soft-Tissue Menton',
  Me2: 'Cervical Neck-Throat Point',
};

export const LANDMARK_DESCRIPTIONS: Record<string, string> = {
  G: 'Most prominent anterior point of forehead in glabellar region.',
  N: 'Deepest depression at nasal root along nasofrontal suture line.',
  Dor1: 'Superior nasal dorsum prominence along upper nasal bridge.',
  Dor2: 'Inferior nasal dorsum transition point above supratip break.',
  Pn: 'Most anterior projecting point of the nasal apex (Pronasale).',
  C1: 'Anterior/inferior columellar crest point on underside of nose.',
  Sn: 'Junction where base of nasal columella meets upper lip philtrum.',
  sls: "Point of maximum concavity of superior labial sulcus (Point A' sulcus).",
  Ls: 'Most anterior projecting point on vermilion border of upper lip.',
  Li: 'Most anterior projecting point on vermilion border of lower lip.',
  ils: "Point of maximum concavity of inferior labial sulcus (Point B' sulcus).",
  Pog: 'Most forward-projecting point of soft-tissue chin button.',
  Me1: 'Inferior-most point on soft-tissue chin button (Menton).',
  Me2: 'Deepest cervical inflection point under submental throat line.',
};

export const ROBOFLOW_KEYPOINT_INDEX_MAP: string[] = [
  'G',    // 0
  'N',    // 1
  'Dor1', // 2
  'Dor2', // 3
  'Pn',   // 4
  'C1',   // 5
  'Sn',   // 6
  'sls',  // 7
  'Ls',   // 8
  'Li',   // 9
  'ils',  // 10
  'Pog',  // 11
  'Me1',  // 12
  'Me2',  // 13
];

export const ROBOFLOW_CLASS_ALIASES: Record<string, string> = {
  g: 'G', gla: 'G', glabella: 'G', soft_tissue_glabella: 'G',
  n: 'N', n_prime: 'N', nasion: 'N', soft_tissue_nasion: 'N',
  dor1: 'Dor1', dorsum1: 'Dor1', nasal_dorsum_1: 'Dor1',
  dor2: 'Dor2', dorsum2: 'Dor2', nasal_dorsum_2: 'Dor2',
  pn: 'Pn', prn: 'Pn', nt: 'Pn', pronasale: 'Pn', nasal_tip: 'Pn',
  c1: 'C1', cm: 'C1', columella: 'C1',
  sn: 'Sn', subnasale: 'Sn',
  sls: 'sls', a_prime: 'sls', superior_labial_sulcus: 'sls',
  ls: 'Ls', ula: 'Ls', labrale_superius: 'Ls', upper_lip: 'Ls',
  li: 'Li', lla: 'Li', labrale_inferius: 'Li', lower_lip: 'Li',
  ils: 'ils', b_prime: 'ils', inferior_labial_sulcus: 'ils',
  pog: 'Pog', pog_prime: 'Pog', pogonion: 'Pog', soft_tissue_pogonion: 'Pog',
  me1: 'Me1', me: 'Me1', me_prime: 'Me1', menton: 'Me1', soft_tissue_menton: 'Me1',
  me2: 'Me2', c: 'Me2', ntp: 'Me2', cervical: 'Me2', neck_throat: 'Me2', throat_point: 'Me2',
};

export function getRoboflowEnvConfig(): RoboflowConfig {
  const threshold = Number.parseFloat(process.env.ROBOFLOW_CONFIDENCE_THRESHOLD || '0.40');
  return {
    apiKey: (process.env.ROBOFLOW_API_KEY || '').trim(),
    apiUrl: (process.env.ROBOFLOW_API_URL || 'https://serverless.roboflow.com').trim().replace(/\/+$/, ''),
    workspaceName: (process.env.ROBOFLOW_WORKSPACE_NAME || '').trim(),
    workflowId: (process.env.ROBOFLOW_WORKFLOW_ID || '').trim(),
    apiKeyTransport: (process.env.ROBOFLOW_API_KEY_TRANSPORT || 'header').trim().toLowerCase(),
    modelId: (process.env.ROBOFLOW_MODEL_ID || 'latera-face-landmark-detection').trim(),
    modelVersion: (process.env.ROBOFLOW_MODEL_VERSION || '2').trim(),
    confidenceThreshold: Number.isFinite(threshold) ? threshold : 0.4,
  };
}

export function isRoboflowConfigured(cfg: RoboflowConfig): boolean {
  return Boolean(cfg.apiKey && !cfg.apiKey.startsWith('your_'));
}

export function getModelMetadata(cfg: RoboflowConfig) {
  const configured = isRoboflowConfigured(cfg);
  const isWorkflow = Boolean(configured && cfg.workspaceName && cfg.workflowId);
  return {
    model_id: isWorkflow
      ? `Roboflow-${cfg.workflowId.slice(0, 24)}`
      : configured
      ? `Roboflow-${cfg.modelId}-v${cfg.modelVersion}`
      : 'Roboflow-Unconfigured',
    model_name: isWorkflow
      ? `Roboflow Workflow (${cfg.workspaceName})`
      : `Roboflow ${cfg.modelId} (v${cfg.modelVersion})`,
    architecture: isWorkflow
      ? 'Roboflow Serverless Workflow (RF-DETR Keypoint)'
      : 'Roboflow Hosted Inference API',
    provenance: isWorkflow
      ? `Roboflow Workflow: ${cfg.workflowId}`
      : 'Roboflow Hosted Keypoint Inference API',
    is_deep_learning_active: configured,
    roboflow_configured: configured,
    roboflow_model_id: cfg.modelId,
    roboflow_model_version: cfg.modelVersion,
    roboflow_api_url: cfg.apiUrl,
    roboflow_workspace_name: cfg.workspaceName,
    roboflow_workflow_id: cfg.workflowId,
  };
}

export interface ParsedImageInfo {
  mime: string;
  width: number | null;
  height: number | null;
}

export function inspectImageBytes(bytes: Uint8Array): ParsedImageInfo {
  if (bytes.length < 12) {
    throw new Error('File is too small to be a valid image format.');
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR width/height at offsets 16..24
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const width = bytes.length >= 24 ? view.getUint32(16, false) : null;
    const height = bytes.length >= 24 ? view.getUint32(20, false) : null;
    return { mime: 'image/png', width, height };
  }

  // JPEG: FF D8 FF, scan SOF markers for width/height
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    let offset = 2;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    while (offset + 8 < bytes.length) {
      if (bytes[offset] !== 0xff) break;
      const marker = bytes[offset + 1];
      offset += 2;
      if (marker === 0xd8 || marker === 0xd9) continue;
      if (offset + 2 > bytes.length) break;
      const segLen = view.getUint16(offset, false);
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        if (offset + 7 <= bytes.length) {
          const height = view.getUint16(offset + 3, false);
          const width = view.getUint16(offset + 5, false);
          return { mime: 'image/jpeg', width, height };
        }
      }
      if (segLen < 2) break;
      offset += segLen;
    }
    return { mime: 'image/jpeg', width: null, height: null };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    let width: number | null = null;
    let height: number | null = null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.length >= 30 && bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38) {
      if (bytes[15] === 0x58) {
        // VP8X
        width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
        height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      } else if (bytes[15] === 0x20 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
        // VP8
        width = view.getUint16(26, true) & 0x3fff;
        height = view.getUint16(28, true) & 0x3fff;
      } else if (bytes[15] === 0x4c && bytes[20] === 0x2f) {
        // VP8L
        const bits = view.getUint32(21, true);
        width = (bits & 0x3fff) + 1;
        height = ((bits >> 14) & 0x3fff) + 1;
      }
    }
    return { mime: 'image/webp', width, height };
  }

  throw new Error('Unsupported or corrupt image format. Accepted formats: JPEG, PNG, WebP.');
}

function resolveCanonicalId(classId?: number | null, rawClass?: string): string | null {
  if (typeof classId === 'number' && classId >= 0 && classId < ROBOFLOW_KEYPOINT_INDEX_MAP.length) {
    return ROBOFLOW_KEYPOINT_INDEX_MAP[classId];
  }
  const normalized = (rawClass || '').toLowerCase().trim();
  if (normalized.startsWith('kp_')) {
    const idx = Number.parseInt(normalized.replace('kp_', ''), 10);
    if (Number.isFinite(idx) && idx >= 0 && idx < ROBOFLOW_KEYPOINT_INDEX_MAP.length) {
      return ROBOFLOW_KEYPOINT_INDEX_MAP[idx];
    }
  }
  if (ROBOFLOW_CLASS_ALIASES[normalized]) {
    return ROBOFLOW_CLASS_ALIASES[normalized];
  }
  if (rawClass && LANDMARK_NAMES[rawClass]) {
    return rawClass;
  }
  return null;
}

export interface DetectedLandmarkPayload {
  id: string;
  name: string;
  x: number;
  y: number;
  x_normalized: number;
  y_normalized: number;
  confidence: number;
  visibility: 'visible';
  status: 'detected';
  is_uncertain: boolean;
  is_ai_detected: boolean;
  is_manually_corrected: boolean;
  anatomical_description: string;
  source: string;
}

function buildLandmarkObject(
  canonId: string,
  px: number,
  py: number,
  conf: number,
  imgW: number,
  imgH: number,
  source: string
): DetectedLandmarkPayload {
  const nx = Math.max(0, Math.min(1, imgW > 0 ? Number((px / imgW).toFixed(4)) : 0.5));
  const ny = Math.max(0, Math.min(1, imgH > 0 ? Number((py / imgH).toFixed(4)) : 0.5));
  return {
    id: canonId,
    name: LANDMARK_NAMES[canonId] || canonId,
    x: Number(px.toFixed(2)),
    y: Number(py.toFixed(2)),
    x_normalized: nx,
    y_normalized: ny,
    confidence: Number(conf.toFixed(3)),
    visibility: 'visible',
    status: 'detected',
    is_uncertain: conf < 0.7,
    is_ai_detected: true,
    is_manually_corrected: false,
    anatomical_description: LANDMARK_DESCRIPTIONS[canonId] || '',
    source,
  };
}

export function buildContoursFromLandmarks(
  landmarks: Record<string, DetectedLandmarkPayload>
): Record<string, [number, number][]> {
  const pt = (key: string): [number, number] | null => {
    const lm = landmarks[key];
    return lm ? [Number(lm.x.toFixed(2)), Number(lm.y.toFixed(2))] : null;
  };

  const contours: Record<string, [number, number][]> = {};
  const g = pt('G');
  const n = pt('N');
  const dor1 = pt('Dor1');
  const dor2 = pt('Dor2');
  const pn = pt('Pn');
  const sn = pt('Sn');
  const sls = pt('sls');
  const ls = pt('Ls');
  const li = pt('Li');
  const ils = pt('ils');
  const pog = pt('Pog');
  const me1 = pt('Me1');
  const me2 = pt('Me2');

  if (g && n) contours.forehead = [g, n];
  if (n && dor1 && dor2 && pn) contours.nasal_dorsum = [n, dor1, dor2, pn];
  else if (n && pn) contours.nasal_dorsum = [n, pn];
  if (sn && sls && ls) contours.maxillary_sulcus = [sn, sls, ls];
  if (li && ils && pog) contours.mandibular_sulcus = [li, ils, pog];
  if (pog && me1) contours.chin = [pog, me1];
  if (me1 && me2) contours.neck = [me1, me2];

  return contours;
}

export async function runRoboflowDetection(params: {
  base64Image: string;
  fallbackWidth: number;
  fallbackHeight: number;
  forceReanalyze?: boolean;
}): Promise<{
  landmarks: Record<string, DetectedLandmarkPayload>;
  width: number;
  height: number;
}> {
  const cfg = getRoboflowEnvConfig();
  if (!isRoboflowConfigured(cfg)) {
    throw new Error('ROBOFLOW_API_KEY is not configured in environment variables.');
  }

  let width = params.fallbackWidth;
  let height = params.fallbackHeight;

  // 1. Try Roboflow Serverless Workflow API
  if (cfg.workspaceName && cfg.workflowId) {
    const workflowUrl = `${cfg.apiUrl}/${cfg.workspaceName}/workflows/${cfg.workflowId}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const payload: Record<string, unknown> = {
      use_cache: !params.forceReanalyze,
      enable_profiling: false,
      inputs: {
        image: {
          type: 'base64',
          value: params.base64Image,
        },
      },
    };
    if (cfg.apiKeyTransport === 'legacy') {
      payload.api_key = cfg.apiKey;
    } else {
      headers['Authorization'] = `Bearer ${cfg.apiKey}`;
    }

    const wfRes = await fetch(workflowUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (wfRes.ok) {
      const wfData: any = await wfRes.json();
      const first = Array.isArray(wfData) ? wfData[0] : wfData;
      const predictionsBlock = first?.predictions ?? first;
      if (predictionsBlock?.image?.width && predictionsBlock?.image?.height) {
        width = Number(predictionsBlock.image.width);
        height = Number(predictionsBlock.image.height);
      }

      const predsList: any[] = Array.isArray(predictionsBlock?.predictions)
        ? predictionsBlock.predictions
        : Array.isArray(predictionsBlock)
        ? predictionsBlock
        : [];

      const keypointDets = predsList
        .filter((d) => Array.isArray(d?.keypoints) && d.keypoints.length > 0)
        .sort((a, b) => {
          const lenDiff = (b.keypoints?.length || 0) - (a.keypoints?.length || 0);
          if (lenDiff !== 0) return lenDiff;
          return Number(b?.confidence ?? 0) - Number(a?.confidence ?? 0);
        });
      const detsToParse = keypointDets.length > 0 ? [keypointDets[0]] : predsList;

      const landmarks: Record<string, DetectedLandmarkPayload> = {};
      for (const det of detsToParse) {
        const keypoints = Array.isArray(det?.keypoints) ? det.keypoints : [];
        for (const kp of keypoints) {
          const canonId = resolveCanonicalId(kp?.class_id, kp?.class);
          if (!canonId || !LANDMARK_NAMES[canonId]) continue;
          const px = Number(kp?.x ?? 0);
          const py = Number(kp?.y ?? 0);
          const conf = Number(kp?.confidence ?? 0.95);
          landmarks[canonId] = buildLandmarkObject(
            canonId,
            px,
            py,
            conf,
            width,
            height,
            'roboflow-serverless-workflow'
          );
        }

        // Also handle object-detection style direct class predictions if keypoints array is absent
        if (keypoints.length === 0 && det?.class) {
          const canonId = resolveCanonicalId(det?.class_id, det?.class);
          if (canonId && LANDMARK_NAMES[canonId]) {
            landmarks[canonId] = buildLandmarkObject(
              canonId,
              Number(det?.x ?? 0),
              Number(det?.y ?? 0),
              Number(det?.confidence ?? 0.95),
              width,
              height,
              'roboflow-serverless-workflow'
            );
          }
        }
      }

      if (Object.keys(landmarks).length > 0) {
        return { landmarks, width, height };
      }
    }
  }

  // 2. Fallback: Standard Roboflow Hosted Inference REST API
  const restUrl = `${cfg.apiUrl}/${cfg.modelId}/${cfg.modelVersion}?api_key=${encodeURIComponent(
    cfg.apiKey
  )}&confidence=${encodeURIComponent(String(cfg.confidenceThreshold))}`;

  const restRes = await fetch(restUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.base64Image,
  });

  if (!restRes.ok) {
    const errText = await restRes.text();
    throw new Error(`Roboflow inference failed (${restRes.status}): ${errText}`);
  }

  const restData: any = await restRes.json();
  if (restData?.image?.width && restData?.image?.height) {
    width = Number(restData.image.width);
    height = Number(restData.image.height);
  }

  const predictions: any[] = Array.isArray(restData?.predictions) ? restData.predictions : [];
  const landmarks: Record<string, DetectedLandmarkPayload> = {};

  for (const pred of predictions) {
    if (Array.isArray(pred?.keypoints) && pred.keypoints.length > 0) {
      for (const kp of pred.keypoints) {
        const canonId = resolveCanonicalId(kp?.class_id, kp?.class);
        if (!canonId || !LANDMARK_NAMES[canonId]) continue;
        landmarks[canonId] = buildLandmarkObject(
          canonId,
          Number(kp?.x ?? 0),
          Number(kp?.y ?? 0),
          Number(kp?.confidence ?? 0.95),
          width,
          height,
          'roboflow-rest-api'
        );
      }
    } else {
      const canonId = resolveCanonicalId(pred?.class_id, pred?.class);
      if (!canonId || !LANDMARK_NAMES[canonId]) continue;
      landmarks[canonId] = buildLandmarkObject(
        canonId,
        Number(pred?.x ?? 0),
        Number(pred?.y ?? 0),
        Number(pred?.confidence ?? 0.95),
        width,
        height,
        'roboflow-rest-api'
      );
    }
  }

  return { landmarks, width, height };
}
