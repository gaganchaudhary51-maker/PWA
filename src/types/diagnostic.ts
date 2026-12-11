export interface ParameterItem {
  name: string;
  category: string;
  normalRange?: string;
  description?: string;
}

export interface QcTraceability {
  qcLotId: string;
  calibrationStatus: 'Westgard QC Passed' | 'Verified Calibrator' | 'Dual-Lead Calibrated';
  coldChainSpec: string;
  analyzerClass: string;
  accreditationBasis: string;
}

export interface TestPackage {
  id: string;
  title: string;
  subtitle: string;
  category:
    | 'Full Body'
    | 'Cardiac & ECG'
    | 'Diabetes'
    | 'Thyroid'
    | 'Liver & Kidney'
    | 'Vitamins'
    | 'Fever & Infection';
  imageUrl: string;
  humanContextLabel?: string;
  parametersCount: number;
  sampleType: 'Blood' | 'Urine' | 'Blood & Urine' | '12-Lead ECG' | 'Blood & 12-Lead ECG';
  fastingRequired: boolean;
  fastingHours?: number;
  reportTAT: string;
  originalPrice: number;
  discountedPrice: number;
  discountPercent: number;
  popular?: boolean;
  isECGIncluded?: boolean;
  recommendedFor?: string;
  whyRecommended: string;
  collectionProcess: string[];
  description: string;
  parameters: ParameterItem[];
  preTestPrep: string[];
  qcTraceability?: QcTraceability;
}

export interface CampaignOffer {
  id: string;
  code: string;
  title: string;
  campaignTag: string;
  headline: string;
  subtitle: string;
  discountAmount: number;
  discountLabel: string;
  linkedPackageId: string;
  linkedCategory: string;
  validWindow: string;
}

export interface CartItem {
  packageId: string;
  testPackage: TestPackage;
  patientName?: string;
}

export interface PatientDetails {
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  address: string;
  pincode: string;
  city: string;
  collectionDate: string;
  collectionTimeSlot: string;
}

export interface ParameterHistoryPoint {
  date: string;
  value: number;
}

export interface ParameterResult {
  parameterName: string;
  resultValue: string;
  unit: string;
  referenceRange: string;
  status: 'Normal' | 'High' | 'Low' | 'Critical';
  numericValue?: number;
  minNormal?: number;
  maxNormal?: number;
  history?: ParameterHistoryPoint[];
}

export type ReportTestCategory =
  | 'Cardiac & ECG'
  | 'Full Body'
  | 'Diabetes'
  | 'Thyroid'
  | 'Vitamins'
  | 'Liver & Kidney'
  | 'Uploaded PDF';

export interface DiagnosticReport {
  id: string;
  patientName: string;
  age: number;
  gender: string;
  testName: string;
  testCategory: ReportTestCategory;
  packageTitle: string;
  bookingDate: string;
  reportDate: string;
  status: 'Ready' | 'Processing' | 'Sample Collected' | 'Sample Picked Up';
  pathologist: string;
  doctorRef: string;
  overallSummary: string;
  parameterResults: ParameterResult[];
  pdfUrl?: string;
  mimeType?: string;
  sourceLabel?: 'DSD Lab Vault' | 'Local PDF Upload';
  qcTraceability?: QcTraceability;
}

export interface PrescriptionAnalysisResult {
  detectedPatientName?: string;
  doctorName?: string;
  prescribedTests: {
    testName: string;
    matchedPackageId?: string;
    matchedPackageTitle?: string;
    matchedPrice?: number;
    urgency: 'Normal' | 'Urgent' | 'Routine';
  }[];
  clinicalNotes: string;
  disclaimer: string;
}

export interface HealthRiskInput {
  age: number;
  gender: 'Male' | 'Female';
  bmi: number;
  smoking: boolean;
  diabetesHistory: boolean;
  hypertension: boolean;
  fatigueLevel: 'Low' | 'Moderate' | 'High';
  activityLevel: 'Sedentary' | 'Active' | 'Very Active';
}

export interface HealthRiskOutput {
  overallRiskScore: number;
  riskCategory: 'Low Risk' | 'Moderate Risk' | 'High Risk';
  riskFactors: string[];
  recommendedPackages: TestPackage[];
  healthAdvice: string[];
}

export interface DiagnosticCenter {
  id: string;
  name: string;
  address: string;
  landmark: string;
  area: string;
  city: string;
  pincode: string;
  contactMethod: string;
  email: string;
  websiteUrl: string;
  hours: string;
  rating: string;
  reviewCount: number;
  labType: string;
  services: string[];
  lat: number;
  lng: number;
}

export interface PatientReview {
  id: string;
  author: string;
  locality: string;
  rating: number;
  testTaken: string;
  comment: string;
  platform: 'Justdial Verified' | 'Google Maps';
}

export interface HealthBlogArticle {
  id: string;
  title: string;
  category: 'Cardiac & ECG' | 'Diabetes Care' | 'Thyroid & Vitamins' | 'Preventive Screening';
  readTime: string;
  publishedDate: string;
  author: string;
  authorRole: string;
  summary: string;
  clinicalTakeaway: string;
  imageUrl: string;
  linkedPackageId: string;
  linkedCampaignCode?: string;
  keyPoints: string[];
  sections: {
    heading: string;
    body: string;
  }[];
}

export interface AeoFaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  linkedPackageId?: string;
}

export interface PatientAuthSession {
  authenticated: boolean;
  patientId: string;
  fullName: string;
  identifier: string;
  locality: string;
  token: string;
  authenticatedAt: string;
}

export interface CrmEventRecord {
  eventId: string;
  eventType:
    | 'patient.login'
    | 'booking.created'
    | 'report.downloaded'
    | 'report.ai_explained'
    | 'ecg.telemetry_booked'
    | 'lead.pincode_checked'
    | 'crm.webhook_ping';
  timestamp: string;
  patientRef: string;
  summary: string;
  deliveryStatus: 'queued-ready' | 'delivered' | 'failed';
  signatureHeader: string;
  targetHost?: string;
}

export interface SmartReportExplanation {
  reportId: string;
  language: 'en' | 'hi' | 'bilingual';
  headline: string;
  englishSummary: string;
  hindiSummary: string;
  biomarkerInsights: {
    parameter: string;
    status: string;
    englishNote: string;
    hindiNote: string;
  }[];
  lifestyleActions: string[];
  doctorPriority: 'Routine Follow-Up' | 'Physician Review Advised' | 'Immediate Attention';
  voiceScriptEn: string;
  voiceScriptHi: string;
}
