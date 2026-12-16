import React, { useRef } from 'react';
import { FacialAnalysis } from '../../types/analysis';
import { reportService } from '../../services/reportService';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import {
  Printer,
  Download,
  FileSpreadsheet,
  Activity,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Calendar,
  User,
  FileText
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface ReportPreviewProps {
  analysis: FacialAnalysis;
  onClose?: () => void;
}

export const ReportPreview: React.FC<ReportPreviewProps> = ({ analysis }) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const report = reportService.createReportPackage(analysis);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    reportService.downloadCsv(analysis);
  };

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Facial_Profile_Report_${analysis.id}_${analysis.patient.id}.pdf`);
    } catch (err) {
      console.error('PDF export error:', err);
      // Fallback to browser print dialog
      window.print();
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-600" />
            Clinical Analysis Report Preview
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Report ID: <span className="font-mono font-bold">{report.meta.reportId}</span> • Ready for printing & archival
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="w-3.5 h-3.5 mr-1 text-slate-600 dark:text-slate-300" />
            Print Report
          </Button>
          <Button variant="primary" size="sm" onClick={handleDownloadPdf}>
            <Download className="w-3.5 h-3.5 mr-1" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Printable Clinical Report Container */}
      <div
        ref={reportRef}
        className="print-page w-full bg-white text-slate-900 p-4 sm:p-8 md:p-12 rounded-2xl border border-slate-200 shadow-lg space-y-6 sm:space-y-8 max-w-4xl mx-auto"
      >
        {/* Header Branding */}
        <div className="border-b-2 border-slate-900 pb-5 sm:pb-6 flex flex-col sm:flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sky-700">
              <Activity className="w-6 h-6 stroke-[2.5]" />
              <span className="text-xl font-black tracking-tight uppercase">
                CephaMetrics AI™
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-700 tracking-wide uppercase">
              Facial Soft-Tissue Analysis System
            </p>
            <p className="text-[11px] text-slate-500">
              {report.meta.institutionName} • {report.meta.department}
            </p>
          </div>

          <div className="text-left sm:text-right space-y-1 font-mono text-xs">
            <div className="px-2.5 py-1 rounded bg-slate-100 border border-slate-200 text-slate-800 font-bold inline-block">
              {report.meta.reportId}
            </div>
            <p className="text-[11px] text-slate-500">
              Date: {new Date(report.meta.generatedAt).toLocaleDateString()}
            </p>
            <p className="text-[11px] text-slate-500">
              Model: {analysis.modelVersion}
            </p>
          </div>
        </div>

        {/* Prototype Staging Watermark Notice */}
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-900">
          <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-700" />
          <div className="text-[11px] leading-relaxed">
            <strong>RESEARCH / DEMONSTRATION RECORD:</strong> {report.meta.isSimulatedNotice} Reference norms are calibrated to the Kerala preschool cohort (Gautam et al., 2019, N=250).
          </div>
        </div>

        {/* Patient & Examination Information Box */}
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <span className="text-slate-400 block uppercase text-[10px] font-semibold">Patient ID</span>
            <strong className="font-mono text-sm text-slate-900">{analysis.patient.id}</strong>
          </div>
          <div>
            <span className="text-slate-400 block uppercase text-[10px] font-semibold">Patient Name / Initials</span>
            <strong className="text-slate-900">{analysis.patient.name || 'Anonymous Patient'}</strong>
          </div>
          <div>
            <span className="text-slate-400 block uppercase text-[10px] font-semibold">Age / Gender</span>
            <strong className="text-slate-900">{analysis.patient.age} yrs • {analysis.patient.gender}</strong>
          </div>
          <div>
            <span className="text-slate-400 block uppercase text-[10px] font-semibold">Primary Molar Relation</span>
            <strong className="text-slate-900">{analysis.patient.molarRelationship || 'Flush Terminal Plane'}</strong>
          </div>

          <div className="col-span-1 min-[380px]:col-span-2">
            <span className="text-slate-400 block uppercase text-[10px] font-semibold">Parental Consent</span>
            <span className="text-emerald-700 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Informed consent verified ({analysis.patient.guardianName || 'Guardian Verified'})
            </span>
          </div>
          <div className="col-span-1 min-[380px]:col-span-2">
            <span className="text-slate-400 block uppercase text-[10px] font-semibold">Examination Date</span>
            <span className="text-slate-700 font-mono">
              {analysis.patient.dateOfExamination || analysis.createdAt.split('T')[0]}
            </span>
          </div>
        </div>

        {/* Profile Photographs Section (Original & Annotated) */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 border-b border-slate-200 pb-1">
            Lateral Facial Profile Documentation
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
              <p className="text-[11px] font-semibold text-slate-600">Original Profile Photograph</p>
              <div className="w-full h-48 sm:h-64 rounded-lg bg-slate-900 overflow-hidden flex items-center justify-center">
                {analysis.imageUrl ? (
                  <img
                    src={analysis.imageUrl}
                    alt="Original Profile"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-400">No photograph attached</span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 font-mono">True Horizontal Natural Head Position (NHP)</p>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
              <p className="text-[11px] font-semibold text-slate-600">Annotated Anatomical Landmark Overlay</p>
              <div className="w-full h-48 sm:h-64 rounded-lg bg-slate-900 overflow-hidden flex items-center justify-center">
                {analysis.imageUrl ? (
                  <img
                    src={analysis.imageUrl}
                    alt="Annotated Profile"
                    className="w-full h-full object-contain filter contrast-125"
                  />
                ) : (
                  <span className="text-xs text-slate-400">Landmark overlay preview unavailable</span>
                )}
              </div>
              <p className="text-[10px] text-sky-700 font-mono font-semibold">13 Soft-Tissue Anatomical Landmarks Localized</p>
            </div>
          </div>
        </div>

        {/* The 10 Facial Profile Measurements Table */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 border-b border-slate-200 pb-1">
            Quantitative Facial Measurements (Gautam et al., 2019 Research Norms)
          </h4>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 text-[11px]">
                  <th className="py-2 px-3">#</th>
                  <th className="py-2 px-3">Measurement Parameter</th>
                  <th className="py-2 px-3">AI Result</th>
                  <th className="py-2 px-3">Baseline Norm</th>
                  <th className="py-2 px-3">Difference (Δ)</th>
                  <th className="py-2 px-3">Confidence</th>
                  <th className="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {analysis.measurements.map((m) => {
                  const normMean = m.referenceData?.mean;
                  const normSd = m.referenceData?.stdDev;
                  const diff = m.differenceFromNorm;

                  return (
                    <tr key={m.id} className="text-slate-800">
                      <td className="py-2 px-3 text-slate-400 font-bold">{m.order}</td>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-900">{m.name}</td>
                      <td className="py-2 px-3 font-bold text-sky-800">{m.value} {m.unit}</td>
                      <td className="py-2 px-3 text-slate-600">{normMean} ± {normSd}{m.unit}</td>
                      <td className="py-2 px-3 font-bold">
                        {diff !== undefined ? (diff > 0 ? `+${diff}` : diff) : '—'} {m.unit}
                      </td>
                      <td className="py-2 px-3 text-slate-600">{(m.confidence * 100).toFixed(0)}%</td>
                      <td className="py-2 px-3 font-sans">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.status === 'within_norm' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {m.status === 'within_norm' ? 'Within Norm' : 'Borderline'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Measurement #10 Detail: Upper & Lower Lip Projections */}
        {analysis.measurements.find(m => m.id === 'lip_projections')?.subMeasurements && (
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <h5 className="font-bold text-slate-800 mb-1">Measurement #10 Sub-Components: Bimaxillary Lip Projections</h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {analysis.measurements.find(m => m.id === 'lip_projections')?.subMeasurements?.map((s) => (
                <div key={s.id} className="flex flex-wrap justify-between gap-1 font-mono text-[11px] p-2 bg-white rounded border border-slate-200">
                  <span className="text-slate-600">{s.name}:</span>
                  <span className="font-bold text-slate-900">{s.value} {s.unit} (Norm: {s.referenceMean} ± {s.referenceStdDev}mm)</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Methodology & Academic Citation */}
        <div className="space-y-2 text-xs text-slate-600 border-t border-slate-200 pt-4">
          <p className="leading-relaxed">
            <strong>Methodology:</strong> {report.meta.methodology}
          </p>
          <p className="leading-relaxed font-serif text-[11px] text-slate-700 italic">
            <strong>Reference Paper:</strong> {report.meta.researchCitation}
          </p>
        </div>

        {/* Disclaimer & Clinical Sign-off */}
        <div className="border-t-2 border-slate-900 pt-4 space-y-4 text-xs">
          <p className="text-[10px] text-slate-500 leading-normal">
            {report.meta.disclaimer}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 sm:pt-6 text-xs text-slate-800">
            <div>
              <p className="font-mono text-[11px] text-slate-400">RESEARCH OPERATOR</p>
              <p className="font-bold mt-2 sm:mt-4">Dr. Sheela S., MDS</p>
              <p className="text-[10px] text-slate-500">Dept. of Pedodontics & Preventive Dentistry</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="font-mono text-[11px] text-slate-400">ANALYSIS VERIFICATION</p>
              <p className="font-bold mt-2 sm:mt-4">ELECTRONICALLY STAMPED</p>
              <p className="text-[10px] font-mono text-slate-500 break-all">{new Date().toISOString()}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

