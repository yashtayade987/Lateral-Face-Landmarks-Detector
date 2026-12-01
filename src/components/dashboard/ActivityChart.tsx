import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { useThemeStore } from '../../store/useThemeStore';

export const ActivityChart: React.FC = () => {
  const { theme } = useThemeStore();

  const activityData = [
    { date: 'Oct 24', analyses: 8, completed: 8 },
    { date: 'Oct 25', analyses: 14, completed: 13 },
    { date: 'Oct 26', analyses: 11, completed: 11 },
    { date: 'Oct 27', analyses: 19, completed: 19 },
    { date: 'Oct 28', analyses: 16, completed: 15 },
    { date: 'Oct 29', analyses: 22, completed: 22 },
    { date: 'Oct 30', analyses: 27, completed: 26 },
  ];

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#334155' : '#f1f5f9';
  const textColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div className="p-5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            Facial Profile Analysis Activity
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily throughput for pediatric patient cohort evaluations
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            Processed
          </span>
        </div>
      </div>

      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={activityData} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="date" stroke={textColor} tick={{ fontSize: 11 }} />
            <YAxis stroke={textColor} tick={{ fontSize: 11 }} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="p-2.5 rounded-lg bg-slate-900 text-white text-xs border border-slate-700 shadow-xl space-y-1">
                    <p className="font-semibold text-sky-400">{d.date}</p>
                    <p className="font-mono">Analyses Processed: {d.analyses}</p>
                    <p className="font-mono text-emerald-400">Successful: {d.completed}</p>
                  </div>
                );
              }}
            />
            <Line
              type="monotone"
              dataKey="analyses"
              stroke="#0284c7"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#0284c7', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 6, fill: '#0369a1' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

