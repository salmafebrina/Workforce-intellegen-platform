import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  GitBranch,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Menu,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { USER_ROLES } from '../../data/rbacConfig';
import { NavSection, RegionalUnit, UserRoleId } from '../../types/workforce';

export interface JourneyStepConfig {
  stepNumber: number;
  title: string;
  section: NavSection;
  summary: string;
}

export const EXECUTIVE_JOURNEY_STEPS: JourneyStepConfig[] = [
  {
    stepNumber: 1,
    title: 'Workforce Overview Dashboard',
    section: 'overview',
    summary:
      '52.000 karyawan, 6 regional + kantor pusat, 1.800+ job title, 45% data skill kosong, dan fokus pilot 6.000 tenaga kerja.',
  },
  {
    stepNumber: 2,
    title: 'Job Architecture & Capability Mapping',
    section: 'structure-capability',
    summary:
      'Konsolidasi 1.800+ job title ke Job Family → Job Role → Skill Taxonomy dan alur SOP → Aktivitas → Skill.',
  },
  {
    stepNumber: 3,
    title: 'AI Exposure Analysis',
    section: 'ai-exposure',
    summary:
      '70% aktivitas pilot (4.200 roles’ worth of work) terdampak dalam 18 bulan; fokus aktivitas, bukan pengurangan karyawan.',
  },
  {
    stepNumber: 4,
    title: 'Skill Gap Analysis',
    section: 'skill-gap',
    summary:
      'Perbandingan skill saat ini vs target peran tujuan beserta sumber bukti dan tingkat confidence.',
  },
  {
    stepNumber: 5,
    title: 'Redeployment Recommendation',
    section: 'redeployment',
    summary:
      'Peringkat kandidat, persentase skill match, dan transferable skills lintas Job Family.',
  },
  {
    stepNumber: 6,
    title: 'Reskilling & Development Planning',
    section: 'reskilling-planning',
    summary:
      'Simulasi kesiapan, rencana modul pengembangan individu, dan perencanaan kohort pelatihan.',
  },
];

interface AppShellProps {
  activeRole: UserRoleId;
  onChangeRole: (role: UserRoleId) => void;
  hrUnitScope: RegionalUnit;
  onChangeHrUnitScope: (unit: RegionalUnit) => void;
  activeSection: NavSection;
  previousSection?: NavSection;
  onNavigate: (section: NavSection) => void;
  journeyActive: boolean;
  journeyStepIndex: number;
  onToggleJourney: () => void;
  onSelectJourneyStep: (idx: number) => void;
  onOpenGovernanceModal?: (tab?: 'governance' | 'audit') => void;
  children: React.ReactNode;
}

const REGIONAL_UNITS: RegionalUnit[] = [
  'Unit Distribusi Jawa-Bali',
  'Unit Transmisi & Metering Sumatra',
  'Unit Operasi Kalimantan-Sulawesi',
];

