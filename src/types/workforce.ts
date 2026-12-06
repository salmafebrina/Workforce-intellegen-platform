export type UserRoleId =
  | 'director'
  | 'hr-manager'
  | 'regional-hr'
  | 'ld'
  | 'line-manager'
  | 'employee';

export interface UserRoleConfig {
  id: UserRoleId;
  label: string;
  actorName: string;
  scopeDescription: string;
  allowedSections: NavSection[];
  canViewIndividualProfiles: boolean;
  canValidateCompetencies: boolean;
  canSubmitSelfUpdates: boolean;
  canApproveStrategicRecommendations: boolean;
  canManageTaxonomy: boolean;
  defaultSection: NavSection;
}

export type NavSection =
  | 'overview'
  | 'employee-profile'
  | 'structure-capability'
  | 'ai-exposure'
  | 'skill-gap'
  | 'redeployment'
  | 'reskilling-planning';

export type DataTransparencyLabel =
  | 'Data Terverifikasi'
  | 'Hasil Analisis'
  | 'Data Simulasi';

export type ValidationStatus =
  | 'Terverifikasi'
  | 'Perlu Validasi'
  | 'Data Belum Tersedia';

export type ConfidenceLevel = 'Tinggi' | 'Sedang' | 'Rendah';

export type ExposureClass =
  | 'Automatable'
  | 'AI-Augmented'
  | 'Human-Essential';

export type RegionalUnit =
  | 'Unit Distribusi Jawa-Bali'
  | 'Unit Transmisi & Metering Sumatra'
  | 'Unit Operasi Kalimantan-Sulawesi';

export interface EvidenceTrace {
  id: string;
  title: string;
  metricOrOutput: string;
  transparencyLabel: DataTransparencyLabel;
  supportingData: string[];
  dataSource: string;
  calculationMethod: string;
  validationStatus: ValidationStatus;
  confidence: ConfidenceLevel;
  limitations: string[];
  governanceNote?: string;
}

export interface SkillDefinition {
  id: string;
  code: string;
  name: string;
  domain:
    | 'Operasi Lapangan & Aset'
    | 'Operasi Data & Digital'
    | 'Proses & Koordinasi'
    | 'Sistem & Intelijen Aset';
  description: string;
  taxonomyStatus: 'Terstandardisasi' | 'Dipetakan dari Legacy' | 'Definisi Baru (SOP)';
  rubricLevels: Record<1 | 2 | 3 | 4 | 5, string>;
}

export interface RoleSkillRequirement {
  skillId: string;
  requiredLevel: 1 | 2 | 3 | 4 | 5;
  priority: 'Inti' | 'Pendukung';
  sopOrigin: string;
}

export interface JobRole {
  id: string;
  normalizedTitle: string;
  rawTitlesSample: string[];
  jobFamily: string;
  jobDomain: string;
  jobLevel: string;
  capabilityBand: string;
  category: 'current' | 'target';
  isPilotFamily: boolean;
  estimatedHeadcountIllustrative: number;
  summary: string;
  requiredSkills: RoleSkillRequirement[];
}

export interface WorkActivity {
  id: string;
  sopCode: string;
  sopTitle: string;
  roleId: string;
  activityName: string;
  tasks: string[];
  extractedSkillIds: string[];
  exposureClass: ExposureClass;
  automationHorizon: string;
  workVolumeSharePct: number;
  rationale: string;
  futureWorkRequirements: string;
  newCapabilitiesNeeded: string[];
  transparencyLabel: DataTransparencyLabel;
  analysisBasis: string;
  confidence: ConfidenceLevel;
  limitations: string;
}

export interface EmployeeSkillEvidence {
  skillId: string;
  proficiency: 1 | 2 | 3 | 4 | 5 | null;
  source:
    | 'Assessment Praktik Lapangan (2025)'
    | 'Validasi Manajer (SAP SF)'
    | 'Catatan Penyelesaian Moodle LMS'
    | 'Sistem Kompetensi Legacy (2021)'
    | 'Log Kerja Operasional'
    | 'Pengajuan Pembaruan Karyawan'
    | 'Data Belum Tersedia';
  validationStatus: ValidationStatus;
  confidence: ConfidenceLevel;
  lastUpdated: string;
  notes: string;
}

export interface JobHistoryEntry {
  period: string;
  roleTitle: string;
  unit: string;
  responsibilities: string;
  crossFunctionNote?: string;
}

