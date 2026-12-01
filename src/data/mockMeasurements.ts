import { MeasurementResult, MeasurementStatus } from '../types/measurement';
import { MEASUREMENT_DEFINITIONS } from './researchDataset';
import { LandmarkKey } from '../types/landmark';

export function calculateStatus(val: number, mean: number, stdDev: number): { status: MeasurementStatus; diff: number } {
  const diff = Number((val - mean).toFixed(1));
  const absZ = Math.abs(diff) / stdDev;

  let status: MeasurementStatus = 'within_norm';
  if (absZ > 2.0) {
    status = 'deviated';
  } else if (absZ > 1.2) {
    status = 'borderline';
  }

  return { status, diff };
}

export function generateMeasurementsForPatient(
  gender: 'Male' | 'Female' | 'Other' = 'Female',
  age: number = 4.0,
  biasFactor: number = 0
): MeasurementResult[] {
  return MEASUREMENT_DEFINITIONS.map((def) => {
    const norm = def.researchNormPreschool;
    const mean = gender === 'Male' ? norm.boys : norm.girls;
    
    // Add realistic variation
    let calculatedVal = mean + biasFactor * (norm.stdDev * 0.4);

    // Round according to type
    calculatedVal = Number(calculatedVal.toFixed(1));

    const { status, diff } = calculateStatus(calculatedVal, mean, norm.stdDev);

    let referenceLines: { start: LandmarkKey; end: LandmarkKey; style?: 'solid' | 'dashed' | 'dotted'; color?: string }[] = [];
    
    switch (def.id) {
      case 'profile_angle':
        referenceLines = [
          { start: 'G', end: 'Sn', style: 'solid', color: '#0284c7' },
          { start: 'Sn', end: 'Pog_prime', style: 'solid', color: '#0284c7' }
        ];
        break;
      case 'nasolabial_angle':
        referenceLines = [
          { start: 'Cm', end: 'Sn', style: 'solid', color: '#0d9488' },
          { start: 'Sn', end: 'Ls', style: 'solid', color: '#0d9488' }
        ];
        break;
      case 'nasofrontal_angle':
        referenceLines = [
          { start: 'G', end: 'N_prime', style: 'solid', color: '#6366f1' },
          { start: 'N_prime', end: 'Prn', style: 'solid', color: '#6366f1' }
        ];
        break;
      case 'nasofacial_angle':
        referenceLines = [
          { start: 'G', end: 'Pog_prime', style: 'dashed', color: '#8b5cf6' },
          { start: 'N_prime', end: 'Prn', style: 'solid', color: '#ec4899' }
        ];
        break;
      case 'nasomental_angle':
        referenceLines = [
          { start: 'N_prime', end: 'Prn', style: 'solid', color: '#f59e0b' },
          { start: 'Prn', end: 'Pog_prime', style: 'solid', color: '#f59e0b' }
        ];
        break;
      case 'mentocervical_angle':
        referenceLines = [
          { start: 'C', end: 'Me_prime', style: 'solid', color: '#10b981' },
          { start: 'Pog_prime', end: 'Me_prime', style: 'solid', color: '#10b981' }
        ];
        break;
      case 'maxillary_sulcus_contour':
        referenceLines = [
          { start: 'Sn', end: 'A_prime', style: 'solid', color: '#06b6d4' },
          { start: 'A_prime', end: 'Ls', style: 'solid', color: '#06b6d4' }
        ];
        break;
      case 'mandibular_sulcus_contour':
        referenceLines = [
          { start: 'Li', end: 'B_prime', style: 'solid', color: '#3b82f6' },
          { start: 'B_prime', end: 'Pog_prime', style: 'solid', color: '#3b82f6' }
        ];
        break;
      case 'throat_length':
        referenceLines = [
          { start: 'C', end: 'Me_prime', style: 'solid', color: '#14b8a6' }
        ];
        break;
      case 'lip_projections':
        referenceLines = [
          { start: 'Sn', end: 'Pog_prime', style: 'dashed', color: '#64748b' } // Reference plane Sn-Pog'
        ];
        break;
    }

    // Special sub-measurements for Measurement #10 (Upper & Lower Lip Projections)
    let subMeasurements = undefined;
    if (def.id === 'lip_projections') {
      const upperVal = Number((3.8 + biasFactor * 0.3).toFixed(1));
      const lowerVal = Number((2.4 + biasFactor * 0.4).toFixed(1));
      const upperNorm = { mean: 3.7, std: 1.3 };
      const lowerNorm = { mean: 2.3, std: 1.2 };

      subMeasurements = [
        {
          id: 'upper_lip_projection',
          name: 'Upper Lip Projection (Ls to Sn–Pog\')',
          value: upperVal,
          unit: 'mm',
          referenceMean: upperNorm.mean,
          referenceStdDev: upperNorm.std,
          difference: Number((upperVal - upperNorm.mean).toFixed(1)),
          status: calculateStatus(upperVal, upperNorm.mean, upperNorm.std).status,
          confidence: 0.96,
          landmarkIds: ['Sn' as LandmarkKey, 'Pog_prime' as LandmarkKey, 'Ls' as LandmarkKey]
        },
        {
          id: 'lower_lip_projection',
          name: 'Lower Lip Projection (Li to Sn–Pog\')',
          value: lowerVal,
          unit: 'mm',
          referenceMean: lowerNorm.mean,
          referenceStdDev: lowerNorm.std,
          difference: Number((lowerVal - lowerNorm.mean).toFixed(1)),
          status: calculateStatus(lowerVal, lowerNorm.mean, lowerNorm.std).status,
          confidence: 0.95,
          landmarkIds: ['Sn' as LandmarkKey, 'Pog_prime' as LandmarkKey, 'Li' as LandmarkKey]
        }
      ];
    }

    return {
      id: def.id,
      order: def.number,
      name: def.name,
      type: def.type,
      value: calculatedVal,
      unit: def.unit,
      confidence: 0.94 + ((def.number % 5) * 0.01),
      status,
      explanation: def.definition,
      clinicalSignificance: def.clinicalRelevance,
      anatomicalLandmarks: def.anatomicalPoints,
      referenceLines,
      contourId: def.type === 'contour' ? def.id : undefined,
      referenceData: {
        paperTitle: 'Photographic Profile Analysis in Preschool Children',
        citation: 'Gautam et al., IJCPD 2019;12(2):111–115',
        cohort: `Preschool ${gender === 'Male' ? 'Boys' : 'Girls'} (3–5 yrs)`,
        mean,
        stdDev: norm.stdDev,
        ci95: [Number((mean - 1.96 * (norm.stdDev / 15.8)).toFixed(1)), Number((mean + 1.96 * (norm.stdDev / 15.8)).toFixed(1))],
        maleMean: norm.boys,
        femaleMean: norm.girls,
        unit: def.unit
      },
      differenceFromNorm: diff,
      subMeasurements
    };
  });
}

