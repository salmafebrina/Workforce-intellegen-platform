import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  GraduationCap,
  Send,
  ShieldCheck,
  Sliders,
  UserCircle2,
} from 'lucide-react';
import { JOB_ROLES, SKILLS, WORK_ACTIVITIES } from '../../data/workforceData';
import { USER_ROLES } from '../../data/rbacConfig';
import {
  analyzeSkillGap,
  generateReskillingPathway,
  getEmployeeById,
  getRoleById,
  getSkillById,
  PROFICIENCY_LABELS,
  rankTalentMatchesForEmployee,
} from '../../data/analyticsEngine';
import {
  EmployeeSkillEvidence,
  EvidenceTrace,
  RegionalUnit,
  SyntheticEmployee,
  TrainingRecord,
  UserRoleId,
  ValidationStatus,
} from '../../types/workforce';
import {
  ConfidenceLabel,
  GovernanceNotice,
  ProficiencyMeter,
  RoleRestrictedNotice,
  SearchInput,
  StatusBadge,
  TransparencyBadge,
} from '../ui/Primitives';

interface EmployeeProfileViewProps {
  activeRole: UserRoleId;
  hrUnitScope: RegionalUnit;
  employees: SyntheticEmployee[];
  selectedEmployeeId: string;
  selectedTargetRoleId: string;
  onSelectEmployee: (id: string) => void;
  onSelectTargetRole: (id: string) => void;
  onInspectEvidence: (trace: EvidenceTrace) => void;
  onValidateSkill: (
    employeeId: string,
    skillId: string,
    proficiency: 1 | 2 | 3 | 4 | 5,
    status: ValidationStatus,
    notes: string
  ) => void;
  onSubmitSelfUpdate: (
    employeeId: string,
    record: Omit<TrainingRecord, 'id' | 'validationStatus'>,
    linkedSkillId?: string,
    selfLevel?: 1 | 2 | 3 | 4 | 5
  ) => void;
}

type ProfileTabId =
  | 'basic'
  | 'competencies'
  | 'education'
  | 'transformation'
  | 'redeployment';

