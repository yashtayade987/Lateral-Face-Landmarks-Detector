import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Upload,
  ArrowLeft,
  CheckCircle,
  HelpCircle,
  XCircle,
  Sparkles,
  Info
} from 'lucide-react';
import { Button } from '../common/Button';
import { CameraCaptureModal } from '../upload/CameraCaptureModal';
import { UploadedImageData } from '../upload/ImageUploader';
import { FacialAnalysis } from '../../types/analysis';

export interface RejectionScreenProps {
  analysis?: FacialAnalysis | null;
  rejectionReasons?: string[];
  instructions?: string[];
  imageUrl?: string;
  orientation?: string;
  onUploadNew: () => void;
  onCaptureCamera?: (imageData: UploadedImageData) => void;
  onBack?: () => void;
}

export const RejectionScreen: React.FC<RejectionScreenProps> = ({
  analysis,
  rejectionReasons = [],
  instructions = [],
  imageUrl,
  orientation,
  onUploadNew,
  onCaptureCamera,
  onBack,
}) => {
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // Derive reasons and instructions from analysis if passed
  const reasons = (rejectionReasons.length > 0
    ? rejectionReasons
    : analysis?.rejectionReasons || [
        'Facial orientation is unsuitable for lateral profile cephalometrics (requires strict sagittal view).',
        'Key soft-tissue landmarks (Glabella, Subnasale, or Pogonion) could not be located with diagnostic confidence.',
      ]
  );

  const clinicalInstructions = (instructions.length > 0
    ? instructions
    : analysis?.instructionsForBetterPhotograph || [
        'Instruct the patient to assume Natural Head Position (NHP) looking straight ahead at eye level.',
        'Align the camera optical axis precisely 90° perpendicular to the sagittal facial plane.',
        'Ensure forehead, nasal root, lips, and chin contour are completely visible without hair or hand occlusion.',
        'Maintain relaxed lip seal posture with neutral perioral muscles (no grimacing or smiling).',
        'Ensure even diffuse lighting to avoid deep shadows along the facial contour silhouette.',
      ]
  );

  const photoUrl = imageUrl || analysis?.imageUrl;
  const detectedOrientation = orientation || (analysis as any)?.imageValidation?.orientation || 'NON_LATERAL';

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Top Banner: Status Header */}
      <div className="p-4 sm:p-6 rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3 sm:gap-4 min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-rose-100 dark:bg-rose-900/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
            <XCircle className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-rose-950 dark:text-rose-200">
                Photograph Unsuitable for Lateral Profile Analysis
              </h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-rose-200/70 dark:bg-rose-900 text-rose-900 dark:text-rose-200">
                AI Validation Failed
              </span>
            </div>
            <p className="text-xs text-rose-800/80 dark:text-rose-300/80 mt-1">
              Gemini AI and computer vision validation detected non-compliant head orientation or photographic quality.
              Measurements cannot be reliably generated.
            </p>
          </div>
        </div>

        {onBack && (
          <Button variant="outline" size="sm" onClick={onBack} className="text-xs">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Form
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Column: Photograph Inspection Thumbnail & Detected Orientation (5 cols) */}
        <div className="md:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Submitted Photograph
            </h4>

            {photoUrl ? (
              <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center group">
                <img
                  src={photoUrl}
                  alt="Rejected Submission"
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-rose-950/20 backdrop-blur-[1px] flex flex-col items-center justify-center p-4 text-center">
                  <div className="px-3 py-1.5 rounded-lg bg-rose-900/90 border border-rose-700 text-white text-xs font-bold shadow-lg flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                    <span>Rejected for Analysis</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full aspect-[3/4] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 text-xs">
                No preview image available
              </div>
            )}

            {/* Classification badge */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5 text-xs font-mono">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-slate-500">Detected Pose:</span>
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  {detectedOrientation}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-slate-500">Required Pose:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  TRUE_LATERAL (90°)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Reasons for Rejection & Protocol Instructions (7 cols) */}
        <div className="md:col-span-7 space-y-4">
          {/* Specific Rejection Reasons Box */}
          <div className="rounded-2xl border border-rose-200/90 dark:border-rose-900/90 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              Identified Deficiencies
            </h4>

            <ul className="space-y-2">
              {reasons.map((reason, idx) => (
                <li
                  key={idx}
                  className="p-2.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50 flex items-start gap-2.5 text-xs text-rose-950 dark:text-rose-200"
                >
                  <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Clinical Instructions for Recapture Box */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Standard Protocol for an Acceptable Photograph
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Follow these pediatric clinical photogrammetry guidelines (Bhawna Gautam et al., IJCPD 2019):
            </p>

            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              {clinicalInstructions.map((instruction, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <span className="leading-relaxed">{instruction}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onUploadNew}
              className="text-xs font-semibold"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Upload Another Image
            </Button>

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setIsCameraOpen(true)}
              className="text-xs font-semibold bg-sky-600 hover:bg-sky-500 shadow-md shadow-sky-600/20"
            >
              <Camera className="w-3.5 h-3.5 mr-1.5" />
              Capture with Camera
            </Button>
          </div>
        </div>
      </div>

      {/* Camera Capture Modal */}
      <CameraCaptureModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(capturedData) => {
          setIsCameraOpen(false);
          if (onCaptureCamera) {
            onCaptureCamera(capturedData);
          } else {
            onUploadNew();
          }
        }}
      />
    </div>
  );
};

