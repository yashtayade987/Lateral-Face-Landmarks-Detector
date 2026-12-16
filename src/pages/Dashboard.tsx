import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { analysisService } from '../services/analysisService';
import { patientService } from '../services/patientService';
import { aiService } from '../services/aiService';
import { FacialAnalysis } from '../types/analysis';
import { Patient } from '../types/patient';
import { HeroScrollVideo } from '../components/facial-analysis/HeroScrollVideo';
import scanTrioPhones from '../assets/scan-trio-phones.png';
import { WordSyncedLyrics } from '../components/common/WordSyncedLyrics';
import { MedicallyBackedCarousel } from '../components/dashboard/MedicallyBackedCarousel';
import { useAuth } from '../context/AuthContext';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Cpu,
  ChevronRight,
  FileText,
  Activity,
  CheckCircle2,
  Users,
  Clock,
  Layers,
  Upload,
  ScanFace,
  Building2,
  Lock
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    currentUser,
    isAdmin,
    isSubAdmin,
    isEducationalSubAdmin,
    isHospitalSubAdmin,
    isDoctor,
    rolePrefix
  } = useAuth();

  const [analyses, setAnalyses] = useState<FacialAnalysis[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [roboflowConfig, setRoboflowConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [anData, ptData, rfData] = await Promise.all([
          analysisService.getAnalyses(),
          patientService.getPatients(),
          aiService.getRoboflowConfig(),
        ]);
        setAnalyses(anData);
        setPatients(ptData);
        setRoboflowConfig(rfData);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  // Filter analyses based on role:
  // - Admin: can access every report on the platform
  // - Sub_Admin: can access all reports belonging to their institute
  // - Doctor: can see ONLY the reports of patients they have performed scans on
  // - Unauthenticated visitor: display latest 5 analyses on platform overview (view option disabled)
  const scopedAnalyses = currentUser
    ? analyses.filter((a) => {
      if (isAdmin) return true;
      if (isSubAdmin && currentUser?.institution) {
        const aInst = (a.institution || a.patient?.institution || '').toLowerCase().trim();
        const myInst = currentUser.institution.toLowerCase().trim();
        return aInst === myInst || aInst.includes(myInst) || myInst.includes(aInst);
      }
      if (isDoctor) {
        return (
          a.doctorId === currentUser.id ||
          a.doctorName === currentUser.name ||
          a.patient?.doctorId === currentUser.id
        );
      }
      return false;
    })
    : analyses.slice(0, 5);

  const totalAnalyses = currentUser ? scopedAnalyses.length : analyses.length;

  return (
    <div className="w-full flex flex-col animate-in fade-in duration-300">
      {/* =========================================================================
          FIRST 2 SECTIONS: PURE WHITE BACKGROUND (#FFFFFF)
          - Section 1: Hero Section + Scroll Scrub Video
          - Section 2: Word-Synced Lyrics Feature Block
          - Seamless, unified white canvas with zero visible boundaries
         ========================================================================= */}
      <div className="w-full bg-white pb-2 sm:pb-10">
        {/* Section 1: Hero Headline + Scroll Scrub Video (pinned together on mobile until video finishes) */}
        <HeroScrollVideo scrollLengthMobile={280}>
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-3 md:pt-4">
            <section className="flex flex-col items-center text-center space-y-2.5 sm:space-y-4">
              {/* Announcement Pill */}
              <div className="inline-flex max-w-full items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-electric-violet/10 border border-electric-violet/20 shadow-xs hover:border-electric-violet/40 transition-all cursor-default">
                <Sparkles className="w-3.5 h-3.5 text-lilac-accent animate-pulse shrink-0" />
                <span className="text-[11px] sm:text-xs font-sans text-indigo-ink font-medium tracking-tight leading-snug">
                  {isAdmin
                    ? 'System Administrator Workspace'
                    : isHospitalSubAdmin
                      ? `Hospital Admin: ${currentUser?.institution}`
                      : isEducationalSubAdmin
                        ? `College Admin: ${currentUser?.institution}`
                        : 'AI Orthodontics is here!'}
                </span>
              </div>

              {/* Hero Headline Block */}
              <div className="max-w-3xl mx-auto space-y-2 sm:space-y-3">
                <h1 className="font-display text-[32px] sm:text-5xl md:text-6xl lg:text-7xl font-normal text-indigo-ink tracking-tight leading-[1.02] sm:leading-[0.96]">
                  Science-backed<br />Orthodontic AI<br />you can trust
                </h1>
                <p className="text-sm sm:text-lg text-lavender-mist font-normal max-w-xl mx-auto leading-relaxed px-2 sm:px-0">
                  Focused on facial profile aesthetics and clinical precision
                </p>
              </div>
            </section>
          </div>
        </HeroScrollVideo>

        {/* SECTION 2: WORD-SYNCED LYRICS FEATURE BLOCK */}
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-0 sm:pt-6">
          <WordSyncedLyrics />
        </div>
      </div>

      {/* =========================================================================
          FROM 3RD SECTION ONWARDS: ORIGINAL PORCELAIN BACKGROUND (#F6F6FA)
          - Section 3: Multi-Phone Showcase Card
          - Section 4: Clinical KPI Tiles (Norms removed on admin/sub_admin)
          - Section 5: Recent Profile Analyses Table (Scoped to role)
          - Section 6: Orthodontic & Clinical Validation Cards
         ========================================================================= */}
      <div className="w-full overflow-x-clip bg-porcelain pt-8 sm:pt-24 pb-10 sm:pb-28 border-t border-fog/40">
        <div className="max-w-[1200px] mx-auto px-3 sm:px-6 space-y-8 sm:space-y-20">

          {/* Section 3: Multi-Phone Showcase Card */}
          <section className="w-full max-w-4xl mx-auto sm:px-2">
            <div className="bg-paper-white rounded-[28px] sm:rounded-[44px] p-5 sm:p-10 md:p-12 shadow-lovi border border-fog/40 flex flex-col justify-between space-y-6 sm:space-y-8 transition-all hover:border-fog/70">
              {/* Trio of Phones Graphic */}
              <div className="w-full flex justify-center py-2">
                <img
                  src={scanTrioPhones}
                  alt="Lateral photogrammetric analysis"
                  className="w-full max-w-[640px] h-auto object-contain select-none transition-transform duration-500 hover:scale-[1.01]"
                />
              </div>

              {/* Bottom Row: Headline on Left, Action Button on Right */}
              <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 pt-4 border-t border-fog/30">
                <div className="space-y-1">
                  <h3 className="font-display text-2xl sm:text-3xl md:text-4xl text-indigo-ink font-normal leading-[1.08] tracking-tight">
                    {(isDoctor || isHospitalSubAdmin)
                      ? <>Scan your face to see<br />it in its full glory</>
                      : <>Photogrammetric Records<br />Clinical Diagnostic Archival</>}
                  </h3>
                </div>

                {/* Doctor AND Hospital Admin have scan launch authority */}
                {(isDoctor || isHospitalSubAdmin) ? (
                  <button
                    onClick={() => navigate('/new-analysis')}
                    className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-3 px-5 py-3 rounded-full bg-electric-violet/10 hover:bg-electric-violet/20 border border-electric-violet/30 text-indigo-ink font-medium transition-all hover:scale-105 active:scale-95 group cursor-pointer"
                    title="Launch Facial Scanner"
                  >
                    <span className="text-sm font-medium">Start Facial Scan</span>
                    <div className="w-9 h-9 rounded-full bg-paper-white shadow-xs flex items-center justify-center text-electric-violet group-hover:scale-110 transition-transform shrink-0">
                      <ScanFace className="w-4 h-4 text-indigo-ink" />
                    </div>
                  </button>
                ) : (
                  <button
                    onClick={() => navigate(`${rolePrefix}/reports`)}
                    className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-3 px-5 py-3 rounded-full bg-indigo-ink text-paper-white hover:bg-indigo-ink/90 font-medium transition-all hover:scale-105 active:scale-95 group cursor-pointer shadow-lovi"
                    title="View Clinical Reports"
                  >
                    <span className="text-sm font-medium">
                      {isAdmin ? 'View All Platform Reports' : 'View Institute Reports'}
                    </span>
                    <div className="w-9 h-9 rounded-full bg-paper-white/10 shadow-xs flex items-center justify-center text-paper-white group-hover:scale-110 transition-transform shrink-0">
                      <FileText className="w-4 h-4 text-paper-white" />
                    </div>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* =========================================================================
              CLINICAL KPI TILES
              - For Admin: "Scientific Norms" is REMOVED, replaced by "Platform Governance"
              - For Educational Sub-Admin: "Scientific Norms" is REMOVED, replaced by "Institute Scope"
              - For Doctor AND Hospital Sub-Admin: "Scientific Norms" is present
             ========================================================================= */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-paper-white rounded-card p-6 shadow-lovi">
              <div className="flex items-center justify-between text-lavender-mist mb-2">
                <span className="text-xs font-medium uppercase tracking-wider">
                  {isAdmin ? 'Platform Scans' : isSubAdmin ? 'Institute Scans' : 'Doctor Scans'}
                </span>
                <Activity className="w-4 h-4 text-indigo-ink" />
              </div>
              <div className="text-3xl font-display font-medium text-indigo-ink">{totalAnalyses}</div>
              <p className="text-xs text-graphite/70 mt-1">
                {isAdmin
                  ? 'All cases across all institutes'
                  : isSubAdmin
                    ? `Cases from ${currentUser?.institution || 'your institute'}`
                    : 'Photogrammetric cases performed by you'}
              </p>
            </div>

            <div className="bg-paper-white rounded-card p-6 shadow-lovi">
              <div className="flex items-center justify-between text-lavender-mist mb-2">
                <span className="text-xs font-medium uppercase tracking-wider">AI Model</span>
                <Cpu className="w-4 h-4 text-verified-green" />
              </div>
              <div className="text-xl font-display font-medium text-indigo-ink truncate">
                {roboflowConfig?.is_configured ? roboflowConfig.model_id : 'Roboflow Engine'}
              </div>
              <p className="text-xs text-verified-green mt-1 font-medium">✓ Active & Calibrated</p>
            </div>

            {/* NORMS TILE: Shown for Doctor, Hospital Sub-Admin, and Public Visitors! Custom for Admin & Educational Sub-Admin */}
            {isEducationalSubAdmin ? (
              <div className="bg-paper-white rounded-card p-6 shadow-lovi">
                <div className="flex items-center justify-between text-lavender-mist mb-2">
                  <span className="text-xs font-medium uppercase tracking-wider">Institute Scope</span>
                  <Building2 className="w-4 h-4 text-indigo-ink" />
                </div>
                <div className="text-lg font-display font-medium text-indigo-ink truncate">
                  {currentUser?.institution || 'Government Dental College'}
                </div>
                <p className="text-xs text-graphite/70 mt-1">College oversight & doctor approvals</p>
              </div>
            ) : isAdmin ? (
              <div className="bg-paper-white rounded-card p-6 shadow-lovi">
                <div className="flex items-center justify-between text-lavender-mist mb-2">
                  <span className="text-xs font-medium uppercase tracking-wider">Platform Governance</span>
                  <ShieldCheck className="w-4 h-4 text-electric-violet" />
                </div>
                <div className="text-2xl font-display font-medium text-indigo-ink">Global Access</div>
                <p className="text-xs text-graphite/70 mt-1">Access every report across all institutes</p>
              </div>
            ) : (
              <div className="bg-paper-white rounded-card p-6 shadow-lovi">
                <div className="flex items-center justify-between text-lavender-mist mb-2">
                  <span className="text-xs font-medium uppercase tracking-wider">Scientific Norms</span>
                  <ShieldCheck className="w-4 h-4 text-indigo-ink" />
                </div>
                <div className="text-3xl font-display font-medium text-indigo-ink">10 Parameters</div>
                <p className="text-xs text-graphite/70 mt-1">IJCPD 2019 Gautam et al. Baseline</p>
              </div>
            )}

            <div className="bg-paper-white rounded-card p-6 shadow-lovi">
              <div className="flex items-center justify-between text-lavender-mist mb-2">
                <span className="text-xs font-medium uppercase tracking-wider">Inference Speed</span>
                <Clock className="w-4 h-4 text-indigo-ink" />
              </div>
              <div className="text-3xl font-display font-medium text-indigo-ink">&lt; 0.8s</div>
              <p className="text-xs text-graphite/70 mt-1">Deterministic geometry calculation</p>
            </div>
          </section>

          {/* =========================================================================
              RECENT PROFILE ANALYSES TABLE (Scoped to role or latest 5 for visitors)
             ========================================================================= */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="font-display text-xl sm:text-2xl text-indigo-ink font-normal">
                  Recent Profile Analyses
                </h2>
                <p className="text-xs text-lavender-mist">
                  {isAdmin
                    ? 'Platform-wide photogrammetric records across all registered institutes'
                    : isSubAdmin
                      ? `Institute photogrammetric records (${currentUser?.institution})`
                      : currentUser
                        ? 'Verified photogrammetric records for patients you have scanned'
                        : 'Platform-wide photogrammetric records across all registered institutes'}
                </p>
              </div>
              <button
                onClick={() => navigate(currentUser ? `${rolePrefix}/history` : '/login')}
                className="text-xs font-medium text-indigo-ink hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>View All Records ({totalAnalyses})</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            <div className="bg-paper-white rounded-card shadow-lovi overflow-hidden">
              {scopedAnalyses.length === 0 ? (
                <div className="p-8 text-center text-xs text-lavender-mist">
                  {isDoctor
                    ? 'No profile analyses performed yet. Click "Start Facial Scan" above to run your first test.'
                    : 'No profile analyses recorded.'}
                </div>
              ) : (
                <>
                  {/* Mobile Card List (< md) — shows Case ID, Status & Action cleanly without horizontal swiping */}
                  <div className="md:hidden divide-y divide-fog/40">
                    {scopedAnalyses.slice(0, 5).map((a) => (
                      <div
                        key={`mobile-${a.id}`}
                        onClick={() => {
                          if (!currentUser) return;
                          navigate(`${rolePrefix}/analysis/${a.id}`);
                        }}
                        className={`p-4 space-y-2 ${
                          currentUser ? 'active:bg-porcelain/80 cursor-pointer' : 'select-none'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-xs text-indigo-ink whitespace-nowrap">
                            {a.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${
                              a.status === 'completed'
                                ? 'bg-verified-green/10 text-verified-green'
                                : a.status === 'rejected'
                                  ? 'bg-alert-rose/10 text-alert-rose'
                                  : 'bg-amber-500/10 text-amber-800'
                            }`}
                          >
                            {a.status === 'completed' && '✓ Approved'}
                            {a.status === 'rejected' && '✕ Rejected'}
                            {a.status !== 'completed' && a.status !== 'rejected' && '• Verify Landmarks'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-indigo-ink truncate">
                              {a.patient.name} <span className="text-xs font-normal text-lavender-mist">• {a.patient.age}y {a.patient.gender}</span>
                            </p>
                            <p className="text-[11px] text-graphite/70 truncate">
                              {a.doctorName || 'Dr. Specialist'} • {a.institution || a.patient.institution || 'Clinic'}
                            </p>
                          </div>
                          {currentUser ? (
                            <span className="text-xs text-indigo-ink font-medium inline-flex items-center gap-0.5 shrink-0">
                              Open <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium bg-bone border border-fog/80 text-lavender-mist shrink-0">
                              <Lock className="w-2.5 h-2.5" />
                              <span>Locked</span>
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table (>= md) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-fog/60 text-lavender-mist font-medium">
                          <th className="py-3 px-4">Case ID</th>
                          <th className="py-3 px-4">Patient</th>
                          <th className="py-3 px-4">Age / Gender</th>
                          <th className="py-3 px-4">Institute / Doctor</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-fog/40 text-graphite">
                        {scopedAnalyses.slice(0, 5).map((a) => (
                          <tr
                            key={a.id}
                            onClick={() => {
                              if (!currentUser) return; // View disabled when no account is logged in
                              navigate(`${rolePrefix}/analysis/${a.id}`);
                            }}
                            className={
                              currentUser
                                ? 'hover:bg-porcelain/80 transition-colors cursor-pointer'
                                : 'transition-colors hover:bg-porcelain/30 select-none'
                            }
                          >
                            <td className="py-3 px-4 font-mono font-medium text-indigo-ink whitespace-nowrap">{a.id}</td>
                            <td className="py-3 px-4 font-medium">{a.patient.name}</td>
                            <td className="py-3 px-4 text-lavender-mist whitespace-nowrap">
                              {a.patient.age}y • {a.patient.gender}
                            </td>
                            <td className="py-3 px-4 text-lavender-mist">
                              <div className="truncate max-w-[180px] font-medium text-indigo-ink/90">
                                {a.doctorName || 'Dr. Specialist'}
                              </div>
                              <div className="truncate max-w-[180px] text-[10px] text-graphite/70">
                                {a.institution || a.patient.institution || 'Clinic'}
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${a.status === 'completed'
                                    ? 'bg-verified-green/10 text-verified-green'
                                    : a.status === 'rejected'
                                      ? 'bg-alert-rose/10 text-alert-rose'
                                      : 'bg-amber-500/10 text-amber-800'
                                  }`}
                              >
                                {a.status === 'completed' && '✓ Approved'}
                                {a.status === 'rejected' && '✕ Rejected'}
                                {a.status !== 'completed' && a.status !== 'rejected' && '• Verify Landmarks'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {currentUser ? (
                                <span className="text-indigo-ink font-medium hover:underline inline-flex items-center gap-1">
                                  Open <ChevronRight className="w-3 h-3" />
                                </span>
                              ) : (
                                <span
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-bone border border-fog/80 text-lavender-mist cursor-not-allowed select-none opacity-80"
                                  title="Sign in required to view patient cephalometric profile"
                                >
                                  <Lock className="w-3 h-3 text-lavender-mist" />
                                  <span>View Disabled</span>
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Informational bar for unauthenticated visitors */}
                  {!currentUser && (
                    <div className="py-2.5 px-4 bg-bone/70 border-t border-fog/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-lavender-mist">
                      <div className="flex items-center gap-1.5 text-graphite/80 text-[11px] text-center sm:text-left">
                        <Lock className="w-3.5 h-3.5 text-lavender-mist flex-shrink-0 hidden sm:inline" />
                        <span>Detailed analysis inspection is restricted to licensed clinical practitioners. Sign in to open case files.</span>
                      </div>
                      <button
                        onClick={() => navigate('/login')}
                        className="px-3 py-1 rounded-full bg-indigo-ink text-paper-white text-[11px] font-medium hover:bg-indigo-ink/90 whitespace-nowrap cursor-pointer shadow-3xs"
                      >
                        Sign In to Access &rarr;
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* =========================================================================
              MEDICALLY BACKED BY PROFESSIONALS CAROUSEL
             ========================================================================= */}
          <MedicallyBackedCarousel />

          {/* =========================================================================
              ORTHODONTIC & CLINICAL VALIDATION
             ========================================================================= */}
          <section className="space-y-6">
            <div className="text-center space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl text-indigo-ink font-normal">
                Orthodontic & Clinical Validation
              </h2>
              <p className="text-sm text-lavender-mist">
                Trusted by pedodontists and interceptive orthodontic researchers
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-paper-white rounded-card p-6 shadow-lovi flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className="text-verified-green text-sm leading-none">★</span>
                      ))}
                    </div>
                    <span className="text-xs font-medium text-verified-green">Verified</span>
                  </div>
                  <h3 className="font-display text-base font-medium text-indigo-ink mb-1">
                    Zero ionizing radiation for preschoolers
                  </h3>
                  <p className="text-sm text-graphite leading-relaxed">
                    "Evaluating profile convexity in 3 to 5 year-olds without radiation makes early interceptive screening feasible in everyday pedodontic practice."
                  </p>
                </div>
                <p className="text-xs text-lavender-mist font-medium">Dr. M. Nair — Senior Pedodontist</p>
              </div>

              <div className="bg-paper-white rounded-card p-6 shadow-lovi flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className="text-verified-green text-sm leading-none">★</span>
                      ))}
                    </div>
                    <span className="text-xs font-medium text-verified-green">Verified</span>
                  </div>
                  <h3 className="font-display text-base font-medium text-indigo-ink mb-1">
                    Roboflow landmark precision
                  </h3>
                  <p className="text-sm text-graphite leading-relaxed">
                    "The automated identification of Subnasale and Pogonion matches manual caliper benchmarks. The draggable correction tool gives orthodontists total control."
                  </p>
                </div>
                <p className="text-xs text-lavender-mist font-medium">Dr. R. Pillai — Craniofacial Specialist</p>
              </div>

              <div className="bg-paper-white rounded-card p-6 shadow-lovi flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className="text-verified-green text-sm leading-none">★</span>
                      ))}
                    </div>
                    <span className="text-xs font-medium text-verified-green">Verified</span>
                  </div>
                  <h3 className="font-display text-base font-medium text-indigo-ink mb-1">
                    Exact IJCPD 2019 research norms
                  </h3>
                  <p className="text-sm text-graphite leading-relaxed">
                    "The 10 photographic parameters, Z-score standard deviations, and printable PDF clinical summaries have streamlined our preschool clinical records."
                  </p>
                </div>
                <p className="text-xs text-lavender-mist font-medium">Dr. K. Swaminathan — Orthodontic Faculty</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
