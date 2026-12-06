import {
  ConfidenceLevel,
  EvidenceTrace,
  JobRole,
  ReskillingModule,
  ReskillingPathway,
  SkillDefinition,
  SkillGapAnalysisResult,
  SkillGapItem,
  SyntheticEmployee,
  TalentMatchSummary,
} from '../types/workforce';
import { JOB_ROLES, SKILLS, SYNTHETIC_EMPLOYEES, WORK_ACTIVITIES } from './workforceData';

export const PROFICIENCY_LABELS: Record<number, string> = {
  1: 'L1 · Kesadaran Dasar',
  2: 'L2 · Fondasional',
  3: 'L3 · Praktisi Mandiri',
  4: 'L4 · Lanjut',
  5: 'L5 · Pakar / Pengarah',
};

export function getSkillById(skillId: string): SkillDefinition {
  return SKILLS.find((s) => s.id === skillId) ?? SKILLS[0];
}

export function getRoleById(roleId: string): JobRole {
  return JOB_ROLES.find((r) => r.id === roleId) ?? JOB_ROLES[0];
}

export function getEmployeeById(
  employeeId: string,
  employees: SyntheticEmployee[] = SYNTHETIC_EMPLOYEES
): SyntheticEmployee {
  return employees.find((e) => e.employeeId === employeeId) ?? employees[0];
}

