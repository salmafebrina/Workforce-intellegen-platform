import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, CheckCircle2, Edit3, Eye } from 'lucide-react';
import { JOB_ROLES, WORK_ACTIVITIES } from '../../data/workforceData';
import { USER_ROLES } from '../../data/rbacConfig';
import { getRoleById, getSkillById } from '../../data/analyticsEngine';
import { EvidenceTrace, UserRoleId } from '../../types/workforce';
import {
  GovernanceNotice,
  ProficiencyMeter,
  SearchInput,
  StatusBadge,
  TablePagination,
  TransparencyBadge,
} from '../ui/Primitives';

interface StructureCapabilityViewProps {
  activeRole: UserRoleId;
  onInspectEvidence: (trace: EvidenceTrace) => void;
}

const PAGE_SIZE = 4;

export const StructureCapabilityView: React.FC<StructureCapabilityViewProps> = ({
  activeRole,
  onInspectEvidence,
}) => {
  const canManageTaxonomy = USER_ROLES[activeRole].canManageTaxonomy;

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [familyFilter, setFamilyFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'current' | 'target'>('ALL');
  const [page, setPage] = useState(1);

  // Selected Role & Skill
  const [selectedRoleId, setSelectedRoleId] = useState<string>('ROLE-CUR-MRO');
  const [selectedSkillId, setSelectedSkillId] = useState<string>('SK-01');
  const [detailTab, setDetailTab] = useState<'skills' | 'activities' | 'rubric'>('skills');

  // Local taxonomy notes (HR Manager / L&D)
  const [taxonomyNotes, setTaxonomyNotes] = useState<Record<string, string>>({});
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState('');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // SOP-to-Skill Mapping interactive state
  const [selectedActivityId, setSelectedActivityId] = useState<string>('ACT-01');
  const [selectedSopStage, setSelectedSopStage] = useState<number>(3);

  const jobFamilies = Array.from(new Set(JOB_ROLES.map((r) => r.jobFamily)));

  const filteredRoles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return JOB_ROLES.filter((role) => {
      if (familyFilter !== 'ALL' && role.jobFamily !== familyFilter) return false;
      if (categoryFilter !== 'ALL' && role.category !== categoryFilter) return false;
      if (!q) return true;
      const matchTitle = role.normalizedTitle.toLowerCase().includes(q);
      const matchRaw = role.rawTitlesSample.some((t) => t.toLowerCase().includes(q));
      const matchFamily = role.jobFamily.toLowerCase().includes(q);
      const matchSkill = role.requiredSkills.some((rs) =>
        getSkillById(rs.skillId).name.toLowerCase().includes(q)
      );
      return matchTitle || matchRaw || matchFamily || matchSkill;
    });
  }, [searchQuery, familyFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRoles = filteredRoles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedRole = getRoleById(selectedRoleId);
  const roleActivities = WORK_ACTIVITIES.filter((a) => a.roleId === selectedRole.id);
  const activeSkillId = selectedRole.requiredSkills.some((r) => r.skillId === selectedSkillId)
    ? selectedSkillId
    : selectedRole.requiredSkills[0]?.skillId ?? 'SK-01';
  const activeSkill = getSkillById(activeSkillId);

  const selectedActivity =
    WORK_ACTIVITIES.find((a) => a.id === selectedActivityId) ?? WORK_ACTIVITIES[0];
  const sopActivityRole = getRoleById(selectedActivity.roleId);

  const sopStages = [
    {
      index: 0,
      title: 'Dokumen SOP',
      short: selectedActivity.sopCode,
      detail: `${selectedActivity.sopCode} — ${selectedActivity.sopTitle}`,
    },
    {
      index: 1,
      title: 'Aktivitas Kerja',
      short: '1 Aktivitas Utama',
      detail: selectedActivity.activityName,
    },
    {
      index: 2,
      title: 'Tugas Terurai',
      short: `${selectedActivity.tasks.length} Tugas`,
      detail: selectedActivity.tasks.join(' · '),
    },
    {
      index: 3,
      title: 'Ekstraksi Skill',
      short: `${selectedActivity.extractedSkillIds.length} Skill`,
      detail: selectedActivity.extractedSkillIds.map((id) => getSkillById(id).name).join(', '),
    },
    {
      index: 4,
      title: 'Skill Taxonomy',
      short: 'Rubrik L1–L5',
      detail: 'Dipetakan ke kode skill terstandardisasi dan 4 Capability Domain.',
    },
    {
      index: 5,
      title: 'Job Capability Profile',
      short: sopActivityRole.normalizedTitle,
      detail: `Acuan standar kebutuhan peran ${sopActivityRole.normalizedTitle} (bukan bukti individu).`,
    },
  ];

  const handleSaveNote = () => {
    setTaxonomyNotes((prev) => ({ ...prev, [selectedRole.id]: draftNote.trim() }));
    setEditingNote(false);
    setSavedBanner(`Catatan Skill Taxonomy untuk ${selectedRole.normalizedTitle} disimpan.`);
  };

  return (
    <div className="space-y-5">
      {/* Search & Filter Toolbar */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <SearchInput
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setPage(1);
            }}
            placeholder="Cari Job Title SAP, Job Role, atau Skill..."
            className="w-full sm:w-72"
          />

          <select
            aria-label="Filter Job Family"
            value={familyFilter}
            onChange={(e) => {
              setFamilyFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
          >
            <option value="ALL">Semua Job Family ({JOB_ROLES.length})</option>
            {jobFamilies.map((jf) => (
              <option key={jf} value={jf}>
                {jf}
              </option>
            ))}
          </select>

          <div className="inline-flex p-0.5 bg-slate-100 rounded-md">
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 'current', label: 'Peran Saat Ini' },
                { id: 'target', label: 'Peran Masa Depan' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat.id);
                  setPage(1);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  categoryFilter === cat.id
                    ? 'bg-white text-[#0B172A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <TransparencyBadge label="Data Terverifikasi" />
      </section>

      {savedBanner && (
        <div className="bg-teal-50 border border-teal-200 rounded-lg px-4 py-2 flex items-center justify-between text-xs text-teal-950">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-700" />
            <span>{savedBanner}</span>
          </span>
          <button type="button" onClick={() => setSavedBanner(null)} className="font-medium hover:underline">
            Tutup
          </button>
        </div>
      )}

      {/* Main Split: Hierarchy & Job Directory (7 cols) + Job Profile Detail (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Hierarchy Tree + Paginated Job Table */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-[#0B172A]">
                Hierarki Job Family → Job Role → Job Title
              </h2>
              <p className="text-xs text-slate-500">
                Contoh Pilot: Field Metering and Manual Operations (6.000 tenaga kerja)
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onInspectEvidence({
                  id: `trace-tree-${selectedRole.id}`,
                  title: `Normalisasi Job Architecture: ${selectedRole.normalizedTitle}`,
                  metricOrOutput: `${selectedRole.rawTitlesSample.length} variasi judul SAP → 1 Job Role`,
                  transparencyLabel: 'Data Terverifikasi',
                  supportingData: [
                    `Job Family: ${selectedRole.jobFamily}`,
                    `Job Domain: ${selectedRole.jobDomain}`,
                    `Capability Band: ${selectedRole.capabilityBand}`,
                    `Raw SAP Titles: ${selectedRole.rawTitlesSample.join(', ')}`,
                  ],
                  dataSource: 'Katalog Posisi SAP SuccessFactors',
                  calculationMethod: 'Konsolidasi kesamaan tugas SOP tanpa mengubah struktur grade gaji.',
                  validationStatus: 'Terverifikasi',
                  confidence: 'Tinggi',
                  limitations: ['Estimasi volume per sub-peran bersifat simulatif.'],
                })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Bukti Normalisasi</span>
            </button>
          </div>

          {/* Compact Visual Hierarchy Chain */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs items-center">
              <div className="p-2.5 bg-[#0B172A] text-white rounded">
                <span className="text-[10px] text-teal-300 block">1. Job Family</span>
                <span className="font-semibold leading-tight block mt-0.5">{selectedRole.jobFamily}</span>
              </div>
              <div className="p-2.5 bg-sky-50 border border-sky-200 rounded text-[#0B172A]">
                <span className="text-[10px] text-sky-700 font-medium block">2. Job Role (Standar)</span>
                <span className="font-semibold leading-tight block mt-0.5">{selectedRole.normalizedTitle}</span>
              </div>
              <div className="p-2.5 bg-white border border-slate-200 rounded text-slate-800">
                <span className="text-[10px] text-slate-500 block">3. Raw SAP Job Titles</span>
                <span className="font-medium leading-tight block mt-0.5 truncate">
                  {selectedRole.rawTitlesSample.length} variasi ({selectedRole.rawTitlesSample[0]})
                </span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
              <ArrowDown className="w-3 h-3" />
              <span>
                {selectedRole.jobDomain} · {selectedRole.capabilityBand} · {selectedRole.requiredSkills.length} Required Skills
              </span>
            </div>
          </div>

          {/* Paginated Job Directory Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-medium">Job Role</th>
                  <th className="py-2 px-2 font-medium">Job Family</th>
                  <th className="py-2 px-2 font-medium">Variasi Job Title SAP</th>
                  <th className="py-2 px-2 font-medium text-center">Skills</th>
                  <th className="py-2 pl-2 font-medium text-right">Est. Peran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRoles.length > 0 ? (
                  pagedRoles.map((role) => {
                    const isSelected = role.id === selectedRole.id;
                    return (
                      <tr
                        key={role.id}
                        onClick={() => {
                          setSelectedRoleId(role.id);
                          setEditingNote(false);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-sky-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 pr-2">
                          <span className="font-semibold text-[#0B172A] block">
                            {role.normalizedTitle}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {role.category === 'current' ? 'Peran Saat Ini' : 'Peran Masa Depan'}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-slate-700">{role.jobFamily}</td>
                        <td className="py-2.5 px-2 text-slate-600">
                          {role.rawTitlesSample.slice(0, 2).join(', ')}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono-tabular font-semibold text-teal-700">
                          {role.requiredSkills.length}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono-tabular text-slate-700">
                          ~{role.estimatedHeadcountIllustrative.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      Tidak ada jabatan yang cocok dengan pencarian Anda.{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setFamilyFilter('ALL');
                          setCategoryFilter('ALL');
                        }}
                        className="text-sky-700 hover:underline font-medium"
                      >
                        Reset Filter
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredRoles.length}
            onPageChange={setPage}
          />
        </section>

        {/* Right: Job Profile Detail Panel */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span>{selectedRole.capabilityBand}</span>
                <span>·</span>
                <span>{selectedRole.jobLevel}</span>
              </div>
              <h3 className="mt-1 text-base font-semibold text-[#0B172A]">
                {selectedRole.normalizedTitle}
              </h3>
            </div>
            {canManageTaxonomy && (
              <button
                type="button"
                onClick={() => {
                  setDraftNote(taxonomyNotes[selectedRole.id] ?? '');
                  setEditingNote(!editingNote);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 hover:bg-slate-50 rounded text-slate-700 shrink-0"
              >
                <Edit3 className="w-3 h-3" />
                <span>Kurasi</span>
              </button>
            )}
          </div>

          <p className="text-xs text-slate-600 leading-snug">{selectedRole.summary}</p>

          {taxonomyNotes[selectedRole.id] && (
            <div className="p-2.5 bg-teal-50 border border-teal-200 rounded text-[11px] text-teal-950">
              <strong>Catatan Taxonomy: </strong>
              {taxonomyNotes[selectedRole.id]}
            </div>
          )}

          {editingNote && canManageTaxonomy && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2 text-xs">
              <textarea
                rows={2}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Catatan pembaruan Skill Taxonomy..."
                className="w-full p-2 border border-slate-300 rounded bg-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNote(false)}
                  className="px-2.5 py-1 text-[11px] text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="px-3 py-1 text-[11px] font-semibold bg-teal-700 text-white rounded"
                >
                  Simpan
                </button>
              </div>
            </div>
          )}

          {/* Profile Sub-tabs */}
          <div className="inline-flex p-0.5 bg-slate-100 rounded-md w-full">
            {(
              [
                { id: 'skills', label: `Required Skills (${selectedRole.requiredSkills.length})` },
                { id: 'activities', label: `Aktivitas (${roleActivities.length})` },
                { id: 'rubric', label: 'Rubrik L1–L5' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDetailTab(t.id)}
                className={`flex-1 px-2.5 py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  detailTab === t.id
                    ? 'bg-white text-[#0B172A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {detailTab === 'skills' && (
            <div className="divide-y divide-slate-100 text-xs">
              {selectedRole.requiredSkills.map((req) => {
                const sk = getSkillById(req.skillId);
                return (
                  <div
                    key={req.skillId}
                    onClick={() => {
                      setSelectedSkillId(sk.id);
                      setDetailTab('rubric');
                    }}
                    className="py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-50 px-1 rounded"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900 block truncate">
                        {sk.name.split(' (')[0]}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {sk.code} · {req.priority} · {req.sopOrigin}
                      </span>
                    </div>
                    <ProficiencyMeter evidenced={req.requiredLevel} required={req.requiredLevel} verified />
                  </div>
                );
              })}
            </div>
          )}

          {detailTab === 'activities' && (
            <div className="space-y-2.5 text-xs">
              {roleActivities.map((act) => (
                <div key={act.id} className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[11px] font-semibold text-sky-800">
                      {act.sopCode}
                    </span>
                    <StatusBadge status={act.exposureClass} />
                  </div>
                  <p className="font-semibold text-[#0B172A] leading-snug">{act.activityName}</p>
                  <ul className="text-[11px] text-slate-600 space-y-0.5">
                    {act.tasks.map((task, idx) => (
                      <li key={idx}>• {task}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {detailTab === 'rubric' && (
            <div className="space-y-2 text-xs">
              <select
                value={activeSkill.id}
                onChange={(e) => setSelectedSkillId(e.target.value)}
                aria-label="Pilih skill untuk melihat rubrik"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                {selectedRole.requiredSkills.map((r) => {
                  const sk = getSkillById(r.skillId);
                  return (
                    <option key={sk.id} value={sk.id}>
                      {sk.code} — {sk.name.split(' (')[0]} (Target L{r.requiredLevel})
                    </option>
                  );
                })}
              </select>
              <div className="space-y-1.5">
                {([1, 2, 3, 4, 5] as const).map((lvl) => (
                  <div key={lvl} className="p-2 bg-slate-50 border border-slate-200 rounded text-[11px] flex gap-2">
                    <span className="font-mono-tabular font-semibold text-teal-700 shrink-0">L{lvl}</span>
                    <span className="text-slate-700">{activeSkill.rubricLevels[lvl]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Section 2: Mapping SOP → Aktivitas → Skill */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-[#0B172A]">
              Mapping SOP → Aktivitas → Skill
            </h3>
            <p className="text-xs text-slate-500">
              Pilih SOP operasional untuk menelusuri dekomposisi hingga Job Capability Profile
            </p>
          </div>
          <select
            value={selectedActivityId}
            onChange={(e) => setSelectedActivityId(e.target.value)}
            aria-label="Pilih aktivitas SOP"
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
          >
            {WORK_ACTIVITIES.map((act) => (
              <option key={act.id} value={act.id}>
                {act.sopCode} — {act.activityName}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          {sopStages.map((stage, idx) => {
            const active = selectedSopStage === stage.index;
            return (
              <button
                key={stage.title}
                type="button"
                onClick={() => setSelectedSopStage(stage.index)}
                className={`relative text-left p-3 rounded-md border transition-colors flex flex-col justify-between ${
                  active
                    ? 'bg-[#0B172A] text-white border-[#0B172A]'
                    : 'bg-slate-50 hover:bg-sky-50 text-slate-800 border-slate-200'
                }`}
              >
                <div>
                  <span className={`text-[10px] font-medium block ${active ? 'text-teal-300' : 'text-sky-800'}`}>
                    {idx + 1}. {stage.title}
                  </span>
                  <p className="mt-1 text-xs font-semibold leading-snug">{stage.short}</p>
                </div>
                {idx < sopStages.length - 1 && (
                  <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-slate-400 absolute -right-2.5 top-1/2 -translate-y-1/2 bg-white rounded-full z-10" />
                )}
              </button>
            );
          })}
        </div>

        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-semibold text-[#0B172A]">{sopStages[selectedSopStage].title}: </span>
            <span className="text-slate-700">{sopStages[selectedSopStage].detail}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 shrink-0">
            {selectedActivity.extractedSkillIds.map((sid) => (
              <span key={sid} className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[11px] font-medium text-slate-800">
                {getSkillById(sid).name.split(' (')[0]}
              </span>
            ))}
          </div>
        </div>
      </section>

      <GovernanceNotice title="SOP vs Bukti Individu">
        Pemetaan SOP mendefinisikan standar kebutuhan peran; kemahiran aktual karyawan wajib diverifikasi melalui practical assessment atau validasi manajer.
      </GovernanceNotice>
    </div>
  );
};
