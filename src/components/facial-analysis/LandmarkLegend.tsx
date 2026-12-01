import React from 'react';
import { cn } from '../../utils/cn';

export const LandmarkLegend: React.FC<{ className?: string; isApproved?: boolean }> = ({
  className,
  isApproved = false,
}) => {
  return (
    <div
      className={cn(
        'p-3 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-sm text-xs',
        className
      )}
    >
      <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
        Anatomical Overlay Legend
      </div>

      {!isApproved ? (
        <div className="flex flex-wrap items-center gap-5 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-cyan-500 ring-2 ring-cyan-300/60" />
            <span className="text-slate-600 dark:text-slate-300">Anatomical Landmark Marker (5px)</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
          {/* Untouched AI Landmark */}
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center w-3.5 h-3.5 rounded-full bg-cyan-500 ring-2 ring-cyan-300/60 dark:ring-cyan-900" />
            <span className="text-slate-600 dark:text-slate-300">AI Prediction</span>
          </div>

          {/* Doctor-Edited Landmark */}
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-amber-500 rotate-45 border border-amber-600" />
            <span className="text-slate-600 dark:text-slate-300">Doctor-Edited</span>
          </div>

          {/* Active Selected Measurement */}
          <div className="flex items-center gap-2">
            <span className="w-5 h-0.5 bg-sky-600 dark:bg-sky-400 rounded-full" />
            <span className="text-slate-600 dark:text-slate-300">Active Vector</span>
          </div>

          {/* Linear Calibrated Measurement */}
          <div className="flex items-center gap-2">
            <span className="w-5 h-0.5 border-b-2 border-dashed border-purple-500" />
            <span className="text-slate-600 dark:text-slate-300">Reference Plane</span>
          </div>
        </div>
      )}
    </div>
  );
};
