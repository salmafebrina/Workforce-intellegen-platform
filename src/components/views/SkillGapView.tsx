import React, { useMemo, useState } from 'react';
import { ArrowRight, Eye, Lock, UserCheck } from 'lucide-react';
import { JOB_ROLES } from '../../data/workforceData';
import { USER_ROLES } from '../../data/rbacConfig';
import {
  analyzeSkillGap,
  getEmployeeById,
  getRoleById,
  getSkillById,
  PROFICIENCY_LABELS,
} from '../../data/analyticsEngine';
import {
  EvidenceTrace,
  RegionalUnit,
  SyntheticEmployee,
  UserRoleId,
} from '../../types/workforce';
import {
  ConfidenceLabel,
  GovernanceNotice,
  ProficiencyMeter,
  SearchInput,
  StatusBadge,
  TablePagination,
  TransparencyBadge,
} from '../ui/Primitives';

interface SkillGapViewProps {
  activeRole: UserRoleId;
  hrUnitScope: RegionalUnit;
  employees: SyntheticEmployee[];
  selectedEmployeeId: string;
  selectedTargetRoleId: string;
  onSelectEmployee: (id: string) => void;
  onSelectTargetRole: (id: string) => void;
  onInspectEvidence: (trace: EvidenceTrace) => void;
  onProceedToRedeployment: () => void;
  onOpenEmployeeProfile: (empId: string) => void;
}

const PAGE_SIZE = 5;