export interface TrainingRecord {
  id: string;
  title: string;
  provider: string;
  year: string;
  category: 'Sertifikasi' | 'Pelatihan Teknis' | 'Kursus Digital' | 'Pengajuan Karyawan';
  validationStatus: ValidationStatus;
}

export interface SyntheticEmployee {
  employeeId: string;
  fullName: string;
  regionalUnit: RegionalUnit;
  department: string;
  currentRoleId: string;
  rawSapTitle: string;
  gradeBand: string;
  directSupervisor: string;
  operationalTenureBand: string;
  employmentStatus: 'Karyawan Tetap' | 'Karyawan Kontrak Operasional';
  education: string;
  jobHistory: JobHistoryEntry[];
  crossUnitExperience: string[];
  trainingsAndCerts: TrainingRecord[];
  reconciliationStatus:
    | 'Cocok di 3 Sistem'
    | 'Cocok Sebagian (ID LMS Belum Terhubung)'
    | 'ID Legacy Belum Terekonsiliasi';
  pre2023PerfExcluded: boolean;
  skillEvidence: EmployeeSkillEvidence[];
}

export interface DataSourceAudit {
  id: string;
  systemName: string;
  roleInPlatform: string;
  integrationPattern: string;
  completenessPct: number | null;
  validationStatus: ValidationStatus;
  transparencyLabel: DataTransparencyLabel;
  confidence: ConfidenceLevel;
  knownLimitations: string[];
  governanceRule: string;
  excluded?: boolean;
}

export interface SkillGapItem {
  skill: SkillDefinition;
  requiredLevel: number;
  evidencedLevel: number | null;
  verifiedLevel: number | null;
  evidenceSource: string;
  assessmentDate: string;
  validationStatus: ValidationStatus;
  confidence: ConfidenceLevel;
  status:
    | 'Terpenuhi (Terverifikasi)'
    | 'Perlu Validasi'
    | 'Proficiency Gap'
    | 'Data Belum Tersedia';
  gapLevels: number;
  recommendedAssessment: string;
  trace: EvidenceTrace;
}

export interface SkillGapAnalysisResult {
  employee: SyntheticEmployee;
  currentRole: JobRole;
  targetRole: JobRole;
  items: SkillGapItem[];
  matchedVerifiedCount: number;
  unvalidatedCount: number;
  proficiencyGapCount: number;
  missingEvidenceCount: number;
  verifiedMatchPct: number;
  potentialWithValidationPct: number;
  evidenceCoveragePct: number;
  overallConfidence: ConfidenceLevel;
  readinessStatus:
    | 'Wajib Validasi Sebelum Keputusan'
    | 'Direkomendasikan Jalur Reskilling'
    | 'Kandidat Upskilling Terarah'
    | 'Bukti Belum Memadai';
  reasoningSummary: string;
  trace: EvidenceTrace;
}

export interface ReskillingModule {
  id: string;
  skillId: string;
  skillName: string;
  moduleTitle: string;
  deliveryFormat:
    | 'Coaching Praktik Supervisor'
    | 'Lokakarya & Simulasi Terarah'
    | 'Lab Analitik Digital'
    | 'Pendampingan Kerja (Shadowing)';
  durationWeeks: number;
  currentLevelLabel: string;
  targetLevelLabel: string;
  assessmentGate: string;
}

export interface ReskillingPathway {
  employeeId: string;
  currentRoleTitle: string;
  targetRoleTitle: string;
  totalDurationWeeks: number;
  modules: ReskillingModule[];
  validationPrerequisites: string[];
  readinessStatus: string;
  trace: EvidenceTrace;
}

export interface TalentMatchSummary {
  targetRole: JobRole;
  gapAnalysis: SkillGapAnalysisResult;
  transferableSkills: SkillDefinition[];
  additionalRequiredSkills: SkillDefinition[];
  unvalidatedSkills: SkillDefinition[];
  matchScorePct: number;
  confidence: ConfidenceLevel;
  matchRationale: string;
  validationRequirements: string[];
  trace: EvidenceTrace;
}

export interface StrategicDecisionItem {
  id: string;
  title: string;
  category: 'Validasi Data' | 'Program Reskilling' | 'Tata Kelola Transisi';
  scope: string;
  status: 'Menunggu Tinjauan' | 'Disetujui Direktur HC' | 'Perlu Revisi';
  impactSummary: string;
}
