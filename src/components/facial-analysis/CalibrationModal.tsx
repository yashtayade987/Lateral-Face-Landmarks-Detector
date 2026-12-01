import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Ruler, Camera, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { FacialAnalysis } from '../../types/analysis';
import { aiService } from '../../services/aiService';

export interface CalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: FacialAnalysis;
  onCalibrationSaved: (updatedAnalysis: FacialAnalysis) => void;
}

export const CalibrationModal: React.FC<CalibrationModalProps> = ({
  isOpen,
  onClose,
  analysis,
  onCalibrationSaved,
}) => {
  const [distance, setDistance] = useState<number>(
    analysis.cameraMetadata?.distance ?? 150
  );
  const [distanceUnit, setDistanceUnit] = useState<'mm' | 'cm' | 'm'>(
    analysis.cameraMetadata?.distanceUnit ?? 'cm'
  );

  const [mode, setMode] = useState<'reference_object' | 'direct_ratio' | 'uncalibrated'>(
    analysis.calibrationData?.pixel_per_mm ? 'reference_object' : 'uncalibrated'
  );

  const [refType, setRefType] = useState<string>(
    analysis.calibrationData?.reference_object_type ?? 'circular_sticker'
  );
  const [refSizeMm, setRefSizeMm] = useState<number>(
    analysis.calibrationData?.reference_object_size_mm ?? 20
  );
  const [refPixelLength, setRefPixelLength] = useState<number>(
    analysis.calibrationData?.reference_pixel_length ?? 100
  );
  const [directRatio, setDirectRatio] = useState<number>(
    analysis.calibrationData?.pixel_per_mm ?? 5.0
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const computedPxPerMm =
    mode === 'reference_object'
      ? refSizeMm > 0 && refPixelLength > 0
        ? Number((refPixelLength / refSizeMm).toFixed(3))
        : 0
      : mode === 'direct_ratio'
      ? directRatio
      : 0;

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const payload: any = {
        distance: distance > 0 ? distance : undefined,
        distance_unit: distanceUnit,
      };

      if (mode !== 'uncalibrated' && computedPxPerMm > 0) {
        payload.pixel_per_mm = computedPxPerMm;
        if (mode === 'reference_object') {
          payload.reference_object_type = refType;
          payload.reference_object_size_mm = refSizeMm;
          payload.reference_pixel_length = refPixelLength;
        }
      } else {
        payload.pixel_per_mm = 0;
      }

      if (analysis.id) {
        const res = await aiService.saveCalibration(analysis.id, payload);
        const updated: FacialAnalysis = {
          ...analysis,
          cameraMetadata: {
            distance: payload.distance,
            distanceUnit: payload.distance_unit,
          },
          calibrationData: payload.pixel_per_mm > 0 ? {
            pixel_per_mm: payload.pixel_per_mm,
            reference_object_type: payload.reference_object_type,
            reference_object_size_mm: payload.reference_object_size_mm,
            reference_pixel_length: payload.reference_pixel_length,
            calibrated_at: new Date().toISOString(),
          } : undefined,
        };
        onCalibrationSaved(updated);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to persist calibration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Camera Distance & Physical Scale Calibration"
      maxWidth="md"
    >
      <div className="space-y-5 text-xs text-slate-700 dark:text-slate-300">
        {/* Camera Distance Section */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2.5">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
            <Camera className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>Camera-to-Subject Distance</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Recorded for clinical photographic repeatability and NHP documentation.
          </p>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <input
                type="number"
                min="10"
                max="10000"
                value={distance}
                onChange={(e) => setDistance(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono"
                placeholder="e.g. 150"
              />
            </div>
            <div>
              <select
                value={distanceUnit}
                onChange={(e) => setDistanceUnit(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold"
              >
                <option value="cm">cm (Centimetres)</option>
                <option value="m">m (Metres)</option>
                <option value="mm">mm (Millimetres)</option>
              </select>
            </div>
          </div>
          <div className="flex items-start gap-1.5 text-[10.5px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200 dark:border-amber-800/50">
            <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <span>
              <strong>Note:</strong> Camera distance alone does not determine physical scale. Physical millimeter calibration requires a visible reference object or calibrated sensor ratio.
            </span>
          </div>
        </div>

        {/* Physical Scale Calibration Section */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-3">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
            <Ruler className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Millimeter Scale Calibration</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMode('reference_object')}
              className={`p-2 rounded-lg border text-center font-semibold transition-all ${
                mode === 'reference_object'
                  ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-700 dark:text-sky-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              Known Object
            </button>
            <button
              type="button"
              onClick={() => setMode('direct_ratio')}
              className={`p-2 rounded-lg border text-center font-semibold transition-all ${
                mode === 'direct_ratio'
                  ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-700 dark:text-sky-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              Direct px/mm
            </button>
            <button
              type="button"
              onClick={() => setMode('uncalibrated')}
              className={`p-2 rounded-lg border text-center font-semibold transition-all ${
                mode === 'uncalibrated'
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-500 text-amber-700 dark:text-amber-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              Uncalibrated (px)
            </button>
          </div>

          {mode === 'reference_object' && (
            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Reference Object Type
                  </label>
                  <select
                    value={refType}
                    onChange={(e) => setRefType(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                  >
                    <option value="circular_sticker">20mm Circular Sticker</option>
                    <option value="ruler">Cephalometric Ruler</option>
                    <option value="coin">Standard Reference Coin</option>
                    <option value="other">Custom Dimension Target</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Known Physical Size (mm)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={refSizeMm}
                    onChange={(e) => setRefSizeMm(parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Measured Length in Image (pixels)
                </label>
                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={refPixelLength}
                  onChange={(e) => setRefPixelLength(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-[11px] text-emerald-800 dark:text-emerald-200">
                <span className="font-semibold">Calculated Scale Factor:</span>
                <span className="font-mono font-bold">{computedPxPerMm} px/mm</span>
              </div>
            </div>
          )}

          {mode === 'direct_ratio' && (
            <div className="space-y-2 pt-1">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Direct Pixels Per Millimetre (px / mm)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                max="100"
                value={directRatio}
                onChange={(e) => setDirectRatio(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          {mode === 'uncalibrated' && (
            <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-200 space-y-1">
              <div className="font-bold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Linear Measurements in Pixels Only</span>
              </div>
              <p>
                Without a physical reference, Throat Length (TL) and Lip Projections will be reported in raw pixels. Millimeter dimensions will be marked as unavailable.
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="outline" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Calibration'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
