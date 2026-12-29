import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FileDown } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import {
  openPrintableTechnicalDatasheetPdf,
  type TechSpecRow,
} from '../lib/generateManualPdf';

interface TechSpecAndManualBlockProps {
  productTitle: string;
  skuCode: string;
  hsn: '940330' | '940130';
  priceExclGstInr: number;
  specs: TechSpecRow[];
  assemblySteps: string[];
}

export const TechSpecAndManualBlock: React.FC<TechSpecAndManualBlockProps> = ({
  productTitle,
  skuCode,
  hsn,
  priceExclGstInr,
  specs,
  assemblySteps,
}) => {
  const { brand } = useSite();
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="bg-[var(--bg-elevated)] border hairline-border">
      <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <div className="p-1.5 border hairline-border bg-[var(--bg-canvas)] group-hover:border-[#9E7B42]">
            {expanded ? (
              <ChevronUp className="w-4 h-4 text-[#9E7B42]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#9E7B42]" />
            )}
          </div>
          <div>
            <h2 className="font-display text-2xl text-[var(--ink-primary)]">
              Full Dimensions, Materials &amp; Spec Sheet
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              {expanded
                ? 'Showing complete product specifications'
                : 'Optional — expand to view exact measurements, materials & HSN code'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            openPrintableTechnicalDatasheetPdf({
              brand,
              productTitle,
              skuCode,
              hsn,
              priceExclGstInr,
              specs,
              assemblySteps,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 border hairline-border bg-[var(--bg-canvas)] hover:border-[#9E7B42] text-xs font-medium transition cursor-pointer"
        >
          <FileDown className="w-4 h-4 text-[#9E7B42]" />
          Download Spec Sheet (PDF)
        </button>
      </div>

      {expanded && (
        <div className="px-5 sm:px-6 pb-6 pt-2 border-t hairline-border grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-xs">
          {specs.map((row, idx) => (
            <div
              key={idx}
              className="py-2.5 border-b hairline-border flex items-baseline justify-between gap-4"
            >
              <span className="text-[var(--ink-secondary)] font-medium">{row.label}</span>
              <span className="text-right text-[var(--ink-primary)]">{row.value}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
