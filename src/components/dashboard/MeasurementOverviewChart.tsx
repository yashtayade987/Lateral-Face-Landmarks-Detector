import React from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip
} from 'recharts';
import { useThemeStore } from '../../store/useThemeStore';

export const MeasurementOverviewChart: React.FC = () => {
  const { theme } = useThemeStore();

  // Normalized spider / radar data representing mean angular profile balance across current mock cohort
  const radarData = [
    { subject: 'Profile Ang', current: 168.4, norm: 168.4, fullMark: 180 },
    { subject: 'Nasolabial', current: 104.2, norm: 104.2, fullMark: 130 },
    { subject: 'Nasofrontal', current: 132.8, norm: 132.8, fullMark: 150 },
    { subject: 'Nasofacial', current: 32.5, norm: 32.5, fullMark: 50 },
    { subject: 'Nasomental', current: 128.6, norm: 128.6, fullMark: 140 },
    { subject: 'Mentocervical', current: 114.3, norm: 114.3, fullMark: 130 },
  ];

  const isDark = theme === 'dark';
  const strokeColor = isDark ? '#475569' : '#cbd5e1';
  const textColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div className="p-5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            Cohort Soft-Tissue Symmetry Polygon
          </h4>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300">
            N=250 Reference
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Composite angular distribution vs. Kerala baseline
        </p>
      </div>

      <div className="h-60 w-full flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
            <PolarGrid stroke={strokeColor} />
            <PolarAngleAxis dataKey="subject" stroke={textColor} tick={{ fontSize: 10 }} />
            <PolarRadiusAxis angle={30} domain={[0, 180]} stroke={textColor} tick={false} />
            <Radar
              name="Preschool Cohort Mean"
              dataKey="current"
              stroke="#0284c7"
              fill="#0284c7"
              fillOpacity={0.4}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="p-2 rounded-lg bg-slate-900 text-white text-xs border border-slate-700 shadow-lg">
                    <p className="font-bold text-sky-400">{d.subject}</p>
                    <p className="font-mono">Cohort Mean: {d.current}°</p>
                  </div>
                );
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 text-center">
        Values scaled in standard cephalometric degrees (°)
      </div>
    </div>
  );
};

