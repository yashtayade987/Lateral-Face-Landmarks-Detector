import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FacialAnalysis } from '../../types/analysis';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Eye, ArrowRight, User } from 'lucide-react';

export interface RecentAnalysesTableProps {
  analyses: FacialAnalysis[];
}

export const RecentAnalysesTable: React.FC<RecentAnalysesTableProps> = ({ analyses }) => {
  const navigate = useNavigate();

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            Recent Facial Profile Analyses
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Automated pedodontic soft-tissue photogrammetry records
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/history')}
          className="text-xs"
        >
          View Full History
          <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Analysis ID</th>
              <th className="py-3 px-4">Patient</th>
              <th className="py-3 px-4">Age / Gender</th>
              <th className="py-3 px-4">Examination Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Landmarks</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
            {analyses.slice(0, 5).map((a) => (
              <tr
                key={a.id}
                onClick={() => navigate(`/analysis/${a.id}`)}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <td className="py-3 px-4 font-mono font-bold text-sky-600 dark:text-sky-400">
                  {a.id}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {a.patient.name || a.patient.id}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {a.patient.id}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                  {a.patient.age} yrs • {a.patient.gender}
                </td>
                <td className="py-3 px-4 font-mono text-slate-500">
                  {a.patient.dateOfExamination || a.createdAt.split('T')[0]}
                </td>
                <td className="py-3 px-4">
                  <Badge variant={a.status === 'completed' ? 'success' : 'warning'} size="sm">
                    {a.status === 'completed' ? 'Analyzed' : a.status}
                  </Badge>
                </td>
                <td className="py-3 px-4 font-mono">
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {a.detectedLandmarksCount}
                  </span>
                  <span className="text-slate-400"> / 13 detected</span>
                </td>
                <td className="py-3 px-4 text-right">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/analysis/${a.id}`);
                    }}
                    className="h-7 text-xs px-2.5"
                  >
                    <Eye className="w-3.5 h-3.5 mr-1" />
                    Open Workspace
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

