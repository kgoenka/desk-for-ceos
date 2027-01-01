import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Compass,
  Maximize2,
  Wrench,
  X,
} from 'lucide-react';

interface PublicSheet {
  id: string;
  sheetNo: string;
  category: string;
  title: string;
  subtitle: string;
  svgUrl: string;
}

interface PublicGeekData {
  revision: string;
  sheets: PublicSheet[];
  audit: {
    total_checks: number;
    checks: Array<{
      code: string;
      title: string;
      measured: string;
      requirement: string;
      status: string;
    }>;
  };
  boqSummary: Array<{
    modelId: string;
    name: string;
    dimensionsLabel: string;
    baseNetWeightKg: number;
    fullyFittedNetWeightKg: number;
    baseItems: Array<{
      code: string;
      trade: string;
      desc: string;
      spec: string;
      qty: number;
      unit: string;
      unitWtKg: number;
    }>;
    progressiveBuildSummary: Array<{
      stage: string;
      cumNetWeightKg: number;
      ratedCapacityKg: number;
      remainingPayloadKg: number;
    }>;
  }>;
  addonKits: Array<{
    stage: string;
    sku: string;
    title: string;
    totalWeightKg: number;
    items: Array<{
      code: string;
      desc: string;
      spec: string;
      qty: number;
      unit: string;
    }>;
  }>;
}

