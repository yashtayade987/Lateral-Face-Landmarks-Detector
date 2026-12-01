import { ContourPath } from '../types/landmark';

export function generateDefaultContours(): Record<string, ContourPath> {
  return {
    maxillary_sulcus_contour: {
      id: 'maxillary_sulcus_contour',
      name: 'Superior Labial Sulcus Contour (Sn–A\'–Ls)',
      color: '#06b6d4',
      points: [
        { x: 0.49, y: 0.53 },   // Sn
        { x: 0.485, y: 0.545 },
        { x: 0.48, y: 0.56 },   // A'
        { x: 0.50, y: 0.58 },
        { x: 0.53, y: 0.60 }    // Ls
      ]
    },
    mandibular_sulcus_contour: {
      id: 'mandibular_sulcus_contour',
      name: 'Inferior Labial Sulcus Contour (Li–B\'–Pog\')',
      color: '#3b82f6',
      points: [
        { x: 0.51, y: 0.67 },   // Li
        { x: 0.48, y: 0.695 },
        { x: 0.46, y: 0.72 },   // B'
        { x: 0.475, y: 0.745 },
        { x: 0.49, y: 0.77 }    // Pog'
      ]
    },
    nasal_dorsum: {
      id: 'nasal_dorsum',
      name: 'Nasal Dorsum Tangent (N\'–Prn)',
      color: '#ec4899',
      points: [
        { x: 0.46, y: 0.33 },   // N'
        { x: 0.50, y: 0.37 },
        { x: 0.55, y: 0.41 },
        { x: 0.60, y: 0.45 }    // Prn
      ]
    },
    submental_contour: {
      id: 'submental_contour',
      name: 'Submental Throat Contour (C–Me\')',
      color: '#10b981',
      points: [
        { x: 0.29, y: 0.82 },   // C
        { x: 0.35, y: 0.825 },
        { x: 0.41, y: 0.83 },
        { x: 0.46, y: 0.83 }    // Me'
      ]
    }
  };
}

