import React from 'react';
import { useForm } from 'react-hook-form';
import { Gender } from '../../types/patient';
import { UserCheck } from 'lucide-react';

export interface PatientFormData {
  patientId: string;
  name?: string;
  age: number;
  gender: Gender;
  dateOfExamination: string;
  guardianName?: string;
  guardianConsent?: boolean;
  molarRelationship: 'Flush Terminal Plane' | 'Mesial Step' | 'Distal Step';
  clinicalNotes?: string;
}

export interface PatientFormProps {
  initialValues?: Partial<PatientFormData>;
  onChange?: (values: PatientFormData) => void;
  formRef?: React.RefObject<HTMLFormElement>;
}

export const PatientForm: React.FC<PatientFormProps> = ({
  initialValues,
  onChange,
}) => {
  const defaultValues: PatientFormData = {
    patientId: initialValues?.patientId || `PT-2026-${Math.floor(87 + Math.random() * 10)}`,
    name: initialValues?.name || '',
    age: initialValues?.age || 4.0,
    gender: initialValues?.gender || 'Female',
    dateOfExamination: initialValues?.dateOfExamination || new Date().toISOString().split('T')[0],
    guardianName: initialValues?.guardianName || '',
    guardianConsent: initialValues?.guardianConsent ?? true,
    molarRelationship: initialValues?.molarRelationship || 'Flush Terminal Plane',
    clinicalNotes: initialValues?.clinicalNotes || ''
  };

  const { register, watch } = useForm<PatientFormData>({
    defaultValues,
    mode: 'onChange'
  });

  // Watch values and bubble up
  React.useEffect(() => {
    const subscription = watch((val) => {
      if (onChange) {
        onChange(val as PatientFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, onChange]);

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Pediatric Patient Information</span>
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Cohort categorization for pediatric normative baseline matching (3–5 years)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-4 text-xs">
        {/* Patient ID */}
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Patient Identification Code <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            {...register('patientId', { required: true })}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            placeholder="e.g. PT-2026-087"
          />
        </div>

        {/* Name (Optional for Privacy) */}
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Patient Initials / Name <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            {...register('name')}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            placeholder="e.g. A. Kumar"
          />
        </div>

        {/* Age */}
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Age (Years) <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            step="0.1"
            min="2.5"
            max="6.5"
            {...register('age', { required: true, valueAsNumber: true })}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            placeholder="4.0"
          />
          <span className="block text-[10px] text-slate-400 mt-1">Target cohort: 3.0 to 5.0 years</span>
        </div>

        {/* Gender */}
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Gender <span className="text-rose-500">*</span>
          </label>
          <select
            {...register('gender', { required: true })}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Date of Examination */}
        <div className="min-w-0">
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Examination Date <span className="text-rose-500">*</span>
          </label>
          <input
            type="date"
            {...register('dateOfExamination', { required: true })}
            className="flex items-center w-full min-w-0 max-w-full h-9 px-3 appearance-none [&::-webkit-date-and-time-value]:text-left rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />
        </div>

        {/* Molar Relationship */}
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Primary Molar Relation
          </label>
          <select
            {...register('molarRelationship')}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            <option value="Flush Terminal Plane">Flush Terminal Plane (Normative Criteria)</option>
            <option value="Mesial Step">Mesial Step (Class I Tendency)</option>
            <option value="Distal Step">Distal Step (Class II Tendency)</option>
          </select>
        </div>
      </div>

      {/* Clinical Notes */}
      <div className="text-xs">
        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
          Clinical Notes & Visual Observation <span className="text-slate-400 font-normal">(Optional)</span>
        </label>
        <textarea
          rows={2}
          {...register('clinicalNotes')}
          className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          placeholder="e.g. Natural head position verified; no habit history; flush terminal plane bilaterally..."
        />
      </div>
    </div>
  );
};