export function analyzeSkillGap(
  employee: SyntheticEmployee,
  targetRole: JobRole
): SkillGapAnalysisResult {
  const currentRole = getRoleById(employee.currentRoleId);

  const items: SkillGapItem[] = targetRole.requiredSkills.map((req) => {
    const skill = getSkillById(req.skillId);
    const ev = employee.skillEvidence.find((e) => e.skillId === req.skillId);

    const evidencedLevel = ev?.proficiency ?? null;
    const validationStatus = ev?.validationStatus ?? 'Data Belum Tersedia';
    const evidenceSource = ev?.source ?? 'Data Belum Tersedia';
    const assessmentDate = ev?.lastUpdated ?? 'N/A';
    const isVerified = validationStatus === 'Terverifikasi';
    const verifiedLevel = isVerified ? evidencedLevel : null;

    let status: SkillGapItem['status'];
    let gapLevels = 0;
    let recommendedAssessment = 'Tidak perlu assessment tambahan.';

    if (!ev || validationStatus === 'Data Belum Tersedia' || evidencedLevel === null) {
      status = 'Data Belum Tersedia';
      gapLevels = req.requiredLevel;
      recommendedAssessment = `Diagnostic & practical assessment dasar untuk ${skill.name.split(' (')[0]} (target L${req.requiredLevel}).`;
    } else if (validationStatus === 'Perlu Validasi') {
      status = 'Perlu Validasi';
      gapLevels = Math.max(0, req.requiredLevel - evidencedLevel);
      recommendedAssessment = `Wajib verifikasi HR/supervisor & practical assessment (sumber: ${evidenceSource}).`;
    } else if (evidencedLevel >= req.requiredLevel) {
      status = 'Terpenuhi (Terverifikasi)';
      gapLevels = 0;
      recommendedAssessment = 'Terverifikasi; layak sebagai transferable capability.';
    } else {
      status = 'Proficiency Gap';
      gapLevels = req.requiredLevel - evidencedLevel;
      recommendedAssessment = `Reskilling terarah dari L${evidencedLevel} ke L${req.requiredLevel} dengan pengesahan praktik.`;
    }

    const itemConfidence: ConfidenceLevel =
      employee.reconciliationStatus === 'ID Legacy Belum Terekonsiliasi'
        ? 'Rendah'
        : ev?.confidence ?? 'Rendah';

    const trace: EvidenceTrace = {
      id: `trace-gap-${employee.employeeId}-${targetRole.id}-${skill.id}`,
      title: `${skill.name} (${skill.code}) — Evaluasi Skill Gap`,
      metricOrOutput: `${status} · Target L${req.requiredLevel} vs Bukti ${evidencedLevel !== null ? `L${evidencedLevel}` : 'Belum Tersedia'}`,
      transparencyLabel:
        validationStatus === 'Terverifikasi' ? 'Data Terverifikasi' : 'Hasil Analisis',
      supportingData: [
        `ID Karyawan: ${employee.employeeId} · ${employee.fullName} (${employee.regionalUnit})`,
        `Kebutuhan Peran Tujuan: ${targetRole.normalizedTitle} memerlukan L${req.requiredLevel} (${PROFICIENCY_LABELS[req.requiredLevel]}) berdasarkan ${req.sopOrigin}.`,
        `Bukti Tercatat: ${evidencedLevel !== null ? `L${evidencedLevel}` : 'Data Belum Tersedia'} dari ${evidenceSource} (${assessmentDate}).`,
        ev?.notes ?? 'Belum ada entri bukti skill pada ekstrak SAP SF maupun Moodle.',
      ],
      dataSource: `${evidenceSource} + ${req.sopOrigin}`,
      calculationMethod:
        'Aturan deterministik: kecocokan terverifikasi hanya berlaku jika status === "Terverifikasi" DAN level terbukti >= level dibutuhkan. Jabatan dan masa kerja tidak dianggap sebagai bukti kompetensi.',
      validationStatus,
      confidence: itemConfidence,
      limitations: [
        ...(employee.pre2023PerfExcluded
          ? ['Penilaian kinerja regional pra-2023 dikecualikan karena perubahan skala historis.']
          : []),
        ...(employee.reconciliationStatus !== 'Cocok di 3 Sistem'
          ? [`Status rekonsiliasi ID adalah "${employee.reconciliationStatus}", menurunkan tingkat keyakinan.`]
          : []),
        'Level target hasil ekstraksi SOP mendefinisikan kebutuhan peran, bukan jaminan penguasaan individu.',
      ],
      governanceNote:
        'Indikator analitik pendukung keputusan saja. Validasi HR/supervisor dan practical assessment wajib dilakukan sebelum penempatan peran.',
    };

    return {
      skill,
      requiredLevel: req.requiredLevel,
      evidencedLevel,
      verifiedLevel,
      evidenceSource,
      assessmentDate,
      validationStatus,
      confidence: itemConfidence,
      status,
      gapLevels,
      recommendedAssessment,
      trace,
    };
  });

  const matchedVerifiedCount = items.filter(
    (i) => i.status === 'Terpenuhi (Terverifikasi)'
  ).length;
  const unvalidatedCount = items.filter((i) => i.status === 'Perlu Validasi').length;
  const proficiencyGapCount = items.filter(
    (i) => i.status === 'Proficiency Gap'
  ).length;
  const missingEvidenceCount = items.filter(
    (i) => i.status === 'Data Belum Tersedia'
  ).length;
  const totalReq = items.length || 1;

  const verifiedScoreSum = items.reduce((acc, item) => {
    if (item.verifiedLevel === null) return acc;
    return acc + Math.min(1, item.verifiedLevel / item.requiredLevel);
  }, 0);

  const potentialScoreSum = items.reduce((acc, item) => {
    if (item.evidencedLevel === null) return acc;
    return acc + Math.min(1, item.evidencedLevel / item.requiredLevel);
  }, 0);

  const verifiedMatchPct = Math.round((verifiedScoreSum / totalReq) * 100);
  const potentialWithValidationPct = Math.round((potentialScoreSum / totalReq) * 100);
  const evidenceCoveragePct = Math.round(
    ((totalReq - missingEvidenceCount) / totalReq) * 100
  );

  let overallConfidence: ConfidenceLevel = 'Tinggi';
  if (
    employee.reconciliationStatus === 'ID Legacy Belum Terekonsiliasi' ||
    missingEvidenceCount >= Math.ceil(totalReq * 0.4) ||
    unvalidatedCount >= Math.ceil(totalReq * 0.5)
  ) {
    overallConfidence = 'Rendah';
  } else if (
    employee.reconciliationStatus === 'Cocok Sebagian (ID LMS Belum Terhubung)' ||
    missingEvidenceCount > 0 ||
    unvalidatedCount > 0
  ) {
    overallConfidence = 'Sedang';
  }

  let readinessStatus: SkillGapAnalysisResult['readinessStatus'];
  if (
    evidenceCoveragePct < 50 ||
    employee.reconciliationStatus === 'ID Legacy Belum Terekonsiliasi'
  ) {
    readinessStatus = 'Bukti Belum Memadai';
  } else if (unvalidatedCount > 0 && verifiedMatchPct < 75) {
    readinessStatus = 'Wajib Validasi Sebelum Keputusan';
  } else if (verifiedMatchPct >= 75 && proficiencyGapCount + missingEvidenceCount <= 1) {
    readinessStatus = 'Kandidat Upskilling Terarah';
  } else {
    readinessStatus = 'Direkomendasikan Jalur Reskilling';
  }

  const reasoningSummary =
    `${matchedVerifiedCount} dari ${totalReq} skill dibutuhkan berstatus Terverifikasi pada level target. ` +
    `${unvalidatedCount} skill berstatus Perlu Validasi, ${proficiencyGapCount} menunjukkan Proficiency Gap, dan ${missingEvidenceCount} Data Belum Tersedia.`;

  const trace: EvidenceTrace = {
    id: `trace-analysis-${employee.employeeId}-${targetRole.id}`,
    title: `Ringkasan Skill Gap: ${employee.employeeId} → ${targetRole.normalizedTitle}`,
    metricOrOutput: `Kecocokan Terverifikasi ${verifiedMatchPct}% (Potensi ${potentialWithValidationPct}% jika sinyal divalidasi)`,
    transparencyLabel: 'Hasil Analisis',
    supportingData: [
      `Peran Saat Ini: ${currentRole.normalizedTitle} (Judul SAP Mentah: "${employee.rawSapTitle}")`,
      `Peran Tujuan: ${targetRole.normalizedTitle} (${targetRole.requiredSkills.length} skill hasil ekstraksi SOP)`,
      `Rekonsiliasi ID: ${employee.reconciliationStatus}`,
      `Rincian Bukti: ${matchedVerifiedCount} Terverifikasi · ${unvalidatedCount} Perlu Validasi · ${proficiencyGapCount} Proficiency Gap · ${missingEvidenceCount} Data Belum Tersedia`,
    ],
    dataSource:
      'SAP SuccessFactors, Moodle LMS, Assessment Praktik Lapangan (2025), Legacy Competency (ditandai), SOP Taxonomy',
    calculationMethod:
      'Kecocokan Terverifikasi % = rata-rata(min(1, levelTerverifikasi / levelTarget)). Bukti Perlu Validasi dan Data Belum Tersedia bernilai 0% pada skor terverifikasi dan dipisahkan ke Potensi %.',
    validationStatus: overallConfidence === 'Tinggi' ? 'Terverifikasi' : 'Perlu Validasi',
    confidence: overallConfidence,
    limitations: [
      'Skor sampel bersifat simulatif/ilustratif untuk demonstrasi logika pendukung keputusan.',
      'Penilaian kinerja regional pra-2023 dikecualikan.',
      ...(missingEvidenceCount > 0
        ? [`Terdapat ${missingEvidenceCount} rekam skill belum tersedia yang menurunkan tingkat keyakinan.`]
        : []),
    ],
    governanceNote:
      'Bukan keputusan otomatis untuk redeployment, promosi, atau kelayakan kerja.',
  };

  return {
    employee,
    currentRole,
    targetRole,
    items,
    matchedVerifiedCount,
    unvalidatedCount,
    proficiencyGapCount,
    missingEvidenceCount,
    verifiedMatchPct,
    potentialWithValidationPct,
    evidenceCoveragePct,
    overallConfidence,
    readinessStatus,
    reasoningSummary,
    trace,
  };
}

