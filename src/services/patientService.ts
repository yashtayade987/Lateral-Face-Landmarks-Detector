import { Patient } from '../types/patient';
import { INITIAL_PATIENTS } from '../data/mockPatients';
import { API_CONFIG, apiClient } from './apiClient';

const STORAGE_KEY = 'cephametrix_patients_v1';

function getStoredPatients(): Patient[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Failed to parse cached patients from localStorage', e);
  }
  return INITIAL_PATIENTS;
}

function saveStoredPatients(patients: Patient[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
  } catch (e) {
    console.warn('Failed to persist patients to localStorage', e);
  }
}

export const patientService = {
  async getPatients(): Promise<Patient[]> {
    if (!API_CONFIG.useMock) {
      return apiClient<Patient[]>('/patients');
    }
    // Mock simulation
    await new Promise((res) => setTimeout(res, 120));
    return getStoredPatients();
  },

  async getPatientById(id: string): Promise<Patient | null> {
    if (!API_CONFIG.useMock) {
      return apiClient<Patient>(`/patients/${id}`);
    }
    await new Promise((res) => setTimeout(res, 80));
    const patients = getStoredPatients();
    return patients.find((p) => p.id === id) || null;
  },

  async createPatient(newPatient: Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>): Promise<Patient> {
    if (!API_CONFIG.useMock) {
      return apiClient<Patient>('/patients', {
        method: 'POST',
        body: JSON.stringify(newPatient)
      });
    }

    await new Promise((res) => setTimeout(res, 180));
    const patients = getStoredPatients();
    const id = `PT-2026-${String(patients.length + 81).padStart(3, '0')}`;
    const now = new Date().toISOString();
    
    const record: Patient = {
      ...newPatient,
      id,
      createdAt: now,
      updatedAt: now,
    };

    const updatedList = [record, ...patients];
    saveStoredPatients(updatedList);
    return record;
  },

  async updatePatient(id: string, updates: Partial<Patient>): Promise<Patient> {
    if (!API_CONFIG.useMock) {
      return apiClient<Patient>(`/patients/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
      });
    }

    await new Promise((res) => setTimeout(res, 150));
    const patients = getStoredPatients();
    const index = patients.findIndex((p) => p.id === id);
    if (index === -1) throw new Error(`Patient ${id} not found`);

    const updated = {
      ...patients[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    patients[index] = updated;
    saveStoredPatients(patients);
    return updated;
  }
};

