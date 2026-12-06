import { StrategicDecisionItem, UserRoleConfig, UserRoleId } from '../types/workforce';

export const USER_ROLES: Record<UserRoleId, UserRoleConfig> = {
  director: {
    id: 'director',
    label: 'Director',
    actorName: 'Direktur Human Capital',
    scopeDescription: 'Korporat · 52.000 Karyawan · 6 Regional + Kantor Pusat',
    allowedSections: [
      'overview',
      'structure-capability',
      'ai-exposure',
      'skill-gap',
      'redeployment',
      'reskilling-planning',
    ],
    canViewIndividualProfiles: false,
    canValidateCompetencies: false,
    canSubmitSelfUpdates: false,
    canApproveStrategicRecommendations: true,
    canManageTaxonomy: false,
    defaultSection: 'overview',
  },
  'hr-manager': {
    id: 'hr-manager',
    label: 'HR Manager',
    actorName: 'HR Manager Korporat',
    scopeDescription: 'Analisis Workforce · Skill Gap & Rekomendasi Transformasi',
    allowedSections: [
      'overview',
      'employee-profile',
      'structure-capability',
      'ai-exposure',
      'skill-gap',
      'redeployment',
      'reskilling-planning',
    ],
    canViewIndividualProfiles: true,
    canValidateCompetencies: true,
    canSubmitSelfUpdates: false,
    canApproveStrategicRecommendations: false,
    canManageTaxonomy: true,
    defaultSection: 'overview',
  },
  'regional-hr': {
    id: 'regional-hr',
    label: 'Regional HR',
    actorName: 'Regional HR Partner',
    scopeDescription: 'Cakupan Unit Regional Terpilih · Validasi & Mobilitas Unit',
    allowedSections: [
      'overview',
      'employee-profile',
      'structure-capability',
      'ai-exposure',
      'skill-gap',
      'redeployment',
      'reskilling-planning',
    ],
    canViewIndividualProfiles: true,
    canValidateCompetencies: true,
    canSubmitSelfUpdates: false,
    canApproveStrategicRecommendations: false,
    canManageTaxonomy: false,
    defaultSection: 'skill-gap',
  },
  ld: {
    id: 'ld',
    label: 'L&D',
    actorName: 'Lead Learning & Development',
    scopeDescription: 'Kebutuhan Skill, Kurikulum Pelatihan & Program Reskilling',
    allowedSections: [
      'overview',
      'employee-profile',
      'structure-capability',
      'skill-gap',
      'redeployment',
      'reskilling-planning',
    ],
    canViewIndividualProfiles: true,
    canValidateCompetencies: false,
    canSubmitSelfUpdates: false,
    canApproveStrategicRecommendations: false,
    canManageTaxonomy: true,
    defaultSection: 'reskilling-planning',
  },
  'line-manager': {
    id: 'line-manager',
    label: 'Line Manager',
    actorName: 'Hendra Kusuma (Line Manager Area)',
    scopeDescription: 'Profil Tim Operasional, Kebutuhan Kompetensi & Validasi Skill',
    allowedSections: [
      'employee-profile',
      'structure-capability',
      'ai-exposure',
      'skill-gap',
      'redeployment',
      'reskilling-planning',
    ],
    canViewIndividualProfiles: true,
    canValidateCompetencies: true,
    canSubmitSelfUpdates: false,
    canApproveStrategicRecommendations: false,
    canManageTaxonomy: false,
    defaultSection: 'skill-gap',
  },
  employee: {
    id: 'employee',
    label: 'Employee',
    actorName: 'Budi Santoso (EMP-JB-0104)',
    scopeDescription: 'Profil Kompetensi Pribadi & Rekomendasi Pengembangan Diri',
    allowedSections: [
      'employee-profile',
      'structure-capability',
      'skill-gap',
      'redeployment',
      'reskilling-planning',
    ],
    canViewIndividualProfiles: true,
    canValidateCompetencies: false,
    canSubmitSelfUpdates: true,
    canApproveStrategicRecommendations: false,
    canManageTaxonomy: false,
    defaultSection: 'employee-profile',
  },
};

export const INITIAL_STRATEGIC_DECISIONS: StrategicDecisionItem[] = [
  {
    id: 'DEC-01',
    title: 'Gelombang Validasi Praktik 45% Data Skill Kosong (Unit Pilot)',
    category: 'Validasi Data',
    scope: '6.000 Tenaga Kerja · Field Metering & Manual Operations',
    status: 'Menunggu Tinjauan',
    impactSummary:
      'Mengganti ketergantungan pada data Legacy 2021 dengan practical assessment sebelum pencocokan redeployment.',
  },
  {
    id: 'DEC-02',
    title: 'Program Reskilling: Meter Reading Operator → Digital Monitoring Analyst',
    category: 'Program Reskilling',
    scope: 'Kohort Pilot Jawa-Bali & Sumatra · 8 Minggu',
    status: 'Menunggu Tinjauan',
    impactSummary:
      'Memanfaatkan 3 core capability (Data Recording, Documentation, Field Process) untuk pusat operasi AMI.',
  },
  {
    id: 'DEC-03',
    title: 'Pakta Tata Kelola: Non-Automated Employment Decisions',
    category: 'Tata Kelola Transisi',
    scope: '6 Unit Regional & Kantor Pusat',
    status: 'Disetujui Direktur HC',
    impactSummary:
      '4.200 roles’ worth of work adalah pergeseran tugas 18 bulan (bukan PHK); Oracle Payroll dikecualikan.',
  },
];

export const UNION_PROTECTION_PRINCIPLES = [
  {
    title: 'Decision Support, Bukan Keputusan Otomatis',
    description:
      'Skor AI Exposure menilai aktivitas SOP—tidak digunakan untuk PHK, promosi, atau kelayakan kerja.',
  },
  {
    title: 'Prioritas Reskilling & Mobilitas Internal',
    description:
      'Peran terdampak dipetakan ke adjacent roles dengan modul reskilling terstruktur terlebih dahulu.',
  },
  {
    title: 'Pemisahan Mutlak Oracle Payroll',
    description:
      'Data gaji, tunjangan, dan penilaian kinerja pra-2023 tidak diakses maupun ditampilkan.',
  },
];
