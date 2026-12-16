import React, { useState } from 'react';
import { useThemeStore } from '../store/useThemeStore';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { aiService, resolveApiBase } from '../services/aiService';
import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  Cpu,
  Database,
  Lock,
  User,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Globe,
  Sliders,
  Sparkles
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { theme, setTheme } = useThemeStore();

  const [apiUrl, setApiUrl] = useState(resolveApiBase() || '/api');
  const [modelVersion, setModelVersion] = useState('Roboflow Serverless Workflow (RF-DETR Keypoint)');
  const [confidenceThreshold, setConfidenceThreshold] = useState(40);
  const [activeDataset, setActiveDataset] = useState('kerala_2019');
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');
  const [autoMaskNames, setAutoMaskNames] = useState(true);
  const [isPinging, setIsPinging] = useState(false);
  const [pingResult, setPingResult] = useState<string | null>(null);

  const handleTestConnection = async () => {
    setIsPinging(true);
    setPingResult(null);
    const start = performance.now();
    const [healthy, rfCfg] = await Promise.all([
      aiService.checkHealth(),
      aiService.getRoboflowConfig(),
    ]);
    const latency = Math.round(performance.now() - start);
    setIsPinging(false);
    if (healthy) {
      setPingResult(
        `Roboflow API Endpoint Healthy (${latency}ms) • Configured: ${
          rfCfg?.is_configured ? 'Yes' : 'Missing ROBOFLOW_API_KEY'
        }`
      );
    } else {
      setPingResult(`Endpoint unreachable (${latency}ms) — check /api or backend server.`);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            System & Reference Configuration
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage AI inference integration, research normative datasets, and display preferences
          </p>
        </div>
      </div>

      {/* 1. Theme and Interface Appearance */}
      <div className="p-4 sm:p-5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm space-y-4 text-xs">
        <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Sun className="w-4 h-4 text-sky-600" />
          Interface Theme & Display Preferences
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => setTheme('light')}
            className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-3 ${
              theme === 'light'
                ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/40'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
            }`}
          >
            <div className="p-2 rounded-lg bg-white border border-slate-200 text-slate-800">
              <Sun className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <strong className="text-sm block text-slate-900 dark:text-slate-100">Light Medical Theme</strong>
              <span className="text-[11px] text-slate-500">Pristine clinical SaaS dashboard style</span>
            </div>
          </div>

          <div
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-3 ${
              theme === 'dark'
                ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/40'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
            }`}
          >
            <div className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
              <Moon className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <strong className="text-sm block text-slate-900 dark:text-slate-100">Dark Diagnostic Theme</strong>
              <span className="text-[11px] text-slate-500">High-contrast photogrammetry inspection</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Reference Dataset Configuration */}
      <div className="p-4 sm:p-5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm space-y-4 text-xs">
        <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Database className="w-4 h-4 text-sky-600" />
          Active Normative Reference Dataset
        </h4>
        <p className="text-slate-500 leading-relaxed">
          Select which validated peer-reviewed dataset provides the normative baseline means and standard deviations for soft-tissue deviation calculations:
        </p>

        <div className="space-y-3">
          <label className={`block p-3.5 rounded-xl border transition-all cursor-pointer ${
            activeDataset === 'kerala_2019'
              ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/40'
              : 'border-slate-200 dark:border-slate-800'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <input
                  type="radio"
                  name="dataset"
                  checked={activeDataset === 'kerala_2019'}
                  onChange={() => setActiveDataset('kerala_2019')}
                  className="mt-0.5 text-sky-600 shrink-0"
                />
                <div className="min-w-0">
                  <strong className="text-xs text-slate-900 dark:text-slate-100 block">
                    Gautam, Sreedharan & Seetha (IJCPD 2019)
                  </strong>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Preschool Children of Thiruvananthapuram, Kerala (N=250, Ages 3–5 yrs, Flush Terminal Plane). Baseline for all 10 clinical parameters.
                  </p>
                </div>
              </div>
              <Badge variant="primary" size="sm" className="self-start shrink-0">Active Baseline</Badge>
            </div>
          </label>

          <label className={`block p-3.5 rounded-xl border transition-all cursor-pointer opacity-70 ${
            activeDataset === 'custom_dataset'
              ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/40'
              : 'border-slate-200 dark:border-slate-800'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <input
                  type="radio"
                  name="dataset"
                  checked={activeDataset === 'custom_dataset'}
                  onChange={() => setActiveDataset('custom_dataset')}
                  className="mt-0.5 text-sky-600 shrink-0"
                />
                <div className="min-w-0">
                  <strong className="text-xs text-slate-900 dark:text-slate-100 block">
                    Custom Multi-Center Pediatric Cohort (Staging)
                  </strong>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Allows uploading institutional CSV normative distributions for multi-ethnic orthodontic comparison.
                  </p>
                </div>
              </div>
              <Badge variant="outline" size="sm" className="self-start shrink-0">Extensible</Badge>
            </div>
          </label>
        </div>
      </div>

      {/* 3. AI Inference & Backend Integration Staging */}
      <div className="p-4 sm:p-5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-sky-600" />
              Python FastAPI & Laravel Backend Integration
            </h4>
            <p className="text-slate-500">
              Prepared REST contracts for OpenCV landmark inference service
            </p>
          </div>
          <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
            Target: FastAPI + Laravel
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              AI Inference Service Base URL
            </label>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Active Model Architecture
            </label>
            <input
              type="text"
              value={modelVersion}
              onChange={(e) => setModelVersion(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300 mb-1">
            <span>Minimum Landmark Confidence Threshold</span>
            <span className="font-mono text-sky-600">{confidenceThreshold}%</span>
          </div>
          <input
            type="range"
            min="60"
            max="99"
            value={confidenceThreshold}
            onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
            className="w-full cursor-pointer accent-sky-600"
          />
          <span className="text-[10px] text-slate-400">
            Landmarks localized with confidence below this threshold are flagged with warning pins.
          </span>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTestConnection}
            isLoading={isPinging}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1" />
            Ping AI Endpoint Status
          </Button>

          {pingResult && (
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 break-words">
              {pingResult}
            </span>
          )}
        </div>
      </div>

      {/* 4. Privacy & Consent Safeguards */}
      <div className="p-4 sm:p-5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm space-y-3 text-xs">
        <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Lock className="w-4 h-4 text-sky-600" />
          Pediatric Privacy & Ethical Safeguards
        </h4>

        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoMaskNames}
              onChange={(e) => setAutoMaskNames(e.target.checked)}
              className="rounded text-sky-600"
            />
            <span className="text-slate-800 dark:text-slate-200">
              Enforce name masking / pseudonymization in export reports for research anonymity.
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};
