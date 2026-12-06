import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Eye,
  GraduationCap,
  Lock,
  Sliders,
  UserCheck,
} from 'lucide-react';
import { JOB_ROLES } from '../../data/workforceData';
import {
  analyzeSkillGap,
  generateReskillingPathway,
  getEmployeeById,
  getRoleById,
  rankCandidatesForTargetRole,
} from '../../data/analyticsEngine';
import {
  EvidenceTrace,
  RegionalUnit,
  SyntheticEmployee,
  UserRoleId,
} from '../../types/workforce';
import {
  GovernanceNotice,
  SearchInput,
  StatusBadge,
  TransparencyBadge,
} from '../ui/Primitives';

interface ReskillingPlanningViewProps {
  activeRole: UserRoleId;
  hrUnitScope: RegionalUnit;
  employees: SyntheticEmployee[];
  selectedEmployeeId: string;
  selectedTargetRoleId: string;
  onSelectEmployee: (id: string) => void;
  onSelectTargetRole: (id: string) => void;
  onInspectEvidence: (trace: EvidenceTrace) => void;
  onOpenEmployeeProfile: (empId: string) => void;
  onBackToRedeployment: () => void;
}

export const ReskillingPlanningView: React.FC<ReskillingPlanningViewProps> = ({
  activeRole,
  hrUnitScope,
  employees,
  selectedEmployeeId,
  selectedTargetRoleId,
  onSelectEmployee,
  onSelectTargetRole,
  onInspectEvidence,
  onOpenEmployeeProfile,
  onBackToRedeployment,
}) => {
  const isUnitScoped = activeRole === 'regional-hr' || activeRole === 'line-manager';

  const [simIncludeValidation, setSimIncludeValidation] = useState<boolean>(true);
  const [simCompletedModules, setSimCompletedModules] = useState<string[]>([]);
  const [trackSearch, setTrackSearch] = useState<string>('');

  const targetRoles = JOB_ROLES.filter((r) => r.category === 'target');
  const targetRole = getRoleById(selectedTargetRoleId);

  const scopedEmployees = useMemo(() => {
    if (activeRole === 'employee') {
      return employees.filter((e) => e.employeeId === 'EMP-JB-0104');
    }
    if (isUnitScoped) {
      return employees.filter((e) => e.regionalUnit === hrUnitScope);
    }
    return employees;
  }, [activeRole, isUnitScoped, hrUnitScope, employees]);

  const employee =
    activeRole === 'employee'
      ? getEmployeeById('EMP-JB-0104', employees)
      : scopedEmployees.find((e) => e.employeeId === selectedEmployeeId) ?? scopedEmployees[0];

  const currentRole = getRoleById(employee.currentRoleId);
  const gapAnalysis = analyzeSkillGap(employee, targetRole);
  const pathway = generateReskillingPathway(gapAnalysis);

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
    const mod = pathway.modules.find((m) => m.skillId === item.skill.id);
    if (mod && simCompletedModules.includes(mod.id)) {
      return true;
    }
    return false;
  }).length;

  const simulatedMatchPct = Math.round((simulatedMatchedCount / totalTargetSkills) * 100);
  const remainingWeeks = pathway.modules
    .filter((m) => !simCompletedModules.includes(m.id))
    .reduce((sum, m) => sum + m.durationWeeks, 0);

  const toggleModule = (modId: string) => {
    setSimCompletedModules((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  // Reskilling cohort summary across all target roles
  const reskillingTracks = useMemo(() => {
    const q = trackSearch.trim().toLowerCase();
    return targetRoles
      .map((tRole) => {
        const candidates = rankCandidatesForTargetRole(tRole.id, scopedEmployees);
        const readyCount = candidates.filter((c) => c.match.matchScorePct >= 50).length;
        const avgWeeks = Math.round(
          candidates.reduce(
            (s, c) => s + generateReskillingPathway(c.match.gapAnalysis).totalDurationWeeks,
            0
          ) / Math.max(1, candidates.length)
        );
        const samplePath = generateReskillingPathway(candidates[0].match.gapAnalysis);
        return {
          targetRole: tRole,
          candidatesCount: candidates.length,
          readyCount,
          avgWeeks,
          topModules: samplePath.modules,
        };
      })
      .filter(
        (t) =>
          !q ||
          t.targetRole.normalizedTitle.toLowerCase().includes(q) ||
          t.targetRole.jobFamily.toLowerCase().includes(q)
      );
  }, [targetRoles, scopedEmployees, trackSearch]);

  // DIRECTOR VIEW: Aggregate Reskilling & Cohort Planning
  if (activeRole === 'director') {
    const allTracks = targetRoles.map((tRole) => {
      const candidates = rankCandidatesForTargetRole(tRole.id, employees);
      const readyCount = candidates.filter((c) => c.match.matchScorePct >= 50).length;
      const potentialCount = candidates.filter(
        (c) => c.match.gapAnalysis.potentialWithValidationPct >= 50
      ).length;
      const avgWeeks = Math.round(
        candidates.reduce(
          (s, c) => s + generateReskillingPathway(c.match.gapAnalysis).totalDurationWeeks,
          0
        ) / Math.max(1, candidates.length)
      );
      return { tRole, readyCount, potentialCount, total: candidates.length, avgWeeks };
    });

    return (
      <div className="space-y-5">
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-[#0B172A]">
                Portofolio Program Reskilling & Development (Agregat Korporat)
              </h2>
              <p className="text-xs text-slate-500">
                Estimasi kebutuhan kohort pelatihan untuk peran tujuan digital & supervisi
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                <Lock className="w-3.5 h-3.5" />
                <span>Agregat Strategis (Non-Individual)</span>
              </span>
              <TransparencyBadge label="Hasil Analisis" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allTracks.map(({ tRole, readyCount, potentialCount, total, avgWeeks }) => (
              <div
                key={tRole.id}
                className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-sky-800 font-medium">{tRole.jobFamily}</span>
                    <h3 className="text-sm font-semibold text-[#0B172A]">{tRole.normalizedTitle}</h3>
                  </div>
                  <span className="font-mono-tabular font-semibold text-teal-700 shrink-0">
                    ~{avgWeeks} mgg
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-white border border-slate-200 rounded p-2">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Target Formasi</span>
                    <span className="font-semibold text-[#0B172A] tabular-nums">
                      ~{tRole.estimatedHeadcountIllustrative}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Siap Awal (≥50%)</span>
                    <span className="font-semibold text-teal-700 tabular-nums">
                      {readyCount}/{total}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Pasca Validasi</span>
                    <span className="font-semibold text-sky-800 tabular-nums">
                      {potentialCount}/{total}
                    </span>
                  </div>
                </div>

                <div className="w-full h-2 bg-slate-200 rounded-sm overflow-hidden flex">
                  <div
                    className="h-full bg-teal-600"
                    style={{ width: `${Math.round((readyCount / Math.max(1, total)) * 100)}%` }}
                  />
                  <div
                    className="h-full bg-sky-500"
                    style={{
                      width: `${Math.round(
                        ((potentialCount - readyCount) / Math.max(1, total)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <GovernanceNotice title="Prinsip Perencanaan Reskilling">
          Program pelatihan diprioritaskan bagi peran dengan paparan AI Exposure tinggi sebelum penempatan ke peran tujuan.
        </GovernanceNotice>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Interactive Individual Development & Reskilling Simulator */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-teal-700" />
            <div>
              <h2 className="text-sm font-semibold text-[#0B172A]">
                Perencanaan Reskilling & Development Individu
              </h2>
              <p className="text-xs text-slate-500">
                {employee.fullName} ({currentRole.normalizedTitle}) → {targetRole.normalizedTitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeRole !== 'employee' && (
              <select
                aria-label="Pilih Karyawan Reskilling"
                value={employee.employeeId}
                onChange={(e) => {
                  onSelectEmployee(e.target.value);
                  setSimCompletedModules([]);
                }}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                {scopedEmployees.map((emp) => (
                  <option key={emp.employeeId} value={emp.employeeId}>
                    {emp.employeeId} — {emp.fullName}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Pilih Peran Tujuan Reskilling"
              value={targetRole.id}
              onChange={(e) => {
                onSelectTargetRole(e.target.value);
                setSimCompletedModules([]);
              }}
              className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
            >
              {targetRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  Target: {r.normalizedTitle}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onOpenEmployeeProfile(employee.employeeId)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-teal-50 text-teal-900 border border-teal-300 hover:bg-teal-100 rounded-md whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Profil Karyawan</span>
            </button>

            <button
              type="button"
              onClick={onBackToRedeployment}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md whitespace-nowrap"
            >
              <span>Kandidat Redeployment</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Summary Readiness & Simulator Toggles */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-4 p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#0B172A]">Simulasi Kesiapan</span>
              <TransparencyBadge label="Hasil Analisis" />
            </div>

            <div className="flex items-baseline gap-3">
              <div>
                <span className="text-[11px] text-slate-500 block">Saat Ini</span>
                <span className="text-2xl font-semibold text-[#0B172A] tabular-nums">
                  {gapAnalysis.verifiedMatchPct}%
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
              <div>
                <span className="text-[11px] text-teal-700 font-medium block">Simulasi</span>
                <span className="text-2xl font-semibold text-teal-700 tabular-nums">
                  {simulatedMatchPct}%
                </span>
              </div>
              <div className="ml-auto text-right">
                <span className="text-[11px] text-slate-500 block">Sisa Durasi</span>
                <span className="text-base font-semibold text-sky-800 tabular-nums">
                  {remainingWeeks === 0 ? 'Siap Uji' : `${remainingWeeks} Minggu`}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={simIncludeValidation}
                  onChange={(e) => setSimIncludeValidation(e.target.checked)}
                  className="rounded border-slate-300 text-teal-700"
                />
                <span>
                  Validasi bukti tertunda ({gapAnalysis.unvalidatedCount} skill)
                </span>
              </label>
              <p className="text-[11px] text-slate-500">
                Centang modul pada tabel di kanan untuk mensimulasikan peningkatan kesiapan.
              </p>
            </div>
          </div>

          {/* Individual Development Modules Table */}
          <div className="lg:col-span-8 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-medium">Simulasi</th>
                  <th className="py-2 px-2 font-medium">Modul Reskilling & Skill</th>
                  <th className="py-2 px-2 font-medium">Metode Belajar</th>
                  <th className="py-2 px-2 font-medium">Progres Level</th>
                  <th className="py-2 px-2 font-medium">Durasi</th>
                  <th className="py-2 pl-2 font-medium text-right">Assessment Gate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pathway.modules.length > 0 ? (
                  pathway.modules.map((mod) => {
                    const checked = simCompletedModules.includes(mod.id);
                    return (
                      <tr key={mod.id} className={checked ? 'bg-teal-50/50' : 'hover:bg-slate-50'}>
                        <td className="py-2.5 pr-2">
                          <input
                            type="checkbox"
                            aria-label={`Simulasikan selesai ${mod.moduleTitle}`}
                            checked={checked}
                            onChange={() => toggleModule(mod.id)}
                            className="rounded border-slate-300 text-teal-700"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <p className="font-semibold text-[#0B172A]">{mod.moduleTitle}</p>
                          <p className="text-[11px] text-slate-500">
                            {mod.skillName.split(' (')[0]}
                          </p>
                        </td>
                        <td className="py-2.5 px-2 text-slate-700">{mod.deliveryFormat}</td>
                        <td className="py-2.5 px-2 font-mono-tabular text-slate-700 whitespace-nowrap">
                          {mod.currentLevelLabel} → {mod.targetLevelLabel}
                        </td>
                        <td className="py-2.5 px-2 font-mono-tabular font-semibold text-sky-900 whitespace-nowrap">
                          {mod.durationWeeks} mgg
                        </td>
                        <td className="py-2.5 pl-2 text-right text-slate-600">
                          {mod.assessmentGate}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-teal-800">
                      Seluruh skill target telah terpenuhi; kandidat siap tahap orientasi peran.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <StatusBadge status={gapAnalysis.readinessStatus} />
            <span className="text-slate-600">
              Estimasi total rencana: <strong className="font-mono-tabular">{pathway.totalDurationWeeks} minggu</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => onInspectEvidence(pathway.trace)}
            className="inline-flex items-center gap-1 text-sky-700 hover:underline font-medium"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Lihat Dasar Rekomendasi</span>
          </button>
        </div>
      </section>

      {/* Curriculum & Cohort Planning Grid */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-sky-800" />
            <div>
              <h3 className="text-sm font-semibold text-[#0B172A]">
                Perencanaan Kurikulum & Kohort Reskilling ({reskillingTracks.length} Jalur Target)
              </h3>
              <p className="text-xs text-slate-500">
                Kurikulum terstruktur lintas target Job Role untuk perencanaan L&D dan HR unit
              </p>
            </div>
          </div>

          <SearchInput
            value={trackSearch}
            onChange={setTrackSearch}
            placeholder="Cari target Job Role / Job Family..."
            className="w-60"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reskillingTracks.map((track) => (
            <div
              key={track.targetRole.id}
              className={`p-4 rounded-lg border flex flex-col justify-between gap-3 ${
                track.targetRole.id === targetRole.id
                  ? 'bg-sky-50/40 border-sky-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-medium text-sky-800">
                      {track.targetRole.jobFamily}
                    </span>
                    <h4 className="text-sm font-semibold text-[#0B172A]">
                      {track.targetRole.normalizedTitle}
                    </h4>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold text-teal-700 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>~{track.avgWeeks} mgg</span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs text-center bg-white border border-slate-200 rounded p-2">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Formasi Target</span>
                    <span className="font-semibold text-[#0B172A] tabular-nums">
                      ~{track.targetRole.estimatedHeadcountIllustrative}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Siap ≥50%</span>
                    <span className="font-semibold text-teal-700 tabular-nums">
                      {track.readyCount}/{track.candidatesCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Required Skills</span>
                    <span className="font-semibold text-sky-800 tabular-nums">
                      {track.targetRole.requiredSkills.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-sky-700" />
                    <span>Modul Inti:</span>
                  </p>
                  {track.topModules.slice(0, 3).map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2 text-slate-700">
                      <span className="truncate">• {m.moduleTitle}</span>
                      <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">
                        {m.durationWeeks} mgg
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectTargetRole(track.targetRole.id);
                  setSimCompletedModules([]);
                }}
                className="w-full py-1.5 text-xs font-medium text-sky-800 bg-white hover:bg-sky-50 border border-sky-200 rounded-md transition-colors"
              >
                Simulasikan Rencana untuk Peran Ini
              </button>
            </div>
          ))}
        </div>
      </section>

      <GovernanceNotice title="Integrasi Pengembangan">
        Rekomendasi modul disusun sebagai panduan reskilling terarah tanpa menggantikan pengelolaan operasional Moodle LMS.
      </GovernanceNotice>
    </div>
  );
};
