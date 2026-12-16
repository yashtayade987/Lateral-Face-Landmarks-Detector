import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { MeasurementResult } from '../../types/measurement';
import { useThemeStore } from '../../store/useThemeStore';

export interface MeasurementChartProps {
  measurements: MeasurementResult[];
}

export const MeasurementChart: React.FC<MeasurementChartProps> = ({ measurements }) => {
  const { theme } = useThemeStore();
  const [filterType, setFilterType] = useState<'angles' | 'all'>('angles');

  const filtered = measurements.filter((m) => {
    if (filterType === 'angles') return m.type === 'angle' || m.type === 'contour';
    return true;
  });

  const chartData = filtered.map((m) => {
    const normMean = m.referenceData?.mean || 0;
    return {
      name: m.name.replace(' Angle', '').replace(' Contour', ''),
      fullName: m.name,
      patientValue: m.value,
      normMean: normMean,
      unit: m.unit,
      diff: m.differenceFromNorm || 0,
      confidence: Math.round(m.confidence * 100)
    };
  });

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#334155' : '#e2e8f0';
  const textColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div className="p-3.5 sm:p-5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            Biometric Profile Comparison (Patient vs. IJCPD 2019 Norms)
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Angular and contour deviations relative to pediatric population mean
          </p>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
          <button
            onClick={() => setFilterType('angles')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              filterType === 'angles'
                ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Angular Parameters (°)
          </button>
          <button
            onClick={() => setFilterType('all')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              filterType === 'all'
                ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            All 10 Parameters
          </button>
        </div>
      </div>

      <div className="h-64 sm:h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="name"
              stroke={textColor}
              tick={{ fontSize: 11 }}
              interval={0}
              angle={-20}
              textAnchor="end"
            />
            <YAxis stroke={textColor} tick={{ fontSize: 11 }} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="p-3 rounded-lg bg-slate-900 text-white text-xs border border-slate-700 shadow-xl space-y-1">
                    <p className="font-bold text-sky-400">{d.fullName}</p>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-300">Patient Value:</span>
                      <span className="font-mono font-bold text-white">{d.patientValue} {d.unit}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-300">Normative Mean:</span>
                      <span className="font-mono text-slate-300">{d.normMean} {d.unit}</span>
                    </div>
                    <div className="flex justify-between gap-4 border-t border-slate-800 pt-1">
                      <span className="text-slate-300">Deviation:</span>
                      <span className="font-mono font-bold text-amber-300">
                        {d.diff > 0 ? `+${d.diff}` : d.diff} {d.unit}
                      </span>
                    </div>
                  </div>
                );
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
            <Bar
              dataKey="patientValue"
              name="Patient AI Calculated"
              fill="#0284c7"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="normMean"
              name="Preschool Cohort Norm (2019)"
              fill="#94a3b8"
              opacity={0.65}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

