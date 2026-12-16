import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';

export const AppLayout: React.FC = () => {
  const location = useLocation();
  const isHome =
    location.pathname === '/' ||
    location.pathname === '/admin' ||
    location.pathname === '/admin/' ||
    location.pathname === '/admin/overview';

  const isAnalysisPage = location.pathname.includes('/analysis');

  return (
    <div className={`min-h-screen w-full overflow-x-clip ${isHome ? 'bg-white' : 'bg-porcelain'} text-indigo-ink font-sans flex flex-col relative selection:bg-indigo-ink/10 selection:text-indigo-ink`}>
      {/* Sticky Top Navigation */}
      <Header />

      {/* Main Page Content Canvas */}
      {isHome ? (
        <main className="flex-1 w-full">
          <Outlet />
        </main>
      ) : isAnalysisPage ? (
        <main className="flex-1 w-full max-w-[1560px] mx-auto px-3 sm:px-6 lg:px-8 py-4 md:py-6">
          <Outlet />
        </main>
      ) : (
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-3 sm:px-6 py-6 md:py-12">
          <Outlet />
        </main>
      )}

      {/* Subtle Clinical Minimal Footer */}
      <footer className={`w-full border-t border-fog/60 bg-paper-white/50 py-6 sm:py-8 px-4 sm:px-6 ${isHome ? 'mt-0' : 'mt-8 sm:mt-16'} text-center text-xs text-lavender-mist`}>
        <div className={`${isAnalysisPage ? 'max-w-[1560px]' : 'max-w-[1200px]'} mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4`}>
          <div className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-2">
            <span className="font-display font-semibold text-indigo-ink text-sm whitespace-nowrap">Lóvi CephaMetrics™</span>
            <span className="hidden sm:inline">—</span>
            <span>Prescription-Grade Facial Profile & AI Photogrammetry</span>
          </div>
          <p className="text-[11px] text-graphite/70">
            Normative Pediatric Dataset (IJCPD 2019) • Roboflow Vision API Integration
          </p>
        </div>
      </footer>
    </div>
  );
};
