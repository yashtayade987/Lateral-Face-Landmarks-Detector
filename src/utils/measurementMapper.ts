import { MeasurementResult } from '../types/measurement';
import { generateMeasurementsForPatient } from '../data/mockMeasurements';

export function mapBackendMeasurements(
  backendMeasurements: Record<string, any>,
  gender: 'Male' | 'Female' | 'Other' = 'Female',
  age: number = 4.0
): MeasurementResult[] {
  const base = generateMeasurementsForPatient(gender, age, 0);
  return base.map((m) => {
    const bm = backendMeasurements[m.id];
    if (bm) {
      const isDeviated = bm.status === 'deviated';
      const isBorderline = bm.status === 'borderline';
      let subMeasurements = m.subMeasurements;
      if (bm.sub_measurements && Array.isArray(bm.sub_measurements)) {
        subMeasurements = bm.sub_measurements.map((sub: any) => ({
          id: sub.id || sub.name,
          name: sub.name,
          value: sub.value,
          unit: sub.unit || 'mm',
          referenceMean: sub.reference_mean ?? 0,
          referenceStdDev: sub.reference_std ?? 1,
          difference: sub.difference ?? 0,
          status: sub.status ?? 'within_norm',
          confidence: sub.confidence ?? 0.95,
          landmarkIds: sub.landmarks_used || [],
        }));
      }

      return {
        ...m,
        value: bm.value,
        unit: bm.unit || m.unit,
        status: isDeviated ? 'deviated' : isBorderline ? 'borderline' : 'within_norm',
        confidence: bm.confidence ?? 0.95,
        differenceFromNorm: bm.difference ?? 0,
        explanation: bm.clinical_note || m.explanation,
        subMeasurements: subMeasurements,
      };
    }
    return m;
  });
}

