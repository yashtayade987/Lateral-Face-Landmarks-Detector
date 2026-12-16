import React, { useState } from 'react';
import {
  MEASUREMENT_DEFINITIONS,
  RESEARCH_PAPER_INFO
} from '../data/researchDataset';
import { ANATOMICAL_LANDMARKS } from '../data/landmarksConfig';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import {
  BookOpen,
  Compass,
  Ruler,
  Spline,
  ExternalLink,
  Layers,
  FileCheck,
  Search,
  Filter,
  CheckCircle2,
  Info
} from 'lucide-react';

export const MeasurementReference: React.FC = () => {
  const [selectedMeasurement, setSelectedMeasurement] = useState(MEASUREMENT_DEFINITIONS[0]);
  const [activeTab, setActiveTab] = useState<'measurements' | 'landmarks' | 'paper'>('measurements');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMeasurements = MEASUREMENT_DEFINITIONS.filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.definition.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Measurement Scientific Reference & Normative Database
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Photographic Profile Analysis in Preschool Children (IJCPD 2019;12(2):111–115)
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="w-full sm:w-auto flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('measurements')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition-all text-center ${
              activeTab === 'measurements'
                ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            The 10 Measurements
          </button>
          <button
            onClick={() => setActiveTab('landmarks')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'landmarks'
                ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            10 Anatomical Landmarks
          </button>
          <button
            onClick={() => setActiveTab('paper')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'paper'
                ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Study Methodology
          </button>
        </div>
      </div>

      {/* Tab 1: The 10 Facial Measurements */}
      {activeTab === 'measurements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Measurement Selector List */}
          <div className="lg:col-span-5 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search parameter..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>

            <div className="space-y-2 max-h-[320px] lg:max-h-[640px] overflow-y-auto pr-1">
              {filteredMeasurements.map((m) => {
                const isSelected = selectedMeasurement.id === m.id;
                return (
                  <div
                    key={m.id}
                    onClick={() => setSelectedMeasurement(m)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-950/40 shadow-xs ring-1 ring-sky-500/30'
                        : 'border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-mono font-bold text-xs text-slate-700 dark:text-slate-300">
                          {m.number}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {m.name}
                        </h4>
                      </div>
                      <Badge variant="outline" size="sm" className="font-mono text-[10px]">
                        {m.unit}
                      </Badge>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {m.definition}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[10.5px] font-mono text-slate-400">
                      <span>Norm: {m.researchNormPreschool.mean} ± {m.researchNormPreschool.stdDev}{m.unit}</span>
                      <span className="text-sky-600 dark:text-sky-400 font-semibold">{m.type}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Detailed Measurement Scientific Dossier */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-4 sm:p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm space-y-5">
              {/* Top Banner */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-sky-600 text-white flex items-center justify-center font-mono font-bold text-xs shrink-0">
                      #{selectedMeasurement.number}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                      {selectedMeasurement.name}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Pediatric Craniofacial Classification: <strong className="text-slate-700 dark:text-slate-300 capitalize">{selectedMeasurement.type} Parameter</strong>
                  </p>
                </div>

                <div className="text-left sm:text-right font-mono shrink-0">
                  <span className="text-xl font-black text-sky-600 dark:text-sky-400">
                    {selectedMeasurement.researchNormPreschool.mean} {selectedMeasurement.unit}
                  </span>
                  <span className="block text-[10.5px] text-slate-400">
                    ± {selectedMeasurement.researchNormPreschool.stdDev} SD
                  </span>
                </div>
              </div>

              {/* Definition */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Scientific Definition
                </h4>
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                  {selectedMeasurement.definition}
                </p>
              </div>

              {/* Calculation Formula & Anatomical Points */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Calculation Formula</span>
                  <p className="text-xs font-mono font-bold text-sky-700 dark:text-sky-300 break-words">
                    {selectedMeasurement.calculationFormula}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Anatomical Landmarks Used</span>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {selectedMeasurement.anatomicalPoints.map(p => (
                      <span key={p} className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-600">
                        {p.replace('_prime', "'")}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Preschool Cohort Baseline Values (Boys vs Girls) */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Normative Data (Kerala Preschool Children, N=250)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 text-center text-xs font-mono">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10.5px] text-slate-400 block font-sans">Combined Mean</span>
                    <strong className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {selectedMeasurement.researchNormPreschool.mean} {selectedMeasurement.unit}
                    </strong>
                    <span className="text-[10px] text-slate-500 block">± {selectedMeasurement.researchNormPreschool.stdDev}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10.5px] text-slate-400 block font-sans">Boys Sub-cohort</span>
                    <strong className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {selectedMeasurement.researchNormPreschool.boys} {selectedMeasurement.unit}
                    </strong>
                    <span className="text-[10px] text-slate-500 block">Mean</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10.5px] text-slate-400 block font-sans">Girls Sub-cohort</span>
                    <strong className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {selectedMeasurement.researchNormPreschool.girls} {selectedMeasurement.unit}
                    </strong>
                    <span className="text-[10px] text-slate-500 block">Mean</span>
                  </div>
                </div>
              </div>

              {/* Clinical Relevance */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Clinical & Orthodontic Significance
                </h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedMeasurement.clinicalRelevance}
                </p>
              </div>

              {/* Configurable Dataset Notice */}
              <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900 text-xs text-sky-800 dark:text-sky-300 flex items-start gap-2">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <p className="text-[11.5px] leading-relaxed">
                  <strong>Configurable Reference Datasets:</strong> Additional institutional or international reference cohorts can be connected via the Settings tab to evaluate different demographic distributions.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: 10 Anatomical Landmarks */}
      {activeTab === 'landmarks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ANATOMICAL_LANDMARKS.map((lm) => (
            <div
              key={lm.id}
              className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/80 border border-sky-200 dark:border-sky-800 font-mono font-bold text-sm text-sky-600 dark:text-sky-300 flex items-center justify-center">
                    {lm.abbreviation}
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {lm.label}
                    </h4>
                    <span className="text-[10px] text-slate-400 capitalize">
                      {lm.category} landmark
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {lm.description}
              </p>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10.5px] font-mono text-slate-500">
                Anatomical Name: <strong className="text-slate-700 dark:text-slate-300">{lm.anatomicalName}</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Research Paper Information */}
      {activeTab === 'paper' && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="p-4 sm:p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 shadow-sm space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
              <span className="text-xs uppercase font-mono font-bold text-sky-600">
                Primary Scientific Source
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
                {RESEARCH_PAPER_INFO.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-serif">
                {RESEARCH_PAPER_INFO.journal}, {RESEARCH_PAPER_INFO.year}; Vol. {RESEARCH_PAPER_INFO.volume}, Issue {RESEARCH_PAPER_INFO.issue}, Pages {RESEARCH_PAPER_INFO.pages}.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <h4 className="font-bold text-slate-800 dark:text-slate-200">Investigative Authors & Institution:</h4>
              <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 space-y-1 pl-1">
                {RESEARCH_PAPER_INFO.authors.map((auth, i) => (
                  <li key={i}>{auth}</li>
                ))}
              </ul>
              <p className="text-slate-500 dark:text-slate-400 pt-1">
                {RESEARCH_PAPER_INFO.institution}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Inclusion Criteria (N=250):</span>
                <ul className="list-disc list-inside text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                  {RESEARCH_PAPER_INFO.inclusionCriteria.map((c, i) => <li key={i}>{c}</li>)}
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Exclusion Criteria:</span>
                <ul className="list-disc list-inside text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                  {RESEARCH_PAPER_INFO.exclusionCriteria.map((c, i) => <li key={i}>{c}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