export const SkillGapView: React.FC<SkillGapViewProps> = ({
  activeRole,
  hrUnitScope,
  employees,
  selectedEmployeeId,
  selectedTargetRoleId,
  onSelectEmployee,
  onSelectTargetRole,
  onInspectEvidence,
  onProceedToRedeployment,
  onOpenEmployeeProfile,
}) => {
  const roleConfig = USER_ROLES[activeRole];
  const isUnitScoped = activeRole === 'regional-hr' || activeRole === 'line-manager';

  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [unitFilter, setUnitFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  const targetRole = getRoleById(selectedTargetRoleId);
  const targetRoles = JOB_ROLES.filter((r) => r.category === 'target');

  const baseEmployees = useMemo(() => {
    if (activeRole === 'employee') {
      return employees.filter((e) => e.employeeId === 'EMP-JB-0104');
    }
    if (isUnitScoped) {
      return employees.filter((e) => e.regionalUnit === hrUnitScope);
    }
    return employees;
  }, [activeRole, isUnitScoped, hrUnitScope, employees]);

  const departments = Array.from(new Set(baseEmployees.map((e) => e.department)));

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseEmployees.filter((emp) => {
      if (!isUnitScoped && regionFilter !== 'ALL' && emp.regionalUnit !== regionFilter) {
        return false;
      }
      if (unitFilter !== 'ALL' && emp.department !== unitFilter) {
        return false;
      }
      if (!q) return true;
      const roleTitle = getRoleById(emp.currentRoleId).normalizedTitle.toLowerCase();
      return (
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeId.toLowerCase().includes(q) ||
        roleTitle.includes(q)
      );
    });
  }, [baseEmployees, isUnitScoped, regionFilter, unitFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedEmployees = filteredEmployees.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const employee =
    activeRole === 'employee'
      ? getEmployeeById('EMP-JB-0104', employees)
      : filteredEmployees.find((e) => e.employeeId === selectedEmployeeId) ??
        filteredEmployees[0] ??
        baseEmployees[0];

  const analysis = analyzeSkillGap(employee, targetRole);

  // Aggregate Rollups for Coverage, Completeness, Verified Match
  const aggregateMetrics = useMemo(() => {
    const list = baseEmployees.map((e) => analyzeSkillGap(e, targetRole));
    const total = Math.max(1, list.length);
    const avgCoverage = Math.round(
      list.reduce((s, r) => s + r.evidenceCoveragePct, 0) / total
    );
    const avgMatch = Math.round(
      list.reduce((s, r) => s + r.verifiedMatchPct, 0) / total
    );
    const avgVerifiedCoverage = Math.round(
      list.reduce(
        (s, r) => s + (r.matchedVerifiedCount / Math.max(1, r.items.length)) * 100,
        0
      ) / total
    );
    return { avgCoverage, avgMatch, avgVerifiedCoverage };
  }, [baseEmployees, targetRole]);

  const cellStyleMap: Record<string, string> = {
    'Terpenuhi (Terverifikasi)': 'bg-teal-600 text-white border-teal-700 hover:bg-teal-700',
    'Perlu Validasi': 'bg-amber-400 text-slate-950 border-amber-500 hover:bg-amber-500',
    'Proficiency Gap': 'bg-sky-600 text-white border-sky-700 hover:bg-sky-700',
    'Data Belum Tersedia': 'bg-rose-100 text-rose-900 border-rose-300 hover:bg-rose-200',
  };

  // DIRECTOR VIEW: Aggregate Readiness Matrix (no individual private profiles)
  if (activeRole === 'director') {
    const skillAggregates = targetRole.requiredSkills.map((req) => {
      const sk = getSkillById(req.skillId);
      let verified = 0;
      let needVal = 0;
      let gap = 0;
      let missing = 0;
      employees.forEach((emp) => {
        const res = analyzeSkillGap(emp, targetRole);
        const item = res.items.find((i) => i.skill.id === req.skillId);
        if (!item) return;
        if (item.status === 'Terpenuhi (Terverifikasi)') verified++;
        else if (item.status === 'Perlu Validasi') needVal++;
        else if (item.status === 'Proficiency Gap') gap++;
        else missing++;
      });
      return { skill: sk, requiredLevel: req.requiredLevel, verified, needVal, gap, missing };
    });

    return (
      <div className="space-y-5">
        {/* Top Metrics */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Skill Coverage (Terverifikasi)</span>
            <p className="mt-1 text-2xl font-semibold text-teal-700 tabular-nums">
              {aggregateMetrics.avgVerifiedCoverage}%
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Skill Completeness (Sampel vs Korporat)</span>
            <p className="mt-1 text-2xl font-semibold text-[#0B172A] tabular-nums">
              {aggregateMetrics.avgCoverage}% <span className="text-xs font-normal text-slate-500">(Korporat 55%)</span>
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Rata-rata Verified Match → {targetRole.normalizedTitle.split(' ')[0]}</span>
            <p className="mt-1 text-2xl font-semibold text-sky-800 tabular-nums">
              {aggregateMetrics.avgMatch}%
            </p>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <select
              value={targetRole.id}
              onChange={(e) => onSelectTargetRole(e.target.value)}
              aria-label="Pilih Peran Tujuan"
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
            >
              {targetRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  Target Role: {r.normalizedTitle}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                <Lock className="w-3.5 h-3.5" />
                <span>Agregat Korporat ({employees.length} sampel)</span>
              </span>
              <button
                type="button"
                onClick={onProceedToRedeployment}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0B172A] hover:bg-slate-800 rounded-md"
              >
                <span>Lihat Peluang Redeployment</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {skillAggregates.map((agg) => {
              const total = Math.max(1, employees.length);
              const vPct = Math.round((agg.verified / total) * 100);
              const nvPct = Math.round((agg.needVal / total) * 100);
              const gPct = Math.round((agg.gap / total) * 100);
              const mPct = Math.max(0, 100 - vPct - nvPct - gPct);

              return (
                <div key={agg.skill.id} className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                    <span className="font-semibold text-[#0B172A]">
                      {agg.skill.name.split(' (')[0]} (Target L{agg.requiredLevel})
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-600">
                      {agg.verified} Terpenuhi · {agg.needVal} Perlu Validasi · {agg.gap} Gap · {agg.missing} Kosong
                    </span>
                  </div>
                  <div className="w-full h-3.5 rounded-sm overflow-hidden flex border border-slate-200">
                    <div className="h-full bg-teal-600" style={{ width: `${vPct}%` }} />
                    <div className="h-full bg-amber-400" style={{ width: `${nvPct}%` }} />
                    <div className="h-full bg-sky-600" style={{ width: `${gPct}%` }} />
                    <div className="h-full bg-rose-300" style={{ width: `${mPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <GovernanceNotice title="Privasi Data Director">
          Tampilan Director menyajikan agregat kesiapan skill; gunakan peran HR Manager, Regional HR, atau Line Manager untuk meninjau profil individu.
        </GovernanceNotice>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top 3 Metrics: Skill Coverage, Skill Completeness, Verified Match */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Skill Coverage (Terverifikasi)</span>
            <TransparencyBadge label="Hasil Analisis" />
          </div>
          <p className="mt-1 text-2xl font-semibold text-teal-700 tabular-nums">
            {aggregateMetrics.avgVerifiedCoverage}%
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Skill Completeness</span>
            <TransparencyBadge label="Data Terverifikasi" />
          </div>
          <p className="mt-1 text-2xl font-semibold text-[#0B172A] tabular-nums">
            {aggregateMetrics.avgCoverage}%{' '}
            <span className="text-xs font-normal text-slate-500">(Korporat 55%)</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Rata-rata Kecocokan Target</span>
            <TransparencyBadge label="Data Simulasi" />
          </div>
          <p className="mt-1 text-2xl font-semibold text-sky-800 tabular-nums">
            {aggregateMetrics.avgMatch}%
          </p>
        </div>
      </section>

      {/* Filter & Skill Gap Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2.5">
            {activeRole !== 'employee' && (
              <SearchInput
                value={searchQuery}
                onChange={(val) => {
                  setSearchQuery(val);
                  setPage(1);
                }}
                placeholder="Cari karyawan atau ID..."
                className="w-52"
              />
            )}

            {!isUnitScoped && activeRole !== 'employee' && (
              <select
                aria-label="Filter Regional"
                value={regionFilter}
                onChange={(e) => {
                  setRegionFilter(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="ALL">Semua Regional</option>
                <option value="Unit Distribusi Jawa-Bali">Jawa-Bali</option>
                <option value="Unit Transmisi & Metering Sumatra">Sumatra</option>
                <option value="Unit Operasi Kalimantan-Sulawesi">Kalimantan-Sulawesi</option>
              </select>
            )}

            {activeRole !== 'employee' && (
              <select
                aria-label="Filter Unit Kerja"
                value={unitFilter}
                onChange={(e) => {
                  setUnitFilter(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md max-w-[200px]"
              >
                <option value="ALL">Semua Unit Kerja</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}

            <select
              value={targetRole.id}
              onChange={(e) => onSelectTargetRole(e.target.value)}
              aria-label="Peran Tujuan"
              className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
            >
              {targetRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  Target: {r.normalizedTitle}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onProceedToRedeployment}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0B172A] hover:bg-slate-800 rounded-md whitespace-nowrap self-start lg:self-center"
          >
            <span>Simulasi Redeployment</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-teal-600 rounded-xs" />
              Terpenuhi
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-amber-400 rounded-xs" />
              Perlu Validasi
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-sky-600 rounded-xs" />
              Proficiency Gap
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-rose-200 border border-rose-300 rounded-xs" />
              Belum Tersedia
            </span>
          </div>
          <span>Klik sel untuk melihat sumber bukti · Klik nama untuk buka Profil Karyawan</span>
        </div>

        {/* Skill Gap Matrix Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Karyawan</th>
                <th className="py-2.5 px-2 font-medium whitespace-nowrap">Jabatan Saat Ini</th>
                {targetRole.requiredSkills.map((req) => {
                  const skName = getSkillById(req.skillId).name.split(' (')[0];
                  return (
                    <th key={req.skillId} className="py-2 px-2 font-medium text-center min-w-[96px]">
                      <span className="block leading-tight">{skName}</span>
                      <span className="text-[10px] font-mono-tabular text-slate-500">
                        Target L{req.requiredLevel}
                      </span>
                    </th>
                  );
                })}
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Match</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Profil</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedEmployees.map((emp) => {
                const res = analyzeSkillGap(emp, targetRole);
                const isSelected = emp.employeeId === employee.employeeId;
                return (
                  <tr key={emp.employeeId} className={isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'}>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectEmployee(emp.employeeId)}
                        className="text-left group"
                      >
                        <span className="font-mono-tabular font-semibold text-[#0B172A] group-hover:text-sky-700 block">
                          {emp.employeeId}
                        </span>
                        <span className="text-[11px] text-slate-600">{emp.fullName}</span>
                      </button>
                    </td>
                    <td className="py-2 px-2 text-slate-600 whitespace-nowrap">
                      {res.currentRole.normalizedTitle}
                    </td>
                    {res.items.map((item) => (
                      <td key={item.skill.id} className="py-1.5 px-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectEmployee(emp.employeeId);
                            onInspectEvidence(item.trace);
                          }}
                          className={`w-full py-1 px-1.5 rounded border text-[11px] font-mono-tabular font-semibold text-center transition-colors ${
                            cellStyleMap[item.status]
                          }`}
                        >
                          {item.evidencedLevel !== null ? `L${item.evidencedLevel}` : 'Kosong'}
                        </button>
                      </td>
                    ))}
                    <td className="py-2 px-3 text-right font-mono-tabular font-semibold text-[#0B172A] whitespace-nowrap">
                      {res.verifiedMatchPct}%
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenEmployeeProfile(emp.employeeId)}
                        className="text-sky-700 hover:underline font-medium"
                      >
                        Profil →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredEmployees.length}
          onPageChange={setPage}
        />
      </section>

      {/* Required vs Current Skills Visual Detail for Selected Employee */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono-tabular font-semibold text-sky-800">
                {employee.employeeId} · {employee.fullName}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">{employee.regionalUnit}</span>
              <span className="text-slate-300">·</span>
              <ConfidenceLabel level={analysis.overallConfidence} />
            </div>
            <h3 className="mt-1 text-sm font-semibold text-[#0B172A]">
              Required vs Current Skills: {analysis.currentRole.normalizedTitle} → {targetRole.normalizedTitle}
            </h3>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <span className="text-[11px] text-slate-500 block">Verified Match</span>
              <span className="text-lg font-semibold text-[#0B172A] tabular-nums">
                {analysis.verifiedMatchPct}%{' '}
                <span className="text-xs font-normal text-slate-500">
                  (Potensi {analysis.potentialWithValidationPct}%)
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenEmployeeProfile(employee.employeeId)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-300 hover:bg-teal-100 rounded-md whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{roleConfig.canValidateCompetencies ? 'Validasi di Profil' : 'Buka Profil'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-medium">Required Skill</th>
                <th className="py-2 px-3 font-medium">Current vs Target (L1–L5)</th>
                <th className="py-2 px-3 font-medium">Sumber Bukti & Confidence</th>
                <th className="py-2 px-3 font-medium">Status</th>
                <th className="py-2 px-3 font-medium">Tindak Lanjut</th>
                <th className="py-2 pl-2 font-medium text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analysis.items.map((item) => (
                <tr key={item.skill.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-slate-900">{item.skill.name.split(' (')[0]}</p>
                    <p className="text-[11px] text-slate-500">Target: {PROFICIENCY_LABELS[item.requiredLevel]}</p>
                  </td>
                  <td className="py-2.5 px-3">
                    <ProficiencyMeter
                      evidenced={item.evidencedLevel}
                      required={item.requiredLevel}
                      verified={item.validationStatus === 'Terverifikasi'}
                    />
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">
                    <span className="block font-medium">{item.evidenceSource}</span>
                    <span className="text-[11px] text-slate-500">
                      {item.assessmentDate} · Confidence {item.confidence}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 max-w-xs">{item.recommendedAssessment}</td>
                  <td className="py-2.5 pl-2 text-right">
                    <button
                      type="button"
                      onClick={() => onInspectEvidence(item.trace)}
                      className="inline-flex items-center gap-1 text-sky-700 hover:underline font-medium whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Bukti</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <GovernanceNotice title="Aturan Validasi Bukti">
        Sinyal Perlu Validasi (Moodle LMS / Legacy 2021 / Pengajuan) ditampilkan terpisah dari skor Terverifikasi sebelum disahkan supervisor/HR.
      </GovernanceNotice>
    </div>
  );
};
