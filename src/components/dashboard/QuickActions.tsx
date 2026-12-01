import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, FileText, Users, ArrowRight } from 'lucide-react';

export const QuickActions: React.FC = () => {
  const navigate = useNavigate();

  const actions = [
    {
      title: 'Start New Analysis',
      description: 'Upload lateral profile & compute 10 research facial parameters',
      icon: PlusCircle,
      path: '/new-analysis',
      accent: 'border-sky-500/30 hover:border-sky-500 bg-sky-50/40 dark:bg-sky-950/20 text-sky-700 dark:text-sky-300'
    },
    {
      title: 'View Previous Reports',
      description: 'Export and print clinical research reports with landmark overlays',
      icon: FileText,
      path: '/reports',
      accent: 'border-emerald-500/30 hover:border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300'
    },
    {
      title: 'Manage Patient Records',
      description: 'Search pediatric cohort, consent verification & dentition stages',
      icon: Users,
      path: '/patients',
      accent: 'border-purple-500/30 hover:border-purple-500 bg-purple-50/40 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {actions.map((act) => {
        const Icon = act.icon;
        return (
          <div
            key={act.title}
            onClick={() => navigate(act.path)}
            className={`p-4 rounded-xl border transition-all cursor-pointer group flex items-start justify-between shadow-xs ${act.accent}`}
          >
            <div className="space-y-1 pr-2">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 flex-shrink-0" />
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                  {act.title}
                </h4>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {act.description}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:translate-x-0.5 transition-all flex-shrink-0 mt-1" />
          </div>
        );
      })}
    </div>
  );
};

