import React from 'react';
import { MeasurementResult } from '../../types/measurement';
import { Badge } from '../common/Badge';
import { Eye, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface MeasurementSummaryTableProps {
  measurements: MeasurementResult[];
  selectedId: string | null;
  onSelect: (id: MeasurementResult['id']) => void;
}

export const MeasurementSummaryTable: React.FC<MeasurementSummaryTableProps> = ({
  measurements,
  selectedId,
  onSelect
}) => {
  return (
    <div className="w-full overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm">
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            Facial Measurement Summary Table
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Calibrated values against Thiruvananthapuram, Kerala preschool normative baseline (IJCPD 2019)
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md whitespace-nowrap">
          {measurements.length} Measurements
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">#</th>
              <th className="py-3 px-4">Measurement</th>
              <th className="py-3 px-4">AI Result</th>
              <th className="py-3 px-4">Unit</th>
              <th className="py-3 px-4">Confidence</th>
              <th className="py-3 px-4">Reference Norm (Mean ± SD)</th>
              <th className="py-3 px-4">Difference (Δ)</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
            {measurements.map((m) => {
              const isSelected = selectedId === m.id;
              const refMean = m.referenceData?.mean;
              const refSd = m.referenceData?.stdDev;
              const diff = m.differenceFromNorm;

              return (
                <tr
                  key={m.id}
                  onClick={() => onSelect(m.id)}
                  className={cn(
                    'transition-colors cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40',
                    isSelected && 'bg-sky-50/70 dark:bg-sky-950/40 font-medium'
                  )}
                >
                  <td className="py-3 px-4 font-mono text-slate-400 font-semibold">
                    {m.order}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                    <div className="flex items-center gap-1.5">
                      <span>{m.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-50 text-sm">
                    {m.value}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {m.unit}
                  </td>
                  <td className="py-3 px-4 font-mono">
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      {(m.confidence * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                    {refMean !== undefined && refSd !== undefined ? `${refMean} ± ${refSd}${m.unit}` : 'N/A'}
                  </td>
                  <td className="py-3 px-4 font-mono">
                    {diff !== undefined ? (
                      <span
                        className={cn(
                          'inline-flex items-center gap-0.5 font-bold',
                          Math.abs(diff) <= (refSd || 5) * 1.2
                            ? 'text-slate-600 dark:text-slate-400'
                            : diff > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                        )}
                      >
                        {diff > 0 ? <ArrowUpRight className="w-3 h-3" /> : diff < 0 ? <ArrowDownRight className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                        {diff > 0 ? `+${diff}` : diff} {m.unit}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {m.status === 'within_norm' && (
                      <Badge variant="success" size="sm">Within Norm</Badge>
                    )}
                    {m.status === 'borderline' && (
                      <Badge variant="warning" size="sm">Borderline</Badge>
                    )}
                    {m.status === 'deviated' && (
                      <Badge variant="danger" size="sm">Deviated</Badge>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(m.id);
                      }}
                      className={cn(
                        'p-1.5 rounded-lg transition-colors',
                        isSelected
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      )}
                      title="Inspect measurement on photograph"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

