import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, ShieldAlert, X } from 'lucide-react';
import { DATA_SOURCE_AUDITS } from '../../data/workforceData';
import { USER_ROLES } from '../../data/rbacConfig';
import { getRoleById } from '../../data/analyticsEngine';
import { RegionalUnit, SyntheticEmployee, UserRoleId } from '../../types/workforce';
import { StatusBadge, TransparencyBadge } from '../ui/Primitives';

interface GovernanceModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: 'governance' | 'audit';
  activeRole: UserRoleId;
  hrUnitScope: RegionalUnit;
  employees: SyntheticEmployee[];
}

export const GovernanceModal: React.FC<GovernanceModalProps> = ({
  open,
  onClose,
  initialTab = 'governance',
  activeRole,
  hrUnitScope,
  employees,
}) => {
  const [tab, setTab] = useState<'governance' | 'audit'>(initialTab);
  const [reconcileFilter, setReconcileFilter] = useState<string>('ALL');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const roleConfig = USER_ROLES[activeRole];

  // Scope visible individual records strictly by RBAC
  const isUnitScoped = activeRole === 'regional-hr' || activeRole === 'line-manager';
  const scopedEmployees = isUnitScoped
    ? employees.filter((e) => e.regionalUnit === hrUnitScope)
    : activeRole === 'employee'
      ? employees.filter((e) => e.employeeId === 'EMP-JB-0104')
      : roleConfig.canViewIndividualProfiles
        ? employees
        : [];

  const filteredEmployees = scopedEmployees.filter(
    (e) => reconcileFilter === 'ALL' || e.reconciliationStatus === reconcileFilter
  );

  // Aggregate summary by regional unit for aggregate-only roles (director, union, board)
  const units: RegionalUnit[] = [
    'Unit Distribusi Jawa-Bali',
    'Unit Transmisi & Metering Sumatra',
    'Unit Operasi Kalimantan-Sulawesi',
  ];

  const aggregateByUnit = units.map((unit) => {
    const list = employees.filter((e) => e.regionalUnit === unit);
    const full = list.filter((e) => e.reconciliationStatus === 'Cocok di 3 Sistem').length;
    const partial = list.filter(
      (e) => e.reconciliationStatus === 'Cocok Sebagian (ID LMS Belum Terhubung)'
    ).length;
    const legacy = list.filter(
      (e) => e.reconciliationStatus === 'ID Legacy Belum Terekonsiliasi'
    ).length;
    return { unit, total: list.length, full, partial, legacy };
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="governance-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 gap-4">
          <div>
            <p className="text-xs font-medium text-sky-800">
              Tata Kelola Data & System Architecture · Peran: {roleConfig.label}
            </p>
            <h2 id="governance-modal-title" className="text-base font-semibold text-[#0B172A]">
              Project Meridian — Batasan Sistem & Audit Kualitas Data
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex p-1 bg-slate-200/70 rounded-md">
              <button
                type="button"
                onClick={() => setTab('governance')}
                className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap ${
                  tab === 'governance'
                    ? 'bg-white text-[#0B172A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Batasan Sistem
              </button>
              <button
                type="button"
                onClick={() => setTab('audit')}
                className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap ${
                  tab === 'audit'
                    ? 'bg-white text-[#0B172A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Audit Sumber & ID
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70"
              aria-label="Tutup dialog tata kelola"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5 text-xs text-slate-700 leading-relaxed">
          {tab === 'governance' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                  <p className="font-semibold text-[#0B172A] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>Lapisan Intelijen Ringan (Lightweight Layer)</span>
                  </p>
                  <ul className="space-y-1.5">
                    <li>• Berjalan di atas SAP SuccessFactors, Moodle LMS, dan dokumen SOP tanpa menggantikannya.</li>
                    <li>• Menggunakan ekstrak read-only yang diotorisasi (bergantung persetujuan & kelayakan).</li>
                    <li>• Memisahkan secara tegas <strong>Data Terverifikasi</strong>, <strong>Hasil Analisis</strong>, dan <strong>Data Simulasi</strong>.</li>
                  </ul>
                </div>

                <div className="p-4 bg-rose-50/50 border border-rose-200 rounded-md space-y-2">
                  <p className="font-semibold text-rose-900 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0" />
                    <span>Pengecualian Mutlak</span>
                  </p>
                  <ul className="space-y-1.5 text-rose-950">
                    <li>• <strong>Oracle Payroll di luar cakupan secara ketat:</strong> nol data gaji, tunjangan, atau kompensasi.</li>
                    <li>• Tidak menggantikan HRIS, sistem absensi, penggajian, atau LMS operasional.</li>
                    <li>• Penilaian kinerja pra-2023 dikecualikan karena perubahan skala historis antar wilayah.</li>
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h3 className="font-semibold text-[#0B172A] mb-1.5">
                  Pendukung Keputusan & Kontrol Akses Berbasis Peran (RBAC)
                </h3>
                <p>
                  Platform tidak memutuskan PHK, promosi, penempatan final, kelayakan kerja, maupun perubahan kompensasi. Angka <strong>4.200 roles&apos; worth of work</strong> menunjukkan estimasi volume pekerjaan yang berubah dalam 18 bulan—<strong>bukan</strong> 4.200 karyawan dan <strong>bukan</strong> target pengurangan tenaga kerja. Akses data individual dibatasi ketat berdasarkan peran pengguna.
                </p>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-[#0B172A] mb-2">
                  Audit Sumber Data Perusahaan
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2 px-3 font-medium">Sistem Sumber</th>
                        <th className="py-2 px-3 font-medium">Kelengkapan</th>
                        <th className="py-2 px-3 font-medium">Status</th>
                        <th className="py-2 px-3 font-medium">Keterbatasan Utama</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {DATA_SOURCE_AUDITS.map((src) => (
                        <tr key={src.id} className={src.excluded ? 'bg-rose-50/40' : ''}>
                          <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                            {src.systemName}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular whitespace-nowrap">
                            {src.completenessPct !== null ? `${src.completenessPct}%` : 'Dikecualikan'}
                          </td>
                          <td className="py-2.5 px-3">
                            {src.excluded ? (
                              <span className="px-2 py-0.5 text-[11px] font-semibold text-rose-800 bg-rose-100 border border-rose-300 rounded">
                                Di Luar Cakupan
                              </span>
                            ) : (
                              <StatusBadge status={src.validationStatus} />
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {src.knownLimitations[0]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {roleConfig.canViewIndividualProfiles ? (
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-[#0B172A]">
                        Status Rekonsiliasi ID (
                        {isUnitScoped
                          ? `Cakupan ${hrUnitScope}`
                          : activeRole === 'employee'
                            ? 'Profil Pribadi Saya'
                            : 'Seluruh Sampel Pilot'}
                        )
                      </h3>
                      <TransparencyBadge label="Data Simulasi" />
                    </div>
                    {activeRole !== 'employee' && (
                      <select
                        value={reconcileFilter}
                        onChange={(e) => setReconcileFilter(e.target.value)}
                        aria-label="Filter status rekonsiliasi ID"
                        className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded"
                      >
                        <option value="ALL">Semua Status ({scopedEmployees.length})</option>
                        <option value="Cocok di 3 Sistem">Cocok di 3 Sistem</option>
                        <option value="Cocok Sebagian (ID LMS Belum Terhubung)">
                          Cocok Sebagian (LMS Belum Terhubung)
                        </option>
                        <option value="ID Legacy Belum Terekonsiliasi">
                          ID Legacy Belum Terekonsiliasi
                        </option>
                      </select>
                    )}
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-md max-h-56 overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                        <tr>
                          <th className="py-2 px-3 font-medium">ID & Nama</th>
                          <th className="py-2 px-3 font-medium">Unit Regional</th>
                          <th className="py-2 px-3 font-medium">Judul SAP Mentah</th>
                          <th className="py-2 px-3 font-medium">Peran Terstandardisasi</th>
                          <th className="py-2 px-3 font-medium">Rekonsiliasi ID</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredEmployees.map((emp) => (
                          <tr key={emp.employeeId}>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span className="font-mono-tabular font-semibold text-slate-900">
                                {emp.employeeId}
                              </span>
                              <span className="block text-[11px] text-slate-600">{emp.fullName}</span>
                            </td>
                            <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                              {emp.regionalUnit}
                            </td>
                            <td className="py-2 px-3 text-slate-700">&ldquo;{emp.rawSapTitle}&rdquo;</td>
                            <td className="py-2 px-3 font-medium text-slate-900">
                              {getRoleById(emp.currentRoleId).normalizedTitle}
                            </td>
                            <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                              {emp.reconciliationStatus}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-[#0B172A]">
                      Ringkasan Agregat Rekonsiliasi ID per Unit Regional ({employees.length} Sampel)
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                      <Lock className="w-3 h-3" />
                      <span>Data individual disembunyikan untuk peran {roleConfig.label}</span>
                    </span>
                  </div>
                  <div className="overflow-x-auto border border-slate-200 rounded-md">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="py-2 px-3 font-medium">Unit Regional</th>
                          <th className="py-2 px-3 font-medium text-right">Total Sampel</th>
                          <th className="py-2 px-3 font-medium text-right">Cocok 3 Sistem</th>
                          <th className="py-2 px-3 font-medium text-right">Cocok Sebagian</th>
                          <th className="py-2 px-3 font-medium text-right">Belum Terekonsiliasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {aggregateByUnit.map((row) => (
                          <tr key={row.unit}>
                            <td className="py-2.5 px-3 font-medium text-slate-900">{row.unit}</td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular">{row.total}</td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular text-teal-700 font-semibold">
                              {row.full}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular text-amber-700">
                              {row.partial}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular text-rose-700">
                              {row.legacy}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-white bg-[#0B172A] hover:bg-slate-800 rounded-md"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
