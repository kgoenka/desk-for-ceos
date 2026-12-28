import React from 'react';
import { formatInr } from '../config/brand';

export interface QuickPillOption {
  id: string;
  label: string;
  active: boolean;
  onClick: () => void;
}

interface QuickDimensionPillsProps {
  label?: string;
  pills: QuickPillOption[];
  livePriceInr: number;
  includeGst: boolean;
}

export const QuickDimensionPills: React.FC<QuickDimensionPillsProps> = ({
  label = 'QUICK SPAN & WING PRESETS',
  pills,
  livePriceInr,
  includeGst,
}) => {
  return (
    <div className="p-3.5 bg-[var(--bg-elevated)] border hairline-border flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-mono-spec uppercase tracking-wider text-[#9E7B42] mr-2">
          {label}
        </span>
        {pills.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={p.onClick}
            className={`px-2.5 py-1 text-[11px] font-mono-spec border transition cursor-pointer ${
              p.active
                ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                : 'bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hairline-border hover:border-[#9E7B42]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="text-xs font-mono-spec">
        <span className="text-[var(--ink-tertiary)] mr-1.5">Live Spec:</span>
        <strong className="text-sm text-[var(--ink-primary)]">
          {formatInr(livePriceInr, includeGst)}
        </strong>
        <span className="text-[10px] text-[#9E7B42] ml-1">
          {includeGst ? 'Incl. 18% GST' : 'Excl. GST'}
        </span>
      </div>
    </div>
  );
};