export function generateReskillingPathway(
  gapAnalysis: SkillGapAnalysisResult
): ReskillingPathway {
  const modules: ReskillingModule[] = [];
  const validationPrerequisites: string[] = [];

  gapAnalysis.items.forEach((item) => {
    if (item.status === 'Terpenuhi (Terverifikasi)') {
      return;
    }

    if (item.status === 'Perlu Validasi') {
      validationPrerequisites.push(
        `Validasi ${item.skill.name.split(' (')[0]} (saat ini ${item.evidencedLevel ? `L${item.evidencedLevel}` : 'tanpa skor'} di ${item.evidenceSource})`
      );
    }

    const needTraining =
      item.status === 'Data Belum Tersedia' ||
      item.status === 'Proficiency Gap' ||
      (item.status === 'Perlu Validasi' && (item.evidencedLevel ?? 0) < item.requiredLevel);

    if (needTraining) {
      const gap = Math.max(1, item.requiredLevel - (item.evidencedLevel ?? 1));
      const isDigital =
        item.skill.domain === 'Operasi Data & Digital' ||
        item.skill.domain === 'Sistem & Intelijen Aset';

      modules.push({
        id: `MOD-${item.skill.id}`,
        skillId: item.skill.id,
        skillName: item.skill.name,
        moduleTitle: isDigital
          ? `Terapan ${item.skill.name.split(' (')[0]} untuk Operasi Jaringan & Metering`
          : `Lab Kesiapan Lapangan: ${item.skill.name.split(' (')[0]}`,
        deliveryFormat: isDigital
          ? 'Lab Analitik Digital'
          : gap >= 2
            ? 'Lokakarya & Simulasi Terarah'
            : 'Pendampingan Kerja (Shadowing)',
        durationWeeks: gap >= 2 ? 3 : 2,
        currentLevelLabel:
          item.evidencedLevel !== null
            ? `${PROFICIENCY_LABELS[item.evidencedLevel]} (${item.validationStatus})`
            : 'Data Belum Tersedia',
        targetLevelLabel: PROFICIENCY_LABELS[item.requiredLevel],
        assessmentGate: `Assessment skenario praktik & pengesahan HR/supervisor pada L${item.requiredLevel}`,
      });
    }
  });

  if (gapAnalysis.employee.reconciliationStatus !== 'Cocok di 3 Sistem') {
    validationPrerequisites.unshift(
      `Rekonsiliasi ID karyawan lintas SAP SF & Moodle (${gapAnalysis.employee.reconciliationStatus})`
    );
  }

  const totalDurationWeeks = modules.reduce((sum, m) => sum + m.durationWeeks, 0);

  const trace: EvidenceTrace = {
    id: `trace-reskill-${gapAnalysis.employee.employeeId}-${gapAnalysis.targetRole.id}`,
    title: `Logika Jalur Reskilling: ${gapAnalysis.employee.employeeId}`,
    metricOrOutput: `${modules.length} Modul Rekomendasi · Estimasi ${totalDurationWeeks} Minggu (Simulasi)`,
    transparencyLabel: 'Data Simulasi',
    supportingData: [
      `Peran Tujuan: ${gapAnalysis.targetRole.normalizedTitle}`,
      `Diturunkan langsung dari ${gapAnalysis.proficiencyGapCount} gap level, ${gapAnalysis.missingEvidenceCount} data belum tersedia, dan ${gapAnalysis.unvalidatedCount} bukti perlu validasi.`,
      `Prasyarat validasi teridentifikasi: ${validationPrerequisites.length} butir`,
    ],
    dataSource: 'Hasil Analisis Skill Gap + Capability Profile SOP',
    calculationMethod:
      'Sintesis jalur deterministik: modul 2 minggu untuk selisih 1 level dan modul 3 minggu untuk selisih >=2 level atau data belum tersedia.',
    validationStatus: 'Perlu Validasi',
    confidence: gapAnalysis.overallConfidence,
    limitations: [
      'Estimasi durasi mingguan adalah asumsi perencanaan ilustratif, bukan jadwal baku Moodle LMS.',
      'WIP hanya merekomendasikan jalur; pendaftaran tetap melalui sistem pelatihan yang ada.',
    ],
    governanceNote:
      'Penyelesaian pelatihan tidak otomatis menjamin penempatan; ketersediaan formasi dan persetujuan manajer tetap berlaku.',
  };

  return {
    employeeId: gapAnalysis.employee.employeeId,
    currentRoleTitle: gapAnalysis.currentRole.normalizedTitle,
    targetRoleTitle: gapAnalysis.targetRole.normalizedTitle,
    totalDurationWeeks,
    modules,
    validationPrerequisites,
    readinessStatus: gapAnalysis.readinessStatus,
    trace,
  };
}

