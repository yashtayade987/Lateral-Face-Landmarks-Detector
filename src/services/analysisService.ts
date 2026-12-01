import { FacialAnalysis, AnalysisProgress, ImageQualityCheck } from '../types/analysis';
import { INITIAL_ANALYSES } from '../data/mockAnalyses';
import { generateDefaultLandmarks } from '../data/landmarksConfig';
import { generateMeasurementsForPatient } from '../data/mockMeasurements';
import { generateDefaultContours } from '../data/mockContourPaths';
import { generateDefaultQualityCheck } from '../data/mockQualityCheck';
import { patientService } from './patientService';
import { API_CONFIG, apiClient } from './apiClient';
import { Patient } from '../types/patient';
import { aiService } from './aiService';
import { FacialLandmark, LandmarkKey } from '../types/landmark';
import { computeDeterministicMeasurements } from '../utils/measurementCalculator';

const STORAGE_KEY = 'cephametrix_analyses_v3';

function getStoredAnalyses(): FacialAnalysis[] {
  try {
    // Purge outdated v1/v2 corrupted caches if present
    localStorage.removeItem('cephametrix_analyses_v1');
    localStorage.removeItem('cephametrix_analyses_v2');

    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: FacialAnalysis[] = JSON.parse(raw);
      return parsed.map((item) => {
        if (!item.doctorId) {
          const seed = INITIAL_ANALYSES.find((init) => init.id === item.id);
          if (seed) {
            return {
              ...item,
              doctorId: seed.doctorId,
              doctorName: seed.doctorName,
              institution: seed.institution,
              isApproved: item.isApproved ?? seed.isApproved,
            };
          }
        }
        return item;
      });
    }
  } catch (e) {
    console.warn('Failed to parse cached analyses from localStorage', e);
  }
  return INITIAL_ANALYSES;
}

