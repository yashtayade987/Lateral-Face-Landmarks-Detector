import React from 'react';
import { cn } from '../../utils/cn';

export const LandmarkLegend: React.FC<{ className?: string }> = ({ className }) => {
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

      <div className="flex flex-wrap items-center gap-5 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-cyan-500 ring-2 ring-cyan-300/60" />
          <span className="text-slate-600 dark:text-slate-300">Anatomical Landmark Marker (5px)</span>
        </div>
      </div>
    </div>
  );
};
