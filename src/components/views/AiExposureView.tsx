import React, { useMemo, useState } from 'react';
import { ArrowRight, Eye } from 'lucide-react';
import { WORK_ACTIVITIES } from '../../data/workforceData';
import { getRoleById, getSkillById } from '../../data/analyticsEngine';
import {
  EvidenceTrace,
  ExposureClass,
  RegionalUnit,
  UserRoleId,
  WorkActivity,
} from '../../types/workforce';
import {
  ConfidenceLabel,
  GovernanceNotice,
  SearchInput,
  StatusBadge,
  TablePagination,
  TransparencyBadge,
} from '../ui/Primitives';

interface AiExposureViewProps {
  activeRole: UserRoleId;
  hrUnitScope: RegionalUnit;
  onInspectEvidence: (trace: EvidenceTrace) => void;
  onProceedNext: () => void;
}

const REGIONAL_EXPOSURE = [
  { unit: 'Unit Distribusi Jawa-Bali', auto: 52, ai: 28, human: 20, pilotCount: '2.750 peran' },
  { unit: 'Unit Transmisi & Metering Sumatra', auto: 46, ai: 31, human: 23, pilotCount: '1.850 peran' },
  { unit: 'Unit Operasi Kalimantan-Sulawesi', auto: 43, ai: 32, human: 25, pilotCount: '1.400 peran' },
];

const EXPOSURE_LEVEL_LABEL: Record<ExposureClass, string> = {
  Automatable: 'Tinggi (Automatable)',
  'AI-Augmented': 'Sedang (AI-Augmented)',
  'Human-Essential': 'Rendah (Human-Essential)',
};

const PAGE_SIZE = 5;

