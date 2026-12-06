import React, { useEffect } from 'react';
import { Database, FileText, Info, Scale, ShieldCheck, X } from 'lucide-react';
import { EvidenceTrace } from '../../types/workforce';
import {
  ConfidenceLabel,
  StatusBadge,
  TransparencyBadge,
} from '../ui/Primitives';

interface EvidenceDrawerProps {
  trace: EvidenceTrace | null;
  onClose: () => void;
}

export const EvidenceDrawer: React.FC<EvidenceDrawerProps> = ({ trace, onClose }) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (trace) {
      window.addEventListener('keydown', handleKey);
    }
    return () => window.removeEventListener('keydown', handleKey);
  }, [trace, onClose]);

  if (!trace) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50">
          <div>
            <p className="text-xs font-medium text-sky-800">
              Transparansi Data & Penelusuran Bukti
            </p>
            <h2
              id="evidence-drawer-title"
              className="mt-0.5 text-base font-semibold text-[#0B172A]"
            >
              {trace.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            aria-label="Tutup panel bukti"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="pb-5 border-b border-slate-200">
            <p className="text-xs font-medium text-slate-500">Keluaran Analitik</p>
            <p className="mt-1 text-base font-semibold text-[#0B172A] tabular-nums">
              {trace.metricOrOutput}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <TransparencyBadge label={trace.transparencyLabel} />
              <StatusBadge status={trace.validationStatus} />
              <ConfidenceLabel level={trace.confidence} />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Data Pendukung</span>
            </div>
            <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
              {trace.supportingData.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="text-slate-400 select-none">•</span>
                  <span className="leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Database className="w-4 h-4 text-slate-500" />
              <span>Sumber Data & Batasan Ekstraksi</span>
            </div>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">{trace.dataSource}</p>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Scale className="w-4 h-4 text-slate-500" />
              <span>Dasar Perhitungan & Metode Penilaian</span>
            </div>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">
              {trace.calculationMethod}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Info className="w-4 h-4 text-amber-700" />
              <span>Keterbatasan & Pengecualian</span>
            </div>
            <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
              {trace.limitations.map((lim, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="text-amber-600 select-none">•</span>
                  <span className="leading-relaxed">{lim}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0B172A]">
              <ShieldCheck className="w-4 h-4 text-sky-700" />
              <span>Batasan Keputusan Manusia</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              {trace.governanceNote ??
                'Wawasan ini membantu pimpinan Human Capital merencanakan validasi dan pelatihan ulang. Sistem tidak mengambil keputusan otomatis terkait PHK, promosi, kelayakan kerja, maupun penempatan final.'}
            </p>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Oracle Payroll dikecualikan · Data prototipe fiktif
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-white bg-[#0B172A] hover:bg-slate-800 rounded-md transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
