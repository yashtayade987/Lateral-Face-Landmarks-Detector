import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { analysisService } from '../services/analysisService';
import { reportService } from '../services/reportService';
import { FacialAnalysis } from '../types/analysis';
import { useAppStore } from '../store/useAppStore';
import { ProfileCanvasViewer } from '../components/facial-analysis/ProfileCanvasViewer';
import { MeasurementCard } from '../components/measurements/MeasurementCard';
import { MeasurementSummaryTable } from '../components/measurements/MeasurementSummaryTable';
import { MeasurementChart } from '../components/measurements/MeasurementChart';
import { ReportPreview } from '../components/reports/ReportPreview';
import { RejectionScreen } from '../components/facial-analysis/RejectionScreen';
import { CalibrationModal } from '../components/facial-analysis/CalibrationModal';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { cn } from '../utils/cn';
import {
  FileText,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Cpu,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Lock,
  Ruler,
  Info,
  ShieldCheck
} from 'lucide-react';

export const AnalysisResults: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser, isAdmin, isSubAdmin, isDoctor, isHospitalSubAdmin, rolePrefix } = useAuth();

  const {
    currentAnalysis,
    setCurrentAnalysis,
    selectedMeasurementId,
    setSelectedMeasurementId
  } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showCalibrationModal, setShowCalibrationModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [doctorName, setDoctorName] = useState(currentUser?.name || 'Dr. Specialist');
  const [approvalNotes, setApprovalNotes] = useState('Clinically verified soft-tissue landmarks & NHP orientation.');
  const [cameraDistance, setCameraDistance] = useState<number>(150);
  const [cameraDistanceUnit, setCameraDistanceUnit] = useState<'cm' | 'mm' | 'm'>('cm');
  const [approving, setApproving] = useState(false);
  const [approvalFeedback, setApprovalFeedback] = useState<string | null>(null);
  const [measureFilter, setMeasureFilter] = useState<'all' | 'angle' | 'linear'>('all');

  useEffect(() => {
    if (currentAnalysis?.cameraMetadata?.distance) {
      setCameraDistance(currentAnalysis.cameraMetadata.distance);
    }
    if (currentAnalysis?.cameraMetadata?.distanceUnit) {
      setCameraDistanceUnit(currentAnalysis.cameraMetadata.distanceUnit);
    }
    if (currentAnalysis?.approvedBy) {
      setDoctorName(currentAnalysis.approvedBy);
    }
    if (currentAnalysis?.clinicalNotes) {
      setApprovalNotes(currentAnalysis.clinicalNotes);
    }
  }, [
    currentAnalysis?.id,
    currentAnalysis?.cameraMetadata?.distance,
    currentAnalysis?.cameraMetadata?.distanceUnit,
    currentAnalysis?.approvedBy,
    currentAnalysis?.clinicalNotes,
  ]);

  const displayedMeasurements = React.useMemo(() => {
    const meas = currentAnalysis?.measurements || [];
    if (measureFilter === 'angle') {
      return meas.filter((m) => m.type === 'angle' || m.type === 'contour' || m.unit === '°');
    }
    if (measureFilter === 'linear') {
      return meas.filter((m) => m.type === 'linear' || m.unit === 'mm');
    }
    return meas;
  }, [currentAnalysis?.measurements, measureFilter]);

  useEffect(() => {
    async function loadAnalysis() {
      try {
        if (id) {
          if (currentAnalysis && currentAnalysis.id === id) {
            setLoading(false);
            return;
          }
          const found = await analysisService.getAnalysisById(id);
          if (found) {
            setCurrentAnalysis(found);
          } else {
            const all = await analysisService.getAnalyses();
            if (all.length > 0) {
              setCurrentAnalysis(all[0]);
              navigate(`${rolePrefix}/analysis/${all[0].id}`, { replace: true });
            }
          }
        } else if (currentAnalysis) {
          navigate(`${rolePrefix}/analysis/${currentAnalysis.id}`, { replace: true });
        } else {
          const all = await analysisService.getAnalyses();
          if (all.length > 0) {
            setCurrentAnalysis(all[0]);
            navigate(`${rolePrefix}/analysis/${all[0].id}`, { replace: true });
          }
        }
      } catch (err) {
        console.error('Failed to load analysis:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAnalysis();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <div className="w-8 h-8 border-3 border-indigo-ink border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-medium text-lavender-mist">
          Loading Facial Profile Workspace...
        </p>
      </div>
    );
  }

  if (!currentAnalysis) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4 p-8 rounded-card bg-paper-white shadow-lovi border border-fog/40">
        <div className="w-12 h-12 rounded-full bg-bone flex items-center justify-center text-indigo-ink mx-auto">
          <FileText className="w-6 h-6 text-indigo-ink" />
        </div>
        <h3 className="font-display font-medium text-xl text-indigo-ink">No Facial Analyses Found</h3>
        <p className="text-xs text-lavender-mist">
          Upload a lateral profile photograph to run your first photogrammetric cephalometric analysis.
        </p>
        <Button
          variant="primary"
          size="md"
          onClick={() => navigate('/new-analysis')}
          className="mx-auto"
        >
          Start New Analysis
        </Button>
      </div>
    );
  }

  const analysis = currentAnalysis;

  // Access validation:
  const isDoctorMatch =
    !isDoctor ||
    !currentUser ||
    analysis.doctorId === currentUser.id ||
    analysis.doctorName === currentUser.name ||
    analysis.patient?.doctorId === currentUser.id;

  const isInstituteMatch =
    !isSubAdmin ||
    !currentUser?.institution ||
    (analysis.institution && (
      analysis.institution.toLowerCase().trim() === currentUser.institution.toLowerCase().trim() ||
      analysis.institution.toLowerCase().includes(currentUser.institution.toLowerCase().trim()) ||
      currentUser.institution.toLowerCase().includes(analysis.institution.toLowerCase().trim())
    ));

  if (!isAdmin && (!isDoctorMatch || !isInstituteMatch)) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-alert-rose/10 text-alert-rose flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl text-indigo-ink">Case Access Restricted</h2>
        <p className="text-xs text-lavender-mist leading-relaxed">
          {isDoctor
            ? 'Doctors can only review cephalometric analyses and reports for patients they have performed scans on.'
            : isHospitalSubAdmin
              ? `Hospital Admins can only review analyses from their affiliated hospital (${currentUser?.institution}).`
              : `College Admins can only review analyses from their affiliated college (${currentUser?.institution}).`}
        </p>
        <button
          onClick={() => navigate(`${rolePrefix}/history`)}
          className="px-5 py-2 rounded-pill bg-indigo-ink text-paper-white text-xs font-medium shadow-lovi hover:bg-indigo-ink/90 transition-all cursor-pointer"
        >
          Return to Authorized History
        </button>
      </div>
    );
  }

  if (analysis.status === 'rejected') {
    return (
      <div className="py-4">
        <RejectionScreen
          analysis={analysis}
          onUploadNew={() =>
            navigate(
              isDoctor || isHospitalSubAdmin
                ? '/new-analysis'
                : `${rolePrefix}/history`
            )
          }
          onBack={() => navigate(`${rolePrefix}/history`)}
        />
      </div>
    );
  }

  const isApproved = Boolean(
    analysis.isApproved ||
      (analysis.status === 'completed' && analysis.measurements && analysis.measurements.length > 0)
  );
  const isAwaitingApproval = !isApproved || analysis.status === 'awaiting_approval';

  const handleExportCsv = () => {
    if (!isApproved) {
      alert('Cephalometric calculations are withheld until doctor landmark verification. Please verify landmarks first.');
      return;
    }
    reportService.downloadCsv(analysis);
  };

  const handlePrint = () => {
    if (!isApproved) {
      alert('Cephalometric calculations are withheld until doctor landmark verification. Please verify landmarks first.');
      return;
    }
    setShowReportModal(true);
  };

  const handleReanalyze = async () => {
    const resetToVerify: FacialAnalysis = {
      ...analysis,
      status: 'awaiting_approval',
      isApproved: false,
      measurements: [],
    };
    await analysisService.saveAnalysis(resetToVerify);
    setCurrentAnalysis(resetToVerify);
    setApprovalFeedback(null);
  };

  const handleApproveLandmarks = async () => {
    if (isApproved) {
      setApproving(true);
      setApprovalFeedback(null);
      try {
        const updated: FacialAnalysis = {
          ...analysis,
          approvedBy: doctorName || currentUser?.name || analysis.approvedBy || 'Dr. Specialist',
          clinicalNotes: approvalNotes,
        };
        await analysisService.saveAnalysis(updated);
        setCurrentAnalysis(updated);
        setApprovalFeedback('Clinical info updated.');
        setShowApproveModal(false);
      } catch (err: any) {
        alert(`Update error: ${err?.message || err}`);
      } finally {
        setApproving(false);
      }
      return;
    }

    if (!cameraDistance || cameraDistance <= 0) {
      alert('Please enter a valid distance between camera and person (e.g. 150 cm).');
      return;
    }
    setApproving(true);
    setApprovalFeedback(null);
    try {
      if (analysis.id) {
        const updated = await analysisService.approveAndCalculate(
          analysis.id,
          doctorName || currentUser?.name || 'Dr. Specialist',
          approvalNotes,
          analysis.landmarks,
          cameraDistance,
          cameraDistanceUnit
        );

        setCurrentAnalysis(updated);
        setApprovalFeedback(
          `Landmarks verified and approved by ${updated.approvedBy || doctorName} with camera distance ${cameraDistance} ${cameraDistanceUnit}. All 10 cephalometric angle & linear measurements calculated.`
        );
        setShowApproveModal(false);
      }
    } catch (err: any) {
      alert(`Approval error: ${err?.message || err}`);
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Bar: Patient Details, Navigation & Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5 rounded-card bg-paper-white shadow-lovi border border-fog/40">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`${rolePrefix}/history`)}
            className="text-lavender-mist hover:text-indigo-ink shrink-0"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            History
          </Button>

          <div className="h-6 w-px bg-fog/60 hidden sm:block shrink-0" />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-medium text-xs text-indigo-ink/80 px-2.5 py-0.5 rounded-tag bg-bone border border-fog/50">
                {analysis.id}
              </span>
              <span className="font-display font-medium text-base text-indigo-ink">
                {analysis.patient.name || analysis.patient.id}
              </span>
              {isApproved ? (
                <Badge variant="success" size="sm">
                  Verified & Approved (Rev #{analysis.approvalRevision || 1})
                </Badge>
              ) : (
                <Badge variant="warning" size="sm">
                  Step 1: Verification Required
                </Badge>
              )}
            </div>
            <p className="text-xs text-lavender-mist mt-0.5">
              Age: {analysis.patient.age} yrs • Gender: {analysis.patient.gender} • Molar Relation: {analysis.patient.molarRelationship || 'Flush Terminal Plane'}
              {analysis.institution && <span className="ml-2 font-medium text-graphite/80">({analysis.institution})</span>}
            </p>
          </div>
        </div>

        {/* Action Buttons: kept compact & wraps cleanly on mobile */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          {isAwaitingApproval ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCalibrationModal(true)}
                className="text-xs"
              >
                <Ruler className="w-3.5 h-3.5 mr-1 text-lavender-mist" />
                {analysis.calibrationData?.pixel_per_mm
                  ? `Scale (${analysis.calibrationData.pixel_per_mm} px/mm)`
                  : 'Calibrate Distance'}
              </Button>

              {(isDoctor || isHospitalSubAdmin) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/new-analysis')}
                  className="text-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1 text-lavender-mist" />
                  Reanalyze
                </Button>
              )}

              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowApproveModal(true)}
                className="text-xs font-semibold shadow-lovi"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-verified-green" />
                Verify Landmarks & Calculate
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCalibrationModal(true)}
                className="text-xs whitespace-nowrap"
                title="Physical distance & millimeter calibration settings"
              >
                <Ruler className="w-3.5 h-3.5 mr-1 text-lavender-mist" />
                Scale
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowApproveModal(true)}
                className="text-xs whitespace-nowrap"
                title="Edit practitioner & clinical verification info"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-verified-green" />
                Edit Info
              </Button>

              {(isDoctor || isHospitalSubAdmin) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReanalyze}
                  className="text-xs whitespace-nowrap"
                  title="Return to Verify Landmarks & Calculate page"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1 text-lavender-mist" />
                  Reanalyze
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                className="text-xs whitespace-nowrap"
                title="Export CSV spreadsheet of all 10 measurements"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-verified-green" />
                Export CSV
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="text-xs whitespace-nowrap"
                title="Print clinical summary sheet"
              >
                <Printer className="w-3.5 h-3.5 mr-1 text-lavender-mist" />
                Print
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowReportModal(true)}
                className="text-xs font-semibold shadow-lovi whitespace-nowrap"
                title="Generate comprehensive PDF diagnostic report"
              >
                <FileText className="w-3.5 h-3.5 mr-1.5" />
                Generate PDF
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Main Symmetrical Two-Column Analysis Workspace (50% / 50% split) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT COLUMN: Large Facial Landmark Viewer (50%) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-start sm:items-center justify-between gap-2 pb-2.5 border-b border-fog/50 min-h-[52px]">
            <div className="min-w-0">
              <h3 className="font-display font-medium text-base text-indigo-ink flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-lilac-accent shrink-0" />
                <span>Facial Landmark & Vector Overlay Workspace</span>
              </h3>
              <p className="text-xs text-lavender-mist">
                NHP aligned • Drag any 5px marker to adjust anatomical location
              </p>
            </div>
            <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-tag bg-bone text-indigo-ink border border-fog/60 whitespace-nowrap shrink-0">
              {isApproved
                ? `${analysis.detectedLandmarksCount || Object.keys(analysis.landmarks || {}).length} Points • ${Object.keys(analysis.contourPaths || {}).length || 8} Contours`
                : `${analysis.detectedLandmarksCount || Object.keys(analysis.landmarks || {}).length} Landmark Markers`}
            </span>
          </div>

          <ProfileCanvasViewer analysis={analysis} />
        </div>

        {/* RIGHT COLUMN: The 10 Facial Measurements or Step 1 Locked Panel (50%) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-fog/50 min-h-[52px]">
            <div>
              <h3 className="font-display font-medium text-base text-indigo-ink flex items-center gap-2">
                <Ruler className="w-4 h-4 text-lilac-accent" />
                The 10 Facial Measurements
              </h3>
              <p className="text-xs text-lavender-mist">
                {isApproved
                  ? 'Click any parameter to highlight corresponding vector lines'
                  : 'Calculations locked until doctor landmark verification'}
              </p>
            </div>
            <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-tag bg-bone text-indigo-ink border border-fog/60">
              IJCPD 2019
            </span>
          </div>

          {/* Level 1: Workflow Stage & Measurement Filter Bar (matched height & corners with ViewerToolbar) */}
          {isApproved ? (
            <div className="min-h-[48px] lg:min-h-[86px] px-3.5 py-2 rounded-xl bg-paper-white shadow-lovi border border-fog/40 text-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setMeasureFilter('all')}
                  className={cn(
                    "px-3 py-1 rounded-pill text-[11px] font-medium transition-colors cursor-pointer",
                    measureFilter === 'all'
                      ? "bg-indigo-ink text-paper-white shadow-sm"
                      : "bg-porcelain text-graphite hover:text-indigo-ink border border-fog/50"
                  )}
                >
                  All (10)
                </button>
                <button
                  onClick={() => setMeasureFilter('angle')}
                  className={cn(
                    "px-3 py-1 rounded-pill text-[11px] font-medium transition-colors cursor-pointer",
                    measureFilter === 'angle'
                      ? "bg-indigo-ink text-paper-white shadow-sm"
                      : "bg-porcelain text-graphite hover:text-indigo-ink border border-fog/50"
                  )}
                >
                  Angular (8)
                </button>
                <button
                  onClick={() => setMeasureFilter('linear')}
                  className={cn(
                    "px-3 py-1 rounded-pill text-[11px] font-medium transition-colors cursor-pointer",
                    measureFilter === 'linear'
                      ? "bg-indigo-ink text-paper-white shadow-sm"
                      : "bg-porcelain text-graphite hover:text-indigo-ink border border-fog/50"
                  )}
                >
                  Linear (2)
                </button>
              </div>
              <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-tag bg-verified-green/10 text-verified-green border border-verified-green/20 flex items-center gap-1.5 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Doctor Approved</span>
              </span>
            </div>
          ) : (
            <div className="min-h-[48px] lg:min-h-[50px] px-4 py-2.5 rounded-xl bg-paper-white shadow-lovi border border-fog/40 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2 truncate">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                <span className="font-display font-medium text-indigo-ink shrink-0">
                  Workflow Step 1 of 2: Landmark Verification
                </span>
                <span className="text-fog hidden sm:inline">•</span>
                <span className="text-graphite/80 truncate hidden sm:inline">
                  Guarded clinical measurement protocol
                </span>
              </div>
              <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-tag bg-bone text-indigo-ink border-fog/60 shrink-0 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-lilac-accent" />
                <span>Guarded Protocol</span>
              </span>
            </div>
          )}

          {/* Level 2: Clinical Protocol Notice (min-h-[44px], matching Canvas Subheader) */}
          <div className="min-h-[44px] px-3.5 py-2 rounded-xl bg-paper-white shadow-lovi border border-fog/40 text-xs text-indigo-ink flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              {isApproved ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-verified-green shrink-0" />
                  <span className="font-display font-medium text-indigo-ink truncate">
                    Verified by {analysis.approvedBy || 'Dr. Specialist'}
                  </span>
                  <span className="text-fog hidden sm:inline">•</span>
                  <span className="text-graphite/80 truncate hidden sm:inline">
                    Revision #{analysis.approvalRevision || 1} • Kerala Norms Reference Applied
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="font-display font-medium text-indigo-ink shrink-0">
                    Step 1 Mandatory:
                  </span>
                  <span className="text-graphite/80 min-w-0">
                    Verify anatomical markers before entering camera distance
                  </span>
                </>
              )}
            </div>
            <span className="font-mono text-[11px] text-lavender-mist shrink-0">
              {isApproved ? `Scale: ${cameraDistance} ${cameraDistanceUnit}` : 'Ref: IJCPD Norms'}
            </span>
          </div>

          {/* Level 3: Main Area (h-[620px] on desktop lg+ matching left canvas height & corners) */}
          {isApproved && analysis.measurements && analysis.measurements.length > 0 ? (
            <div className="lg:h-[620px] lg:overflow-y-auto lg:pr-1 space-y-3 rounded-2xl">
              {displayedMeasurements.map((m) => (
                <MeasurementCard
                  key={m.id}
                  measurement={m}
                  isSelected={selectedMeasurementId === m.id}
                  onSelect={() => setSelectedMeasurementId(m.id)}
                />
              ))}
            </div>
          ) : (
            <div className="min-h-[440px] lg:h-[620px] rounded-2xl bg-paper-white shadow-lovi border border-fog/40 p-4 sm:p-6 flex flex-col justify-between gap-4 text-center">
              {/* Top: Lock & Verification CTA */}
              <div className="space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-bone border border-fog/50 flex items-center justify-center text-indigo-ink shadow-sm">
                  <Lock className="w-5 h-5 text-indigo-ink" />
                </div>
                <div className="space-y-1">
                  <span className="inline-block px-3 py-0.5 rounded-tag text-[10.5px] font-mono font-medium uppercase tracking-wider bg-bone text-indigo-ink border border-fog/60">
                    Step 1: Verification Required
                  </span>
                  <h4 className="font-display font-medium text-lg text-indigo-ink">
                    Calculations & Angles Locked
                  </h4>
                  <p className="text-xs text-graphite/80 max-w-sm mx-auto leading-relaxed">
                    Per clinical workflow, <strong>till the doctor verifies the landmarks no calculation of angles or soft-tissue measurements is performed</strong>.
                  </p>
                </div>

                <div className="pt-1">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setShowApproveModal(true)}
                    className="text-xs font-semibold shadow-lovi mx-auto px-6 py-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1.5 text-verified-green" />
                    Verify Landmarks & Calculate Outputs
                  </Button>
                </div>
              </div>

              {/* Middle: Clinical Verification Instructions */}
              <div className="p-4 rounded-xl bg-porcelain border border-fog/40 text-xs text-left space-y-2">
                <div className="font-semibold text-indigo-ink flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-lilac-accent" />
                  <span>Clinical Instructions:</span>
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-xs text-graphite/70">
                  <li>Review the detected landmark markers (5px precision) on the profile photo.</li>
                  <li>Drag any marker to adjust its anatomical location if needed.</li>
                  <li>Click <strong>Verify Landmarks & Calculate Outputs</strong> to enter camera-to-person distance and calculate all 10 cephalometric outputs.</li>
                </ol>
              </div>

              {/* Bottom: Technical Provenance Box */}
              <div className="p-3.5 rounded-xl bg-bone/40 border border-fog/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-left">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-graphite min-w-0">
                  <Cpu className="w-3.5 h-3.5 text-lilac-accent shrink-0" />
                  <span className="break-words">Model: <strong className="text-indigo-ink">{analysis.modelVersion}</strong></span>
                  <span className="text-fog hidden sm:inline">•</span>
                  <span>Proc: <strong className="text-indigo-ink">{analysis.processingTimeMs}ms</strong></span>
                  <span className="text-fog hidden sm:inline">•</span>
                  <span>Res: <strong className="text-indigo-ink">{analysis.imageDimensions.width}×{analysis.imageDimensions.height}px</strong></span>
                </div>
                <span className="font-mono font-medium text-verified-green text-xs px-2.5 py-0.5 rounded-tag bg-verified-green/10 border border-verified-green/20 shrink-0 self-start sm:self-center">
                  10/10 Points
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Below Section A: Measurement Summary Table (When Approved) */}
      {isApproved && analysis.measurements && analysis.measurements.length > 0 && (
        <MeasurementSummaryTable
          measurements={analysis.measurements}
          selectedId={selectedMeasurementId}
          onSelect={(id) => setSelectedMeasurementId(id)}
        />
      )}

      {/* Below Section B: Statistical Visualization Chart (When Approved) */}
      {isApproved && analysis.measurements && analysis.measurements.length > 0 && (
        <MeasurementChart measurements={analysis.measurements} />
      )}

      {/* Below Section C: Comprehensive Technical Analysis Information Card (When Approved) */}
      {isApproved && (
        <div className="p-4 sm:p-6 rounded-card border border-fog/40 bg-paper-white shadow-lovi text-xs text-indigo-ink">
          <h4 className="font-display font-medium text-sm text-indigo-ink mb-4 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-lilac-accent" />
            Technical Metadata & Model Provenance
          </h4>

          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-4 gap-4 font-mono text-graphite">
            <div>
              <span className="text-lavender-mist block text-[10.5px]">Analysis ID</span>
              <strong className="text-indigo-ink font-semibold break-words">{analysis.id}</strong>
            </div>
            <div>
              <span className="text-lavender-mist block text-[10.5px]">Model Version</span>
              <strong className="text-indigo-ink font-semibold break-words">{analysis.modelVersion}</strong>
            </div>
            <div>
              <span className="text-lavender-mist block text-[10.5px]">Processing Time</span>
              <strong className="text-indigo-ink font-semibold">{analysis.processingTimeMs} ms</strong>
            </div>
            <div>
              <span className="text-lavender-mist block text-[10.5px]">Detected Loci</span>
              <strong className="text-indigo-ink font-semibold">{analysis.detectedLandmarksCount} / 10 points</strong>
            </div>
            <div>
              <span className="text-lavender-mist block text-[10.5px]">Image Resolution</span>
              <strong className="text-indigo-ink font-semibold">{analysis.imageDimensions.width} × {analysis.imageDimensions.height}px</strong>
            </div>
            <div>
              <span className="text-lavender-mist block text-[10.5px]">File Size</span>
              <strong className="text-indigo-ink font-semibold">{analysis.fileSizeKb} KB</strong>
            </div>
            <div>
              <span className="text-lavender-mist block text-[10.5px]">Timestamp</span>
              <strong className="text-indigo-ink font-semibold">{new Date(analysis.createdAt).toLocaleString()}</strong>
            </div>
            <div>
              <span className="text-lavender-mist block text-[10.5px]">Workflow Status</span>
              <strong className="text-verified-green font-semibold">
                Approved (Rev #{analysis.approvalRevision || 1})
              </strong>
            </div>
          </div>

          {analysis.clinicalNotes && (
            <div className="mt-4 pt-4 border-t border-fog/40 font-sans">
              <span className="text-lavender-mist font-semibold block mb-0.5">Clinical Observation Notes:</span>
              <p className="text-graphite italic">{analysis.clinicalNotes}</p>
            </div>
          )}
        </div>
      )}

      {/* Calibration Modal */}
      <CalibrationModal
        isOpen={showCalibrationModal}
        onClose={() => setShowCalibrationModal(false)}
        analysis={analysis}
        onCalibrationSaved={(updated) => {
          setCurrentAnalysis(updated);
          analysisService.saveAnalysis(updated);
          if (updated.cameraMetadata?.distance) {
            setCameraDistance(updated.cameraMetadata.distance);
            setApprovalFeedback(
              `Camera distance updated to ${updated.cameraMetadata.distance} ${updated.cameraMetadata.distanceUnit || 'cm'}. Linear measurements recalculated.`
            );
          }
          if (updated.cameraMetadata?.distanceUnit) {
            setCameraDistanceUnit(updated.cameraMetadata.distanceUnit);
          }
        }}
      />

      {/* Doctor Approval & Camera Distance / Edit Info Modal */}
      <Modal
        isOpen={showApproveModal}
        onClose={() => setShowApproveModal(false)}
        title={isApproved ? 'Edit Info' : 'Verify Landmarks & Enter Camera Distance'}
        maxWidth="md"
      >
        <div className="space-y-4 text-xs text-graphite">
          {!isApproved && (
            <>
              <div className="p-4 rounded-xl bg-porcelain border border-fog/50 text-indigo-ink space-y-1">
                <span className="font-display font-medium text-sm text-indigo-ink block">
                  Clinical Landmark Verification
                </span>
                <p className="text-xs text-graphite/80 leading-relaxed">
                  By confirming, you certify that all 10 anatomical landmarks localized on the profile photograph reflect the patient&apos;s true soft-tissue profile.
                </p>
              </div>

              {/* Camera Distance Input Field */}
              <div className="p-4 rounded-xl bg-porcelain border border-fog/50 space-y-2">
                <label className="block text-xs font-display font-medium text-indigo-ink">
                  Camera-to-Subject Distance: <span className="text-alert-rose">*</span>
                </label>
                <p className="text-[11px] text-lavender-mist">
                  Enter the measured distance between the camera lens and the subject during lateral photograph capture:
                </p>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="10"
                      max="10000"
                      step="1"
                      value={cameraDistance}
                      onChange={(e) => setCameraDistance(parseFloat(e.target.value) || 0)}
                      placeholder="e.g. 150"
                      className="w-full px-3 py-2 rounded-xl border border-fog/60 bg-paper-white text-indigo-ink font-mono font-medium focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                    />
                  </div>
                  <div>
                    <select
                      value={cameraDistanceUnit}
                      onChange={(e) => setCameraDistanceUnit(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-fog/60 bg-paper-white text-indigo-ink font-medium focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                    >
                      <option value="cm">cm (Centimetres)</option>
                      <option value="m">m (Metres)</option>
                      <option value="mm">mm (Millimetres)</option>
                    </select>
                  </div>
                </div>
                <span className="text-[10.5px] text-lavender-mist block font-mono">
                  Standard clinical NHP distance is typically 150 cm (1.5 m).
                </span>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-display font-medium text-indigo-ink mb-1">
              Verifying Practitioner:
            </label>
            <input
              type="text"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-fog/60 bg-paper-white text-indigo-ink focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
            />
          </div>

          <div>
            <label className="block text-xs font-display font-medium text-indigo-ink mb-1">
              Verification & Orientation Notes:
            </label>
            <textarea
              rows={2}
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-fog/60 bg-paper-white text-indigo-ink focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-fog/40">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowApproveModal(false)}
              disabled={approving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleApproveLandmarks}
              disabled={approving || (!isApproved && (!cameraDistance || cameraDistance <= 0))}
              className="font-semibold"
            >
              {approving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-paper-white border-t-transparent rounded-full animate-spin mr-1.5" />
                  {isApproved ? 'Saving...' : 'Calculating...'}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-verified-green" />
                  {isApproved ? 'Save Info' : 'Confirm & Calculate'}
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>

      {/* PDF Report Preview Modal */}
      {showReportModal && (
        <Modal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          title={`Clinical Photogrammetry Report: ${analysis.id}`}
          maxWidth="4xl"
        >
          <ReportPreview analysis={analysis} onClose={() => setShowReportModal(false)} />
        </Modal>
      )}
    </div>
  );
};