function saveStoredAnalyses(analyses: FacialAnalysis[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(analyses));
  } catch (e) {
    // Handle localStorage ~5MB quota overflow gracefully by trimming older entries
    try {
      const trimmed = analyses.slice(0, 6).map((item, idx) =>
        idx === 0 || !item.imageUrl?.startsWith('data:')
          ? item
          : { ...item, imageUrl: '' }
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (innerErr) {
      console.warn('Failed to persist analyses to localStorage', innerErr);
    }
  }
}

export const analysisService = {
  async getAnalyses(): Promise<FacialAnalysis[]> {
    if (!API_CONFIG.useMock) {
      return apiClient<FacialAnalysis[]>('/analyses');
    }
    await new Promise((res) => setTimeout(res, 120));
    return getStoredAnalyses();
  },

  async getAnalysisById(id: string): Promise<FacialAnalysis | null> {
    if (!API_CONFIG.useMock) {
      return apiClient<FacialAnalysis>(`/analyses/${id}`);
    }
    await new Promise((res) => setTimeout(res, 80));
    const analyses = getStoredAnalyses();
    return analyses.find((a) => a.id === id) || null;
  },

  /**
   * Simulated multi-step AI analysis pipeline.
   * Walks through 5 distinct stages as requested in Section 6.D.
   */
  async runSimulatedAnalysis(
    analysisDraft: {
      patientId?: string;
      patientData?: Partial<Patient>;
      file?: File;
      imageUrl: string;
      fileName: string;
      fileSizeKb: number;
      imageDimensions: { width: number; height: number };
      clinicalNotes?: string;
      doctorId?: string;
      doctorName?: string;
      institution?: string;
    },
    onProgress?: (progress: AnalysisProgress) => void
  ): Promise<FacialAnalysis> {
    // Stage 1: Preparing image
    onProgress?.({
      stage: 1,
      stageName: 'Preparing image & validating geometry',
      percent: 18,
      description: 'Preprocessing image matrices, normalizing color profile, and inspecting pixel resolution...'
    });
    await new Promise((res) => setTimeout(res, 400));

    // Stage 2: Detecting facial landmarks
    onProgress?.({
      stage: 2,
      stageName: 'Detecting facial soft-tissue landmarks (GLA, N, SN, POG, CM, ULA)',
      percent: 42,
      description: 'Executing soft-tissue keypoint localization & differential contour analysis...'
    });
    await new Promise((res) => setTimeout(res, 500));

    // Stage 3: Identifying anatomical reference points
    onProgress?.({
      stage: 3,
      stageName: 'Identifying anatomical reference points',
      percent: 68,
      description: 'Establishing Glabellar tangent, nasal dorsum vectors, and Subnasale anchor...'
    });
    await new Promise((res) => setTimeout(res, 400));

    // Stage 4: Calculating facial measurements
    onProgress?.({
      stage: 4,
      stageName: 'Calculating 10 pediatric facial measurements',
      percent: 88,
      description: 'Computing Profile Angle, Nasolabial Angle, Nasofrontal Angle via vector geometry...'
    });
    await new Promise((res) => setTimeout(res, 450));

    // Stage 5: Preparing analysis report
    onProgress?.({
      stage: 5,
      stageName: 'Finalizing clinical analysis report',
      percent: 100,
      description: 'Synthesizing measurement vector, confidence intervals, and vector overlay diagrams...'
    });
    await new Promise((res) => setTimeout(res, 300));

    // Resolve patient
    let patient: Patient | null = null;
    if (analysisDraft.patientId) {
      patient = await patientService.getPatientById(analysisDraft.patientId);
    }
    if (!patient) {
      // Create new patient record if not existing
      patient = await patientService.createPatient({
        name: analysisDraft.patientData?.name || 'Anonymous Patient',
        age: analysisDraft.patientData?.age || 4.0,
        ageMonths: analysisDraft.patientData?.ageMonths || 48,
        gender: analysisDraft.patientData?.gender || 'Female',
        dateOfExamination: analysisDraft.patientData?.dateOfExamination || new Date().toISOString().split('T')[0],
        guardianConsent: analysisDraft.patientData?.guardianConsent ?? true,
        guardianName: analysisDraft.patientData?.guardianName || 'Guardian Verified',
        dentitionStage: analysisDraft.patientData?.dentitionStage || 'Primary Dentition',
        molarRelationship: analysisDraft.patientData?.molarRelationship || 'Flush Terminal Plane',
        clinicalNotes: analysisDraft.clinicalNotes || 'Initial photographic screening.',
        doctorId: analysisDraft.doctorId,
        doctorName: analysisDraft.doctorName,
        institution: analysisDraft.institution,
      });
    }

    const analyses = getStoredAnalyses();
    const newId = `AN-${8925 + analyses.length}`;
    const now = new Date().toISOString();

    // Baseline mock structures (used only if backend API is unreachable offline)
    let landmarks = generateDefaultLandmarks(0.15);
    let measurements = generateMeasurementsForPatient(patient.gender, patient.age, 0.2);
    let contourPaths = generateDefaultContours();
    let isSimulated = true;
    let modelVersion = 'CephaResNet-v2.4-sim';
    let finalDimensions = analysisDraft.imageDimensions;
    let resolvedAnalysisId = newId;

    // Attempt real AI inference via Vercel / FastAPI Roboflow endpoint
    try {
      let imageBlob: Blob | null = null;
      if (analysisDraft.file) {
        imageBlob = analysisDraft.file;
      } else if (analysisDraft.imageUrl.startsWith('data:')) {
        const resp = await fetch(analysisDraft.imageUrl);
        imageBlob = await resp.blob();
      }

      if (imageBlob) {
        const aiRes = await aiService.validateAndDetect(
          imageBlob,
          analysisDraft.fileName,
          patient.id,
          true // Always force fresh AI vision analysis on upload
        );

        if (aiRes) {
          isSimulated = false;
          if (aiRes.id) resolvedAnalysisId = aiRes.id;
          modelVersion = aiRes.model_info?.model_id
            ? `${aiRes.model_info.model_id} (${aiRes.model_info.architecture || 'Roboflow Vision'})`
            : 'Roboflow YOLO26n-Pose';
          finalDimensions = aiRes.dimensions || finalDimensions;

          // Check if AI rejected the photograph
          if (aiRes.analysis_status === 'rejected') {
            const rejectedAnalysis: FacialAnalysis = {
              id: resolvedAnalysisId,
              patientId: patient.id,
              patient,
              doctorId: analysisDraft.doctorId,
              doctorName: analysisDraft.doctorName,
              institution: analysisDraft.institution,
              imageUrl: analysisDraft.imageUrl,
              imageDimensions: finalDimensions,
              fileSizeKb: analysisDraft.fileSizeKb,
              fileName: analysisDraft.fileName,
              status: 'rejected',
              createdAt: now,
              completedAt: now,
              modelVersion,
              isSimulated: false,
              detectedLandmarksCount: 0,
              landmarks: {} as any,
              contourPaths: {},
              measurements: [],
              imageQuality: {
                overallStatus: 'failed',
                confidenceScore: Math.round((aiRes.image_validation?.quality_score ?? 0.3) * 100),
                items: generateDefaultQualityCheck(false).items,
                warnings: aiRes.image_validation?.warnings || []
              },
              processingTimeMs: 780,
              rejectionReasons: aiRes.rejection_reasons || aiRes.image_validation?.rejection_reasons || [
                'Photograph orientation or quality is not suitable for lateral profile analysis.'
              ],
              instructionsForBetterPhotograph: aiRes.instructions_for_better_photograph || [
                'Ensure the subject is in Natural Head Position (NHP) looking straight ahead.',
                'The camera must be aligned 90° strictly perpendicular to the facial profile.',
                'Ensure forehead, nasal root, lips, and chin contour are completely visible.'
              ],
              clinicalNotes: analysisDraft.clinicalNotes
            };

            saveStoredAnalyses([rejectedAnalysis, ...analyses]);
            return rejectedAnalysis;
          }

          // Image accepted: Map landmarks from Roboflow API and lock measurements until Stage 1 verification
          const imgW = finalDimensions.width;
          const imgH = finalDimensions.height;
          const detectedMap: Partial<Record<LandmarkKey, FacialLandmark>> = {};

          const sourceLandmarks = aiRes.current_landmarks || aiRes.landmarks || {};
          const origSource = aiRes.original_ai_landmarks || sourceLandmarks;

          for (const [key, val] of Object.entries(sourceLandmarks)) {
            const normX = val.x_normalized !== undefined ? val.x_normalized : val.x / imgW;
            const normY = val.y_normalized !== undefined ? val.y_normalized : val.y / imgH;
            const pixelX = val.x !== undefined ? val.x : Number((normX * imgW).toFixed(1));
            const pixelY = val.y !== undefined ? val.y : Number((normY * imgH).toFixed(1));

            const origVal = origSource[key];
            const origNormX = origVal?.x_normalized !== undefined ? origVal.x_normalized : (origVal ? origVal.x / imgW : normX);
            const origNormY = origVal?.y_normalized !== undefined ? origVal.y_normalized : (origVal ? origVal.y / imgH : normY);

            const mappedLandmark: FacialLandmark = {
              id: key as LandmarkKey,
              label: val.name || key,
              abbreviation: key,
              anatomicalName: val.name || key,
              description: val.anatomical_description || '',
              x: normX,
              y: normY,
              pixelX,
              pixelY,
              confidence: val.confidence ?? 0.95,
              isUncertain: val.is_uncertain || val.status === 'uncertain',
              status: val.status || 'detected',
              visibility: val.visibility || 'visible',
              isAiDetected: val.is_ai_detected ?? true,
              isManuallyCorrected: val.is_manually_corrected ?? false,
              originalGemini: {
                x: origNormX,
                y: origNormY,
                pixelX: origVal ? origVal.x : pixelX,
                pixelY: origVal ? origVal.y : pixelY
              },
              category:
                key === 'GLA' || key === 'G' || key === 'N'
                  ? 'cranial'
                  : key === 'CM' || key === 'Cm' || key === 'C1' || key === 'NT' || key === 'Prn' || key === 'Pn' || key === 'Dor1' || key === 'Dor2'
                  ? 'nasal'
                  : key === 'POG' || key === 'Pog' || key === 'ME' || key === 'Me1' || key === 'Pog_prime' || key === 'Me_prime'
                  ? 'chin'
                  : key === 'NTP' || key === 'C' || key === 'Me2'
                  ? 'cervical'
                  : 'oral',
            };

            detectedMap[key as LandmarkKey] = mappedLandmark;
          }
          landmarks = detectedMap as Record<LandmarkKey, FacialLandmark>;
          // Stage 1: Withhold measurement calculations until doctor verifies landmarks + camera distance
          measurements = [];

          // Map contours from backend if provided
          contourPaths = {};
          if (aiRes.contours) {
            for (const [cId, pts] of Object.entries(aiRes.contours)) {
              if (Array.isArray(pts) && pts.length > 0) {
                contourPaths[cId] = {
                  id: cId,
                  name: cId.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
                  points: pts.map(([x, y]) => ({
                    x: x / imgW,
                    y: y / imgH,
                    pixelX: x,
                    pixelY: y,
                  })),
                  color: cId === 'nasal_dorsum' ? '#38bdf8' : '#6366f1',
                };
              }
            }
          }
        }
      }
    } catch (aiErr: any) {
      const msg = String(aiErr?.message || '');
      // Surface explicit server errors (e.g. invalid image or missing ROBOFLOW_API_KEY) rather than silently masking
      if (msg && !msg.includes('Failed to fetch') && !msg.includes('NetworkError')) {
        throw aiErr;
      }
      console.warn('Backend validateAndDetect offline; using calibrated baseline simulation:', aiErr);
    }

    const quality: ImageQualityCheck = generateDefaultQualityCheck(false);

    const completedAnalysis: FacialAnalysis = {
      id: resolvedAnalysisId,
      patientId: patient.id,
      patient,
      doctorId: analysisDraft.doctorId,
      doctorName: analysisDraft.doctorName,
      institution: analysisDraft.institution,
      imageUrl: analysisDraft.imageUrl,
      imageDimensions: finalDimensions,
      fileSizeKb: analysisDraft.fileSizeKb,
      fileName: analysisDraft.fileName,
      status: 'awaiting_approval',
      isApproved: false,
      createdAt: now,
      completedAt: now,
      modelVersion,
      isSimulated,
      detectedLandmarksCount: Object.keys(landmarks).length,
      landmarks,
      contourPaths,
      measurements,
      imageQuality: quality,
      processingTimeMs: isSimulated ? 1420 : 640,
      clinicalNotes: analysisDraft.clinicalNotes
    };

    saveStoredAnalyses([completedAnalysis, ...analyses]);
    return completedAnalysis;
  },

  async approveAndCalculate(
    analysisId: string,
    doctorName: string,
    approvalNotes: string,
    landmarks: Record<LandmarkKey, FacialLandmark>,
    cameraDistance: number,
    cameraDistanceUnit: 'cm' | 'mm' | 'm' = 'cm'
  ): Promise<FacialAnalysis> {
    const list = getStoredAnalyses();
    const existing = list.find((a) => a.id === analysisId);
    if (!existing) {
      throw new Error(`Analysis ${analysisId} not found.`);
    }

    const computedMeasurements = computeDeterministicMeasurements(
      landmarks,
      existing.patient?.gender || 'Female',
      existing.patient?.age || 4.0,
      {
        camera_distance: cameraDistance,
        camera_distance_unit: cameraDistanceUnit,
        pixel_per_mm: existing.calibrationData?.pixel_per_mm,
      }
    );

    const updated: FacialAnalysis = {
      ...existing,
      landmarks,
      measurements: computedMeasurements,
      status: 'completed',
      isApproved: true,
      approvedBy: doctorName,
      approvedAt: new Date().toISOString(),
      approvalRevision: (existing.approvalRevision || 0) + 1,
      clinicalNotes: approvalNotes || existing.clinicalNotes,
      cameraMetadata: {
        distance: cameraDistance,
        distanceUnit: cameraDistanceUnit,
      },
      completedAt: new Date().toISOString(),
    };

    await this.saveAnalysis(updated);
    return updated;
  },

  async saveAnalysis(updated: FacialAnalysis): Promise<void> {
    const list = getStoredAnalyses();
    const idx = list.findIndex((a) => a.id === updated.id);
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.unshift(updated);
    }
    saveStoredAnalyses(list);
  },

  async updateAnalysis(updated: FacialAnalysis): Promise<void> {
    return this.saveAnalysis(updated);
  },

  async deleteAnalysis(id: string): Promise<boolean> {
    const list = getStoredAnalyses().filter((a) => a.id !== id);
    saveStoredAnalyses(list);
    return true;
  }
};

