import { FacialLandmark, LandmarkKey } from '../types/landmark';

export interface LandmarkMetadata {
  id: LandmarkKey;
  label: string;
  abbreviation: string;
  anatomicalName: string;
  description: string;
  category: 'cranial' | 'nasal' | 'oral' | 'chin' | 'cervical';
  defaultNormalizedPos: { x: number; y: number };
}

/**
 * Master 10 Orthodontic Soft-Tissue Anatomical Landmarks
 * Conforming strictly to Bhawna Gautam et al., IJCPD 2019 and Master Prompt specifications.
 */
export const ANATOMICAL_LANDMARKS: LandmarkMetadata[] = [
  {
    id: 'GLA',
    label: 'Soft-Tissue Glabella',
    abbreviation: 'GLA',
    anatomicalName: 'Soft-Tissue Glabella (G)',
    description: 'Most prominent anterior point of the forehead in the midsagittal glabellar region.',
    category: 'cranial',
    defaultNormalizedPos: { x: 0.48, y: 0.22 }
  },
  {
    id: 'N',
    label: 'Soft-Tissue Nasion',
    abbreviation: 'N',
    anatomicalName: 'Soft-Tissue Nasion (N\')',
    description: 'Deepest soft-tissue concavity at the bridge of the nose along the nasofrontal suture line.',
    category: 'nasal',
    defaultNormalizedPos: { x: 0.50, y: 0.33 }
  },
  {
    id: 'NT',
    label: 'Nasal Tip (Pronasale)',
    abbreviation: 'NT',
    anatomicalName: 'Pronasale / Nasal Tip (Prn)',
    description: 'Most prominent anterior projection point of the nasal apex.',
    category: 'nasal',
    defaultNormalizedPos: { x: 0.61, y: 0.51 }
  },
  {
    id: 'CM',
    label: 'Columella Point',
    abbreviation: 'CM',
    anatomicalName: 'Columella Crest Point (Cm)',
    description: 'Most anterior / convex midpoint of the columella of the nose.',
    category: 'nasal',
    defaultNormalizedPos: { x: 0.55, y: 0.55 }
  },
  {
    id: 'SN',
    label: 'Subnasale',
    abbreviation: 'SN',
    anatomicalName: 'Subnasale Point (Sn)',
    description: 'Junction point where the columella of the nose meets the philtrum of the upper lip.',
    category: 'oral',
    defaultNormalizedPos: { x: 0.51, y: 0.58 }
  },
  {
    id: 'ULA',
    label: 'Upper Lip Anterior',
    abbreviation: 'ULA',
    anatomicalName: 'Labrale Superius (Ls)',
    description: 'Most anterior prominent point of the upper lip vermilion margin.',
    category: 'oral',
    defaultNormalizedPos: { x: 0.55, y: 0.66 }
  },
  {
    id: 'LLA',
    label: 'Lower Lip Anterior',
    abbreviation: 'LLA',
    anatomicalName: 'Labrale Inferius (Li)',
    description: 'Most anterior prominent point of the lower lip vermilion margin.',
    category: 'oral',
    defaultNormalizedPos: { x: 0.54, y: 0.70 }
  },
  {
    id: 'POG',
    label: 'Soft-Tissue Pogonion',
    abbreviation: 'POG',
    anatomicalName: 'Soft-Tissue Pogonion (Pog\')',
    description: 'Most prominent anterior projection point of the soft-tissue chin button.',
    category: 'chin',
    defaultNormalizedPos: { x: 0.56, y: 0.82 }
  },
  {
    id: 'ME',
    label: 'Soft-Tissue Menton',
    abbreviation: 'ME',
    anatomicalName: 'Soft-Tissue Menton (Me\')',
    description: 'Lowest inferior point on the soft-tissue contour of the chin button.',
    category: 'chin',
    defaultNormalizedPos: { x: 0.53, y: 0.89 }
  },
  {
    id: 'NTP',
    label: 'Neck-Throat Point',
    abbreviation: 'NTP',
    anatomicalName: 'Cervical / Neck-Throat Point (C)',
    description: 'Point of maximum curvature at the junction of the submental throat line and neck column.',
    category: 'cervical',
    defaultNormalizedPos: { x: 0.35, y: 0.95 }
  }
];

export function generateDefaultLandmarks(variationMultiplier: number = 0): Record<LandmarkKey, FacialLandmark> {
  const result: Partial<Record<LandmarkKey, FacialLandmark>> = {};

  ANATOMICAL_LANDMARKS.forEach((meta) => {
    // Add realistic subtle micro-variations for testing
    const jitterX = variationMultiplier * (Math.sin(meta.id.charCodeAt(0)) * 0.01);
    const jitterY = variationMultiplier * (Math.cos(meta.id.charCodeAt(0)) * 0.01);

    result[meta.id] = {
      id: meta.id,
      label: meta.label,
      abbreviation: meta.abbreviation,
      anatomicalName: meta.anatomicalName,
      description: meta.description,
      category: meta.category,
      x: Math.min(0.95, Math.max(0.05, meta.defaultNormalizedPos.x + jitterX)),
      y: Math.min(0.95, Math.max(0.05, meta.defaultNormalizedPos.y + jitterY)),
      confidence: 0.95 + (Math.sin(meta.id.charCodeAt(0) * 3) * 0.03),
      isUncertain: false,
      isAiDetected: true,
      isManuallyCorrected: false
    };
  });

  return result as Record<LandmarkKey, FacialLandmark>;
}
