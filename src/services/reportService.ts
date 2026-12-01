import { FacialAnalysis } from '../types/analysis';
import { AnalysisReport } from '../types/report';
import { RESEARCH_PAPER_INFO } from '../data/researchDataset';

export const reportService = {
  createReportPackage(analysis: FacialAnalysis): AnalysisReport {
    return {
      meta: {
        reportId: `REP-${analysis.id.replace('AN-', '')}-${new Date().getFullYear()}`,
        generatedAt: new Date().toISOString(),
        generatedBy: 'CephaMetrics Clinical Research Engine',
        institutionName: 'Department of Pedodontics & Preventive Dentistry',
        department: 'Pediatric Facial Soft-Tissue & Growth Laboratory',
        researchCitation: `${RESEARCH_PAPER_INFO.authors[0]}, ${RESEARCH_PAPER_INFO.authors[1]}, ${RESEARCH_PAPER_INFO.authors[2]}. ${RESEARCH_PAPER_INFO.title}. ${RESEARCH_PAPER_INFO.journal}, ${RESEARCH_PAPER_INFO.year}; ${RESEARCH_PAPER_INFO.volume}(${RESEARCH_PAPER_INFO.issue}): ${RESEARCH_PAPER_INFO.pages}. DOI: ${RESEARCH_PAPER_INFO.doi}`,
        methodology: 'Standardized photogrammetric landmark localization under natural head position (NHP). 10 soft-tissue parameters calculated using geometric vector projections and compared against normative values established for 3–5 year-old preschool children with primary flush terminal plane molar occlusion.',
        disclaimer: 'CLINICAL RESEARCH DISCLAIMER: This automated report is generated for academic and clinical research purposes only. Reference values represent regional baseline normative data (Gautam et al., 2019). This analysis does not constitute a definitive medical diagnosis or treatment plan. Orthodontic and growth interventions must be determined by a qualified specialist based on multi-disciplinary clinical examination and radiographic evaluation.',
        isSimulatedNotice: 'NOTICE: This report includes simulated landmark visualization and demonstration calculations. AI inference engine connection is in prototype staging mode.'
      },
      analysis
    };
  },

  exportMeasurementsToCsv(analysis: FacialAnalysis): string {
    const headers = [
      'Measurement Number',
      'Measurement Name',
      'Measurement Type',
      'AI Calculated Value',
      'Unit',
      'Preschool Norm Mean',
      'Preschool StdDev',
      'Difference From Norm',
      'Clinical Status',
      'Confidence Score (%)',
      'Anatomical Landmarks'
    ];

    const rows = analysis.measurements.map((m) => {
      const landmarksStr = m.anatomicalLandmarks.join('; ');
      const normMean = m.referenceData?.mean ?? 'N/A';
      const normStd = m.referenceData?.stdDev ?? 'N/A';
      const diff = m.differenceFromNorm !== undefined ? m.differenceFromNorm : 'N/A';

      return [
        m.order,
        `"${m.name}"`,
        m.type,
        m.value,
        m.unit,
        normMean,
        normStd,
        diff,
        m.status,
        (m.confidence * 100).toFixed(1),
        `"${landmarksStr}"`
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  },

  downloadCsv(analysis: FacialAnalysis): void {
    const csvContent = this.exportMeasurementsToCsv(analysis);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Facial_Analysis_${analysis.id}_${analysis.patient.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};

