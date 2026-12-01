import {
  buildContoursFromLandmarks,
  getModelMetadata,
  getRoboflowEnvConfig,
  inspectImageBytes,
  isRoboflowConfigured,
  runRoboflowDetection,
} from '../_lib/roboflow.js';

export async function POST(request: Request) {
  try {
    const cfg = getRoboflowEnvConfig();
    if (!isRoboflowConfigured(cfg)) {
      return Response.json(
        {
          detail:
            'ROBOFLOW_API_KEY is not configured. Add ROBOFLOW_API_KEY in Vercel Project Settings -> Environment Variables.',
        },
        { status: 500 }
      );
    }

    const contentType = request.headers.get('content-type') || '';
    let imageBytes: Uint8Array | null = null;
    let base64Image = '';
    let filename = 'profile.jpg';
    let patientId = 'ANON';
    let forceReanalyze = false;
    let clientWidth = 800;
    let clientHeight = 1000;

    if (contentType.includes('application/json')) {
      const body: any = await request.json();
      patientId = String(body.patient_id || 'ANON');
      filename = String(body.filename || 'profile.jpg');
      forceReanalyze = Boolean(body.force_reanalyze);
      if (body.width) clientWidth = Number(body.width) || 800;
      if (body.height) clientHeight = Number(body.height) || 1000;
      if (typeof body.image_base64 === 'string' && body.image_base64) {
        const raw = body.image_base64.includes(',')
          ? body.image_base64.split(',', 2)[1]
          : body.image_base64;
        base64Image = raw;
        imageBytes = new Uint8Array(Buffer.from(raw, 'base64'));
      }
    } else {
      const formData = await request.formData();
      patientId = String(formData.get('patient_id') || 'ANON');
      forceReanalyze = String(formData.get('force_reanalyze') || '') === 'true';
      const wVal = formData.get('width');
      const hVal = formData.get('height');
      if (wVal) clientWidth = Number(wVal) || 800;
      if (hVal) clientHeight = Number(hVal) || 1000;

      const fileEntry = formData.get('file');
      const b64Entry = formData.get('image_base64');
      const fnameEntry = formData.get('filename');

      if (fileEntry && typeof fileEntry !== 'string') {
        const arrayBuf = await fileEntry.arrayBuffer();
        imageBytes = new Uint8Array(arrayBuf);
        base64Image = Buffer.from(arrayBuf).toString('base64');
        filename = (fileEntry as File).name || String(fnameEntry || 'profile.jpg');
      } else if (typeof b64Entry === 'string' && b64Entry.length > 0) {
        const raw = b64Entry.includes(',') ? b64Entry.split(',', 2)[1] : b64Entry;
        base64Image = raw;
        imageBytes = new Uint8Array(Buffer.from(raw, 'base64'));
        filename = String(fnameEntry || 'camera_capture.jpg');
      }
    }

    if (!imageBytes || imageBytes.length === 0 || !base64Image) {
      return Response.json(
        { detail: 'No photograph provided (upload a file or send base64 image).' },
        { status: 400 }
      );
    }

    let parsedInfo;
    try {
      parsedInfo = inspectImageBytes(imageBytes);
    } catch (err: any) {
      return Response.json({ detail: err?.message || 'Invalid image format.' }, { status: 400 });
    }

    const fallbackW = parsedInfo.width || clientWidth;
    const fallbackH = parsedInfo.height || clientHeight;

    const detection = await runRoboflowDetection({
      base64Image,
      fallbackWidth: fallbackW,
      fallbackHeight: fallbackH,
      forceReanalyze,
    });

    const detectedCount = Object.keys(detection.landmarks).length;
    const analysisId = `AN-${Math.random().toString(16).slice(2, 10).toUpperCase()}`;
    const now = new Date().toISOString();
    const modelInfo = getModelMetadata(cfg);

    if (detectedCount === 0) {
      return Response.json(
        {
          id: analysisId,
          patient_id: patientId,
          filename,
          dimensions: { width: detection.width, height: detection.height },
          model_info: modelInfo,
          analysis_status: 'rejected',
          image_validation: {
            face_detected: false,
            orientation: 'UNKNOWN',
            is_valid: false,
            quality_score: 0.25,
            rejection_reasons: [
              'Roboflow model did not detect lateral soft-tissue facial profile keypoints in this photograph.',
            ],
            warnings: [],
          },
          original_ai_landmarks: {},
          current_landmarks: {},
          contours: {},
          measurements: {},
          is_approved: false,
          manual_correction_status: false,
          rejection_reasons: [
            'No lateral facial profile landmarks could be localized by Roboflow.',
          ],
          instructions_for_better_photograph: [
            'Capture a clear 90-degree lateral profile photograph under even lighting.',
            'Ensure forehead, nose, lips, chin, and submental neck contour are fully visible.',
            'Avoid frontal, three-quarter, or heavily occluded views.',
          ],
          created_at: now,
        },
        { status: 200 }
      );
    }

    const contours = buildContoursFromLandmarks(detection.landmarks);

    return Response.json(
      {
        id: analysisId,
        patient_id: patientId,
        filename,
        dimensions: { width: detection.width, height: detection.height },
        model_info: modelInfo,
        analysis_status: 'awaiting_approval',
        image_validation: {
          face_detected: true,
          orientation: 'TRUE_LATERAL',
          is_valid: true,
          quality_score: 0.96,
          rejection_reasons: [],
          warnings: [],
        },
        original_ai_landmarks: detection.landmarks,
        current_landmarks: detection.landmarks,
        landmarks: detection.landmarks,
        contours,
        measurements: {},
        is_approved: false,
        manual_correction_status: false,
        review_reasons: [],
        created_at: now,
      },
      { status: 200 }
    );
  } catch (err: any) {
    return Response.json(
      { detail: err?.message || 'Roboflow analysis execution failed.' },
      { status: 500 }
    );
  }
}
