import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, ShieldAlert } from 'lucide-react';
import {
  CASE_STUDY_CONSTANTS,
  DATA_SOURCE_AUDITS,
  ENTERPRISE_JOB_FAMILIES,
  ENTERPRISE_REGIONS,
  JOB_ROLES,
  WORK_ACTIVITIES,
} from '../../data/workforceData';
import { computeSampleRollups } from '../../data/analyticsEngine';
import {
  EvidenceTrace,
  NavSection,
  RegionalUnit,
  StrategicDecisionItem,
  SyntheticEmployee,
  UserRoleId,
} from '../../types/workforce';
import {
  GovernanceNotice,
  KpiCard,
  StatusBadge,
  TransparencyBadge,
} from '../ui/Primitives';

interface ExecutiveOverviewViewProps {
  activeRole: UserRoleId;
  hrUnitScope: RegionalUnit;
  employees: SyntheticEmployee[];
  strategicDecisions: StrategicDecisionItem[];
  onUpdateDecisionStatus: (
    decisionId: string,
    status: StrategicDecisionItem['status']
  ) => void;
  onNavigate: (section: NavSection) => void;
  onInspectEvidence: (trace: EvidenceTrace) => void;
  onOpenAuditModal: () => void;
  onJumpToAhaMoment: () => void;
}

