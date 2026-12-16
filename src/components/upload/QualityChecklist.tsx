import React from 'react';
import { QualityState } from '../../types/analysis';
import { CheckCircle2, AlertTriangle, Clock, XCircle, Info } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface QualityCheckItem {
  id: string;
  label: string;
  description: string;
  status: QualityState;
  score?: number;
  notes?: string;
}

export interface QualityChecklistProps {
  items: QualityCheckItem[];
  overallStatus: QualityState;
  warnings?: string[];
  isSimulatedNotice?: boolean;
}

export const QualityChecklist: React.FC<QualityChecklistProps> = ({
  items,
  overallStatus,
  warnings = [],
  isSimulatedNotice = true
}) => {
  const getStatusIcon = (status: QualityState) => {
    switch (status) {
      case 'passed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-rose-500" />;
      default:
        return <Clock className="w-4 h-4 text-slate-400" />;
    }
  };

  const getStatusBadgeClass = (status: QualityState) => {
    switch (status) {
      case 'passed':
        return 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'warning':
        return 'text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'failed':
        return 'text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      default:
        return 'text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
        <div className="min-w-0">
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            Image Quality Verification Checklist
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Standard clinical photography criteria for facial soft-tissue analysis
          </p>
        </div>
        <span
          className={cn(
            'self-start sm:self-center shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize whitespace-nowrap',
            getStatusBadgeClass(overallStatus)
          )}
        >
          {overallStatus === 'pending' ? 'Verification Pending' : overallStatus === 'passed' ? 'Criteria Met (Simulated)' : 'Quality Warning'}
        </span>
      </div>

      {/* Notice about simulated validation */}
      {isSimulatedNotice && (
        <div className="mb-3 p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/60 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <p className="text-[11.5px] leading-relaxed">
            <strong>Demonstration Notice:</strong> Automated clinical quality checks are simulated in this interface. Final diagnostic accuracy requires manual operator validation of Natural Head Position (NHP) and lighting uniformity.
          </p>
        </div>
      )}

      {/* Checklist Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800"
          >
            <div className="mt-0.5 flex-shrink-0">{getStatusIcon(item.status)}</div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 break-words">
                  {item.label}
                </span>
                {item.score !== undefined && item.status !== 'pending' && (
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    {item.score}%
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Warnings if any */}
      {warnings.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
          {warnings.map((w, idx) => (
            <div key={idx} className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

