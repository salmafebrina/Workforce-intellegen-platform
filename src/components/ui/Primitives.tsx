import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Eye,
  HelpCircle,
  Info,
  Lock,
  Search,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  ConfidenceLevel,
  DataTransparencyLabel,
  EvidenceTrace,
  ExposureClass,
  ValidationStatus,
} from '../../types/workforce';

export const TransparencyBadge: React.FC<{ label: DataTransparencyLabel }> = ({ label }) => {
  const styles: Record<DataTransparencyLabel, string> = {
    'Data Terverifikasi': 'text-emerald-800',
    'Hasil Analisis': 'text-sky-800',
    'Data Simulasi': 'text-slate-600',
  };

  return (
    <span className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${styles[label]}`}>
      {label}
    </span>
  );
};

export const StatusBadge: React.FC<{
  status: ValidationStatus | ExposureClass | string;
}> = ({ status }) => {
  const styles: Record<string, { box: string; icon: React.ReactNode }> = {
    Terverifikasi: {
      box: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />,
    },
    'Terpenuhi (Terverifikasi)': {
      box: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />,
    },
    'Disetujui Direktur HC': {
      box: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />,
    },
    Selesai: {
      box: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />,
    },
    'Perlu Validasi': {
      box: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />,
    },
    'Menunggu Tinjauan': {
      box: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />,
    },
    Berjalan: {
      box: 'bg-sky-50 text-sky-900 border-sky-200',
      icon: <Info className="w-3.5 h-3.5 text-sky-700 shrink-0" />,
    },
    Terjadwal: {
      box: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: <HelpCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />,
    },
    'Perlu Revisi': {
      box: 'bg-rose-50 text-rose-800 border-rose-200',
      icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-700 shrink-0" />,
    },
    'Proficiency Gap': {
      box: 'bg-sky-50 text-sky-900 border-sky-200',
      icon: <Info className="w-3.5 h-3.5 text-sky-700 shrink-0" />,
    },
    'Data Belum Tersedia': {
      box: 'bg-rose-50 text-rose-800 border-rose-200',
      icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-700 shrink-0" />,
    },
    Automatable: {
      box: 'bg-rose-50 text-rose-800 border-rose-200',
      icon: <Cpu className="w-3.5 h-3.5 text-rose-700 shrink-0" />,
    },
    'AI-Augmented': {
      box: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />,
    },
    'Human-Essential': {
      box: 'bg-teal-50 text-teal-800 border-teal-200',
      icon: <UserCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" />,
    },
  };

  const config = styles[status] ?? {
    box: 'bg-slate-100 text-slate-800 border-slate-200',
    icon: <HelpCircle className="w-3.5 h-3.5 text-slate-600 shrink-0" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded border whitespace-nowrap shrink-0 ${config.box}`}
    >
      {config.icon}
      <span>{status}</span>
    </span>
  );
};

export const ConfidenceLabel: React.FC<{ level: ConfidenceLevel }> = ({ level }) => {
  const colorMap: Record<ConfidenceLevel, string> = {
    Tinggi: 'text-emerald-800',
    Sedang: 'text-amber-700',
    Rendah: 'text-rose-700',
  };

  return (
    <span className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${colorMap[level]}`}>
      Confidence: {level}
    </span>
  );
};

export const KpiCard: React.FC<{
  label: string;
  value: string;
  context: string;
  transparencyLabel: DataTransparencyLabel;
  trace?: EvidenceTrace;
  onInspect?: (trace: EvidenceTrace) => void;
  tone?: 'default' | 'caution' | 'risk' | 'teal';
}> = ({
  label,
  value,
  context,
  transparencyLabel,
  trace,
  onInspect,
  tone = 'default',
}) => {
  const valueTone =
    tone === 'risk'
      ? 'text-rose-700'
      : tone === 'caution'
        ? 'text-amber-700'
        : tone === 'teal'
          ? 'text-teal-700'
          : 'text-[#0B172A]';

  const clickable = Boolean(trace && onInspect);

  return (
    <div
      onClick={() => (trace && onInspect ? onInspect(trace) : undefined)}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={(e) => {
        if (clickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onInspect?.(trace!);
        }
      }}
      className={`bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between transition-colors ${
        clickable
          ? 'cursor-pointer hover:border-sky-300 hover:bg-slate-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600'
          : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium text-slate-500 leading-snug">{label}</p>
          {clickable && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 whitespace-nowrap shrink-0">
              <Eye className="w-3.5 h-3.5" />
              <span>Detail</span>
            </span>
          )}
        </div>
        <p className={`mt-1.5 text-2xl font-semibold tracking-tight tabular-nums ${valueTone}`}>
          {value}
        </p>
      </div>
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-slate-600 truncate">{context}</span>
        <TransparencyBadge label={transparencyLabel} />
      </div>
    </div>
  );
};

