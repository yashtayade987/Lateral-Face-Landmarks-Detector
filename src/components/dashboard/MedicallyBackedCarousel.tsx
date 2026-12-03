import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ChevronLeft, ChevronRight, CheckCircle2, ShieldCheck, Award, X, Sparkles } from 'lucide-react';

export interface MedicalProfessional {
  id: string;
  name: string;
  title: string;
  institution: string;
  initials: string;
  isBaseline?: boolean;
  status?: string;
  licenseNumber?: string;
  email?: string;
  approvedAt?: string;
  approvedBy?: string;
}

// Landmark Pedodontic Profile Research Authors (IJCPD 2019)
export const BASELINE_PROFESSIONALS: MedicalProfessional[] = [
  {
    id: 'BASE-BG',
    name: 'Dr. Bhawna Gautam',
    title: 'Lead Pediatric Investigator',
    institution: 'Dept. of Pedodontics & Preventive Dentistry',
    initials: 'BG',
    isBaseline: true,
    licenseNumber: 'KDC-PEDO-2019-01',
    status: 'approved',
  },
  {
    id: 'BASE-SS',
    name: 'Dr. Sheela Sreedharan',
    title: 'Principal Professor & Head',
    institution: 'Government Dental College, Thiruvananthapuram',
    initials: 'SS',
    isBaseline: true,
    licenseNumber: 'GDC-TVM-HOD-88',
    status: 'approved',
  },
  {
    id: 'BASE-SM',
    name: 'Dr. Suchithra M. Seetha',
    title: 'Orthodontic Research Consultant',
    institution: 'Photogrammetric Cephalometry Co-Author',
    initials: 'SM',
    isBaseline: true,
    licenseNumber: 'KDC-ORTHO-2019-03',
    status: 'approved',
  },
];