export function rankTalentMatchesForEmployee(
  employee: SyntheticEmployee
): TalentMatchSummary[] {
  const targetRoles = JOB_ROLES.filter((r) => r.category === 'target');

  return targetRoles
    .map((targetRole) => {
      const gapAnalysis = analyzeSkillGap(employee, targetRole);
      const transferableSkills = gapAnalysis.items
        .filter((i) => i.status === 'Terpenuhi (Terverifikasi)')
        .map((i) => i.skill);
      const unvalidatedSkills = gapAnalysis.items
        .filter((i) => i.status === 'Perlu Validasi')
        .map((i) => i.skill);
      const additionalRequiredSkills = gapAnalysis.items
        .filter(
          (i) =>
            i.status === 'Proficiency Gap' || i.status === 'Data Belum Tersedia'
        )
        .map((i) => i.skill);

      const validationRequirements: string[] = [];
      if (employee.reconciliationStatus !== 'Cocok di 3 Sistem') {
        validationRequirements.push(`Selesaikan pencocokan ID (${employee.reconciliationStatus})`);
      }
      if (unvalidatedSkills.length > 0) {
        validationRequirements.push(
          `Validasi ${unvalidatedSkills.map((s) => s.name.split(' (')[0]).join(', ')}`
        );
      }
      if (additionalRequiredSkills.length > 0) {
        validationRequirements.push(
          `Assessment/reskilling ${additionalRequiredSkills.map((s) => s.name.split(' (')[0]).join(', ')}`
        );
      }

      const matchRationale =
        transferableSkills.length > 0
          ? `Membawa ${transferableSkills.map((s) => s.name.split(' (')[0]).join(', ')} dari ${gapAnalysis.currentRole.normalizedTitle}; perlu penguatan pada ${additionalRequiredSkills.length + unvalidatedSkills.length} capability tambahan.`
          : `Basis capability terverifikasi masih rendah (${gapAnalysis.verifiedMatchPct}%); perlu pengumpulan bukti kompetensi terlebih dahulu.`;

      const trace: EvidenceTrace = {
        id: `trace-match-${employee.employeeId}-${targetRole.id}`,
        title: `Alasan Kecocokan Internal: ${employee.employeeId} → ${targetRole.normalizedTitle}`,
        metricOrOutput: `Irisan Skill Terverifikasi: ${gapAnalysis.verifiedMatchPct}% (Keyakinan ${gapAnalysis.overallConfidence})`,
        transparencyLabel: 'Hasil Analisis',
        supportingData: [
          `Skill Dapat Dialihkan (${transferableSkills.length}): ${transferableSkills.map((s) => s.name).join(', ') || 'Belum ada yang terverifikasi'}`,
          `Sinyal Perlu Validasi (${unvalidatedSkills.length}): ${unvalidatedSkills.map((s) => s.name).join(', ') || 'Tidak ada'}`,
          `Skill Tambahan Dibutuhkan (${additionalRequiredSkills.length}): ${additionalRequiredSkills.map((s) => s.name).join(', ') || 'Tidak ada'}`,
        ],
        dataSource: 'Bukti Karyawan Terverifikasi vs Profil SOP Peran Tujuan',
        calculationMethod:
          'Diurutkan berdasarkan Persentase Kecocokan Terverifikasi, dengan pengurutan sekunder pada Potensi Kecocokan. Jabatan dan masa kerja tidak dihitung sebagai bukti skill.',
        validationStatus: 'Perlu Validasi',
        confidence: gapAnalysis.overallConfidence,
        limitations: [
          'Tidak mencerminkan jumlah lowongan regional aktual, ketersediaan shift, atau persetujuan manajer.',
          'Wajib ditinjau oleh pimpinan HC dan supervisor operasional.',
        ],
        governanceNote: 'Pendukung keputusan saja — bukan keputusan penempatan final.',
      };

      return {
        targetRole,
        gapAnalysis,
        transferableSkills,
        additionalRequiredSkills,
        unvalidatedSkills,
        matchScorePct: gapAnalysis.verifiedMatchPct,
        confidence: gapAnalysis.overallConfidence,
        matchRationale,
        validationRequirements,
        trace,
      };
    })
    .sort((a, b) => {
      if (b.matchScorePct !== a.matchScorePct) return b.matchScorePct - a.matchScorePct;
      return b.gapAnalysis.potentialWithValidationPct - a.gapAnalysis.potentialWithValidationPct;
    });
}

