import { useState } from 'react';
import {
  AppShell,
  EXECUTIVE_JOURNEY_STEPS,
} from './components/layout/AppShell';
import { EvidenceDrawer } from './components/layout/EvidenceDrawer';
import { GovernanceModal } from './components/layout/GovernanceModal';
import { AiExposureView } from './components/views/AiExposureView';
import { EmployeeProfileView } from './components/views/EmployeeProfileView';
import { ExecutiveOverviewView } from './components/views/ExecutiveOverviewView';
import { RedeploymentView } from './components/views/RedeploymentView';
import { ReskillingPlanningView } from './components/views/ReskillingPlanningView';
import { SkillGapView } from './components/views/SkillGapView';
import { StructureCapabilityView } from './components/views/StructureCapabilityView';
import { INITIAL_STRATEGIC_DECISIONS, USER_ROLES } from './data/rbacConfig';
import { SYNTHETIC_EMPLOYEES } from './data/workforceData';
import {
  EvidenceTrace,
  NavSection,
  RegionalUnit,
  StrategicDecisionItem,
  SyntheticEmployee,
  TrainingRecord,
  UserRoleId,
  ValidationStatus,
} from './types/workforce';

export default function App() {
  const [activeRole, setActiveRole] = useState<UserRoleId>('director');
  const [hrUnitScope, setHrUnitScope] = useState<RegionalUnit>('Unit Distribusi Jawa-Bali');
  const [employees, setEmployees] = useState<SyntheticEmployee[]>(SYNTHETIC_EMPLOYEES);
  const [strategicDecisions, setStrategicDecisions] = useState<StrategicDecisionItem[]>(
    INITIAL_STRATEGIC_DECISIONS
  );

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [previousSection, setPreviousSection] = useState<NavSection>('overview');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('EMP-JB-0104');
  const [selectedTargetRoleId, setSelectedTargetRoleId] = useState<string>('ROLE-TGT-DMA');
  const [activeTrace, setActiveTrace] = useState<EvidenceTrace | null>(null);
  const [governanceOpen, setGovernanceOpen] = useState<boolean>(false);
  const [governanceTab, setGovernanceTab] = useState<'governance' | 'audit'>('governance');
  const [journeyActive, setJourneyActive] = useState<boolean>(false);
  const [journeyStepIndex, setJourneyStepIndex] = useState<number>(0);

  const navigateTo = (nextSection: NavSection) => {
    if (nextSection === 'employee-profile' && activeSection !== 'employee-profile') {
      setPreviousSection(activeSection);
    }
    setActiveSection(nextSection);
  };

  const handleChangeRole = (nextRole: UserRoleId) => {
    setActiveRole(nextRole);
    const defaultSec = USER_ROLES[nextRole].defaultSection;
    setActiveSection(defaultSec);
    setPreviousSection(defaultSec === 'employee-profile' ? 'overview' : defaultSec);

    if (nextRole !== 'director') {
      setJourneyActive(false);
    }
    if (nextRole === 'employee') {
      setSelectedEmployeeId('EMP-JB-0104');
    } else if (nextRole === 'regional-hr' || nextRole === 'line-manager') {
      const unitEmps = employees.filter((e) => e.regionalUnit === hrUnitScope);
      if (unitEmps.length > 0 && !unitEmps.some((e) => e.employeeId === selectedEmployeeId)) {
        setSelectedEmployeeId(unitEmps[0].employeeId);
      }
    }
  };

  const handleChangeHrUnitScope = (nextUnit: RegionalUnit) => {
    setHrUnitScope(nextUnit);
    const firstInUnit = employees.find((e) => e.regionalUnit === nextUnit);
    if (firstInUnit) {
      setSelectedEmployeeId(firstInUnit.employeeId);
    }
  };

  const handleSelectJourneyStep = (idx: number) => {
    const clamped = Math.max(0, Math.min(EXECUTIVE_JOURNEY_STEPS.length - 1, idx));
    setJourneyStepIndex(clamped);
    const step = EXECUTIVE_JOURNEY_STEPS[clamped];
    navigateTo(step.section);
    if (clamped >= 3 && clamped <= 4) {
      setSelectedEmployeeId('EMP-JB-0104');
      setSelectedTargetRoleId('ROLE-TGT-DMA');
    }
  };

  const handleJumpToAhaMoment = () => {
    setSelectedEmployeeId('EMP-JB-0104');
    setSelectedTargetRoleId('ROLE-TGT-DMA');
    navigateTo('redeployment');
  };

  const handleOpenGovernanceModal = (tab: 'governance' | 'audit' = 'governance') => {
    setGovernanceTab(tab);
    setGovernanceOpen(true);
  };

  const handleOpenEmployeeProfile = (empId: string) => {
    setSelectedEmployeeId(empId);
    navigateTo('employee-profile');
  };

  const handleValidateSkill = (
    employeeId: string,
    skillId: string,
    proficiency: 1 | 2 | 3 | 4 | 5,
    status: ValidationStatus,
    notes: string
  ) => {
    const today = '2025-03-03';
    setEmployees((prev) =>
      prev.map((emp) => {
        if (emp.employeeId !== employeeId) return emp;
        const exists = emp.skillEvidence.some((s) => s.skillId === skillId);
        const nextSkillEvidence = exists
          ? emp.skillEvidence.map((s) =>
              s.skillId === skillId
                ? {
                    ...s,
                    proficiency,
                    validationStatus: status,
                    source: 'Validasi Manajer (SAP SF)' as const,
                    confidence:
                      status === 'Terverifikasi' ? ('Tinggi' as const) : ('Sedang' as const),
                    lastUpdated: today,
                    notes,
                  }
                : s
            )
          : [
              ...emp.skillEvidence,
              {
                skillId,
                proficiency,
                validationStatus: status,
                source: 'Validasi Manajer (SAP SF)' as const,
                confidence:
                  status === 'Terverifikasi' ? ('Tinggi' as const) : ('Sedang' as const),
                lastUpdated: today,
                notes,
              },
            ];

        const nextTrainings =
          status === 'Terverifikasi'
            ? emp.trainingsAndCerts.map((tr) =>
                tr.validationStatus === 'Perlu Validasi'
                  ? { ...tr, validationStatus: 'Terverifikasi' as const }
                  : tr
              )
            : emp.trainingsAndCerts;

        return {
          ...emp,
          skillEvidence: nextSkillEvidence,
          trainingsAndCerts: nextTrainings,
        };
      })
    );
  };

  const handleSubmitSelfUpdate = (
    employeeId: string,
    record: Omit<TrainingRecord, 'id' | 'validationStatus'>,
    linkedSkillId?: string,
    selfLevel?: 1 | 2 | 3 | 4 | 5
  ) => {
    const today = '2025-03-03';
    const newRecord: TrainingRecord = {
      ...record,
      id: `TR-SUB-${Date.now()}`,
      validationStatus: 'Perlu Validasi',
    };

    setEmployees((prev) =>
      prev.map((emp) => {
        if (emp.employeeId !== employeeId) return emp;

        let nextEvidence = emp.skillEvidence;
        if (linkedSkillId) {
          const exists = emp.skillEvidence.some((s) => s.skillId === linkedSkillId);
          const lvl = selfLevel ?? 2;
          const noteText = `Diajukan karyawan (${record.category}): ${record.title} (${record.provider}, ${record.year}). Menunggu validasi HR.`;
          nextEvidence = exists
            ? emp.skillEvidence.map((s) =>
                s.skillId === linkedSkillId
                  ? {
                      ...s,
                      proficiency: Math.max(s.proficiency ?? 1, lvl) as 1 | 2 | 3 | 4 | 5,
                      source: 'Pengajuan Pembaruan Karyawan' as const,
                      validationStatus: 'Perlu Validasi' as const,
                      confidence: 'Sedang' as const,
                      lastUpdated: today,
                      notes: noteText,
                    }
                  : s
              )
            : [
                ...emp.skillEvidence,
                {
                  skillId: linkedSkillId,
                  proficiency: lvl,
                  source: 'Pengajuan Pembaruan Karyawan' as const,
                  validationStatus: 'Perlu Validasi' as const,
                  confidence: 'Sedang' as const,
                  lastUpdated: today,
                  notes: noteText,
                },
              ];
        }

        return {
          ...emp,
          trainingsAndCerts: [newRecord, ...emp.trainingsAndCerts],
          skillEvidence: nextEvidence,
        };
      })
    );
  };

  const handleUpdateDecisionStatus = (
    decisionId: string,
    status: StrategicDecisionItem['status']
  ) => {
    setStrategicDecisions((prev) =>
      prev.map((d) => (d.id === decisionId ? { ...d, status } : d))
    );
  };

  return (
    <>
      <AppShell
        activeRole={activeRole}
        onChangeRole={handleChangeRole}
        hrUnitScope={hrUnitScope}
        onChangeHrUnitScope={handleChangeHrUnitScope}
        activeSection={activeSection}
        previousSection={previousSection}
        onNavigate={navigateTo}
        journeyActive={journeyActive}
        journeyStepIndex={journeyStepIndex}
        onToggleJourney={() => {
          const next = !journeyActive;
          setJourneyActive(next);
          if (next) {
            handleSelectJourneyStep(0);
          }
        }}
        onSelectJourneyStep={handleSelectJourneyStep}
        onOpenGovernanceModal={handleOpenGovernanceModal}
      >
        {activeSection === 'overview' && (
          <ExecutiveOverviewView
            activeRole={activeRole}
            hrUnitScope={hrUnitScope}
            employees={employees}
            strategicDecisions={strategicDecisions}
            onUpdateDecisionStatus={handleUpdateDecisionStatus}
            onNavigate={navigateTo}
            onInspectEvidence={setActiveTrace}
            onOpenAuditModal={() => handleOpenGovernanceModal('audit')}
            onJumpToAhaMoment={handleJumpToAhaMoment}
          />
        )}

        {activeSection === 'employee-profile' && (
          <EmployeeProfileView
            activeRole={activeRole}
            hrUnitScope={hrUnitScope}
            employees={employees}
            selectedEmployeeId={selectedEmployeeId}
            selectedTargetRoleId={selectedTargetRoleId}
            onSelectEmployee={setSelectedEmployeeId}
            onSelectTargetRole={setSelectedTargetRoleId}
            onInspectEvidence={setActiveTrace}
            onValidateSkill={handleValidateSkill}
            onSubmitSelfUpdate={handleSubmitSelfUpdate}
          />
        )}

        {activeSection === 'structure-capability' && (
          <StructureCapabilityView
            activeRole={activeRole}
            onInspectEvidence={setActiveTrace}
          />
        )}

        {activeSection === 'ai-exposure' && (
          <AiExposureView
            activeRole={activeRole}
            hrUnitScope={hrUnitScope}
            onInspectEvidence={setActiveTrace}
            onProceedNext={() => navigateTo('skill-gap')}
          />
        )}

        {activeSection === 'skill-gap' && (
          <SkillGapView
            activeRole={activeRole}
            hrUnitScope={hrUnitScope}
            employees={employees}
            selectedEmployeeId={selectedEmployeeId}
            selectedTargetRoleId={selectedTargetRoleId}
            onSelectEmployee={setSelectedEmployeeId}
            onSelectTargetRole={setSelectedTargetRoleId}
            onInspectEvidence={setActiveTrace}
            onProceedToRedeployment={() => navigateTo('redeployment')}
            onOpenEmployeeProfile={handleOpenEmployeeProfile}
          />
        )}

        {activeSection === 'redeployment' && (
          <RedeploymentView
            activeRole={activeRole}
            hrUnitScope={hrUnitScope}
            employees={employees}
            selectedEmployeeId={selectedEmployeeId}
            selectedTargetRoleId={selectedTargetRoleId}
            onSelectEmployee={setSelectedEmployeeId}
            onSelectTargetRole={setSelectedTargetRoleId}
            onInspectEvidence={setActiveTrace}
            onResetAhaScenario={handleJumpToAhaMoment}
            onOpenEmployeeProfile={handleOpenEmployeeProfile}
            onOpenReskillingPlanning={() => navigateTo('reskilling-planning')}
          />
        )}

        {activeSection === 'reskilling-planning' && (
          <ReskillingPlanningView
            activeRole={activeRole}
            hrUnitScope={hrUnitScope}
            employees={employees}
            selectedEmployeeId={selectedEmployeeId}
            selectedTargetRoleId={selectedTargetRoleId}
            onSelectEmployee={setSelectedEmployeeId}
            onSelectTargetRole={setSelectedTargetRoleId}
            onInspectEvidence={setActiveTrace}
            onOpenEmployeeProfile={handleOpenEmployeeProfile}
            onBackToRedeployment={() => navigateTo('redeployment')}
          />
        )}
      </AppShell>

      <EvidenceDrawer trace={activeTrace} onClose={() => setActiveTrace(null)} />
      <GovernanceModal
        open={governanceOpen}
        onClose={() => setGovernanceOpen(false)}
        initialTab={governanceTab}
        activeRole={activeRole}
        hrUnitScope={hrUnitScope}
        employees={employees}
      />
    </>
  );
}
