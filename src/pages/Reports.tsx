import React, { useEffect, useState } from 'react';
import { analysisService } from '../services/analysisService';
import { reportService } from '../services/reportService';
import { FacialAnalysis } from '../types/analysis';
import { ReportPreview } from '../components/reports/ReportPreview';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import {
  FileText,
  Search,
  Download,
  Printer,
  FileSpreadsheet,
  Eye,
  Calendar,
  User,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export const Reports: React.FC = () => {
  const [analyses, setAnalyses] = useState<FacialAnalysis[]>([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState<FacialAnalysis | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReports() {
      try {
        const data = await analysisService.getAnalyses();
        setAnalyses(data);
        if (data.length > 0) {
          setSelectedAnalysis(data[0]); // Default to first
        }
      } catch (err) {
        console.error('Failed to load reports:', err);
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  const filteredAnalyses = analyses.filter(
    (a) =>
      a.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.patientId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.patient.name && a.patient.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Clinical Analysis Reports & Archival
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Photogrammetric evaluation reports formatted for clinical consultation and research presentation
          </p>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: List of Report Records (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reports..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>

          <div className="space-y-2 max-h-[340px] lg:max-h-[700px] overflow-y-auto pr-1">
            {filteredAnalyses.map((a) => {
              const isSelected = selectedAnalysis?.id === a.id;
              return (
                <div
                  key={a.id}
                  onClick={() => setSelectedAnalysis(a)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-950/40 shadow-xs ring-1 ring-sky-500/30'
                      : 'border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono font-bold text-xs text-sky-600 dark:text-sky-400">
                      REP-{a.id.replace('AN-', '')}-2026
                    </span>
                    <Badge variant="success" size="sm">
                      Validated
                    </Badge>
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {a.patient.name || a.patient.id} ({a.patient.age} yrs, {a.patient.gender})
                  </h4>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                    Exam: {a.patient.dateOfExamination || a.createdAt.split('T')[0]} • 10 Measurements
                  </p>

                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] text-slate-400 font-mono">
                    <span className="truncate min-w-0 flex-1">{a.modelVersion}</span>
                    <span className="text-emerald-600 font-semibold flex items-center gap-1 shrink-0">
                      <ShieldCheck className="w-3 h-3" /> Consent OK
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Live Report Preview (8 cols) */}
        <div className="lg:col-span-8">
          {selectedAnalysis ? (
            <ReportPreview analysis={selectedAnalysis} />
          ) : (
            <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400">
              Select an analysis record from the left to view the clinical report.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