export function rankCandidatesForTargetRole(
  targetRoleId: string,
  employees: SyntheticEmployee[] = SYNTHETIC_EMPLOYEES
): {
  employee: SyntheticEmployee;
  match: TalentMatchSummary;
}[] {
  const targetRole = getRoleById(targetRoleId);
  return employees
    .map((employee) => {
      const gapAnalysis = analyzeSkillGap(employee, targetRole);
      const transferableSkills = gapAnalysis.items
        .filter((i) => i.status === 'Terpenuhi (Terverifikasi)')
        .map((i) => i.skill);
      const unvalidatedSkills = gapAnalysis.items
        .filter((i) => i.status === 'Perlu Validasi')
        .map((i) => i.skill);
      const additionalRequiredSkills = gapAnalysis.items
        .filter(
          (i) =>
            i.status === 'Proficiency Gap' || i.status === 'Data Belum Tersedia'
        )
        .map((i) => i.skill);

      const validationRequirements: string[] = [];
      if (employee.reconciliationStatus !== 'Cocok di 3 Sistem') {
        validationRequirements.push(`Selesaikan ID (${employee.reconciliationStatus})`);
      }
      if (unvalidatedSkills.length > 0) {
        validationRequirements.push(`Validasi ${unvalidatedSkills.length} skill`);
      }
      if (additionalRequiredSkills.length > 0) {
        validationRequirements.push(`Reskilling ${additionalRequiredSkills.length} skill`);
      }

      const match: TalentMatchSummary = {
        targetRole,
        gapAnalysis,
        transferableSkills,
        additionalRequiredSkills,
        unvalidatedSkills,
        matchScorePct: gapAnalysis.verifiedMatchPct,
        confidence: gapAnalysis.overallConfidence,
        matchRationale: `${transferableSkills.length}/${targetRole.requiredSkills.length} skill terverifikasi dapat dialihkan; ${gapAnalysis.readinessStatus}.`,
        validationRequirements,
        trace: gapAnalysis.trace,
      };

      return { employee, match };
    })
    .sort((a, b) => b.match.matchScorePct - a.match.matchScorePct);
}