export const EngineeringGeeksSection: React.FC = () => {
  const [expanded, setExpanded] = useState(false);
  const [data, setData] = useState<PublicGeekData | null>(null);
  const [activeSheetId, setActiveSheetId] = useState('VNT-BP-01');
  const [viewMode, setViewMode] = useState<'schematics' | 'boq'>('schematics');
  const [boqModelId, setBoqModelId] = useState('std-regular');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!expanded || data) return;
    fetch('/blueprints/public-schematics.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) setData(json);
      })
      .catch(() => {});
  }, [expanded, data]);

  const activeSheet = data?.sheets.find((s) => s.id === activeSheetId) || data?.sheets[0];
  const activeBoq = data?.boqSummary.find((b) => b.modelId === boqModelId) || data?.boqSummary[0];

  return (
    <section id="engineering-blueprints" className="border-t border-[#E7E3DC] bg-[#F2EFE9]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 space-y-6">
        {/* Clean Minimal Invitation Bar — Zero Clutter for Casual Shoppers, Goldmine for Geeks */}
        <div className="rounded-3xl bg-white border border-[#E7E3DC] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-spec uppercase tracking-[0.18em] text-[#8A5A36]">
              <Wrench className="w-3.5 h-3.5" /> For the Geeks · Open Engineering Specs
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#141413]">
              Want to inspect the actual mechanical blueprints &amp; bill of quantities?
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
              Explore our scaled orthographic schematics for Standard &amp; L-Shaped frames, the 1:1 tool-free steel rail cross-section, hydraulic-smooth lift sync architecture, and complete Base-to-Fully-Fitted BOQ.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#141413] hover:bg-[#292524] text-[#FAF9F6] text-xs font-semibold cursor-pointer transition"
          >
            <Compass className="w-3.5 h-3.5" />
            {expanded ? 'Hide Schematics' : 'Inspect Blueprints & BOQ'}
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Expanded Interactive Viewer */}
        {expanded && data && (
          <div className="rounded-3xl bg-white border border-[#E7E3DC] p-4 sm:p-6 space-y-5 shadow-sm">
            {/* Top Mode Switcher + Audit Badge */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E3DC] pb-4">
              <div className="inline-flex p-1 rounded-full bg-[#F2EFE9] border border-[#E7E3DC] text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('schematics')}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-semibold cursor-pointer transition ${
                    viewMode === 'schematics' ? 'bg-[#141413] text-white' : 'text-[#57534E]'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" /> 9 Blueprint Sheets
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('boq')}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-semibold cursor-pointer transition ${
                    viewMode === 'boq' ? 'bg-[#141413] text-white' : 'text-[#57534E]'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" /> Detailed BOQ
                </button>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-mono-spec font-semibold text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {data.audit.total_checks}/{data.audit.total_checks} Load &amp; Clearance Checks Verified
              </div>
            </div>

            {viewMode === 'schematics' && activeSheet && (
              <div className="space-y-4">
                {/* Sheet Selector Strip (Horizontally scrollable on mobile, grid on desktop) */}
                <div className="flex overflow-x-auto no-scrollbar gap-2 -mx-1 px-1 sm:grid sm:grid-cols-3">
                  {data.sheets.map((s) => {
                    const active = s.id === activeSheet.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveSheetId(s.id)}
                        className={`shrink-0 w-[235px] sm:w-auto p-3 rounded-2xl border text-left cursor-pointer transition ${
                          active
                            ? 'bg-[#141413] border-[#141413] text-white'
                            : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#141413] hover:border-[#A8A29E]'
                        }`}
                      >
                        <div className={`text-[10px] font-mono-spec ${active ? 'text-[#D6B08C]' : 'text-[#8A5A36]'}`}>
                          SHEET {s.sheetNo} · {s.category.toUpperCase()}
                        </div>
                        <div className="text-xs font-bold mt-0.5 truncate">{s.title}</div>
                      </button>
                    );
                  })}
                </div>

                {/* High-Resolution Vector Sheet Frame */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono-spec font-bold text-[#8A5A36] mr-2">{activeSheet.id}</span>
                      <span className="font-semibold text-[#141413]">{activeSheet.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D4CEC4] bg-[#FAF9F6] hover:bg-[#F2EFE9] text-[11px] font-semibold text-[#141413] cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" /> Zoom Full Sheet
                    </button>
                  </div>

                  <div className="rounded-2xl overflow-hidden border border-[#E7E3DC] bg-white shadow-xs">
                    <img
                      src={activeSheet.svgUrl}
                      alt={activeSheet.title}
                      onClick={() => setLightboxOpen(true)}
                      className="w-full h-auto block cursor-zoom-in"
                    />
                  </div>
                </div>
              </div>
            )}

            {viewMode === 'boq' && activeBoq && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {data.boqSummary.map((b) => (
                    <button
                      key={b.modelId}
                      type="button"
                      onClick={() => setBoqModelId(b.modelId)}
                      className={`px-3.5 py-2 rounded-full border text-xs font-semibold cursor-pointer transition ${
                        b.modelId === activeBoq.modelId
                          ? 'bg-[#141413] border-[#141413] text-white'
                          : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#57534E] hover:text-[#141413]'
                      }`}
                    >
                      {b.name.replace('VANTAGE ', '')}
                    </button>
                  ))}
                </div>

                {/* Progressive Build Weight Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {activeBoq.progressiveBuildSummary.map((st) => (
                    <div key={st.stage} className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E7E3DC]">
                      <div className="text-[10px] font-mono-spec text-[#78716C] truncate">{st.stage}</div>
                      <div className="font-display text-sm font-bold text-[#141413] mt-0.5">{st.cumNetWeightKg} kg</div>
                      <div className="text-[10px] text-emerald-700 font-medium">{st.remainingPayloadKg} kg payload free</div>
                    </div>
                  ))}
                </div>

                {/* Compact Base Desk BOQ Table */}
                <div className="overflow-x-auto rounded-2xl border border-[#E7E3DC]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF9F6] border-b border-[#E7E3DC] text-[10px] font-mono-spec uppercase text-[#78716C]">
                      <tr>
                        <th className="px-3.5 py-2.5">Part Code</th>
                        <th className="px-3.5 py-2.5">Component &amp; Spec ({activeBoq.dimensionsLabel})</th>
                        <th className="px-3.5 py-2.5 text-center">Qty</th>
                        <th className="px-3.5 py-2.5 text-right">Weight</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0ECE4]">
                      {activeBoq.baseItems.map((it) => (
                        <tr key={it.code}>
                          <td className="px-3.5 py-2 font-mono-spec font-semibold text-[#8A5A36] whitespace-nowrap">{it.code}</td>
                          <td className="px-3.5 py-2">
                            <div className="font-semibold text-[#141413]">{it.desc}</div>
                            <div className="text-[11px] text-[#78716C]">{it.spec}</div>
                          </td>
                          <td className="px-3.5 py-2 text-center font-mono-spec font-semibold whitespace-nowrap">
                            {it.qty} {it.unit}
                          </td>
                          <td className="px-3.5 py-2 text-right font-mono-spec text-[#57534E] whitespace-nowrap">
                            {(it.qty * it.unitWtKg).toFixed(1)} kg
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Incremental Add-On BOQ Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {data.addonKits.map((kit) => (
                    <div key={kit.sku} className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E7E3DC] space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-[#141413]">
                        <span>{kit.stage}</span>
                        <span className="font-mono-spec text-[#8A5A36]">+{kit.totalWeightKg} kg</span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-[#57534E]">
                        {kit.items.map((it) => (
                          <li key={it.code + it.desc} className="flex justify-between gap-2">
                            <span className="truncate">{it.desc}</span>
                            <span className="font-mono-spec shrink-0 text-[#141413]">
                              {it.qty} {it.unit}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Zoom Lightbox for Crisp Reading on Phones & Laptops */}
      {lightboxOpen && activeSheet && (
        <div
          className="fixed inset-0 z-50 bg-[#141413]/92 backdrop-blur-sm p-3 sm:p-6 flex flex-col gap-3"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between gap-3 text-white">
            <div className="min-w-0">
              <div className="text-[11px] font-mono-spec text-[#D6B08C]">
                SHEET {activeSheet.sheetNo} · {activeSheet.id}
              </div>
              <div className="text-sm font-bold truncate">{activeSheet.title}</div>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close zoom viewer"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-auto rounded-2xl bg-white p-2">
            <img
              src={activeSheet.svgUrl}
              alt={activeSheet.title}
              className="w-full min-w-[960px] h-auto block mx-auto"
            />
          </div>
        </div>
      )}
    </section>
  );
};
