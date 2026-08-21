/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'attorney' | 'client';

export interface DashboardStats {
  activeCases: number;
  upcomingHearings: number;
  criticalDeadlines: number;
  syncedDocuments: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string;
  profession: string;
  address: string;
  firmName?: string; // for attorneys
}

export interface CaseHistoryEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  status: string;
  updatedBy: string;
}

export interface CourtDocument {
  id: string;
  name: string;
  category: string;
  uploadDate: string;
  size: string;
  description: string;
  attorneyName: string;
}

export interface CaseOrder {
  id: string;
  orderDate: string;
  orderNumber?: string;
  orderType: string;
  title: string;
  pdfUrl?: string;
  judgeName?: string;
  summary: string;
}

export interface Case {
  id: string;
  caseNumber: string;
  cnrNumber?: string;
  caseType?: string;
  regNo?: string;
  filingNo?: string;
  registrationDate?: string;
  decisionDate?: string;
  judicialSection?: string;
  title: string;
  petitioner: string;
  respondent: string;
  petitionersList?: string[];
  respondentsList?: string[];
  petitionerAdvocates?: string[];
  respondentAdvocates?: string[];
  actsAndSections?: string;
  companyName?: string;
  court: string;
  state?: string;
  district?: string;
  judge: string;
  currentStatus: string;
  category: string;
  lastUpdated: string;
  nextHearingDate?: string;
  courtRoom?: string;
  filingDate: string;
  description: string;
  advocateName?: string;
  aiKeywords?: string[];
  isProposedHearing?: boolean;
  documents: CourtDocument[];
  history: CaseHistoryEvent[];
  orders?: CaseOrder[];
  aiInsights?: CaseAiInsight;
}

export function isProposedHearingDate(c: Case): boolean {
  if (c.isProposedHearing) return true;
  if (c.caseNumber?.startsWith('PRE-LIT')) return true;
  if (c.court?.toLowerCase().includes('pre-litigation')) return true;
  if (c.currentStatus?.toLowerCase().includes('pre-litigation')) return true;
  return false;
}

export interface CaseAiInsight {
  summary: string;
  similarCasesCount: number;
  similarCases: {
    title: string;
    status: string;
    result: string;
    similarity: number;
    citation?: string;
    takeaway?: string;
  }[];
  recoverySteps: string[];
  legalMeritAnalysis: string;
  precedentAnalysis?: {
    whatWillHappen: string;
    howToRecover: string;
  };
}

export interface Hearing {
  id: string;
  caseId: string;
  caseTitle: string;
  title: string;
  date: string;
  time: string;
  courtRoom: string;
  description: string;
  status: 'upcoming' | 'completed' | 'cancelled';
}

export interface EmailLog {
  id: string;
  recipient: string;
  subject: string;
  contentHtml: string;
  timestamp: string;
  type: 'alert' | 'hearing' | 'system';
}

export interface LegalChargeItem {
  actOrSection: string;
  description: string;
  bailable: boolean;
  bailableText: string;
  penaltyOrSentence: string;
}

export interface ImmediateActionItem {
  timeframe: string;
  title: string;
  actions: string[];
}

export interface LegalMitigationStep {
  stepNumber: number;
  title: string;
  description: string;
  legalRationale: string;
  recommendedDocumentOrActivity: string;
}

export interface OutOfCourtSettlementGuide {
  isSettlementRecommended: boolean;
  negotiationStrategy: string;
  recommendedDamagesFormula: string;
  keyTermsToIncludeInAgreement: string[];
  sampleAgreementTemplate?: string;
}

export interface TimelineStage {
  stage: string;
  estimatedTime: string;
  whatToExpect: string;
  howToRespond: string;
}

export interface FutureCaseStrategy {
  incidentSummary: string;
  overallRiskLevel: 'Low' | 'Medium' | 'High' | 'Severe';
  riskScore: number;
  potentialLegalCharges: LegalChargeItem[];
  predictedCaseOutcome: {
    probabilityCriminalTrial: number;
    probabilityOutofCourtSettlement: number;
    probabilityCivilFineOnly: number;
    likelyVerdictSummary: string;
  };
  immediateActionPlan: ImmediateActionItem[];
  mitigationAndLegalSteps: LegalMitigationStep[];
  whatNotToDo: string[];
  outOfCourtSettlementGuide: OutOfCourtSettlementGuide;
  stepByStepTimeline: TimelineStage[];
}

export interface StrategyRequestInput {
  incidentType: string;
  userRole: string;
  incidentDetails: string;
  actionsTaken?: string;
  userGoals?: string;
}

