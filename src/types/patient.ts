export type Gender = 'Male' | 'Female' | 'Other';

export interface Patient {
  id: string; // e.g., "PT-2026-084"
  name?: string; // Optional for privacy
  age: number; // e.g., 4.2 years
  ageMonths?: number;
  gender: Gender;
  dateOfExamination: string; // ISO date string
  guardianName?: string;
  guardianConsent: boolean;
  consentTimestamp?: string;
  clinicalNotes?: string;
  dentitionStage?: 'Primary Dentition' | 'Early Mixed' | 'Late Mixed' | 'Permanent';
  molarRelationship?: 'Flush Terminal Plane' | 'Mesial Step' | 'Distal Step' | 'Class I' | 'Class II' | 'Class III';
  doctorId?: string;
  doctorName?: string;
  institution?: string;
  createdAt: string;
  updatedAt: string;
}