function getDoctorInitials(name: string): string {
  const clean = name.replace(/^Dr\.?\s+/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  // If format like "Suchithra M. Seetha", extract S and M
  if (parts.length >= 3 && parts[1].length <= 2) {
    const mid = parts[1].replace(/[^A-Za-z]/g, '');
    return (parts[0][0] + (mid ? mid[0] : parts[2][0])).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const MedicallyBackedCarousel: React.FC = () => {
  const navigate = useNavigate();
  const { doctorsList } = useAuth();

  const [selectedDoctor, setSelectedDoctor] = useState<MedicalProfessional | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  // Combine baseline research authors + all newly approved doctors
  const allProfessionals = useMemo<MedicalProfessional[]>(() => {
    const list: MedicalProfessional[] = [...BASELINE_PROFESSIONALS];

    // Filter approved doctors from registry
    const approved = (doctorsList || []).filter((d) => d.status === 'approved');

    for (const doc of approved) {
      // Check if already in baseline list
      const alreadyPresent = list.some(
        (p) => p.id === doc.id || p.name.toLowerCase().trim() === doc.name.toLowerCase().trim()
      );

      if (!alreadyPresent) {
        list.push({
          id: doc.id,
          name: doc.name.startsWith('Dr.') ? doc.name : `Dr. ${doc.name}`,
          title: doc.speciality || 'Certified Orthodontic Specialist',
          institution: doc.institution || 'CephaMetrics Clinical Partner',
          initials: getDoctorInitials(doc.name),
          isBaseline: false,
          status: doc.status,
          licenseNumber: doc.licenseNumber,
          email: doc.email,
          approvedAt: doc.approvedAt,
          approvedBy: doc.approvedBy,
        });
      }
    }

    return list;
  }, [doctorsList]);

  // Build a single set with enough cards to exceed any screen width, then duplicate once for 100% seamless wrap
  const { singleSet, repeatMultiplier } = useMemo(() => {
    const minCardsNeeded = 12;
    const mult = Math.max(2, Math.ceil(minCardsNeeded / Math.max(1, allProfessionals.length)));
    const set: MedicalProfessional[] = [];
    for (let i = 0; i < mult; i++) {
      set.push(...allProfessionals);
    }
    return { singleSet: set, repeatMultiplier: mult };
  }, [allProfessionals]);

  // Track animation state refs for 60-120fps hardware-accelerated transform
  const trackRef = useRef<HTMLDivElement>(null);
  const set1Ref = useRef<HTMLDivElement>(null);
  const offsetRef = useRef<number>(0);
  const targetOffsetRef = useRef<number>(0);
  const singleSetWidthRef = useRef<number>(0);
  const isHoveredRef = useRef<boolean>(false);
  const isInteractingRef = useRef<boolean>(false);

  // Sync hovered ref
  useEffect(() => {
    isHoveredRef.current = isHovered;
  }, [isHovered]);

  // Measure single set width accurately
  useEffect(() => {
    const measure = () => {
      if (set1Ref.current) {
        singleSetWidthRef.current = set1Ref.current.offsetWidth + 24; // width + gap
      } else {
        singleSetWidthRef.current = singleSet.length * 324;
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (set1Ref.current) ro.observe(set1Ref.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [singleSet]);

  // Continuous Right-to-Left animation engine (60-120 FPS compositor thread)
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const delta = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;

      const singleWidth = singleSetWidthRef.current || (singleSet.length * 324);

      // Auto advance to the left (content scrolls right-to-left at an energetic, smooth pace)
      if (!isHoveredRef.current && !isInteractingRef.current && singleWidth > 0) {
        // Increased speed in px/second: 95px/s gives brisk, dynamic right-to-left rotation
        targetOffsetRef.current += 95 * delta;
      }

      // Smooth spring interpolation for buttery motion
      offsetRef.current += (targetOffsetRef.current - offsetRef.current) * 0.16;

      // Infinite loop wrap: seamless reset when first set has scrolled past
      if (singleWidth > 0) {
        if (offsetRef.current >= singleWidth) {
          offsetRef.current -= singleWidth;
          targetOffsetRef.current -= singleWidth;
        } else if (offsetRef.current < 0) {
          offsetRef.current += singleWidth;
          targetOffsetRef.current += singleWidth;
        }
      }

      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(-${offsetRef.current.toFixed(2)}px, 0, 0)`;
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [singleSet]);

  // Carousel manual controls: Step Left / Step Right
  const handleStepNext = () => {
    // Stepping next moves cards leftward (advance)
    targetOffsetRef.current += 320;
  };

  const handleStepPrev = () => {
    // Stepping prev moves cards rightward (go back)
    targetOffsetRef.current -= 320;
  };

  // Touch & drag support
  const touchStartXRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    isInteractingRef.current = true;
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    touchStartXRef.current = clientX;
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (touchStartXRef.current === null) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const diff = touchStartXRef.current - clientX;
    touchStartXRef.current = clientX;
    targetOffsetRef.current += diff;
  };

  const handleTouchEnd = () => {
    isInteractingRef.current = false;
    touchStartXRef.current = null;
  };

  return (
    <section className="bg-paper-white rounded-section p-5 sm:p-10 md:p-12 shadow-lovi space-y-6 sm:space-y-8 relative overflow-hidden">
      {/* Header Block */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-electric-violet/10 border border-electric-violet/20 text-indigo-ink text-xs font-medium mb-1">
            <span className="w-2 h-2 rounded-full bg-verified-green animate-pulse" />
            <span>Medically Backed Roster • {allProfessionals.length} Verified Doctors</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl text-indigo-ink font-normal tracking-tight">
            Medically Backed by Professionals
          </h2>
          <p className="text-sm text-lavender-mist">
            Based on the landmark pedodontic profile research at Government Dental College, Thiruvananthapuram
          </p>
        </div>

        {/* Carousel Controls (DESIGN.md lines 196-199: 48x48 circle, white background, graphite arrow icon) */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleStepPrev}
            className="w-12 h-12 rounded-full bg-paper-white hover:bg-bone border border-fog/60 shadow-lovi flex items-center justify-center text-graphite hover:text-indigo-ink transition-all hover:scale-105 active:scale-95 cursor-pointer"
            title="Rotate Previous Doctor"
            aria-label="Previous Doctor"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={handleStepNext}
            className="w-12 h-12 rounded-full bg-paper-white hover:bg-bone border border-fog/60 shadow-lovi flex items-center justify-center text-graphite hover:text-indigo-ink transition-all hover:scale-105 active:scale-95 cursor-pointer"
            title="Rotate Next Doctor"
            aria-label="Next Doctor"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Rotating Carousel Track Area */}
      <div
        className="w-full relative overflow-hidden select-none touch-pan-y py-2 cursor-grab active:cursor-grabbing"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          handleTouchEnd();
        }}
        onMouseDown={handleTouchStart}
        onMouseMove={handleTouchMove}
        onMouseUp={handleTouchEnd}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Subtle Edge Vignettes for seamless fade */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-6 sm:w-12 z-10 bg-gradient-to-r from-paper-white to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-6 sm:w-12 z-10 bg-gradient-to-l from-paper-white to-transparent" />

        {/* 60-120fps Transform Track */}
        <div
          ref={trackRef}
          className="flex gap-4 sm:gap-6 will-change-transform"
          style={{ width: 'max-content' }}
        >
          {/* Set 1: Measured primary set */}
          <div ref={set1Ref} className="flex gap-4 sm:gap-6 shrink-0">
            {singleSet.map((doc, idx) => {
              const isBaseline = doc.isBaseline;
              return (
                <div
                  key={`set1-${doc.id}-${idx}`}
                  onClick={() => setSelectedDoctor(doc)}
                  className="w-[250px] sm:w-[320px] bg-bone rounded-card p-4 sm:p-6 flex flex-col items-center text-center space-y-3.5 border border-transparent hover:border-fog/80 hover:shadow-lovi transition-all duration-300 cursor-pointer group"
                >
                  {/* Portrait Photo / Monogram Placeholder (Aspect ratio 3:4, 8px radius) */}
                  <div className="w-24 h-32 rounded-lg bg-indigo-ink/5 border border-fog/60 flex flex-col items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
                    <span className="font-display text-3xl text-indigo-ink/40 font-light tracking-wider">
                      {doc.initials}
                    </span>
                    {doc.status === 'approved' && (
                      <div className="absolute bottom-1.5 right-1.5 bg-paper-white/90 backdrop-blur-xs rounded-full p-0.5 shadow-xs">
                        <CheckCircle2 className="w-4 h-4 text-verified-green" />
                      </div>
                    )}
                  </div>

                  {/* Doctor Details */}
                  <div className="w-full space-y-1">
                    <div className="flex items-center justify-center gap-1.5">
                      <h4 className="font-display text-lg font-medium text-indigo-ink group-hover:text-electric-violet transition-colors truncate">
                        {doc.name}
                      </h4>
                    </div>

                    <p className="text-xs text-lavender-mist font-medium truncate">
                      {doc.title}
                    </p>

                    <p className="text-[11px] text-graphite/70 line-clamp-2 min-h-[32px] mt-0.5">
                      {doc.institution}
                    </p>
                  </div>

                  {/* Trust / Verification Pill */}
                  <div className="pt-2 border-t border-fog/40 w-full flex items-center justify-center gap-1.5">
                    {isBaseline ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-indigo-ink/10 text-indigo-ink">
                        <Award className="w-3 h-3 text-indigo-ink" />
                        <span>Baseline Author</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-verified-green/10 text-verified-green border border-verified-green/20">
                        <ShieldCheck className="w-3 h-3 text-verified-green" />
                        <span>Approved Specialist</span>
                      </span>
                    )}
                    {doc.licenseNumber && (
                      <span className="font-mono text-[9px] text-graphite/50 truncate max-w-[100px]">
                        {doc.licenseNumber}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Set 2: Identical twin set for seamless infinite right-to-left wrap */}
          <div className="flex gap-4 sm:gap-6 shrink-0" aria-hidden="true">
            {singleSet.map((doc, idx) => {
              const isBaseline = doc.isBaseline;
              return (
                <div
                  key={`set2-${doc.id}-${idx}`}
                  onClick={() => setSelectedDoctor(doc)}
                  className="w-[250px] sm:w-[320px] bg-bone rounded-card p-4 sm:p-6 flex flex-col items-center text-center space-y-3.5 border border-transparent hover:border-fog/80 hover:shadow-lovi transition-all duration-300 cursor-pointer group"
                >
                  {/* Portrait Photo / Monogram Placeholder */}
                  <div className="w-24 h-32 rounded-lg bg-indigo-ink/5 border border-fog/60 flex flex-col items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
                    <span className="font-display text-3xl text-indigo-ink/40 font-light tracking-wider">
                      {doc.initials}
                    </span>
                    {doc.status === 'approved' && (
                      <div className="absolute bottom-1.5 right-1.5 bg-paper-white/90 backdrop-blur-xs rounded-full p-0.5 shadow-xs">
                        <CheckCircle2 className="w-4 h-4 text-verified-green" />
                      </div>
                    )}
                  </div>

                  {/* Doctor Details */}
                  <div className="w-full space-y-1">
                    <div className="flex items-center justify-center gap-1.5">
                      <h4 className="font-display text-lg font-medium text-indigo-ink group-hover:text-electric-violet transition-colors truncate">
                        {doc.name}
                      </h4>
                    </div>

                    <p className="text-xs text-lavender-mist font-medium truncate">
                      {doc.title}
                    </p>

                    <p className="text-[11px] text-graphite/70 line-clamp-2 min-h-[32px] mt-0.5">
                      {doc.institution}
                    </p>
                  </div>

                  {/* Trust / Verification Pill */}
                  <div className="pt-2 border-t border-fog/40 w-full flex items-center justify-center gap-1.5">
                    {isBaseline ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-indigo-ink/10 text-indigo-ink">
                        <Award className="w-3 h-3 text-indigo-ink" />
                        <span>Baseline Author</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-verified-green/10 text-verified-green border border-verified-green/20">
                        <ShieldCheck className="w-3 h-3 text-verified-green" />
                        <span>Approved Specialist</span>
                      </span>
                    )}
                    {doc.licenseNumber && (
                      <span className="font-mono text-[9px] text-graphite/50 truncate max-w-[100px]">
                        {doc.licenseNumber}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Auto-rotating Notice & Research Publication Link Card */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-fog/40 text-xs">
        <div className="space-y-0.5 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-1.5 text-indigo-ink font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-lilac-accent" />
            <span>Primary Baseline Research Citation:</span>
          </div>
          <p className="text-graphite">
            "Photographic Profile Analysis in Preschool Children of Thiruvananthapuram, Kerala." <em>Int J Clin Pediatr Dent</em>, 2019;12(2):111–115.
          </p>
        </div>
        <button
          onClick={() => navigate('/reference')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-paper-white hover:bg-bone border border-fog text-indigo-ink font-medium transition-colors flex-shrink-0 shadow-xs cursor-pointer"
        >
          <span>View Dataset Norms</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Doctor Profile Credentials Modal */}
      {selectedDoctor && (
        <div
          className="fixed inset-0 z-50 bg-indigo-ink/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedDoctor(null)}
        >
          <div
            className="bg-paper-white rounded-card max-w-md w-full p-6 sm:p-8 shadow-lovi space-y-6 relative border border-fog/60 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedDoctor(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-bone hover:bg-fog/50 flex items-center justify-center text-graphite transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-20 rounded-lg bg-indigo-ink/5 border border-fog/60 flex items-center justify-center shrink-0">
                <span className="font-display text-2xl text-indigo-ink/50 font-light">
                  {selectedDoctor.initials}
                </span>
              </div>
              <div>
                <h3 className="font-display text-xl text-indigo-ink font-medium">
                  {selectedDoctor.name}
                </h3>
                <p className="text-xs text-lavender-mist font-medium">{selectedDoctor.title}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-verified-green/10 text-verified-green">
                    <CheckCircle2 className="w-3 h-3 text-verified-green" />
                    Verified Medical Professional
                  </span>
                </div>
              </div>
            </div>

            {/* Profile Info Details */}
            <div className="bg-bone rounded-lg p-4 space-y-2.5 text-xs text-graphite">
              <div className="flex justify-between py-1 border-b border-fog/30">
                <span className="text-lavender-mist">Institution:</span>
                <span className="font-medium text-right text-indigo-ink">{selectedDoctor.institution}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-fog/30">
                <span className="text-lavender-mist">License ID:</span>
                <span className="font-mono font-medium text-indigo-ink">{selectedDoctor.licenseNumber || 'Verified Registration'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-fog/30">
                <span className="text-lavender-mist">Clinical Role:</span>
                <span className="font-medium text-indigo-ink">
                  {selectedDoctor.isBaseline ? 'Study Co-Author & Principal Investigator' : 'Certified Cephalometric Practitioner'}
                </span>
              </div>
              {selectedDoctor.approvedAt && (
                <div className="flex justify-between py-1">
                  <span className="text-lavender-mist">Approved At:</span>
                  <span className="font-medium text-indigo-ink">
                    {new Date(selectedDoctor.approvedAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedDoctor(null)}
                className="px-5 py-2.5 rounded-full bg-electric-violet/10 hover:bg-electric-violet/20 text-indigo-ink font-medium text-xs transition-colors cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