export const AppShell: React.FC<AppShellProps> = ({
  activeRole,
  onChangeRole,
  hrUnitScope,
  onChangeHrUnitScope,
  activeSection,
  previousSection,
  onNavigate,
  journeyActive,
  journeyStepIndex,
  onToggleJourney,
  onSelectJourneyStep,
  onOpenGovernanceModal,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const roleConfig = USER_ROLES[activeRole];

  // Strictly 6 main navigation menus aligned with platform architecture
  const ALL_NAV_ITEMS: { id: NavSection; label: string; icon: React.ReactNode }[] = [
    {
      id: 'overview',
      label: 'Workforce Overview Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'structure-capability',
      label: 'Job Architecture & Capability Mapping',
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: 'ai-exposure',
      label: 'AI Exposure Analysis',
      icon: <Activity className="w-4 h-4" />,
    },
    {
      id: 'skill-gap',
      label: 'Skill Gap Analysis',
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: 'redeployment',
      label: 'Redeployment Recommendation',
      icon: <GitBranch className="w-4 h-4" />,
    },
    {
      id: 'reskilling-planning',
      label: 'Reskilling & Development Planning',
      icon: <GraduationCap className="w-4 h-4" />,
    },
  ];

  const visibleNavItems = ALL_NAV_ITEMS.filter((item) =>
    roleConfig.allowedSections.includes(item.id)
  );
  const currentNav = visibleNavItems.find((n) => n.id === activeSection);
  const pageTitle =
    activeSection === 'employee-profile'
      ? activeRole === 'employee'
        ? 'Profil Kompetensi Saya'
        : 'Detail Profil Karyawan'
      : currentNav?.label ?? visibleNavItems[0]?.label ?? 'Ringkasan Eksekutif';

  const currentJourneyStep = EXECUTIVE_JOURNEY_STEPS[journeyStepIndex];
  const isUnitScopedRole = activeRole === 'regional-hr' || activeRole === 'line-manager';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Deep Navy */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0B172A] text-slate-200 flex flex-col justify-between border-r border-slate-800 transition-transform duration-150 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="min-h-16 px-5 py-3 border-b border-slate-800 flex items-center justify-between">
            <div className="min-w-0">
              <span className="text-sm font-semibold tracking-tight text-white block leading-snug">
                Workforce Intelligence Platform
              </span>
              <span className="text-[11px] text-slate-400 block leading-snug mt-0.5">
                Project Meridian
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-slate-400 hover:text-white"
              aria-label="Tutup menu navigasi"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active Role Identity */}
          <div className="mx-3 mt-3 p-3 rounded-md bg-slate-900/90 border border-slate-800 space-y-1">
            <span className="text-[11px] font-medium text-teal-400 block">
              {roleConfig.label}
            </span>
            <p className="text-xs font-semibold text-white leading-snug">
              {roleConfig.actorName}
            </p>
            <p className="text-[11px] text-slate-400 leading-snug">
              {isUnitScopedRole ? hrUnitScope : roleConfig.scopeDescription}
            </p>
          </div>

          <nav className="p-3 space-y-1" aria-label="Navigasi Utama">
            {visibleNavItems.map((item) => {
              const isActive = item.id === activeSection;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <span className={isActive ? 'text-white shrink-0' : 'text-slate-400 shrink-0'}>
                    {item.icon}
                  </span>
                  <span className="leading-snug">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {roleConfig.canViewIndividualProfiles && (
            <div className="px-3 pt-2 border-t border-slate-800/80 mx-3">
              <button
                type="button"
                onClick={() => {
                  onNavigate('employee-profile');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-left text-xs font-medium transition-colors ${
                  activeSection === 'employee-profile'
                    ? 'bg-slate-800 text-teal-300 border border-slate-700'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <UserCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {activeRole === 'employee' ? 'Profil Saya (EMP-JB-0104)' : 'Direktori Profil Karyawan'}
                </span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 min-h-16 bg-white border-b border-slate-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            {activeSection === 'employee-profile' && activeRole !== 'employee' && (
              <button
                type="button"
                onClick={() => onNavigate(previousSection && previousSection !== 'employee-profile' ? previousSection : roleConfig.defaultSection)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
            )}
            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="hidden sm:inline whitespace-nowrap">Project Meridian</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <h1 className="text-sm sm:text-base font-semibold text-[#0B172A] truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenGovernanceModal && (
              <button
                type="button"
                onClick={() => onOpenGovernanceModal('audit')}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0"
              >
                Sumber Data & Tata Kelola
              </button>
            )}

            {activeRole === 'director' && (
              <button
                type="button"
                onClick={onToggleJourney}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  journeyActive
                    ? 'bg-[#0B172A] text-white border-[#0B172A]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {journeyActive ? 'Tutup Tur' : 'Tur Demo'}
              </button>
            )}

            {/* Simulasi Akses (6 Role Switcher) */}
            <div className="flex items-center gap-2 pl-2.5 border-l border-slate-200">
              <div className="w-7 h-7 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="rbac-role-select"
                  className="text-[11px] font-medium text-slate-500 whitespace-nowrap"
                >
                  Simulasi Akses:
                </label>
                <select
                  id="rbac-role-select"
                  value={activeRole}
                  onChange={(e) => onChangeRole(e.target.value as UserRoleId)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-[#0B172A] bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  {(Object.keys(USER_ROLES) as UserRoleId[]).map((rId) => (
                    <option key={rId} value={rId}>
                      {USER_ROLES[rId].label}
                    </option>
                  ))}
                </select>

                {isUnitScopedRole && (
                  <select
                    aria-label="Unit Regional Terpilih"
                    value={hrUnitScope}
                    onChange={(e) => onChangeHrUnitScope(e.target.value as RegionalUnit)}
                    className="px-2.5 py-1.5 text-xs font-medium text-teal-900 bg-teal-50 border border-teal-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {REGIONAL_UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>
        </header>

        {journeyActive && activeRole === 'director' && (
          <div className="bg-slate-900 text-white px-6 py-2.5 border-b border-slate-800">
            <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-3 text-xs">
                <span className="font-mono-tabular font-semibold text-teal-300 whitespace-nowrap">
                  {currentJourneyStep.stepNumber}/{EXECUTIVE_JOURNEY_STEPS.length}
                </span>
                <span className="font-semibold text-white whitespace-nowrap">
                  {currentJourneyStep.title}:
                </span>
                <span className="text-slate-300 truncate">{currentJourneyStep.summary}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={journeyStepIndex === 0}
                  onClick={() => onSelectJourneyStep(journeyStepIndex - 1)}
                  className="px-2.5 py-1 text-xs font-medium rounded border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={journeyStepIndex === EXECUTIVE_JOURNEY_STEPS.length - 1}
                  onClick={() => onSelectJourneyStep(journeyStepIndex + 1)}
                  className="px-2.5 py-1 text-xs font-medium rounded bg-teal-600 hover:bg-teal-500 text-white disabled:opacity-40 whitespace-nowrap"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 px-6 py-5">
          <div className="max-w-[1280px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
