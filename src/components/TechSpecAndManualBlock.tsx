import React from 'react';
import { FileDown } from 'lucide-react';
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

  return (
    <section className="p-6 sm:p-8 bg-[var(--bg-elevated)] border hairline-border space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline-border pb-5">
        <div>
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            Architectural &amp; Physical Data Ledger · {skuCode}
          </div>
          <h2 className="font-display text-3xl">
            Technical Specifications &amp; Cabin Assembly Protocol
          </h2>
        </div>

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
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider hover:bg-[#2C2722] transition cursor-pointer"
        >
          <FileDown className="w-4 h-4 text-[#C59B57]" />
          Download Technical Datasheet &amp; Assembly Manual (PDF)
        </button>
      </div>

      {/* Two-Column Physical Data Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-xs">
        {specs.map((row, idx) => (
          <div
            key={idx}
            className="py-2.5 border-b hairline-border flex items-baseline justify-between gap-4"
          >
            <span className="text-[var(--ink-secondary)] font-medium">{row.label}</span>
            <span className="font-mono-spec text-right text-[var(--ink-primary)]">{row.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
};