export const EmployeeProfileView: React.FC<EmployeeProfileViewProps> = ({
  activeRole,
  hrUnitScope,
  employees,
  selectedEmployeeId,
  selectedTargetRoleId,
  onSelectEmployee,
  onSelectTargetRole,
  onInspectEvidence,
  onValidateSkill,
  onSubmitSelfUpdate,
}) => {
  const roleConfig = USER_ROLES[activeRole];
  const isUnitScoped = activeRole === 'regional-hr' || activeRole === 'line-manager';

  const [activeTab, setActiveTab] = useState<ProfileTabId>('basic');
  const [empSearch, setEmpSearch] = useState('');
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [editLevel, setEditLevel] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [editStatus, setEditStatus] = useState<ValidationStatus>('Terverifikasi');
  const [editNotes, setEditNotes] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Employee self-submission form state
  const [subCategory, setSubCategory] =
    useState<TrainingRecord['category']>('Pelatihan Teknis');
  const [subTitle, setSubTitle] = useState('');
  const [subProvider, setSubProvider] = useState('');
  const [subYear, setSubYear] = useState('2025');
  const [subSkillId, setSubSkillId] = useState<string>('SK-08');
  const [subSelfLevel, setSubSelfLevel] = useState<1 | 2 | 3 | 4 | 5>(2);

  // What-If Reskilling Simulator state
  const [simIncludeValidation, setSimIncludeValidation] = useState<boolean>(true);
  const [simCompletedModules, setSimCompletedModules] = useState<string[]>([]);

  if (!roleConfig.canViewIndividualProfiles) {
    return (
      <RoleRestrictedNotice
        roleLabel={roleConfig.label}
        title="Profil Karyawan Individual Tidak Ditampilkan"
        reason="Sesuai tata kelola RBAC, peran Director hanya mengakses data agregat korporat dan unit regional."
      />
    );
  }

  const scopedEmployees = useMemo(() => {
    if (activeRole === 'employee') {
      return employees.filter((e) => e.employeeId === 'EMP-JB-0104');
    }
    if (isUnitScoped) {
      return employees.filter((e) => e.regionalUnit === hrUnitScope);
    }
    return employees;
  }, [activeRole, employees, hrUnitScope, isUnitScoped]);

  const filteredSelectableEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return scopedEmployees;
    return scopedEmployees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.employeeId.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [scopedEmployees, empSearch]);

  const employee =
    scopedEmployees.find((e) => e.employeeId === selectedEmployeeId) ??
    scopedEmployees[0] ??
    getEmployeeById('EMP-JB-0104', employees);

  const currentRole = getRoleById(employee.currentRoleId);
  const targetRoles = JOB_ROLES.filter((r) => r.category === 'target');
  const targetRole = getRoleById(selectedTargetRoleId);
  const gapAnalysis = analyzeSkillGap(employee, targetRole);
  const pathway = generateReskillingPathway(gapAnalysis);
  const rankedMatches = rankTalentMatchesForEmployee(employee);
  const roleActivities = WORK_ACTIVITIES.filter((a) => a.roleId === currentRole.id);

  // Portfolio rows combining recorded evidence & required target skills
  const recordedSkillIds = new Set(employee.skillEvidence.map((ev) => ev.skillId));
  const missingTargetSkillIds = targetRole.requiredSkills
    .map((r) => r.skillId)
    .filter((id) => !recordedSkillIds.has(id));

  const portfolioRows: {
    skillId: string;
    ev?: EmployeeSkillEvidence;
    requiredForTarget?: number;
  }[] = [
    ...employee.skillEvidence.map((ev) => ({
      skillId: ev.skillId,
      ev,
      requiredForTarget: targetRole.requiredSkills.find((r) => r.skillId === ev.skillId)
        ?.requiredLevel,
    })),
    ...missingTargetSkillIds.map((skillId) => ({
      skillId,
      ev: undefined,
      requiredForTarget: targetRole.requiredSkills.find((r) => r.skillId === skillId)
        ?.requiredLevel,
    })),
  ];

  const verifiedSkillsCount = employee.skillEvidence.filter(
    (e) => e.validationStatus === 'Terverifikasi'
  ).length;
  const needValidationCount = employee.skillEvidence.filter(
    (e) => e.validationStatus === 'Perlu Validasi'
  ).length;

  // What-if simulator computation
  const totalTargetSkills = Math.max(1, targetRole.requiredSkills.length);
  const simulatedMatchedCount = gapAnalysis.items.filter((item) => {
    if (item.status === 'Terpenuhi (Terverifikasi)') return true;
    if (
      simIncludeValidation &&
      item.status === 'Perlu Validasi' &&
      (item.evidencedLevel ?? 0) >= item.requiredLevel
    ) {
      return true;
    }
    const matchingModule = pathway.modules.find((m) => m.skillId === item.skill.id);
    if (matchingModule && simCompletedModules.includes(matchingModule.id)) {
      return true;
    }
    return false;
  }).length;
  const simulatedMatchPct = Math.round((simulatedMatchedCount / totalTargetSkills) * 100);
  const remainingWeeks = pathway.modules
    .filter((m) => !simCompletedModules.includes(m.id))
    .reduce((sum, m) => sum + m.durationWeeks, 0);

  const toggleSimulatedModule = (modId: string) => {
    setSimCompletedModules((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const startEditingSkill = (skillId: string, ev?: EmployeeSkillEvidence) => {
    setEditingSkillId(skillId);
    setEditLevel((ev?.proficiency ?? 2) as 1 | 2 | 3 | 4 | 5);
    setEditStatus('Terverifikasi');
    setEditNotes(
      ev?.notes && ev.notes !== ''
        ? ev.notes
        : 'Diverifikasi melalui practical assessment & validasi supervisor.'
    );
  };

  const handleSaveValidation = (skillId: string) => {
    onValidateSkill(employee.employeeId, skillId, editLevel, editStatus, editNotes);
    setEditingSkillId(null);
    setFeedbackMsg(
      `${getSkillById(skillId).name.split(' (')[0]} diperbarui menjadi ${editStatus} (L${editLevel}).`
    );
  };

  const handleSelfSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subTitle.trim() || !subProvider.trim()) return;
    onSubmitSelfUpdate(
      employee.employeeId,
      {
        title: subTitle.trim(),
        provider: subProvider.trim(),
        year: subYear.trim() || '2025',
        category: subCategory,
      },
      subSkillId || undefined,
      subSelfLevel
    );
    setFeedbackMsg(
      `Pengajuan "${subTitle.trim()}" tercatat dengan status Perlu Validasi.`
    );
    setSubTitle('');
    setSubProvider('');
  };

  const TABS: { id: ProfileTabId; label: string; icon: React.ReactNode }[] = [
    {
      id: 'basic',
      label: 'Ringkasan & Riwayat',
      icon: <UserCircle2 className="w-3.5 h-3.5" />,
    },
    {
      id: 'competencies',
      label: `Kompetensi & Skill Gap (${verifiedSkillsCount}/${portfolioRows.length})`,
      icon: <ClipboardCheck className="w-3.5 h-3.5" />,
    },
    {
      id: 'education',
      label: 'Pelatihan & Sertifikasi',
      icon: <GraduationCap className="w-3.5 h-3.5" />,
    },
    {
      id: 'transformation',
      label: 'AI Exposure Aktivitas',
      icon: <Briefcase className="w-3.5 h-3.5" />,
    },
    {
      id: 'redeployment',
      label: 'Reskilling & Redeployment',
      icon: <ArrowRight className="w-3.5 h-3.5" />,
    },
  ];

  // Current role AI exposure mix
  const expAutomatable = roleActivities
    .filter((a) => a.exposureClass === 'Automatable')
    .reduce((s, a) => s + a.workVolumeSharePct, 0);
  const expAugmented = roleActivities
    .filter((a) => a.exposureClass === 'AI-Augmented')
    .reduce((s, a) => s + a.workVolumeSharePct, 0);
  const expHuman = roleActivities
    .filter((a) => a.exposureClass === 'Human-Essential')
    .reduce((s, a) => s + a.workVolumeSharePct, 0);
  const expTotal = Math.max(1, expAutomatable + expAugmented + expHuman);

  const scopeLabel = isUnitScoped ? hrUnitScope : 'Semua Unit';

  return (
    <div className="space-y-4">
      {feedbackMsg && (
        <div className="bg-teal-50 border border-teal-200 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-teal-950">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-teal-800 hover:underline font-medium shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Top Profile Header & Controls */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono-tabular font-semibold text-sky-800">
                {employee.employeeId}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">{employee.regionalUnit}</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">{currentRole.jobFamily}</span>
              <span className="text-slate-300">·</span>
              <TransparencyBadge label="Data Simulasi" />
            </div>
            <h2 className="text-lg font-semibold text-[#0B172A]">
              {employee.fullName} — {currentRole.normalizedTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {employee.department} · {employee.gradeBand} · {employee.operationalTenureBand} ·{' '}
              {employee.employmentStatus}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2.5">
            {activeRole !== 'employee' ? (
              <>
                <SearchInput
                  value={empSearch}
                  onChange={setEmpSearch}
                  placeholder="Cari nama / ID..."
                  className="w-44"
                />
                <div>
                  <label
                    htmlFor="profile-emp-select"
                    className="block text-[11px] font-medium text-slate-500 mb-1"
                  >
                    Karyawan ({scopeLabel})
                  </label>
                  <select
                    id="profile-emp-select"
                    value={employee.employeeId}
                    onChange={(e) => {
                      onSelectEmployee(e.target.value);
                      setEditingSkillId(null);
                      setSimCompletedModules([]);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    {(filteredSelectableEmployees.length > 0
                      ? filteredSelectableEmployees
                      : scopedEmployees
                    ).map((emp) => {
                      const pending = emp.skillEvidence.filter(
                        (s) => s.validationStatus === 'Perlu Validasi'
                      ).length;
                      return (
                        <option key={emp.employeeId} value={emp.employeeId}>
                          {emp.employeeId} — {emp.fullName}
                          {pending > 0 ? ` (${pending} validasi)` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </>
            ) : (
              <div className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs">
                <span className="text-slate-500 block text-[10px]">Akses Mandiri</span>
                <span className="font-semibold text-[#0B172A]">Profil Pribadi</span>
              </div>
            )}

            <div>
              <label
                htmlFor="profile-target-select"
                className="block text-[11px] font-medium text-slate-500 mb-1"
              >
                Target Job Role
              </label>
              <select
                id="profile-target-select"
                value={targetRole.id}
                onChange={(e) => {
                  onSelectTargetRole(e.target.value);
                  setSimCompletedModules([]);
                }}
                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
              >
                {targetRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.normalizedTitle}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 4 Summary Metrics Strip */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <span className="text-[11px] text-slate-500 block">Skill Terverifikasi</span>
            <span className="text-base font-semibold text-teal-700 tabular-nums">
              {verifiedSkillsCount} / {portfolioRows.length}
            </span>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <span className="text-[11px] text-slate-500 block">Perlu Validasi</span>
            <span className="text-base font-semibold text-amber-700 tabular-nums">
              {needValidationCount} Entri
            </span>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <span className="text-[11px] text-slate-500 block">
              Kecocokan → {targetRole.normalizedTitle.split(' ')[0]}
            </span>
            <span className="text-base font-semibold text-[#0B172A] tabular-nums">
              {gapAnalysis.verifiedMatchPct}%{' '}
              <span className="text-[11px] font-normal text-slate-500">
                (Potensi {gapAnalysis.potentialWithValidationPct}%)
              </span>
            </span>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <span className="text-[11px] text-slate-500 block">Rekonsiliasi Lintas Sistem</span>
            <span className="text-xs font-semibold text-slate-800 block mt-0.5 truncate">
              {employee.reconciliationStatus}
            </span>
          </div>
        </div>
      </section>

      {/* 5-Tab Navigation Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-1.5 flex flex-wrap gap-1">
        {TABS.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#0B172A] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Ringkasan & Riwayat */}
      {activeTab === 'basic' && (
        <div className="space-y-4">
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-[#0B172A]">
                Identitas Kepegawaian (Tanpa Data Penggajian)
              </h3>
              <TransparencyBadge label="Data Terverifikasi" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
              {[
                { label: 'ID Karyawan', value: employee.employeeId, mono: true },
                { label: 'Nama', value: employee.fullName },
                { label: 'Unit Regional', value: employee.regionalUnit },
                { label: 'Unit Kerja', value: employee.department },
                {
                  label: 'Job Role (SAP)',
                  value: `${currentRole.normalizedTitle} (${employee.rawSapTitle})`,
                },
                { label: 'Job Family', value: currentRole.jobFamily },
                { label: 'Grade', value: employee.gradeBand },
                { label: 'Atasan Langsung', value: employee.directSupervisor },
                { label: 'Masa Kerja', value: employee.operationalTenureBand },
                { label: 'Status', value: employee.employmentStatus },
              ].map((field) => (
                <div key={field.label} className="p-2.5 bg-slate-50 border border-slate-200 rounded">
                  <span className="text-[11px] text-slate-500 block">{field.label}</span>
                  <span
                    className={`mt-0.5 font-semibold text-[#0B172A] block leading-snug ${
                      field.mono ? 'font-mono-tabular' : ''
                    }`}
                  >
                    {field.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#0B172A] pb-2.5 border-b border-slate-200">
                Riwayat Jabatan
              </h3>
              <div className="space-y-2.5">
                {employee.jobHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0B172A]">{item.roleTitle}</span>
                      <span className="font-mono-tabular text-[11px] font-medium text-sky-800">
                        {item.period}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">{item.unit}</p>
                    <p className="text-slate-700">{item.responsibilities}</p>
                    {item.crossFunctionNote && (
                      <p className="text-[11px] text-teal-800 font-medium">
                        Lintas Unit: {item.crossFunctionNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#0B172A] pb-2.5 border-b border-slate-200">
                Pengalaman Lintas Unit & Aktivitas SOP
              </h3>

              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-slate-800">Pengalaman Lintas Unit</p>
                {employee.crossUnitExperience.length > 0 ? (
                  <ul className="space-y-1.5">
                    {employee.crossUnitExperience.map((exp, i) => (
                      <li
                        key={i}
                        className="p-2 bg-teal-50/60 border border-teal-200 rounded text-teal-950"
                      >
                        {exp}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500">Belum ada catatan lintas unit.</p>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-200 space-y-1.5 text-xs">
                <p className="font-semibold text-slate-800">
                  Aktivitas SOP Peran ({roleActivities.length})
                </p>
                <div className="space-y-1.5">
                  {roleActivities.map((act) => (
                    <div
                      key={act.id}
                      className="p-2 bg-slate-50 border border-slate-200 rounded flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-800">{act.activityName}</span>
                      <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">
                        {act.sopCode}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Kompetensi & Skill Gap */}
      {activeTab === 'competencies' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-semibold text-[#0B172A]">
                Skill Portfolio & Status Validasi
              </h3>
              <p className="text-xs text-slate-500">
                Target Pembanding: {targetRole.normalizedTitle}
                {roleConfig.canValidateCompetencies
                  ? ' · Klik Validasi untuk memperbarui level (L1–L5)'
                  : ''}
              </p>
            </div>
            <TransparencyBadge label="Data Terverifikasi" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Skill & Domain</th>
                  <th className="py-2 px-3 font-medium">Current vs Required</th>
                  <th className="py-2 px-3 font-medium">Status Validasi</th>
                  <th className="py-2 px-3 font-medium">Sumber & Tanggal</th>
                  <th className="py-2 px-3 font-medium">Confidence</th>
                  <th className="py-2 pl-2 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {portfolioRows.map(({ skillId, ev, requiredForTarget }) => {
                  const sk = getSkillById(skillId);
                  const isEditing = editingSkillId === skillId;
                  const status: ValidationStatus =
                    ev?.validationStatus ?? 'Data Belum Tersedia';

                  return (
                    <React.Fragment key={skillId}>
                      <tr className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-slate-900">
                            {sk.name.split(' (')[0]}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {sk.code} · {sk.domain}
                            {requiredForTarget !== undefined
                              ? ` · Target L${requiredForTarget}`
                              : ''}
                          </p>
                        </td>
                        <td className="py-2.5 px-3">
                          <ProficiencyMeter
                            evidenced={ev?.proficiency ?? null}
                            required={requiredForTarget}
                            verified={status === 'Terverifikasi'}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={status} />
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">
                          <p className="font-medium">{ev?.source ?? 'Data Belum Tersedia'}</p>
                          <p className="text-[11px] text-slate-500">
                            {ev?.lastUpdated ?? 'Belum Ada'}
                          </p>
                        </td>
                        <td className="py-2.5 px-3">
                          <ConfidenceLabel level={ev?.confidence ?? 'Rendah'} />
                        </td>
                        <td className="py-2.5 pl-2 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() =>
                              onInspectEvidence({
                                id: `trace-prof-${employee.employeeId}-${skillId}`,
                                title: `${sk.name} — ${employee.employeeId}`,
                                metricOrOutput: `${status} · ${
                                  ev?.proficiency
                                    ? PROFICIENCY_LABELS[ev.proficiency]
                                    : 'Data Belum Tersedia'
                                }`,
                                transparencyLabel:
                                  status === 'Terverifikasi'
                                    ? 'Data Terverifikasi'
                                    : 'Hasil Analisis',
                                supportingData: [
                                  `Karyawan: ${employee.fullName} (${employee.employeeId})`,
                                  `Sumber: ${ev?.source ?? 'Data Belum Tersedia'} (${
                                    ev?.lastUpdated ?? 'Belum Ada'
                                  })`,
                                  ev?.notes ?? 'Belum ada catatan assessment.',
                                ],
                                dataSource: ev?.source ?? 'Ekstrak SAP SF / Moodle LMS',
                                calculationMethod:
                                  'Hanya bukti Terverifikasi yang dihitung dalam skor kesiapan penempatan.',
                                validationStatus: status,
                                confidence: ev?.confidence ?? 'Rendah',
                                limitations: [
                                  'Jabatan dan masa kerja tidak dianggap bukti kompetensi tervalidasi.',
                                ],
                              })
                            }
                            className="inline-flex items-center gap-1 text-sky-700 hover:text-sky-900 font-medium"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Bukti</span>
                          </button>

                          {roleConfig.canValidateCompetencies && (
                            <button
                              type="button"
                              onClick={() =>
                                isEditing
                                  ? setEditingSkillId(null)
                                  : startEditingSkill(skillId, ev)
                              }
                              className="px-2 py-1 text-[11px] font-medium bg-teal-50 text-teal-900 border border-teal-300 hover:bg-teal-100 rounded"
                            >
                              {isEditing ? 'Batal' : 'Validasi'}
                            </button>
                          )}
                        </td>
                      </tr>

                      {isEditing && roleConfig.canValidateCompetencies && (
                        <tr className="bg-teal-50/40">
                          <td colSpan={6} className="p-3.5 border-b border-teal-200">
                            <div className="flex flex-col lg:flex-row lg:items-end gap-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                  Level Kemahiran
                                </label>
                                <select
                                  value={editLevel}
                                  onChange={(e) =>
                                    setEditLevel(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)
                                  }
                                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                                >
                                  {([1, 2, 3, 4, 5] as const).map((lvl) => (
                                    <option key={lvl} value={lvl}>
                                      {PROFICIENCY_LABELS[lvl]}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                  Status Validasi
                                </label>
                                <select
                                  value={editStatus}
                                  onChange={(e) =>
                                    setEditStatus(e.target.value as ValidationStatus)
                                  }
                                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                                >
                                  <option value="Terverifikasi">Terverifikasi</option>
                                  <option value="Perlu Validasi">Perlu Validasi</option>
                                </select>
                              </div>

                              <div className="flex-1">
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                  Catatan Assessment / Validasi
                                </label>
                                <input
                                  type="text"
                                  value={editNotes}
                                  onChange={(e) => setEditNotes(e.target.value)}
                                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded"
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => handleSaveValidation(skillId)}
                                className="px-4 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded whitespace-nowrap"
                              >
                                Simpan Validasi
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Pelatihan & Sertifikasi */}
      {activeTab === 'education' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-[#0B172A]">
                  Pendidikan & Riwayat Pelatihan / Sertifikasi
                </h3>
                <TransparencyBadge label="Data Terverifikasi" />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs flex items-center gap-3">
                <GraduationCap className="w-4 h-4 text-sky-800 shrink-0" />
                <div>
                  <span className="text-[11px] text-slate-500 block">Pendidikan Terakhir</span>
                  <span className="font-semibold text-[#0B172A]">{employee.education}</span>
                </div>
              </div>

              <div className="space-y-2">
                {employee.trainingsAndCerts.length > 0 ? (
                  employee.trainingsAndCerts.map((tr) => (
                    <div
                      key={tr.id}
                      className="p-2.5 bg-white border border-slate-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-start gap-2.5">
                        {tr.category === 'Sertifikasi' ? (
                          <Award className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                        ) : (
                          <BookOpen className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="font-semibold text-[#0B172A]">{tr.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {tr.provider} · {tr.year} · {tr.category}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={tr.validationStatus} />
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 py-2">
                    Belum ada riwayat pelatihan tercatat di ekstrak Moodle LMS.
                  </p>
                )}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#0B172A] pb-2.5 border-b border-slate-200">
                Rekomendasi Modul Reskilling → {targetRole.normalizedTitle}
              </h3>
              {pathway.modules.length > 0 ? (
                <div className="space-y-2">
                  {pathway.modules.map((mod) => (
                    <div
                      key={mod.id}
                      className="p-2.5 bg-sky-50/60 border border-sky-200 rounded-md flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#0B172A]">{mod.moduleTitle}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          {mod.deliveryFormat} · {mod.currentLevelLabel} → {mod.targetLevelLabel}
                        </p>
                      </div>
                      <span className="font-mono-tabular font-semibold text-sky-900 shrink-0">
                        {mod.durationWeeks} mgg
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-teal-800">
                  Tidak ada modul skill gap tambahan untuk peran tujuan terpilih.
                </p>
              )}
            </section>
          </div>

          <div className="lg:col-span-5">
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="pb-2.5 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-[#0B172A]">
                  {roleConfig.canSubmitSelfUpdates
                    ? 'Ajukan Pelatihan / Sertifikasi Baru'
                    : 'Pengajuan Bukti Mandiri'}
                </h3>
              </div>

              {roleConfig.canSubmitSelfUpdates ? (
                <form onSubmit={handleSelfSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Kategori</label>
                    <select
                      value={subCategory}
                      onChange={(e) =>
                        setSubCategory(e.target.value as TrainingRecord['category'])
                      }
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md"
                    >
                      <option value="Pelatihan Teknis">Pelatihan Teknis</option>
                      <option value="Sertifikasi">Sertifikasi</option>
                      <option value="Kursus Digital">Kursus Digital</option>
                      <option value="Pengajuan Karyawan">Pengalaman Proyek / Lapangan</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Judul Pelatihan / Sertifikasi
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Analisis Anomali Smart Meter AMI"
                      value={subTitle}
                      onChange={(e) => setSubTitle(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Penyelenggara
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Pusdiklat"
                        value={subProvider}
                        onChange={(e) => setSubProvider(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Tahun</label>
                      <input
                        type="text"
                        value={subYear}
                        onChange={(e) => setSubYear(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Tautkan Skill
                      </label>
                      <select
                        value={subSkillId}
                        onChange={(e) => setSubSkillId(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md"
                      >
                        <option value="">Tanpa tautan skill</option>
                        {SKILLS.slice(0, 12).map((sk) => (
                          <option key={sk.id} value={sk.id}>
                            {sk.name.split(' (')[0]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Level Awal
                      </label>
                      <select
                        value={subSelfLevel}
                        onChange={(e) =>
                          setSubSelfLevel(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md"
                      >
                        {([1, 2, 3, 4, 5] as const).map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {PROFICIENCY_LABELS[lvl]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim untuk Validasi</span>
                  </button>
                </form>
              ) : (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600">
                  Pilih peran <strong>Employee</strong> pada pemilih peran di header untuk menguji pengajuan pelatihan mandiri.
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 4: AI Exposure Aktivitas */}
      {activeTab === 'transformation' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-semibold text-[#0B172A]">
                AI Exposure Aktivitas — {currentRole.normalizedTitle}
              </h3>
              <p className="text-xs text-slate-500">
                Proporsi aktivitas peran berdasarkan dekomposisi SOP (bukan penilaian individu)
              </p>
            </div>
            <TransparencyBadge label="Hasil Analisis" />
          </div>

          <div className="w-full h-6 rounded overflow-hidden flex border border-slate-200 text-[11px] font-mono-tabular font-semibold">
            {expAutomatable > 0 && (
              <div
                className="bg-rose-600 text-white flex items-center justify-center"
                style={{ width: `${Math.round((expAutomatable / expTotal) * 100)}%` }}
              >
                {Math.round((expAutomatable / expTotal) * 100)}%
              </div>
            )}
            {expAugmented > 0 && (
              <div
                className="bg-amber-500 text-slate-950 flex items-center justify-center"
                style={{ width: `${Math.round((expAugmented / expTotal) * 100)}%` }}
              >
                {Math.round((expAugmented / expTotal) * 100)}%
              </div>
            )}
            {expHuman > 0 && (
              <div
                className="bg-teal-700 text-white flex items-center justify-center"
                style={{ width: `${Math.round((expHuman / expTotal) * 100)}%` }}
              >
                {Math.round((expHuman / expTotal) * 100)}%
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded">
              <span className="font-semibold text-rose-900 block">Automatable</span>
              <span className="font-mono-tabular text-rose-800">
                {Math.round((expAutomatable / expTotal) * 100)}% porsi kerja
              </span>
            </div>
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded">
              <span className="font-semibold text-amber-950 block">AI-Augmented</span>
              <span className="font-mono-tabular text-amber-900">
                {Math.round((expAugmented / expTotal) * 100)}% porsi kerja
              </span>
            </div>
            <div className="p-2.5 bg-teal-50 border border-teal-200 rounded">
              <span className="font-semibold text-teal-950 block">Human-Essential</span>
              <span className="font-mono-tabular text-teal-900">
                {Math.round((expHuman / expTotal) * 100)}% porsi kerja
              </span>
            </div>
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">SOP</th>
                  <th className="py-2 px-3 font-medium">Aktivitas</th>
                  <th className="py-2 px-3 font-medium">Porsi</th>
                  <th className="py-2 px-3 font-medium">AI Exposure</th>
                  <th className="py-2 pl-2 font-medium">Horison</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roleActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 font-mono-tabular text-slate-600 whitespace-nowrap">
                      {act.sopCode}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900">{act.activityName}</td>
                    <td className="py-2 px-3 font-mono-tabular">{act.workVolumeSharePct}%</td>
                    <td className="py-2 px-3">
                      <StatusBadge status={act.exposureClass} />
                    </td>
                    <td className="py-2 pl-2 text-slate-600">{act.automationHorizon}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 5: Reskilling & Redeployment */}
      {activeTab === 'redeployment' && (
        <div className="space-y-4">
          {/* Interactive What-If Simulator */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-700" />
                <div>
                  <h3 className="text-sm font-semibold text-[#0B172A]">
                    Simulasi Kesiapan → {targetRole.normalizedTitle}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Uji dampak validasi assessment dan penyelesaian modul reskilling
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px]">Baseline</span>
                  <span className="font-mono-tabular font-semibold text-slate-800 text-sm">
                    {gapAnalysis.verifiedMatchPct}%
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <div>
                  <span className="text-slate-500 block text-[10px]">Simulasi</span>
                  <span className="font-mono-tabular font-semibold text-teal-700 text-base">
                    {simulatedMatchPct}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Sisa Durasi</span>
                  <span className="font-mono-tabular font-semibold text-[#0B172A] text-sm">
                    {remainingWeeks} mgg
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-amber-200 bg-amber-50/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simIncludeValidation}
                  onChange={(e) => setSimIncludeValidation(e.target.checked)}
                  className="rounded border-slate-300 text-teal-700"
                />
                <span className="font-medium text-amber-950">
                  Validasi bukti tertunda ({gapAnalysis.unvalidatedCount})
                </span>
              </label>

              {pathway.modules.map((mod) => {
                const checked = simCompletedModules.includes(mod.id);
                return (
                  <label
                    key={mod.id}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-teal-50 border-teal-300 text-teal-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSimulatedModule(mod.id)}
                      className="rounded border-slate-300 text-teal-700"
                    />
                    <span className="font-medium">
                      {mod.skillName.split(' (')[0]} ({mod.durationWeeks} mgg)
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2">
              <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-md space-y-1">
                <p className="font-semibold text-teal-950">Transferable Skills</p>
                {gapAnalysis.items
                  .filter((i) => i.status === 'Terpenuhi (Terverifikasi)')
                  .map((i) => (
                    <p key={i.skill.id} className="text-teal-900">
                      • {i.skill.name.split(' (')[0]} (L{i.evidencedLevel})
                    </p>
                  ))}
                {gapAnalysis.matchedVerifiedCount === 0 && (
                  <p className="text-slate-500">Belum ada skill terverifikasi cocok.</p>
                )}
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-md space-y-1">
                <p className="font-semibold text-amber-950">Skill Gap / Perlu Validasi</p>
                {gapAnalysis.items
                  .filter((i) => i.status !== 'Terpenuhi (Terverifikasi)')
                  .map((i) => (
                    <p key={i.skill.id} className="text-amber-950">
                      • {i.skill.name.split(' (')[0]} ({i.status})
                    </p>
                  ))}
              </div>

              <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-md space-y-1">
                <p className="font-semibold text-sky-950">
                  Jalur Pelatihan ({pathway.totalDurationWeeks} Minggu)
                </p>
                {pathway.modules.map((m) => (
                  <p key={m.id} className="text-sky-950">
                    • {m.moduleTitle} ({m.durationWeeks} mgg)
                  </p>
                ))}
              </div>
            </div>
          </section>

          {/* Ranked Alternative Roles */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-[#0B172A]">
                Peluang Job Role Berdekatan
              </h3>
              <button
                type="button"
                onClick={() => onInspectEvidence(gapAnalysis.trace)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Bukti Penuh</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {rankedMatches.map((m) => (
                <button
                  key={m.targetRole.id}
                  type="button"
                  onClick={() => {
                    onSelectTargetRole(m.targetRole.id);
                    setSimCompletedModules([]);
                  }}
                  className={`text-left p-3 rounded-md border text-xs transition-colors ${
                    m.targetRole.id === targetRole.id
                      ? 'bg-sky-50 border-sky-300'
                      : 'bg-slate-50 border-slate-200 hover:bg-white'
                  }`}
                >
                  <p className="font-semibold text-[#0B172A]">{m.targetRole.normalizedTitle}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{m.targetRole.jobFamily}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-mono-tabular font-semibold text-teal-700">
                      {m.matchScorePct}% match
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Potensi {m.gapAnalysis.potentialWithValidationPct}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      <GovernanceNotice title="Prinsip Keputusan Manusia">
        <ShieldCheck className="w-3.5 h-3.5 text-sky-700 inline mr-1" />
        Penempatan akhir memerlukan validasi supervisor/HR, uji praktik, dan persetujuan unit kerja.
      </GovernanceNotice>
    </div>
  );
};
