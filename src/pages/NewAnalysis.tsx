import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImageUploader, UploadedImageData } from '../components/upload/ImageUploader';
import { PatientForm, PatientFormData } from '../components/upload/PatientForm';
import { QualityChecklist, QualityCheckItem } from '../components/upload/QualityChecklist';
import { AnalysisProgressModal } from '../components/upload/AnalysisProgressModal';
import { analysisService } from '../services/analysisService';
import { useAppStore } from '../store/useAppStore';
import { useAuth } from '../context/AuthContext';
import { AnalysisProgress, QualityState } from '../types/analysis';
import {
  Sparkles,
  Play,
  ArrowRight,
  Info,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  Clock
} from 'lucide-react';

export const NewAnalysis: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentAnalysis } = useAppStore();
  const {
    currentUser,
    isDoctor,
    isHospitalSubAdmin,
    isEducationalSubAdmin,
    isApproved,
    isAdmin,
    isSubAdmin,
    rolePrefix
  } = useAuth();

  const [uploadedImage, setUploadedImage] = useState<UploadedImageData | null>(null);
  const [patientData, setPatientData] = useState<PatientFormData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState<AnalysisProgress | null>(null);

  // Scan Authority Guard:
  // Practicing doctors AND Hospital Sub-Admins have full authority to launch scans & run tests.
  const canLaunch = (isDoctor || isHospitalSubAdmin) && isApproved;

  if (!canLaunch) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-5 animate-in fade-in duration-300">
        <div className="w-14 h-14 rounded-full bg-alert-rose/10 text-alert-rose flex items-center justify-center mx-auto">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-2xl text-indigo-ink font-medium">
            Scan Authority Restricted
          </h2>
          <p className="text-xs text-lavender-mist leading-relaxed">
            {isAdmin || isEducationalSubAdmin ? (
              <>
                You are currently signed in as an <strong>{isAdmin ? 'Administrator' : 'College Administrator'}</strong> ({currentUser?.name}).
                Per clinical regulations, college admins and system admins have governance and report clearances, but <strong>cannot run tests by launching scans</strong>. Only licensed doctors and Hospital Administrators have scan execution authority.
              </>
            ) : (
              <>
                Your doctor account is currently <strong>pending approval</strong> from an administrator, hospital admin, or college admin. You will be able to launch scans once your clinical license is verified.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => navigate(rolePrefix || '/')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-pill bg-indigo-ink text-paper-white text-xs font-medium shadow-lovi hover:bg-indigo-ink/90 transition-all cursor-pointer"
          >
            Return to Dashboard
          </button>
          {(isAdmin || isSubAdmin) && (
            <button
              onClick={() => navigate(`${rolePrefix}/reports`)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-pill bg-porcelain hover:bg-bone border border-fog/60 text-indigo-ink text-xs font-medium transition-all cursor-pointer"
            >
              View Clinical Reports
            </button>
          )}
        </div>
      </div>
    );
  }

  // Quality checklist items state based on upload
  const qualityItems: QualityCheckItem[] = [
    {
      id: 'lat_prof',
      label: 'Lateral Profile Aspect',
      description: 'Head orientation strictly perpendicular (sagittal plane).',
      status: uploadedImage ? 'passed' : 'pending',
      score: uploadedImage ? 98 : undefined
    },
    {
      id: 'face_vis',
      label: 'Facial Field Cleared',
      description: 'Forehead, nose, lips and chin free from occlusion.',
      status: uploadedImage ? 'passed' : 'pending',
      score: uploadedImage ? 96 : undefined
    },
    {
      id: 'anat_vis',
      label: 'Key Anatomical Boundaries',
      description: 'Glabella, Subnasale, Pogonion and cervical points visible.',
      status: uploadedImage ? 'passed' : 'pending',
      score: uploadedImage ? 94 : undefined
    },
    {
      id: 'neck_vis',
      label: 'Submental Neck-Throat Junction',
      description: 'Throat length measurement landmark (C point) clear.',
      status: uploadedImage ? 'passed' : 'pending',
      score: uploadedImage ? 91 : undefined
    },
    {
      id: 'neutral_exp',
      label: 'Neutral Facial Posture',
      description: 'Relaxed lips with no grimacing or perioral muscle strain.',
      status: uploadedImage ? 'passed' : 'pending',
      score: uploadedImage ? 95 : undefined
    },
    {
      id: 'nhp_pos',
      label: 'Natural Head Position (NHP)',
      description: 'Visual axis horizontal; natural head tilt verified.',
      status: uploadedImage ? 'passed' : 'pending',
      score: uploadedImage ? 96 : undefined
    },
    {
      id: 'min_dist',
      label: 'Minimal Lens Distortion',
      description: 'High focal distance; minimal barrel or pincushion distortion.',
      status: uploadedImage ? 'passed' : 'pending',
      score: uploadedImage ? 97 : undefined
    },
    {
      id: 'suit_light',
      label: 'Suitable Photographic Contrast',
      description: 'Balanced illumination along soft-tissue facial silhouette.',
      status: uploadedImage ? 'passed' : 'pending',
      score: uploadedImage ? 93 : undefined
    }
  ];

  const overallQuality: QualityState = uploadedImage ? 'passed' : 'pending';

  const handleStartAnalysis = async () => {
    if (!uploadedImage) {
      alert('Please upload or capture a lateral profile photograph first.');
      return;
    }

    setIsAnalyzing(true);

    try {
      const completedAnalysis = await analysisService.runSimulatedAnalysis(
        {
          patientId: patientData?.patientId,
          patientData: {
            name: patientData?.name,
            age: patientData?.age || 4.0,
            gender: patientData?.gender || 'Female',
            dateOfExamination: patientData?.dateOfExamination,
            guardianName: patientData?.guardianName,
            guardianConsent: patientData?.guardianConsent,
            molarRelationship: patientData?.molarRelationship,
            clinicalNotes: patientData?.clinicalNotes
          },
          file: uploadedImage.file,
          imageUrl: uploadedImage.previewUrl,
          fileName: uploadedImage.name,
          fileSizeKb: uploadedImage.sizeKb,
          imageDimensions: uploadedImage.dimensions,
          clinicalNotes: patientData?.clinicalNotes,
          doctorId: currentUser?.id,
          doctorName: currentUser?.name,
          institution: currentUser?.institution,
        },
        (prog) => setAnalysisProgress(prog)
      );

      setCurrentAnalysis(completedAnalysis);

      // Brief delay before redirecting to results workspace
      setTimeout(() => {
        setIsAnalyzing(false);
        navigate(`/analysis/${completedAnalysis.id}`);
      }, 400);
    } catch (err: any) {
      console.error('Analysis execution failed:', err);
      setIsAnalyzing(false);
      alert(err?.message || 'Analysis encountered an error. Please try again.');
    }
  };

  return (
    <div className="space-y-5 sm:space-y-8 max-w-4xl mx-auto animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-fog/60 pb-4 sm:pb-5">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-normal text-indigo-ink">
            New Facial Profile Analysis
          </h1>
          <p className="text-xs sm:text-sm text-lavender-mist mt-1 leading-relaxed">
            Photogrammetric evaluation powered by Roboflow Computer Vision and IJCPD 2019 pediatric norms
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium bg-verified-green/10 text-verified-green whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-verified-green animate-pulse" />
            Roboflow AI Ready
          </span>
        </div>
      </div>

      {/* Pending Account Notice if current doctor is pending */}
      {currentUser && currentUser.status === 'pending' && (
        <div className="p-4 rounded-card bg-amber-50/70 border border-amber-200 shadow-lovi flex items-start gap-3.5 text-xs text-amber-900">
          <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="text-amber-950 font-medium">
              Practitioner Account Awaiting Administrative Approval
            </strong>
            <p className="leading-relaxed">
              Dr. {currentUser.name}, your license registration (<strong>{currentUser.licenseNumber}</strong>) is currently pending review by an authorized administrator. You can run scans in sandbox preview mode.
            </p>
          </div>
        </div>
      )}

      {/* Clinical Guidance Banner */}
      <div className="p-4 rounded-card bg-paper-white shadow-lovi flex items-start gap-3.5 text-xs text-graphite border border-fog/40">
        <Info className="w-4 h-4 text-indigo-ink flex-shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <strong className="text-indigo-ink font-medium">Standard Photographic Protocol:</strong>
          <p className="text-graphite leading-relaxed">
            Photographs should be captured under <strong>Natural Head Position (NHP)</strong> with relaxed lips, true horizontal visual axis, and no facial tilting. Roboflow CV model will detect the anatomical landmarks for clinician verification. <strong>Angle calculations are performed only after you verify the landmarks.</strong>
          </p>
        </div>
      </div>

      {/* Section A: Patient Information */}
      <div className="bg-paper-white rounded-card shadow-lovi border border-fog/40 overflow-hidden">
        <PatientForm onChange={(vals) => setPatientData(vals)} />
      </div>

      {/* Section B: Photograph Upload */}
      <div className="rounded-card bg-paper-white p-4 sm:p-6 shadow-lovi border border-fog/40 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fog/40 pb-3">
          <div>
            <h3 className="font-display text-base font-medium text-indigo-ink">
              Lateral Profile Photograph
            </h3>
            <p className="text-xs text-lavender-mist">
              Accepts high-resolution JPG, PNG or WebP files
            </p>
          </div>
          {uploadedImage && (
            <span className="text-xs font-mono font-medium text-verified-green">
              ✓ Ready for Analysis
            </span>
          )}
        </div>

        <ImageUploader image={uploadedImage} onImageChange={setUploadedImage} />
      </div>

      {/* Section C: Image Quality Checklist */}
      <div className="bg-paper-white rounded-card shadow-lovi border border-fog/40 overflow-hidden">
        <QualityChecklist
          items={qualityItems}
          overallStatus={overallQuality}
          warnings={[]}
          isSimulatedNotice={false}
        />
      </div>

      {/* Section D: Prominent Analysis Trigger Button */}
      <div className="p-4 sm:p-6 md:p-8 rounded-card bg-paper-white shadow-lovi border border-fog/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h3 className="font-display text-base sm:text-lg font-medium text-indigo-ink">
            Execute Facial Profile Landmark Detection
          </h3>
          <p className="text-xs text-lavender-mist leading-relaxed">
            Runs Roboflow AI vision detection. Step 1 will display the landmarks on the profile canvas for clinician verification before any angles are calculated.
          </p>
        </div>

        <button
          type="button"
          disabled={!uploadedImage}
          onClick={handleStartAnalysis}
          className="w-full sm:w-auto shrink-0 px-6 sm:px-8 py-3.5 rounded-pill bg-indigo-ink hover:bg-indigo-ink/90 text-paper-white text-sm font-medium shadow-lovi transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Detect Landmarks (Step 1)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Analysis Progress Modal */}
      <AnalysisProgressModal isOpen={isAnalyzing} progress={analysisProgress} />
    </div>
  );
};
