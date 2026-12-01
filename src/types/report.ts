import { FacialAnalysis } from './analysis';

export interface ReportMeta {
  reportId: string;
  generatedAt: string;
  generatedBy: string;
  institutionName: string;
  department: string;
  researchCitation: string;
  methodology: string;
  disclaimer: string;
  isSimulatedNotice: string;
}

export interface AnalysisReport {
  meta: ReportMeta;
  analysis: FacialAnalysis;
}

