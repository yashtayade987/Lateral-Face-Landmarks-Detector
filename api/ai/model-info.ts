import { getModelMetadata, getRoboflowEnvConfig, LANDMARK_NAMES } from '../_lib/roboflow.js';

export async function GET() {
  const cfg = getRoboflowEnvConfig();
  const meta = getModelMetadata(cfg);
  return Response.json(
    {
      ...meta,
      training_dataset: 'Bhawna Gautam et al. (IJCPD 2019) Preschool Photogrammetry',
      target_landmarks: Object.keys(LANDMARK_NAMES),
      license: 'Clinical Research & Interceptive Orthodontic Study License',
      disclaimer:
        'All soft-tissue landmark localizations and differential angles are for clinical screening and research assessment. Medical decisions require professional orthodontic correlation.',
    },
    { status: 200 }
  );
}