export const ExecutiveOverviewView: React.FC<ExecutiveOverviewViewProps> = ({
  activeRole,
  hrUnitScope,
  employees,
  strategicDecisions,
  onUpdateDecisionStatus,
  onNavigate,
  onInspectEvidence,
  onOpenAuditModal,
  onJumpToAhaMoment,
}) => {
  const [distTab, setDistTab] = useState<'job-family' | 'regional' | 'pilot'>('job-family');

  const isUnitScoped = activeRole === 'regional-hr' || activeRole === 'line-manager';
  const scopedEmployees = isUnitScoped
    ? employees.filter((e) => e.regionalUnit === hrUnitScope)
    : employees;

  const rollups = computeSampleRollups(scopedEmployees);
  const pilotRoles = JOB_ROLES.filter((r) => r.isPilotFamily);
  const pilotRoleTotal = pilotRoles.reduce((s, r) => s + r.estimatedHeadcountIllustrative, 0);

  const kpiTraces: Record<string, EvidenceTrace> = {
    total: {
      id: 'trace-kpi-52k',
      title: 'Total Karyawan & Cakupan Unit',
      metricOrOutput: '52.000 Total Karyawan · 6 Regional + Kantor Pusat',
      transparencyLabel: 'Data Terverifikasi',
      supportingData: [
        '6 unit operasi regional dan kantor pusat.',
        `Sampel simulasi aktif: ${scopedEmployees.length} profil karyawan.`,
      ],
      dataSource: 'SAP SuccessFactors (Ekstrak Master Posisi)',
      calculationMethod: 'Agregasi posisi aktif lintas 6 regional dan kantor pusat.',
      validationStatus: 'Terverifikasi',
      confidence: 'Sedang',
      limitations: [
        'Riwayat mutasi sebelum 2022 belum terstruktur lengkap.',
        'Oracle Payroll dikecualikan 100%.',
      ],
    },
    titles: {
      id: 'trace-kpi-1800',
      title: 'Katalog Job Title Mentah',
      metricOrOutput: '1.800+ Job Title Unik → 8 Job Role Terstandardisasi (Pilot)',
      transparencyLabel: 'Data Terverifikasi',
      supportingData: [
        'Variasi penamaan jabatan lintas regional dikonsolidasi ke Job Architecture.',
      ],
      dataSource: 'Katalog Posisi SAP SuccessFactors',
      calculationMethod: 'Penghitungan string nama jabatan unik sebelum normalisasi.',
      validationStatus: 'Terverifikasi',
      confidence: 'Tinggi',
      limitations: ['Nama jabatan tidak membuktikan tingkat kemahiran individu.'],
    },
    pilot: {
      id: 'trace-kpi-pilot',
      title: 'Tenaga Kerja Job Family Pilot',
      metricOrOutput: '6.000 Karyawan · Field Metering and Manual Operations',
      transparencyLabel: 'Data Terverifikasi',
      supportingData: [
        '11,5% dari total tenaga kerja berada pada keluarga jabatan pilot.',
      ],
      dataSource: 'SAP SuccessFactors — Klasifikasi Job Family',
      calculationMethod: 'Jumlah posisi aktif pada Field Metering and Manual Operations.',
      validationStatus: 'Terverifikasi',
      confidence: 'Tinggi',
      limitations: ['Sebaran 4 sub-peran pilot bersifat simulasi ilustratif.'],
    },
    completeness: {
      id: 'trace-kpi-completeness',
      title: 'Kelengkapan Data Skill Karyawan',
      metricOrOutput: '55% Terisi · 45% Data Skill Kosong',
      transparencyLabel: 'Data Terverifikasi',
      supportingData: [
        '45% rekam karyawan pada sistem asal memiliki skill field kosong.',
        `Sampel aktif: ${rollups.verifiedEv} Terverifikasi · ${rollups.needValidationEv} Perlu Validasi · ${rollups.missingEv} Kosong.`,
      ],
      dataSource: 'SAP SuccessFactors + Sistem Kompetensi Legacy (2021)',
      calculationMethod: 'Persentase profil karyawan dengan entri kompetensi terisi.',
      validationStatus: 'Terverifikasi',
      confidence: 'Tinggi',
      limitations: ['Penilaian kinerja pra-2023 dikecualikan.'],
    },
    exposure: {
      id: 'trace-kpi-4200',
      title: 'Estimasi AI Exposure (Horizon 18 Bulan)',
      metricOrOutput: "4.200 Roles' Worth of Work (~70% Aktivitas Pilot)",
      transparencyLabel: 'Data Simulasi',
      supportingData: [
        '70% aktivitas kerja pada 6.000 peran pilot berpotensi Automatable dalam 18 bulan.',
        'Angka 4.200 adalah volume pekerjaan terdampak, BUKAN target pengurangan karyawan.',
      ],
      dataSource: 'Dekomposisi SOP + Proyeksi Rollout Smart Meter AMI',
      calculationMethod: '70% bobot aktivitas Automatable × 6.000 peran pilot.',
      validationStatus: 'Perlu Validasi',
      confidence: 'Sedang',
      limitations: ['Bergantung pada jadwal implementasi AMI di setiap regional.'],
      governanceNote:
        'Menunjukkan pekerjaan yang bergeser untuk memprioritaskan reskilling dan redeployment.',
    },
  };

  const priorities: {
    priority: string;
    initiative: string;
    scope: string;
    metric: string;
    status: string;
    actionLabel: string;
    onAction: () => void;
  }[] = [
    {
      priority: 'P1',
      initiative: 'Validasi Praktik Data Skill Kosong',
      scope: 'Unit Pilot (6.000 Tenaga Kerja)',
      metric: '45% data skill kosong',
      status: 'Berjalan',
      actionLabel: 'Buka Skill Gap',
      onAction: () => onNavigate('skill-gap'),
    },
    {
      priority: 'P2',
      initiative: 'Reskilling MRO → Digital Monitoring Analyst',
      scope: 'Jawa-Bali & Sumatra',
      metric: '62% adjacent skill match',
      status: 'Menunggu Tinjauan',
      actionLabel: 'Simulasi Match',
      onAction: onJumpToAhaMoment,
    },
    {
      priority: 'P3',
      initiative: 'Normalisasi 1.800+ Job Title ke Capability Band',
      scope: '6 Regional + Kantor Pusat',
      metric: '8 Job Role Pilot',
      status: 'Selesai',
      actionLabel: 'Lihat Struktur',
      onAction: () => onNavigate('structure-capability'),
    },
    {
      priority: 'P4',
      initiative: 'Mitigasi Aktivitas Automatable (AMI Rollout)',
      scope: 'Field Metering & Manual Ops',
      metric: "4.200 roles' worth (18 bln)",
      status: 'Terjadwal',
      actionLabel: 'Lihat Heatmap',
      onAction: () => onNavigate('ai-exposure'),
    },
  ];

  const totalEv = Math.max(1, rollups.allEvidenceCount);
  const verifiedPct = Math.round((rollups.verifiedEv / totalEv) * 100);
  const needValidationPct = Math.round((rollups.needValidationEv / totalEv) * 100);
  const missingSamplePct = Math.max(0, 100 - verifiedPct - needValidationPct);

  return (
    <div className="space-y-5">
      {/* 5 Core KPI Cards */}
      <section aria-label="Indikator Utama Tenaga Kerja" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiCard
          label="Total Karyawan"
          value="52.000"
          context="6 Regional + Kantor Pusat"
          transparencyLabel="Data Terverifikasi"
          trace={kpiTraces.total}
          onInspect={onInspectEvidence}
        />
        <KpiCard
          label="Job Titles Unik"
          value="1.800+"
          context="Lintas SAP SF & Unit"
          transparencyLabel="Data Terverifikasi"
          trace={kpiTraces.titles}
          onInspect={onInspectEvidence}
          tone="caution"
        />
        <KpiCard
          label="Workforce Pilot"
          value="6.000"
          context="Field Metering & Manual Ops"
          transparencyLabel="Data Terverifikasi"
          trace={kpiTraces.pilot}
          onInspect={onInspectEvidence}
          tone="teal"
        />
        <KpiCard
          label="Kelengkapan Data Skill"
          value={`${CASE_STUDY_CONSTANTS.skillCompletenessPct}%`}
          context="45% skill field kosong"
          transparencyLabel="Data Terverifikasi"
          trace={kpiTraces.completeness}
          onInspect={onInspectEvidence}
          tone="risk"
        />
        <KpiCard
          label="AI Exposure Volume"
          value="4.200"
          context="Roles' worth (18 bln) · Bukan PHK"
          transparencyLabel="Data Simulasi"
          trace={kpiTraces.exposure}
          onInspect={onInspectEvidence}
          tone="caution"
        />
      </section>

      {/* Visual Row 1: Workforce Distribution & AI Exposure Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Workforce Distribution (7 cols) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-sm font-semibold text-[#0B172A]">
                  Distribusi Workforce (52.000 Karyawan)
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih dimensi untuk menelusuri proporsi tenaga kerja dan fokus pilot
                </p>
              </div>
              <div className="inline-flex p-0.5 bg-slate-100 rounded-md self-start">
                {(
                  [
                    { id: 'job-family', label: 'Job Family' },
                    { id: 'regional', label: '6 Regional + Pusat' },
                    { id: 'pilot', label: '4 Peran Pilot' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDistTab(t.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                      distTab === t.id
                        ? 'bg-white text-[#0B172A] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {distTab === 'job-family' &&
                ENTERPRISE_JOB_FAMILIES.map((jf) => (
                  <div key={jf.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className={`font-medium truncate ${jf.isPilot ? 'text-teal-800 font-semibold' : 'text-slate-800'}`}>
                        {jf.name} {jf.isPilot ? '· Pilot' : ''}
                      </span>
                      <span className="font-mono-tabular text-slate-600 shrink-0">
                        {jf.headcount.toLocaleString('id-ID')} ({jf.pct}%) · Exposure {jf.exposureAvgPct}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className={jf.isPilot ? 'h-full bg-teal-700' : 'h-full bg-slate-700'}
                        style={{ width: `${jf.pct}%` }}
                      />
                    </div>
                  </div>
                ))}

              {distTab === 'regional' &&
                ENTERPRISE_REGIONS.map((reg) => {
                  const pct = Math.round((reg.headcount / CASE_STUDY_CONSTANTS.totalEmployees) * 1000) / 10;
                  return (
                    <div key={reg.unit} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-slate-800 truncate">
                          {reg.unit}
                          {reg.pilotHeadcount > 0 ? ` · Pilot ${reg.pilotHeadcount.toLocaleString('id-ID')}` : ''}
                        </span>
                        <span className="font-mono-tabular text-slate-600 shrink-0">
                          {reg.headcount.toLocaleString('id-ID')} ({pct}%) · Skill {reg.skillCompletenessPct}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                        <div
                          className={reg.pilotHeadcount > 0 ? 'h-full bg-sky-700' : 'h-full bg-slate-400'}
                          style={{ width: `${Math.max(4, pct * 2.2)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}

              {distTab === 'pilot' &&
                pilotRoles.map((role) => {
                  const pct = Math.round((role.estimatedHeadcountIllustrative / pilotRoleTotal) * 100);
                  return (
                    <div key={role.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-slate-800 truncate">
                          {role.normalizedTitle} · {role.capabilityBand}
                        </span>
                        <span className="font-mono-tabular text-slate-600 shrink-0">
                          ~{role.estimatedHeadcountIllustrative.toLocaleString('id-ID')} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                        <div className="h-full bg-teal-700" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <TransparencyBadge label="Data Simulasi" />
            <button
              type="button"
              onClick={() => onNavigate('structure-capability')}
              className="inline-flex items-center gap-1 text-sky-700 hover:underline font-medium"
            >
              <span>Eksplorasi Job Architecture</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </section>

        {/* Right: AI Exposure Summary (5 cols) */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-sm font-semibold text-[#0B172A]">
                  Ringkasan AI Exposure (Pilot)
                </h2>
                <p className="text-xs text-slate-500">
                  Porsi aktivitas SOP pada Field Metering & Manual Operations
                </p>
              </div>
              <TransparencyBadge label="Hasil Analisis" />
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                <span>10 Aktivitas SOP Utama</span>
                <span className="font-mono-tabular text-slate-500">Horizon 18 Bulan</span>
              </div>
              <div className="w-full h-7 rounded-md overflow-hidden flex border border-slate-200">
                <button
                  type="button"
                  onClick={() => onNavigate('ai-exposure')}
                  style={{ width: `${rollups.automatableVolumePct}%` }}
                  className="bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-mono-tabular font-semibold flex items-center justify-center transition-colors"
                  title="Lihat aktivitas Automatable"
                >
                  {rollups.automatableVolumePct}%
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('ai-exposure')}
                  style={{ width: `${rollups.augmentedVolumePct}%` }}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-mono-tabular font-semibold flex items-center justify-center transition-colors"
                  title="Lihat aktivitas AI-Augmented"
                >
                  {rollups.augmentedVolumePct}%
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('ai-exposure')}
                  style={{ width: `${rollups.humanVolumePct}%` }}
                  className="bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-mono-tabular font-semibold flex items-center justify-center transition-colors"
                  title="Lihat aktivitas Human-Essential"
                >
                  {rollups.humanVolumePct}%
                </button>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-rose-800">Tinggi · Automatable</span>
                  <p className="text-[11px] text-slate-500">{rollups.automatableCount} aktivitas · catat meter, rekonsiliasi</p>
                </div>
                <span className="font-mono-tabular font-semibold text-rose-800">{rollups.automatableVolumePct}%</span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-amber-800">Sedang · AI-Augmented</span>
                  <p className="text-[11px] text-slate-500">{rollups.augmentedCount} aktivitas · triase anomali, audit</p>
                </div>
                <span className="font-mono-tabular font-semibold text-amber-800">{rollups.augmentedVolumePct}%</span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-teal-800">Rendah · Human-Essential</span>
                  <p className="text-[11px] text-slate-500">{rollups.humanCount} aktivitas · K3 fisik, pelanggan</p>
                </div>
                <span className="font-mono-tabular font-semibold text-teal-800">{rollups.humanVolumePct}%</span>
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Bukan penilaian kinerja individu</span>
            <button
              type="button"
              onClick={() => onNavigate('ai-exposure')}
              className="inline-flex items-center gap-1 text-sky-700 hover:underline font-medium"
            >
              <span>Buka AI Exposure Heatmap</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </section>
      </div>

      {/* Visual Row 2: Transformation Priorities & Data Quality/Confidence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Transformation Priority Table (7 cols) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-sm font-semibold text-[#0B172A]">
                  Daftar Prioritas Transformasi
                </h2>
                <p className="text-xs text-slate-500">
                  Urutan intervensi berbasis volume exposure, skill gap, dan kesiapan
                </p>
              </div>
              <TransparencyBadge label="Hasil Analisis" />
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2 font-medium">Prioritas</th>
                    <th className="py-2 px-2 font-medium">Inisiatif</th>
                    <th className="py-2 px-2 font-medium">Indikator</th>
                    <th className="py-2 px-2 font-medium">Status</th>
                    <th className="py-2 pl-2 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {priorities.map((p) => (
                    <tr key={p.priority} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-2 font-mono-tabular font-semibold text-sky-800 whitespace-nowrap">
                        {p.priority}
                      </td>
                      <td className="py-2.5 px-2">
                        <span className="font-medium text-slate-900 block">{p.initiative}</span>
                        <span className="text-[11px] text-slate-500">{p.scope}</span>
                      </td>
                      <td className="py-2.5 px-2 font-mono-tabular text-slate-700 whitespace-nowrap">
                        {p.metric}
                      </td>
                      <td className="py-2.5 px-2">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={p.onAction}
                          className="text-sky-700 hover:underline font-medium"
                        >
                          {p.actionLabel} →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {activeRole === 'director' && (
            <div className="mt-4 pt-3 border-t border-slate-200">
              <p className="text-[11px] font-semibold text-slate-700 mb-2">
                Persetujuan Paket Strategis (Wewenang Director)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {strategicDecisions.map((dec) => (
                  <div key={dec.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-md flex flex-col justify-between gap-2 text-xs">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-tabular text-[11px] font-semibold text-sky-800">{dec.id}</span>
                        <StatusBadge status={dec.status} />
                      </div>
                      <p className="mt-1 font-medium text-[#0B172A] leading-snug line-clamp-2">{dec.title}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateDecisionStatus(dec.id, 'Disetujui Direktur HC')}
                        disabled={dec.status === 'Disetujui Direktur HC'}
                        className="flex-1 py-1 text-[11px] font-semibold bg-teal-700 hover:bg-teal-800 disabled:bg-teal-100 disabled:text-teal-800 text-white rounded"
                      >
                        {dec.status === 'Disetujui Direktur HC' ? 'Disetujui' : 'Setujui'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateDecisionStatus(dec.id, 'Perlu Revisi')}
                        disabled={dec.status === 'Perlu Revisi'}
                        className="px-2 py-1 text-[11px] font-medium bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 text-slate-700 rounded"
                      >
                        Revisi
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Data Quality & Confidence Indicators (5 cols) */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-sm font-semibold text-[#0B172A]">
                  Kualitas & Kepercayaan Data
                </h2>
                <p className="text-xs text-slate-500">
                  Kelengkapan sumber sistem vs validasi {scopedEmployees.length} sampel aktif
                </p>
              </div>
              <TransparencyBadge label="Data Terverifikasi" />
            </div>

            <div className="mt-4 space-y-2.5">
              {DATA_SOURCE_AUDITS.map((src) => (
                <div key={src.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className={`font-medium truncate ${src.excluded ? 'text-rose-800' : 'text-slate-800'}`}>
                      {src.systemName}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-600 shrink-0">
                      {src.completenessPct !== null ? `${src.completenessPct}% · ${src.confidence}` : 'Dikecualikan'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className={
                        src.excluded
                          ? 'h-full bg-rose-400'
                          : (src.completenessPct ?? 0) >= 75
                            ? 'h-full bg-teal-600'
                            : (src.completenessPct ?? 0) >= 55
                              ? 'h-full bg-sky-600'
                              : 'h-full bg-amber-500'
                      }
                      style={{ width: `${src.completenessPct ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-800">
                  Validasi Bukti Sampel ({rollups.allEvidenceCount} entri)
                </span>
                <span className="font-mono-tabular text-slate-600">
                  {rollups.matchedIds}/{rollups.totalSample} ID cocok
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-sm overflow-hidden flex border border-slate-200">
                <div className="h-full bg-teal-600" style={{ width: `${verifiedPct}%` }} title={`Terverifikasi ${verifiedPct}%`} />
                <div className="h-full bg-amber-400" style={{ width: `${needValidationPct}%` }} title={`Perlu Validasi ${needValidationPct}%`} />
                <div className="h-full bg-rose-500" style={{ width: `${missingSamplePct}%` }} title={`Kosong ${missingSamplePct}%`} />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
                <span>Terverifikasi {verifiedPct}%</span>
                <span>Perlu Validasi {needValidationPct}%</span>
                <span>Kosong {missingSamplePct}%</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
              <ShieldAlert className="w-3.5 h-3.5" />
              Oracle Payroll dikecualikan
            </span>
            <button
              type="button"
              onClick={onOpenAuditModal}
              className="inline-flex items-center gap-1 text-sky-700 hover:underline font-medium"
            >
              <Eye className="w-3 h-3" />
              <span>Audit Sumber</span>
            </button>
          </div>
        </section>
      </div>

      <GovernanceNotice title="Lapisan Analitik Ringan & Decision Support">
        WIP beroperasi di atas SAP SuccessFactors, Moodle LMS, dan dokumen SOP tanpa mengakses Oracle Payroll; keputusan final tetap membutuhkan validasi manusia.
      </GovernanceNotice>
    </div>
  );
};
