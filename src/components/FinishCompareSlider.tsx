import React, { useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { DESK_SURFACE_MATERIALS, type MaterialId } from '../data/catalog';

const SURFACE_VISUAL_GRADIENTS: Record<string, { bg: string; grain: string; sheen: string }> = {
  'cp-teak': {
    bg: 'linear-gradient(125deg, #A77442 0%, #8E5E31 48%, #B27E4B 100%)',
    grain:
      'repeating-linear-gradient(8deg, rgba(58,33,12,0.16) 0px, rgba(58,33,12,0.16) 2px, transparent 2px, transparent 9px)',
    sheen: 'Coorg Beeswax Satin · 8–10% EMC Seasoned Nagpur CP Teak',
  },
  sheesham: {
    bg: 'linear-gradient(125deg, #653E28 0%, #452616 52%, #71462E 100%)',
    grain:
      'repeating-linear-gradient(11deg, rgba(24,11,5,0.28) 0px, rgba(24,11,5,0.28) 3px, transparent 3px, transparent 11px)',
    sheen: 'Deep Marwar Heartwood Mineral Streaking · Kiln-Dried Sheesham',
  },
  'malabar-rosewood': {
    bg: 'linear-gradient(125deg, #542B20 0%, #341811 50%, #613225 100%)',
    grain:
      'repeating-linear-gradient(6deg, rgba(18,6,4,0.3) 0px, rgba(18,6,4,0.3) 2px, transparent 2px, transparent 8px)',
    sheen: 'Book-Matched 1.5 mm Crown Veneer over 21-Ply IS:710 Gurjan Core',
  },
  'afx-obsidian': {
    bg: 'linear-gradient(135deg, #1A1A1D 0%, #131315 55%, #202024 100%)',
    grain: 'radial-gradient(circle at 30% 40%, rgba(255,255,255,0.03), transparent 65%)',
    sheen: '< 2 GU Electron-Beam Super-Matte · Obsidian Basalt (#161617)',
  },
  'afx-anthracite': {
    bg: 'linear-gradient(135deg, #2B2C30 0%, #222327 55%, #32343A 100%)',
    grain: 'radial-gradient(circle at 70% 40%, rgba(255,255,255,0.04), transparent 65%)',
    sheen: '< 2 GU Electron-Beam Super-Matte · Deccan Anthracite (#252629)',
  },
  'afx-chalk': {
    bg: 'linear-gradient(135deg, #F3F0E9 0%, #E7E2D8 55%, #F7F5F0 100%)',
    grain: 'radial-gradient(circle at 50% 50%, rgba(24,22,20,0.03), transparent 70%)',
    sheen: '< 2 GU Anti-Fingerprint Architectural Chalk · Ranakpur Chalk',
  },
};

export const FinishCompareSlider: React.FC<{
  defaultLeft?: MaterialId;
  defaultRight?: MaterialId;
}> = ({ defaultLeft = 'cp-teak', defaultRight = 'afx-anthracite' }) => {
  const { catalog } = useSite();
  const [leftMat, setLeftMat] = useState<MaterialId>(defaultLeft);
  const [rightMat, setRightMat] = useState<MaterialId>(defaultRight);
  const [splitPct, setSplitPct] = useState(52);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientX = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(8, Math.min(92, pct)));
  };

  const leftSpec = catalog.materials[leftMat];
  const rightSpec = catalog.materials[rightMat];
  const leftVis = SURFACE_VISUAL_GRADIENTS[leftMat] || SURFACE_VISUAL_GRADIENTS['cp-teak'];
  const rightVis = SURFACE_VISUAL_GRADIENTS[rightMat] || SURFACE_VISUAL_GRADIENTS['afx-anthracite'];

  return (
    <section className="p-6 sm:p-8 bg-[var(--bg-elevated)] border hairline-border space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            Interactive Material Lab · Drag Brass Divider to Compare
          </div>
          <h2 className="font-display text-3xl">
            Side-by-Side Surface, Grain &amp; Moradabad Brass Contrast
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div>
            <span className="font-mono-spec text-[10px] uppercase text-[var(--ink-tertiary)] mr-1.5">
              Finish A (Left):
            </span>
            <select
              value={leftMat}
              onChange={(e) => setLeftMat(e.target.value as MaterialId)}
              className="px-2.5 py-1.5 bg-[var(--bg-canvas)] border hairline-border font-medium"
            >
              {DESK_SURFACE_MATERIALS.map((m) => (
                <option key={m} value={m}>
                  {catalog.materials[m]?.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="font-mono-spec text-[10px] uppercase text-[var(--ink-tertiary)] mr-1.5">
              Finish B (Right):
            </span>
            <select
              value={rightMat}
              onChange={(e) => setRightMat(e.target.value as MaterialId)}
              className="px-2.5 py-1.5 bg-[var(--bg-canvas)] border hairline-border font-medium"
            >
              {DESK_SURFACE_MATERIALS.map((m) => (
                <option key={m} value={m}>
                  {catalog.materials[m]?.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Interactive Split-Curtain Viewport */}
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) updateFromClientX(e.clientX);
        }}
        className="relative h-64 sm:h-72 w-full overflow-hidden border hairline-border select-none cursor-ew-resize"
      >
        {/* Right Finish Full Layer */}
        <div
          className="absolute inset-0"
          style={{ backgroundImage: `${rightVis.grain}, ${rightVis.bg}` }}
        >
          {/* Reference Moradabad Brass Rotary Puck & 21-Ply Gurjan Edge Preview */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-4 border-[#232220] bg-gradient-to-br from-[#D6AE68] via-[#B48A45] to-[#8C682C] shadow-2xl flex items-center justify-center">
            <span className="text-[9px] font-mono-spec uppercase tracking-wider text-[#181614] font-semibold">
              Vidyut Brass
            </span>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-5 bg-[repeating-linear-gradient(0deg,#B78A56_0px,#B78A56_2px,#7A512D_2px,#7A512D_4px)] border-t border-black/30" />
          <div className="absolute bottom-8 right-4 px-3 py-1.5 bg-[#131210]/88 text-[#FAF8F3] text-xs font-mono-spec border border-white/15">
            {rightSpec?.name} · {rightVis.sheen}
          </div>
        </div>

        {/* Left Finish Clipped Layer */}
        <div
          className="absolute inset-0"
          style={{
            clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
            backgroundImage: `${leftVis.grain}, ${leftVis.bg}`,
          }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-4 border-[#232220] bg-gradient-to-br from-[#D6AE68] via-[#B48A45] to-[#8C682C] shadow-2xl flex items-center justify-center">
            <span className="text-[9px] font-mono-spec uppercase tracking-wider text-[#181614] font-semibold">
              Vidyut Brass
            </span>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-5 bg-[repeating-linear-gradient(0deg,#B78A56_0px,#B78A56_2px,#7A512D_2px,#7A512D_4px)] border-t border-black/30" />
          <div className="absolute bottom-8 left-4 px-3 py-1.5 bg-[#131210]/88 text-[#FAF8F3] text-xs font-mono-spec border border-white/15">
            {leftSpec?.name} · {leftVis.sheen}
          </div>
        </div>

        {/* Vertical Brushed Moradabad Brass Handle */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-[#C59B57] shadow-[0_0_12px_rgba(0,0,0,0.6)]"
          style={{ left: `${splitPct}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#181614] text-[#FAF8F3] border-2 border-[#C59B57] flex items-center justify-center shadow-lg">
            <MoveHorizontal className="w-4 h-4 text-[#C59B57]" />
          </div>
        </div>
      </div>
    </section>
  );
};