export function computeSampleRollups(
  employees: SyntheticEmployee[] = SYNTHETIC_EMPLOYEES
) {
  const totalSample = employees.length;
  const matchedIds = employees.filter(
    (e) => e.reconciliationStatus === 'Cocok di 3 Sistem'
  ).length;
  const partialIds = employees.filter(
    (e) => e.reconciliationStatus === 'Cocok Sebagian (ID LMS Belum Terhubung)'
  ).length;
  const unreconciledIds = employees.filter(
    (e) => e.reconciliationStatus === 'ID Legacy Belum Terekonsiliasi'
  ).length;

  const allEvidence = employees.flatMap((e) => e.skillEvidence);
  const verifiedEv = allEvidence.filter(
    (ev) => ev.validationStatus === 'Terverifikasi'
  ).length;
  const needValidationEv = allEvidence.filter(
    (ev) => ev.validationStatus === 'Perlu Validasi'
  ).length;
  const missingEv = allEvidence.filter(
    (ev) => ev.validationStatus === 'Data Belum Tersedia'
  ).length;

  const pilotActivities = WORK_ACTIVITIES.slice(0, 10);
  const automatableActivities = pilotActivities.filter(
    (a) => a.exposureClass === 'Automatable'
  );
  const augmentedActivities = pilotActivities.filter(
    (a) => a.exposureClass === 'AI-Augmented'
  );
  const humanActivities = pilotActivities.filter(
    (a) => a.exposureClass === 'Human-Essential'
  );

  return {
    totalSample,
    matchedIds,
    partialIds,
    unreconciledIds,
    allEvidenceCount: allEvidence.length,
    verifiedEv,
    needValidationEv,
    missingEv,
    automatableCount: automatableActivities.length,
    augmentedCount: augmentedActivities.length,
    humanCount: humanActivities.length,
    automatableVolumePct: automatableActivities.reduce(
      (s, a) => s + a.workVolumeSharePct,
      0
    ),
    augmentedVolumePct: augmentedActivities.reduce(
      (s, a) => s + a.workVolumeSharePct,
      0
    ),
    humanVolumePct: humanActivities.reduce((s, a) => s + a.workVolumeSharePct, 0),
  };
}
