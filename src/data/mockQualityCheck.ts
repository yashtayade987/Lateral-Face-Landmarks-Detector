import { ImageQualityCheck } from '../types/analysis';

export function generateDefaultQualityCheck(hasMinorWarning: boolean = false): ImageQualityCheck {
  return {
    overallStatus: hasMinorWarning ? 'warning' : 'passed',
    confidenceScore: hasMinorWarning ? 88 : 96,
    items: {
      lateralProfileVisible: {
        id: 'lat_prof',
        label: 'True Lateral Profile Alignment',
        description: 'Profile aspect angle within ±3° of true perpendicular lateral perspective.',
        status: 'passed',
        score: 98,
        notes: 'True sagittal orientation confirmed.'
      },
      faceClearlyVisible: {
        id: 'face_vis',
        label: 'Facial Field Cleared',
        description: 'No hair occlusion over temple, brow, cheek or cervical neck area.',
        status: 'passed',
        score: 95,
        notes: 'Forehead and ear exposed.'
      },
      anatomicalRegionsVisible: {
        id: 'anat_vis',
        label: 'Key Anatomical Boundaries',
        description: 'Forehead, nasal complex, upper/lower vermilion, and soft pogonion visible.',
        status: 'passed',
        score: 96,
        notes: 'All 10 anatomical landmark loci detectable.'
      },
      neckRegionVisible: {
        id: 'neck_vis',
        label: 'Submental & Cervical View',
        description: 'Throat-neck junction (Cervical C) accessible without collar obstruction.',
        status: hasMinorWarning ? 'warning' : 'passed',
        score: hasMinorWarning ? 78 : 92,
        notes: hasMinorWarning ? 'Slight shadow near neck-throat junction. High-contrast landmark detection engaged.' : 'Throat angle clearly demarcated.'
      },
      neutralFacialExpression: {
        id: 'neutral_exp',
        label: 'Neutral Facial Expression',
        description: 'Lips in relaxed contact without mentalis strain or smile grimacing.',
        status: 'passed',
        score: 94,
        notes: 'Relaxed lip posture observed.'
      },
      naturalHeadPosition: {
        id: 'nhp_pos',
        label: 'Natural Head Position (NHP)',
        description: 'Visual axis horizontal; natural head tilt verified against reference line.',
        status: 'passed',
        score: 96,
        notes: 'Aligned with true horizontal plane.'
      },
      minimalDistortion: {
        id: 'min_dist',
        label: 'Perspective & Lens Geometry',
        description: 'Captured with standard focal length (>85mm equivalent) without wide-angle barrel distortion.',
        status: 'passed',
        score: 97,
        notes: 'No spherical deformation detected.'
      },
      suitableLighting: {
        id: 'suit_light',
        label: 'Lighting & Shadow Uniformity',
        description: 'Homogeneous contrast along soft-tissue profile contour without rim burnout.',
        status: 'passed',
        score: 93,
        notes: 'Adequate edge contrast along profile curve.'
      }
    },
    warnings: hasMinorWarning 
      ? ['Minor submental shadow detected; ensure neckline is cleared for highest cervical point accuracy.']
      : []
  };
}

