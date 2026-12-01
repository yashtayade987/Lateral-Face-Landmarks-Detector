import React from 'react';
import { MeasurementResult } from '../../types/measurement';
import { useAppStore } from '../../store/useAppStore';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import {
  Compass,
  Ruler,
  Spline,
  Eye,
  CheckCircle,
  AlertCircle,
  Info,
  Layers
} from 'lucide-react';
import { cn } from '../../utils/cn';

export interface MeasurementCardProps {
  measurement: MeasurementResult;
  isSelected: boolean;
  onSelect: () => void;
}

export const MeasurementCard: React.FC<MeasurementCardProps> = ({
  measurement,
  isSelected,
  onSelect
}) => {
  const { setSelectedMeasurementId } = useAppStore();

  const getStatusBadge = (status: MeasurementResult['status']) => {
    switch (status) {
      case 'within_norm':
        return <Badge variant="success" size="sm"><CheckCircle className="w-3 h-3 mr-0.5" /> Within Baseline Norm</Badge>;
      case 'borderline':
        return <Badge variant="warning" size="sm"><AlertCircle className="w-3 h-3 mr-0.5" /> Borderline (1–2 SD)</Badge>;
      case 'deviated':
        return <Badge variant="danger" size="sm"><AlertCircle className="w-3 h-3 mr-0.5" /> Deviated (&gt;2 SD)</Badge>;
      default:
        return <Badge variant="secondary" size="sm">Baseline</Badge>;
    }
  };

  const getTypeIcon = () => {
    switch (measurement.type) {
      case 'angle':
        return <Compass className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
      case 'linear':
        return <Ruler className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'contour':
        return <Spline className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
    }
  };

  return (
    <div
      onClick={onSelect}
      className={cn(
        'group relative p-4 rounded-xl border transition-all duration-200 cursor-pointer select-none bg-white dark:bg-slate-900',
        isSelected
          ? 'border-sky-500 dark:border-sky-400 ring-2 ring-sky-500/20 shadow-md shadow-sky-500/5 dark:shadow-sky-950/20'
          : 'border-slate-200/90 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs'
      )}
    >
      {/* Header: Measurement Name, Type & Order Badge */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center justify-center w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
            {measurement.order}
          </div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
            {measurement.name}
          </h4>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {getTypeIcon()}
        </div>
      </div>

      {/* Primary Value Display */}
      <div className="flex items-baseline justify-between my-2">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-black font-mono tracking-tight text-slate-900 dark:text-slate-50">
            {measurement.value}
          </span>
          <span className="text-sm font-bold text-slate-500 dark:text-slate-400">
            {measurement.unit}
          </span>
        </div>

        {/* Status Badge */}
        <div>{getStatusBadge(measurement.status)}</div>
      </div>

      {/* Special Sub-measurements for Measurement #10 (Upper & Lower Lip Projections) */}
      {measurement.subMeasurements && (
        <div className="my-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1.5">
          <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
            Bimaxillary Projections (Sn–Pog&apos; Plane):
          </div>
          {measurement.subMeasurements.map((sub) => (
            <div key={sub.id} className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-600 dark:text-slate-300">{sub.name.split(' (')[0]}:</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100">{sub.value} {sub.unit}</span>
                <span className="text-[10px] text-slate-400">
                  (Δ {sub.difference > 0 ? `+${sub.difference}` : sub.difference}mm)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Contour Coordinate Indicator for Sulcus Measurements */}
      {measurement.type === 'contour' && (
        <div className="my-2 flex items-center gap-1.5 text-[11px] text-purple-700 dark:text-purple-300 font-mono">
          <Layers className="w-3.5 h-3.5" />
          <span>Curvature Path: Point {measurement.id.includes('maxillary') ? "A'" : "B'"} Spline</span>
        </div>
      )}

      {/* Brief Clinical Explanation */}
      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 my-2">
        {measurement.explanation}
      </p>

      {/* Anatomical Landmarks Involved */}
      <div className="flex flex-wrap items-center gap-1 my-2">
        <span className="text-[10.5px] text-slate-400 font-medium mr-1">Points:</span>
        {measurement.anatomicalLandmarks.map((lm) => (
          <span
            key={lm}
            className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60"
          >
            {lm.replace('_prime', "'")}
          </span>
        ))}
      </div>

      {/* Footer: Confidence and Interactive View on Photograph Button */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          Confidence:{' '}
          <strong className="text-slate-800 dark:text-slate-200 font-mono">
            {(measurement.confidence * 100).toFixed(0)}%
          </strong>
        </div>

        <Button
          type="button"
          size="sm"
          variant={isSelected ? 'primary' : 'outline'}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedMeasurementId(measurement.id);
          }}
          className="text-xs h-7 px-2.5"
        >
          <Eye className="w-3.5 h-3.5 mr-1" />
          {isSelected ? 'Viewing' : 'View on Profile'}
        </Button>
      </div>
    </div>
  );
};

