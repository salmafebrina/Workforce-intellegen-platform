import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Lock, Sliders, UserCheck } from 'lucide-react';
import { JOB_ROLES } from '../../data/workforceData';
import { USER_ROLES } from '../../data/rbacConfig';
import {
  analyzeSkillGap,
  generateReskillingPathway,
  getEmployeeById,
  getRoleById,
  rankCandidatesForTargetRole,
  rankTalentMatchesForEmployee,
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
  SearchInput,
  StatusBadge,
  TablePagination,
  TransparencyBadge,
} from '../ui/Primitives';

interface RedeploymentViewProps {
  activeRole: UserRoleId;
  hrUnitScope: RegionalUnit;
  employees: SyntheticEmployee[];
  selectedEmployeeId: string;
  selectedTargetRoleId: string;
  onSelectEmployee: (id: string) => void;
  onSelectTargetRole: (id: string) => void;
  onInspectEvidence: (trace: EvidenceTrace) => void;
  onResetAhaScenario: () => void;
  onOpenEmployeeProfile: (empId: string) => void;
  onOpenReskillingPlanning: () => void;
}

const PAGE_SIZE = 5;

export const RedeploymentView: React.FC<RedeploymentViewProps> = ({
  activeRole,
  hrUnitScope,
  employees,
  selectedEmployeeId,
  selectedTargetRoleId,
  onSelectEmployee,
  onSelectTargetRole,
  onInspectEvidence,
  onOpenEmployeeProfile,
  onOpenReskillingPlanning,
}) => {
  const roleConfig = USER_ROLES[activeRole];
  const isUnitScoped = activeRole === 'regional-hr' || activeRole === 'line-manager';

  const [activeTab, setActiveTab] = useState<'candidates' | 'programs'>(
    activeRole === 'ld' ? 'programs' : 'candidates'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [minMatchFilter, setMinMatchFilter] = useState<number>(0);
  const [page, setPage] = useState(1);

  // Interactive What-If Skill Matching Simulation toggles
  const [simValidatePending, setSimValidatePending] = useState<boolean>(false);
  const [simCompleteReskilling, setSimCompleteReskilling] = useState<boolean>(false);

  const targetRoles = JOB_ROLES.filter((r) => r.category === 'target');
  const currentPilotRoles = JOB_ROLES.filter((r) => r.category === 'current');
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
  const employeeMatches = rankTalentMatchesForEmployee(employee);
  const activeMatch =
    employeeMatches.find((m) => m.targetRole.id === selectedTargetRoleId) ?? employeeMatches[0];
  const pathway = generateReskillingPathway(activeMatch.gapAnalysis);

  // Simulated What-If Match Calculation
  const simulatedMatchPct = useMemo(() => {
    let score = activeMatch.matchScorePct;
    if (simValidatePending) {
      score = activeMatch.gapAnalysis.potentialWithValidationPct;
    }
    if (simCompleteReskilling) {
      score = 100;
    }
    return score;
  }, [activeMatch, simValidatePending, simCompleteReskilling]);

  const simulatedWeeksRemaining = useMemo(() => {
    if (simCompleteReskilling) return 0;
    if (simValidatePending) {
      return Math.max(0, pathway.totalDurationWeeks - activeMatch.unvalidatedSkills.length * 2);
    }
    return pathway.totalDurationWeeks;
  }, [pathway, activeMatch, simValidatePending, simCompleteReskilling]);

  // Candidate List for Table
  const rankedCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankCandidatesForTargetRole(targetRole.id, scopedEmployees).filter(({ employee: emp, match }) => {
      if (!isUnitScoped && regionFilter !== 'ALL' && emp.regionalUnit !== regionFilter) {
        return false;
      }
      if (match.matchScorePct < minMatchFilter) return false;
      if (!q) return true;
      const srcTitle = getRoleById(emp.currentRoleId).normalizedTitle.toLowerCase();
      return (
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeId.toLowerCase().includes(q) ||
        srcTitle.includes(q)
      );
    });
  }, [targetRole.id, scopedEmployees, isUnitScoped, regionFilter, minMatchFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(rankedCandidates.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedCandidates = rankedCandidates.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Reskilling Programs Summary (L&D View & Tab 2)
  const reskillingTracks = useMemo(() => {
    return targetRoles.map((tRole) => {
      const candidates = rankCandidatesForTargetRole(tRole.id, scopedEmployees);
      const readyCount = candidates.filter((c) => c.match.matchScorePct >= 50).length;
      const avgWeeks = Math.round(
        candidates.reduce((s, c) => s + generateReskillingPathway(c.match.gapAnalysis).totalDurationWeeks, 0) /
          Math.max(1, candidates.length)
      );
      const samplePath = generateReskillingPathway(candidates[0].match.gapAnalysis);
      return {
        targetRole: tRole,
        candidatesCount: candidates.length,
        readyCount,
        avgWeeks,
        topModules: samplePath.modules.slice(0, 3),
      };
    });
  }, [targetRoles, scopedEmployees]);

  // DIRECTOR VIEW: Aggregate Mobility Overview (no individual private employee tables)
  if (activeRole === 'director') {
    const allCandidates = rankCandidatesForTargetRole(targetRole.id, employees);
    const highReadinessCount = allCandidates.filter((c) => c.match.matchScorePct >= 50).length;
    const avgVerifiedMatch = Math.round(
      allCandidates.reduce((sum, c) => sum + c.match.matchScorePct, 0) / Math.max(1, allCandidates.length)
    );
    const avgPotentialMatch = Math.round(
      allCandidates.reduce((sum, c) => sum + c.match.gapAnalysis.potentialWithValidationPct, 0) /
        Math.max(1, allCandidates.length)
    );

    const sourceBreakdown = currentPilotRoles.map((srcRole) => {
      const grp = allCandidates.filter((c) => c.employee.currentRoleId === srcRole.id);
      const avg =
        grp.length > 0
          ? Math.round(grp.reduce((s, c) => s + c.match.matchScorePct, 0) / grp.length)
          : 0;
      return { srcRole, count: grp.length, avg };
    });

    return (
      <div className="space-y-5">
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
                <span>Agregat Strategis (Non-Individual)</span>
              </span>
              <TransparencyBadge label="Hasil Analisis" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
              <span className="text-slate-500 block">Rata-rata Skill Match</span>
              <span className="text-2xl font-semibold text-teal-700 tabular-nums mt-1 block">
                {avgVerifiedMatch}%
              </span>
              <span className="text-[11px] text-slate-600">Potensi {avgPotentialMatch}% pasca validasi</span>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
              <span className="text-slate-500 block">Kandidat Kesiapan Awal (≥50%)</span>
              <span className="text-2xl font-semibold text-[#0B172A] tabular-nums mt-1 block">
                {highReadinessCount} / {employees.length}
              </span>
              <span className="text-[11px] text-slate-600">Sampel pilot lintas regional</span>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
              <span className="text-slate-500 block">Kebutuhan Formasi Baru</span>
              <span className="text-2xl font-semibold text-sky-800 tabular-nums mt-1 block">
                ~{targetRole.estimatedHeadcountIllustrative} Peran
              </span>
              <span className="text-[11px] text-slate-600">{targetRole.jobFamily}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#0B172A]">
              Arus Kecocokan per Posisi Asal → {targetRole.normalizedTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sourceBreakdown.map(({ srcRole, count, avg }) => (
                <div key={srcRole.id} className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0B172A]">{srcRole.normalizedTitle}</span>
                    <span className="font-mono-tabular text-teal-700 font-semibold">
                      {avg}% ({count} sampel)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-sm overflow-hidden">
                    <div className="h-full bg-teal-600" style={{ width: `${avg}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <GovernanceNotice title="Decision Support">
          Rekomendasi merupakan alat bantu perencanaan; keputusan final tetap membutuhkan validasi manajer dan formasi tersedia.
        </GovernanceNotice>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-md self-start">
          <button
            type="button"
            onClick={() => setActiveTab('candidates')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activeTab === 'candidates'
                ? 'bg-white text-[#0B172A] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Simulasi & Kandidat Redeployment
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('programs')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activeTab === 'programs'
                ? 'bg-white text-[#0B172A] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Program Reskilling ({reskillingTracks.length} Jalur)
          </button>
        </div>

        <TransparencyBadge label="Hasil Analisis" />
      </div>

      {activeTab === 'candidates' ? (
        <div className="space-y-5">
          {/* Interactive Skill Matching & Reskilling Simulator */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-teal-700" />
                <h2 className="text-sm font-semibold text-[#0B172A]">
                  Simulasi Skill Matching & Reskilling
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {activeRole !== 'employee' && (
                  <select
                    aria-label="Pilih Kandidat Simulasi"
                    value={employee.employeeId}
                    onChange={(e) => onSelectEmployee(e.target.value)}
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
                  aria-label="Pilih Posisi Tujuan"
                  value={activeMatch.targetRole.id}
                  onChange={(e) => onSelectTargetRole(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
                >
                  {targetRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      Tujuan: {r.normalizedTitle}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => onOpenEmployeeProfile(employee.employeeId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-teal-50 text-teal-900 border border-teal-300 hover:bg-teal-100 rounded-md whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Profil Kandidat</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenReskillingPlanning}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0B172A] hover:bg-slate-800 rounded-md whitespace-nowrap"
                >
                  <span>Rencanakan Reskilling</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Live Simulator Controls + Outcome Strip */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-5 p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Posisi Asal → Tujuan</span>
                    <span className="font-semibold text-[#0B172A]">
                      {currentRole.normalizedTitle} → {activeMatch.targetRole.normalizedTitle}
                    </span>
                  </div>
                  <ConfidenceLabel level={activeMatch.confidence} />
                </div>

                <div className="flex items-baseline gap-3">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Skill Match Saat Ini</span>
                    <span className="text-2xl font-semibold text-[#0B172A] tabular-nums">
                      {activeMatch.matchScorePct}%
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <div>
                    <span className="text-[11px] text-teal-700 font-medium block">Hasil Simulasi</span>
                    <span className="text-2xl font-semibold text-teal-700 tabular-nums">
                      {simulatedMatchPct}%
                    </span>
                  </div>
                  <div className="ml-auto text-right">
                    <span className="text-[11px] text-slate-500 block">Estimasi Kesiapan</span>
                    <span className="text-base font-semibold text-sky-800 tabular-nums">
                      {simulatedWeeksRemaining === 0 ? 'Siap Review' : `${simulatedWeeksRemaining} Minggu`}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={simValidatePending}
                      onChange={(e) => setSimValidatePending(e.target.checked)}
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    <span>Simulasikan pengesahan bukti Perlu Validasi ({activeMatch.unvalidatedSkills.length} skill)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={simCompleteReskilling}
                      onChange={(e) => setSimCompleteReskilling(e.target.checked)}
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    <span>Simulasikan penyelesaian modul reskilling ({pathway.modules.length} modul)</span>
                  </label>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 bg-teal-50/50 border border-teal-200 rounded-md space-y-1.5">
                  <p className="font-semibold text-teal-950">
                    Skill Sesuai ({activeMatch.transferableSkills.length})
                  </p>
                  {activeMatch.transferableSkills.length > 0 ? (
                    activeMatch.transferableSkills.map((sk) => (
                      <p key={sk.id} className="text-teal-900 flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
                        <span>{sk.name.split(' (')[0]}</span>
                      </p>
                    ))
                  ) : (
                    <p className="text-slate-600">Belum ada skill target terverifikasi.</p>
                  )}
                </div>

                <div className="p-3.5 bg-amber-50/50 border border-amber-200 rounded-md space-y-1.5">
                  <p className="font-semibold text-amber-950">
                    Perlu Dikembangkan ({activeMatch.additionalRequiredSkills.length + activeMatch.unvalidatedSkills.length})
                  </p>
                  {[...activeMatch.unvalidatedSkills, ...activeMatch.additionalRequiredSkills].map((sk) => (
                    <p key={sk.id} className="text-amber-950">
                      • {sk.name.split(' (')[0]}
                    </p>
                  ))}
                </div>

                <div className="p-3.5 bg-sky-50/50 border border-sky-200 rounded-md space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sky-950">Rekomendasi Pelatihan</p>
                    <button
                      type="button"
                      onClick={() => onInspectEvidence(activeMatch.trace)}
                      className="text-[11px] text-sky-700 hover:underline inline-flex items-center gap-0.5"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Alasan</span>
                    </button>
                  </div>
                  {pathway.modules.length > 0 ? (
                    pathway.modules.slice(0, 3).map((m) => (
                      <p key={m.id} className="text-sky-950 leading-snug">
                        • {m.moduleTitle} ({m.durationWeeks} mgg)
                      </p>
                    ))
                  ) : (
                    <p className="text-teal-900">Siap orientasi peran.</p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Candidate List Table (hidden for Employee single-user view, shown for HR/Regional HR/L&D/Line Manager) */}
          {activeRole !== 'employee' && (
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-[#0B172A]">
                  Daftar Kandidat Redeployment → {targetRole.normalizedTitle}
                </h3>

                <div className="flex flex-wrap items-center gap-2">
                  <SearchInput
                    value={searchQuery}
                    onChange={(val) => {
                      setSearchQuery(val);
                      setPage(1);
                    }}
                    placeholder="Cari nama, ID, atau posisi asal..."
                    className="w-56"
                  />

                  {!isUnitScoped && (
                    <select
                      aria-label="Filter Regional Kandidat"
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

                  <select
                    aria-label="Filter Minimum Skill Match"
                    value={minMatchFilter}
                    onChange={(e) => {
                      setMinMatchFilter(Number(e.target.value));
                      setPage(1);
                    }}
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value={0}>Semua Match %</option>
                    <option value={40}>Match ≥ 40%</option>
                    <option value={50}>Match ≥ 50%</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-2 font-medium">Karyawan</th>
                      <th className="py-2 px-2 font-medium">Posisi Asal</th>
                      <th className="py-2 px-2 font-medium">Skill Match</th>
                      <th className="py-2 px-2 font-medium">Skill Sesuai / Gap</th>
                      <th className="py-2 px-2 font-medium">Kesiapan</th>
                      <th className="py-2 px-2 font-medium">Status</th>
                      <th className="py-2 pl-2 font-medium text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedCandidates.map(({ employee: emp, match }) => {
                      const weeks = generateReskillingPathway(match.gapAnalysis).totalDurationWeeks;
                      const isSelected = emp.employeeId === employee.employeeId;
                      return (
                        <tr key={emp.employeeId} className={isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'}>
                          <td className="py-2.5 pr-2 whitespace-nowrap">
                            <span className="font-mono-tabular font-semibold text-[#0B172A] block">
                              {emp.employeeId}
                            </span>
                            <span className="text-[11px] text-slate-600">{emp.fullName}</span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-700">
                            {getRoleById(emp.currentRoleId).normalizedTitle}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 bg-slate-200 rounded-sm overflow-hidden">
                                <div className="h-full bg-teal-600" style={{ width: `${match.matchScorePct}%` }} />
                              </div>
                              <span className="font-mono-tabular font-semibold text-[#0B172A]">
                                {match.matchScorePct}%
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 font-mono-tabular text-slate-700 whitespace-nowrap">
                            {match.transferableSkills.length} sesuai ·{' '}
                            {match.additionalRequiredSkills.length + match.unvalidatedSkills.length} perlu
                          </td>
                          <td className="py-2.5 px-2 font-mono-tabular text-slate-700 whitespace-nowrap">
                            {weeks} mgg
                          </td>
                          <td className="py-2.5 px-2">
                            <StatusBadge status={match.gapAnalysis.readinessStatus} />
                          </td>
                          <td className="py-2.5 pl-2 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => onSelectEmployee(emp.employeeId)}
                              className="text-sky-700 hover:underline font-medium"
                            >
                              Simulasi
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenEmployeeProfile(emp.employeeId)}
                              className="text-teal-700 hover:underline font-medium"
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
                totalItems={rankedCandidates.length}
                onPageChange={setPage}
              />
            </section>
          )}
        </div>
      ) : (
        /* TAB 2: Program Reskilling (L&D Curriculum View) */
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reskillingTracks.map((track) => (
            <div key={track.targetRole.id} className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
                  <div>
                    <span className="text-[11px] font-medium text-sky-800">{track.targetRole.jobFamily}</span>
                    <h3 className="text-sm font-semibold text-[#0B172A]">
                      Track: {track.targetRole.normalizedTitle}
                    </h3>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-teal-700 shrink-0">
                    ~{track.avgWeeks} mgg rata-rata
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs text-center bg-slate-50 border border-slate-200 rounded-md p-2.5">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Kebutuhan</span>
                    <span className="font-semibold text-[#0B172A] tabular-nums">
                      ~{track.targetRole.estimatedHeadcountIllustrative}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Siap ≥50%</span>
                    <span className="font-semibold text-teal-700 tabular-nums">
                      {track.readyCount}/{track.candidatesCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Required Skills</span>
                    <span className="font-semibold text-sky-800 tabular-nums">
                      {track.targetRole.requiredSkills.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-semibold text-slate-800">Modul Reskilling Inti:</p>
                  {track.topModules.map((mod) => (
                    <div key={mod.id} className="flex items-center justify-between gap-2 text-slate-700">
                      <span className="truncate">• {mod.moduleTitle}</span>
                      <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">
                        {mod.durationWeeks} mgg
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectTargetRole(track.targetRole.id);
                  setActiveTab('candidates');
                }}
                className="w-full py-2 text-xs font-medium text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md transition-colors"
              >
                Lihat Kandidat & Simulasi untuk Track Ini →
              </button>
            </div>
          ))}
        </section>
      )}

      <GovernanceNotice title="Rekomendasi Decision-Support">
        Skor kecocokan dan jalur reskilling mendukung pengambilan keputusan manusia; perpindahan jabatan tetap memerlukan uji praktik, ketersediaan formasi, dan persetujuan manajer.
      </GovernanceNotice>
    </div>
  );
};
