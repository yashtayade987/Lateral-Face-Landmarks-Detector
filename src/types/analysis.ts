import { FacialLandmark, LandmarkKey, ContourPath } from './landmark';
import { MeasurementResult } from './measurement';
import { Patient } from './patient';

export type QualityState = 'passed' | 'warning' | 'pending' | 'failed';

export interface ImageQualityItem {
  id: string;
  label: string;
  description: string;
  status: QualityState;
  score?: number; // 0-100%
  notes?: string;
}

export interface ImageQualityCheck {
  overallStatus: QualityState;
  confidenceScore: number; // 0 - 100
  items: {
    lateralProfileVisible: ImageQualityItem;
    faceClearlyVisible: ImageQualityItem;
    anatomicalRegionsVisible: ImageQualityItem; // Forehead, nose, lips, chin
    neckRegionVisible: ImageQualityItem;
    neutralFacialExpression: ImageQualityItem;
    naturalHeadPosition: ImageQualityItem;
    minimalDistortion: ImageQualityItem;
    suitableLighting: ImageQualityItem;
  };
  warnings: string[];
}

export type AnalysisStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'rejected' | 'awaiting_approval';

export interface LandmarkEditEvent {
  id?: number;
  landmark_id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  editor?: string;
  notes?: string;
  timestamp: string;
}

export interface AnalysisProgress {
  stage: 1 | 2 | 3 | 4 | 5;
  stageName: string;
  percent: number;
  description: string;
}

export interface FacialAnalysis {
  id: string; // e.g. "AN-8924"
  patientId: string;
  patient: Patient;
  doctorId?: string;
  doctorName?: string;
  institution?: string;
  imageUrl: string;
  imageDimensions: {
    width: number;
    height: number;
  };
  fileSizeKb: number;
  fileName: string;
  status: AnalysisStatus;
  createdAt: string;
  completedAt?: string;
  modelVersion: string; // e.g. "CephaResNet-v2.4-sim" or "Gemini 2.5 Flash"
  isSimulated: boolean;
  detectedLandmarksCount: number;
  landmarks: Record<LandmarkKey, FacialLandmark>;
  originalAiLandmarks?: Record<string, FacialLandmark>;
  contourPaths: Record<string, ContourPath>;
  measurements: MeasurementResult[];
  imageQuality: ImageQualityCheck;
  processingTimeMs: number;
  clinicalNotes?: string;
  manualCorrectionStatus?: boolean;
  editHistory?: LandmarkEditEvent[];
  rejectionReasons?: string[];
  instructionsForBetterPhotograph?: string[];
  isApproved?: boolean;
  approvedBy?: string;
  approvedAt?: string;
  approvalRevision?: number;
  cameraMetadata?: {
    distance?: number;
    distanceUnit?: 'mm' | 'cm' | 'm';
  };
  calibrationData?: {
    pixel_per_mm?: number;
    reference_object_type?: string;
    reference_object_size_mm?: number;
    reference_pixel_length?: number;
    calibrated_at?: string;
  };
}

