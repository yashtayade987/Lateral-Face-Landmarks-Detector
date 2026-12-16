import React from 'react';
import { AnalysisProgress } from '../../types/analysis';
import { Modal } from '../common/Modal';
import {
  Sparkles,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Scan,
  Compass,
  Layers,
  AlertTriangle
} from 'lucide-react';
import { cn } from '../../utils/cn';

export interface AnalysisProgressModalProps {
  isOpen: boolean;
  progress: AnalysisProgress | null;
}

export const AnalysisProgressModal: React.FC<AnalysisProgressModalProps> = ({
  isOpen,
  progress
}) => {
  if (!isOpen) return null;

  const currentStage = progress?.stage || 1;

  const STAGES = [
    { num: 1, title: 'Preparing Image', desc: 'Validating format, geometry, and resolution', icon: Scan },
    { num: 2, title: 'Detecting Facial Landmarks', desc: 'Localizing 13 soft-tissue anatomical loci', icon: Layers },
    { num: 3, title: 'Identifying Reference Points', desc: 'Constructing NHP, facial plane & Sn–Pog\'', icon: Compass },
    { num: 4, title: 'Calculating Facial Measurements', desc: 'Computing 10 parameters vs IJCPD 2019 baseline', icon: Cpu },
    { num: 5, title: 'Preparing Analysis Report', desc: 'Synthesizing vector overlays & validation package', icon: FileCheck2 },
  ];

  return (
    <Modal isOpen={isOpen} onClose={() => {}} maxWidth="lg">
      <div className="py-2 space-y-6">
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400 mb-2 shadow-inner border border-sky-100 dark:border-sky-900">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Facial Profile Analysis in Progress
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Simulated demonstration analysis pipeline running
          </p>
        </div>

        {/* Global Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span className="font-mono text-sky-600 dark:text-sky-400 truncate min-w-0">
              Stage {currentStage} of 5: {progress?.stageName}
            </span>
            <span className="font-mono shrink-0">{progress?.percent ?? 15}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${progress?.percent ?? 15}%` }}
            />
          </div>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400 italic">
            {progress?.description || 'Executing pipeline...'}
          </p>
        </div>

        {/* 5 Stages Stepper */}
        <div className="space-y-2.5 pt-2">
          {STAGES.map((s) => {
            const isDone = s.num < currentStage;
            const isCurrent = s.num === currentStage;
            const Icon = s.icon;

            return (
              <div
                key={s.num}
                className={cn(
                  'flex items-center gap-3 p-2.5 rounded-xl border transition-all text-xs',
                  isDone
                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300'
                    : isCurrent
                    ? 'border-sky-400 dark:border-sky-700 bg-sky-50/70 dark:bg-sky-950/40 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/40 text-slate-400 opacity-60'
                )}
              >
                <div
                  className={cn(
                    'w-7 h-7 rounded-lg flex items-center justify-center font-bold font-mono text-xs flex-shrink-0',
                    isDone
                      ? 'bg-emerald-500 text-white'
                      : isCurrent
                      ? 'bg-sky-600 text-white animate-pulse'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                  )}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{s.title}</div>
                  <div className="text-[11px] opacity-80 leading-snug">{s.desc}</div>
                </div>

                {isCurrent && (
                  <span className="text-[10px] uppercase font-bold text-sky-600 dark:text-sky-400 animate-pulse font-mono shrink-0">
                    Processing
                  </span>
                )}
                {isDone && (
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 font-mono shrink-0">
                    Done
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Prototype Staging Disclaimer Note */}
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
          <p className="text-[11px] leading-relaxed">
            <strong>Demonstration Simulation:</strong> Output values and landmarks are synthetic demonstration coordinates for workflow and UI testing until the Python OpenCV FastAPI inference engine is connected.
          </p>
        </div>
      </div>
    </Modal>
  );
};

