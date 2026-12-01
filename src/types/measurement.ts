import { LandmarkKey } from './landmark';

export type MeasurementId = 
  | 'profile_angle'
  | 'nasolabial_angle'
  | 'nasofrontal_angle'
  | 'nasofacial_angle'
  | 'nasomental_angle'
  | 'mentocervical_angle'
  | 'maxillary_sulcus_contour'
  | 'mandibular_sulcus_contour'
  | 'throat_length'
  | 'lip_projections';

export type MeasurementType = 'angle' | 'linear' | 'contour';

export type MeasurementStatus = 
  | 'within_norm'
  | 'borderline'
  | 'deviated'
  | 'review_recommended'
  | 'uncalibrated';

export interface ReferenceData {
  paperTitle: string;
  citation: string;
  cohort: string;
  mean: number;
  stdDev: number;
  ci95: [number, number];
  maleMean?: number;
  maleStdDev?: number;
  femaleMean?: number;
  femaleStdDev?: number;
  unit: string;
}

export interface SubMeasurement {
  id: string;
  name: string;
  value: number;
  unit: string;
  referenceMean: number;
  referenceStdDev: number;
  difference: number;
  status: MeasurementStatus;
  confidence: number;
  landmarkIds: LandmarkKey[];
}

export interface MeasurementResult {
  id: MeasurementId;
  order: number;
  name: string;
  type: MeasurementType;
  value: number;
  unit: '°' | 'mm';
  confidence: number; // 0 to 1
  status: MeasurementStatus;
  explanation: string;
  clinicalSignificance: string;
  anatomicalLandmarks: LandmarkKey[];
  referenceLines: {
    start: LandmarkKey;
    end: LandmarkKey;
    style?: 'solid' | 'dashed' | 'dotted';
    color?: string;
  }[];
  contourId?: string; // For sulcus contour visualization
  referenceData?: ReferenceData;
  differenceFromNorm?: number; // Calculated value - reference mean
  subMeasurements?: SubMeasurement[]; // Used for Lip Projections (Upper and Lower)
}

export interface MeasurementDefinition {
  id: MeasurementId;
  number: number;
  name: string;
  type: MeasurementType;
  unit: '°' | 'mm';
  definition: string;
  anatomicalPoints: LandmarkKey[];
  calculationFormula: string;
  clinicalRelevance: string;
  researchNormPreschool: {
    mean: number;
    stdDev: number;
    boys: number;
    girls: number;
    unit: string;
    source: string;
  };
  figureDiagramUrl?: string;
}

