import React from 'react';
import { useForm } from 'react-hook-form';
import { Patient, Gender } from '../../types/patient';
import { ShieldCheck, UserCheck, AlertCircle } from 'lucide-react';

export interface PatientFormData {
  patientId: string;
  name?: string;
  age: number;
  gender: Gender;
  dateOfExamination: string;
  guardianName: string;
  guardianConsent: boolean;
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

  const { register, watch, formState: { errors } } = useForm<PatientFormData>({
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
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            Pediatric Patient Information & Consent
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cohort categorization for pediatric normative baseline matching (3–5 years)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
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
          <span className="text-[10px] text-slate-400">Target cohort: 3.0 to 5.0 years</span>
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
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Examination Date <span className="text-rose-500">*</span>
          </label>
          <input
            type="date"
            {...register('dateOfExamination', { required: true })}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/40"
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

      {/* Explicit Parental / Guardian Consent Confirmation */}
      <div className="p-3.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/80 space-y-2">
        <div className="flex items-start gap-2.5">
          <input
            id="guardianConsent"
            type="checkbox"
            {...register('guardianConsent', { required: true })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
          />
          <label htmlFor="guardianConsent" className="text-xs text-slate-800 dark:text-slate-200 font-medium cursor-pointer select-none">
            <span className="font-bold flex items-center gap-1.5 text-sky-800 dark:text-sky-300">
              <ShieldCheck className="w-4 h-4" />
              Parental / Legal Guardian Consent Confirmed
            </span>
            I confirm that signed informed consent for photographic profile capture and research analysis has been obtained from the parent or legal guardian in accordance with pediatric ethics guidelines.
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pl-0 sm:pl-6">
          <input
            type="text"
            {...register('guardianName')}
            className="h-8 px-2.5 rounded-md border border-sky-300 dark:border-sky-800 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
            placeholder="Parent / Guardian Name or Relationship"
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center">
            Verification record stored with encrypted metadata
          </span>
        </div>
      </div>
    </div>
  );
};

