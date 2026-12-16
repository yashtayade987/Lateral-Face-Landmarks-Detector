import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Camera } from 'lucide-react';
import { FacialAnalysis } from '../../types/analysis';
import { aiService } from '../../services/aiService';
import { computeDeterministicMeasurements } from '../../utils/measurementCalculator';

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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDistance(analysis.cameraMetadata?.distance ?? 150);
      setDistanceUnit(analysis.cameraMetadata?.distanceUnit ?? 'cm');
      setError(null);
    }
  }, [isOpen, analysis.cameraMetadata?.distance, analysis.cameraMetadata?.distanceUnit]);

  const handleSave = async () => {
    if (!distance || distance <= 0) {
      setError('Please enter a valid camera-to-subject distance.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (analysis.id) {
        try {
          await aiService.saveCalibration(analysis.id, {
            camera_distance_val: distance,
            camera_distance_unit: distanceUnit,
            has_calibration: false,
          });
        } catch (apiErr) {
          console.warn('Backend calibration sync skipped (offline or serverless mode):', apiErr);
        }

        const shouldRecalculate = Boolean(
          analysis.isApproved || (analysis.measurements && analysis.measurements.length > 0)
        );
        const updatedMeasurements = shouldRecalculate
          ? computeDeterministicMeasurements(
              analysis.landmarks,
              analysis.patient?.gender || 'Female',
              analysis.patient?.age || 4.0,
              {
                camera_distance: distance,
                camera_distance_unit: distanceUnit,
              }
            )
          : analysis.measurements;

        const updated: FacialAnalysis = {
          ...analysis,
          cameraMetadata: {
            distance,
            distanceUnit,
          },
          calibrationData: undefined,
          measurements: updatedMeasurements,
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
      title="Camera Distance Scale"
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
            Update the measured distance between the camera lens and the subject to recalculate linear measurements (such as Throat Length and Lip Projections).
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