export const AiExposureView: React.FC<AiExposureViewProps> = ({
  activeRole,
  hrUnitScope,
  onInspectEvidence,
  onProceedNext,
}) => {
  const isUnitScoped = activeRole === 'regional-hr' || activeRole === 'line-manager';

  const [regionFilter, setRegionFilter] = useState<string>(isUnitScoped ? hrUnitScope : 'ALL');
  const [unitKerjaFilter, setUnitKerjaFilter] = useState<string>('ALL');
  const [jobFamilyFilter, setJobFamilyFilter] = useState<string>('ALL');
  const [exposureFilter, setExposureFilter] = useState<'ALL' | ExposureClass>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedActivityId, setSelectedActivityId] = useState<string>('ACT-01');
  const [page, setPage] = useState<number>(1);

  const jobFamilies = Array.from(
    new Set(WORK_ACTIVITIES.map((a) => getRoleById(a.roleId).jobFamily))
  );
  const unitDomains = Array.from(
    new Set(WORK_ACTIVITIES.map((a) => getRoleById(a.roleId).jobDomain))
  );

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORK_ACTIVITIES.filter((act) => {
      const role = getRoleById(act.roleId);
      if (jobFamilyFilter !== 'ALL' && role.jobFamily !== jobFamilyFilter) return false;
      if (unitKerjaFilter !== 'ALL' && role.jobDomain !== unitKerjaFilter) return false;
      if (exposureFilter !== 'ALL' && act.exposureClass !== exposureFilter) return false;
      if (!q) return true;
      return (
        act.activityName.toLowerCase().includes(q) ||
        act.sopCode.toLowerCase().includes(q) ||
        role.normalizedTitle.toLowerCase().includes(q)
      );
    });
  }, [jobFamilyFilter, unitKerjaFilter, exposureFilter, searchQuery]);

  const activeRoleIds = Array.from(new Set(filteredActivities.map((a) => a.roleId)));
  const selectedActivity: WorkActivity =
    WORK_ACTIVITIES.find((a) => a.id === selectedActivityId) ?? filteredActivities[0] ?? WORK_ACTIVITIES[0];

  const totalVolume = Math.max(
    1,
    filteredActivities.reduce((s, a) => s + a.workVolumeSharePct, 0)
  );
  const autoPct = Math.round(
    (filteredActivities
      .filter((a) => a.exposureClass === 'Automatable')
      .reduce((s, a) => s + a.workVolumeSharePct, 0) /
      totalVolume) *
      100
  );
  const aiPct = Math.round(
    (filteredActivities
      .filter((a) => a.exposureClass === 'AI-Augmented')
      .reduce((s, a) => s + a.workVolumeSharePct, 0) /
      totalVolume) *
      100
  );
  const humanPct = Math.max(0, 100 - autoPct - aiPct);

  const totalPages = Math.max(1, Math.ceil(filteredActivities.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedActivities = filteredActivities.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const inspectActivity = (act: WorkActivity) => {
    const role = getRoleById(act.roleId);
    onInspectEvidence({
      id: `trace-exp-${act.id}`,
      title: `Analisis Dampak AI: ${act.sopCode}`,
      metricOrOutput: `${EXPOSURE_LEVEL_LABEL[act.exposureClass]} · Horizon ${act.automationHorizon}`,
      transparencyLabel: act.transparencyLabel,
      supportingData: [
        `Peran: ${role.normalizedTitle} (${role.jobFamily})`,
        `Alasan: ${act.rationale}`,
        `Sesudah Otomatisasi: ${act.futureWorkRequirements}`,
      ],
      dataSource: `${act.sopCode} (${act.sopTitle}) + ${act.analysisBasis}`,
      calculationMethod: 'Evaluasi tingkat paparan tugas SOP (keterulangan, telemetri, kebutuhan fisik/sosial).',
      validationStatus: act.transparencyLabel === 'Data Terverifikasi' ? 'Terverifikasi' : 'Perlu Validasi',
      confidence: act.confidence,
      limitations: [act.limitations, 'Menilai aktivitas kerja, bukan kinerja atau pemutusan hubungan kerja individu.'],
    });
  };

  const visibleRegions =
    regionFilter === 'ALL'
      ? REGIONAL_EXPOSURE
      : REGIONAL_EXPOSURE.filter((r) => r.unit === regionFilter);

  const timelineGroups = [
    {
      horizon: '0–12 Bulan',
      tone: 'border-rose-200 bg-rose-50/50 text-rose-900',
      items: filteredActivities.filter((a) => a.automationHorizon === '0–12 Bulan'),
    },
    {
      horizon: '6–18 Bulan',
      tone: 'border-amber-200 bg-amber-50/50 text-amber-950',
      items: filteredActivities.filter((a) => a.automationHorizon === '6–18 Bulan'),
    },
    {
      horizon: 'Non-Automatable',
      tone: 'border-teal-200 bg-teal-50/50 text-teal-950',
      items: filteredActivities.filter((a) => a.automationHorizon === 'Non-Automatable'),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Filter Toolbar: Regional, Unit Kerja, Job Family, Exposure Level */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter Regional"
              value={regionFilter}
              disabled={isUnitScoped}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md disabled:bg-slate-100"
            >
              <option value="ALL">Semua Regional (Pilot)</option>
              {REGIONAL_EXPOSURE.map((r) => (
                <option key={r.unit} value={r.unit}>
                  {r.unit}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter Unit Kerja"
              value={unitKerjaFilter}
              onChange={(e) => {
                setUnitKerjaFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            >
              <option value="ALL">Semua Unit Kerja / Domain</option>
              {unitDomains.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter Job Family"
              value={jobFamilyFilter}
              onChange={(e) => {
                setJobFamilyFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            >
              <option value="ALL">Semua Job Family</option>
              {jobFamilies.map((jf) => (
                <option key={jf} value={jf}>
                  {jf}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onProceedNext}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0B172A] hover:bg-slate-800 rounded-md whitespace-nowrap"
          >
            <span>Lanjut ke Skill Gap</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="inline-flex flex-wrap p-0.5 bg-slate-100 rounded-md">
            {(
              [
                { id: 'ALL', label: 'Semua Tingkat' },
                { id: 'Automatable', label: 'Tinggi · Automatable' },
                { id: 'AI-Augmented', label: 'Sedang · AI-Augmented' },
                { id: 'Human-Essential', label: 'Rendah · Human-Essential' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setExposureFilter(f.id);
                  setPage(1);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  exposureFilter === f.id
                    ? 'bg-white text-[#0B172A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs tabular-nums">
            <span className="text-rose-800 font-semibold">Automatable: {autoPct}%</span>
            <span className="text-amber-800 font-semibold">AI-Augmented: {aiPct}%</span>
            <span className="text-teal-800 font-semibold">Human-Essential: {humanPct}%</span>
          </div>
        </div>
      </section>

      {/* Regional Distribution Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visibleRegions.map((reg) => (
          <div key={reg.unit} className="bg-white border border-slate-200 rounded-lg p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#0B172A] truncate">{reg.unit}</span>
              <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">{reg.pilotCount}</span>
            </div>
            <div className="w-full h-3.5 rounded-sm overflow-hidden flex border border-slate-200 text-[10px] font-mono-tabular font-semibold">
              <div className="bg-rose-600 text-white flex items-center justify-center" style={{ width: `${reg.auto}%` }}>
                {reg.auto}%
              </div>
              <div className="bg-amber-500 text-slate-950 flex items-center justify-center" style={{ width: `${reg.ai}%` }}>
                {reg.ai}%
              </div>
              <div className="bg-teal-700 text-white flex items-center justify-center" style={{ width: `${reg.human}%` }}>
                {reg.human}%
              </div>
            </div>
            <div className="flex justify-between text-[11px] text-slate-600 tabular-nums">
              <span>Tinggi {reg.auto}%</span>
              <span>Sedang {reg.ai}%</span>
              <span>Rendah {reg.human}%</span>
            </div>
          </div>
        ))}
      </section>

      {/* Interactive Heatmap + Before/After Comparator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-[#0B172A]">
                AI Exposure Heatmap (Job Role × Tingkat Paparan)
              </h2>
              <p className="text-xs text-slate-500">Klik ubin aktivitas untuk membandingkan kondisi sebelum & sesudah</p>
            </div>
            <TransparencyBadge label="Hasil Analisis" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-medium">Job Role</th>
                  <th className="py-2 px-1.5 font-medium text-center text-rose-800">Tinggi (Automatable)</th>
                  <th className="py-2 px-1.5 font-medium text-center text-amber-800">Sedang (AI-Augmented)</th>
                  <th className="py-2 pl-1.5 font-medium text-center text-teal-800">Rendah (Human)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeRoleIds.length > 0 ? (
                  activeRoleIds.map((rId) => {
                    const role = getRoleById(rId);
                    const roleActs = filteredActivities.filter((a) => a.roleId === rId);

                    const renderTiles = (cls: ExposureClass, styles: string, activeRing: string) => {
                      const list = roleActs.filter((a) => a.exposureClass === cls);
                      if (list.length === 0) {
                        return (
                          <div className="h-11 bg-slate-50 border border-dashed border-slate-200 rounded flex items-center justify-center text-slate-300">
                            —
                          </div>
                        );
                      }
                      return (
                        <div className="space-y-1.5">
                          {list.map((act) => (
                            <button
                              key={act.id}
                              type="button"
                              onClick={() => setSelectedActivityId(act.id)}
                              className={`w-full p-2 rounded border text-left transition-all ${styles} ${
                                act.id === selectedActivity.id ? activeRing : 'opacity-90 hover:opacity-100'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-mono-tabular font-semibold">
                                <span>{act.sopCode}</span>
                                <span>{act.workVolumeSharePct}%</span>
                              </div>
                              <p className="mt-0.5 text-[11px] font-medium leading-tight line-clamp-2">
                                {act.activityName}
                              </p>
                            </button>
                          ))}
                        </div>
                      );
                    };

                    return (
                      <tr key={rId} className="align-top">
                        <td className="py-2.5 pr-2 w-40">
                          <span className="font-semibold text-slate-900 block leading-snug">
                            {role.normalizedTitle}
                          </span>
                          <span className="text-[11px] text-slate-500">{role.jobFamily}</span>
                        </td>
                        <td className="py-2 px-1.5 w-44">
                          {renderTiles('Automatable', 'bg-rose-50 border-rose-200 text-rose-950 hover:bg-rose-100', 'ring-2 ring-rose-700 bg-rose-100')}
                        </td>
                        <td className="py-2 px-1.5 w-44">
                          {renderTiles('AI-Augmented', 'bg-amber-50 border-amber-200 text-amber-950 hover:bg-amber-100', 'ring-2 ring-amber-600 bg-amber-100')}
                        </td>
                        <td className="py-2 pl-1.5 w-44">
                          {renderTiles('Human-Essential', 'bg-teal-50 border-teal-200 text-teal-950 hover:bg-teal-100', 'ring-2 ring-teal-700 bg-teal-100')}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-500">
                      Tidak ada aktivitas pada filter terpilih.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Before vs After Automation Comparator */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono-tabular font-semibold text-sky-800">{selectedActivity.sopCode}</span>
                <span>·</span>
                <span>{selectedActivity.automationHorizon}</span>
              </div>
              <h3 className="mt-1 text-sm font-semibold text-[#0B172A] leading-snug">
                {selectedActivity.activityName}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => inspectActivity(selectedActivity)}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline shrink-0"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Bukti</span>
            </button>
          </div>

          <div className="flex items-center justify-between">
            <StatusBadge status={selectedActivity.exposureClass} />
            <ConfidenceLabel level={selectedActivity.confidence} />
          </div>

          {/* Before vs After Visual Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-500 block">
                Sebelum Otomatisasi (Saat Ini)
              </span>
              <ul className="text-slate-700 space-y-1 leading-snug">
                {selectedActivity.tasks.map((t, i) => (
                  <li key={i}>• {t}</li>
                ))}
              </ul>
            </div>

            <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-md space-y-1.5">
              <span className="text-[11px] font-semibold text-sky-900 block">
                Sesudah Transformasi ({selectedActivity.automationHorizon})
              </span>
              <p className="text-slate-800 leading-snug font-medium">
                {selectedActivity.futureWorkRequirements}
              </p>
              <p className="text-[11px] text-slate-600">{selectedActivity.rationale}</p>
            </div>
          </div>

          <div className="text-xs space-y-1.5">
            <p className="font-semibold text-slate-900">Capability Baru Dibutuhkan</p>
            <div className="flex flex-wrap gap-1.5">
              {selectedActivity.newCapabilitiesNeeded.map((cap) => (
                <span key={cap} className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[11px] font-medium text-slate-800">
                  {cap}
                </span>
              ))}
              {selectedActivity.extractedSkillIds.map((sid) => (
                <span key={sid} className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[11px] text-slate-600">
                  {getSkillById(sid).name.split(' (')[0]}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Impact Timeline (0-12m, 6-18m, Non-Automatable) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#0B172A]">Timeline Potensi Dampak (Horizon 18 Bulan)</h3>
          <TransparencyBadge label="Data Simulasi" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {timelineGroups.map((grp) => (
            <div key={grp.horizon} className={`p-3.5 rounded-md border space-y-2 ${grp.tone}`}>
              <div className="flex items-center justify-between font-semibold">
                <span>{grp.horizon}</span>
                <span className="font-mono-tabular">{grp.items.length} aktivitas</span>
              </div>
              <div className="space-y-1.5">
                {grp.items.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setSelectedActivityId(act.id)}
                    className="w-full text-left p-2 bg-white/90 hover:bg-white rounded border border-slate-200/80 text-slate-800 flex items-center justify-between gap-2"
                  >
                    <span className="truncate font-medium">{act.activityName}</span>
                    <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">{act.workVolumeSharePct}%</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Compact Paginated Affected Activities Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#0B172A]">Daftar Aktivitas Terdampak</h3>
          <SearchInput
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setPage(1);
            }}
            placeholder="Cari kode SOP, aktivitas, atau peran..."
            className="w-full sm:w-64"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-2 font-medium">SOP</th>
                <th className="py-2 px-2 font-medium">Aktivitas Kerja</th>
                <th className="py-2 px-2 font-medium">Job Role</th>
                <th className="py-2 px-2 font-medium">Paparan</th>
                <th className="py-2 px-2 font-medium">Timeline</th>
                <th className="py-2 pl-2 font-medium text-right">Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedActivities.map((act) => (
                <tr
                  key={act.id}
                  onClick={() => setSelectedActivityId(act.id)}
                  className={`cursor-pointer ${act.id === selectedActivity.id ? 'bg-sky-50' : 'hover:bg-slate-50'}`}
                >
                  <td className="py-2.5 pr-2 font-mono-tabular font-semibold text-sky-800 whitespace-nowrap">
                    {act.sopCode}
                  </td>
                  <td className="py-2.5 px-2 font-medium text-slate-900">{act.activityName}</td>
                  <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                    {getRoleById(act.roleId).normalizedTitle}
                  </td>
                  <td className="py-2.5 px-2">
                    <StatusBadge status={act.exposureClass} />
                  </td>
                  <td className="py-2.5 px-2 font-mono-tabular text-slate-600 whitespace-nowrap">
                    {act.automationHorizon}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono-tabular font-semibold text-slate-800">
                    {act.workVolumeSharePct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredActivities.length}
          onPageChange={setPage}
        />
      </section>

      <GovernanceNotice title="Prinsip AI Exposure">
        Paparan otomatisasi dihitung pada level tugas SOP (4.200 roles&apos; worth of work = pergeseran beban kerja, bukan keputusan PHK karyawan).
      </GovernanceNotice>
    </div>
  );
};