export const ProficiencyMeter: React.FC<{
  evidenced: number | null;
  required?: number;
  verified?: boolean;
}> = ({ evidenced, required, verified }) => {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex items-center gap-1" aria-label={`Level ${evidenced ?? 0} dari 5`}>
        {[1, 2, 3, 4, 5].map((lvl) => {
          const isFilled = evidenced !== null && lvl <= evidenced;
          const isTarget = required !== undefined && lvl === required;
          let bg = 'bg-slate-100 border-slate-200';
          if (isFilled) {
            bg = verified
              ? 'bg-teal-600 border-teal-700'
              : 'bg-amber-500 border-amber-600';
          } else if (required !== undefined && lvl <= required) {
            bg = 'bg-slate-200 border-slate-300';
          }
          return (
            <div
              key={lvl}
              className={`w-4 h-2.5 rounded-xs border relative ${bg} ${
                isTarget ? 'ring-1 ring-[#0B172A] ring-offset-1' : ''
              }`}
              title={`Level ${lvl}${isTarget ? ' (Target)' : ''}`}
            />
          );
        })}
      </div>
      <span className="text-xs font-mono-tabular text-slate-700 whitespace-nowrap">
        {evidenced !== null ? `L${evidenced}` : '—'}
        {required !== undefined ? ` / L${required}` : ''}
      </span>
    </div>
  );
};

export const GovernanceNotice: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <div className="bg-slate-100/80 border border-slate-200 rounded-lg px-4 py-2.5 text-xs text-slate-700 flex items-center gap-2.5">
    <Info className="w-4 h-4 text-slate-500 shrink-0" />
    <div>
      <span className="font-semibold text-slate-900">{title}: </span>
      <span>{children}</span>
    </div>
  </div>
);

export const RoleRestrictedNotice: React.FC<{
  roleLabel: string;
  title: string;
  reason: string;
}> = ({ roleLabel, title, reason }) => (
  <div className="bg-white border border-slate-200 rounded-lg p-6 text-center max-w-xl mx-auto my-6 space-y-2.5">
    <div className="w-10 h-10 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-700">
      <Lock className="w-5 h-5" />
    </div>
    <p className="text-xs font-medium text-sky-800">RBAC · {roleLabel}</p>
    <h3 className="text-base font-semibold text-[#0B172A]">{title}</h3>
    <p className="text-xs text-slate-600 leading-relaxed">{reason}</p>
  </div>
);

export const SearchInput: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  ariaLabel?: string;
  className?: string;
}> = ({ value, onChange, placeholder, ariaLabel, className = '' }) => (
  <div className={`relative ${className}`}>
    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel ?? placeholder}
      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
    />
  </div>
);

export const TablePagination: React.FC<{
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}> = ({ page, totalPages, totalItems, onPageChange }) => {
  if (totalItems === 0) return null;
  const safeTotal = Math.max(1, totalPages);

  return (
    <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs text-slate-600">
      <span className="tabular-nums">
        {totalItems} data · Halaman {page} dari {safeTotal}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Sebelumnya</span>
        </button>
        <button
          type="button"
          disabled={page >= safeTotal}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
        >
          <span>Berikutnya</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
