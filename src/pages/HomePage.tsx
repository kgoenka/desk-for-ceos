import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpDown,
  Cable,
  Check,
  Code2,
  Compass,
  Gamepad2,
  Layers,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import {
  DESK_FINISHES,
  formatInr,
  parseProductVariants,
  type DeskFinishId,
  type DeskShapeId,
  type DeskSizeId,
} from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';
import { EngineeringGeeksSection } from '../components/EngineeringGeeksSection';

interface HighlightItem {
  id: string;
  tag: string;
  title: string;
  spec: string;
  body: string;
  image: string;
  icon: React.ReactNode;
}

interface LifestylePersona {
  id: 'architect' | 'developer' | 'gamer';
  label: string;
  headline: string;
  summary: string;
  image: string;
  shapeId: DeskShapeId;
  sizeId: DeskSizeId;
  finishId: DeskFinishId;
  addonPreset: Array<{ productId: string; sku: string }>;
  equippedLabels: string[];
  icon: React.ReactNode;
}

const BASE_DESK_HIGHLIGHTS: HighlightItem[] = [
  {
    id: 'hydraulic',
    tag: '01 · HYDRAULIC HEIGHT ADJUSTMENT',
    title: 'Precision Hydraulic-Smooth Lift',
    spec: '650 – 1,250 mm · <45 dB · 4 Memory Presets',
    body: 'Flush edge-mounted OLED keypad glides silently between seated and standing posture at millimeter accuracy, with 4 saved heights and gyroscopic anti-collision.',
    image: '/images/desk/feature-hydraulic-lift.jpg',
    icon: <ArrowUpDown className="w-4 h-4 text-[#8A5A36]" />,
  },
  {
    id: 'cables',
    tag: '02 · CONCEALED CABLE TRAY',
    title: 'Zero Visible Wires Underneath',
    spec: 'Full-Length Steel Channel · Single Wall Cord',
    body: 'Power strips, chargers, and display cables sit inside a deep powder-coated steel tray beneath the rear edge — clean from every angle at any height.',
    image: '/images/desk/cable-tray.jpg',
    icon: <Cable className="w-4 h-4 text-[#8A5A36]" />,
  },
  {
    id: 'modular-rail',
    tag: '03 · MODULAR STEEL UNDER-FRAME',
    title: 'Tool-Free Quick-Release Rail',
    spec: 'Hand-Tightened Clamps · Zero Wood Drilling',
    body: 'Every underside add-on — CPU rack, file organizer, and sliding drawer — clamps directly onto the steel frame by hand. Attach, slide, or remove in seconds.',
    image: '/images/desk/feature-modular-rail.jpg',
    icon: <Wrench className="w-4 h-4 text-[#8A5A36]" />,
  },
  {
    id: 'frame-warranty',
    tag: '04 · STRUCTURAL BUILD & WARRANTY',
    title: '140–160 kg Load · 5-Year Warranty',
    spec: '30 mm Solid Top · Reinforced Welded Steel',
    body: 'Heavy-gauge gusseted steel crossbars eliminate wobble even at full standing height, backed by our 5-year comprehensive structural, lift, and electronics warranty.',
    image: '/images/desk/feature-load-frame.jpg',
    icon: <ShieldCheck className="w-4 h-4 text-[#8A5A36]" />,
  },
];

const LIFESTYLE_PERSONAS: LifestylePersona[] = [
  {
    id: 'architect',
    label: 'Architect',
    headline: 'Corner space for blueprints, scale models & CAD.',
    summary:
      'L-Shaped American Black Walnut pairs a dedicated drafting wing with a rail-mounted under-desk file organizer for A4 project folios and a suspended display arm.',
    image: '/images/desk/use-architect.jpg',
    shapeId: 'lshape',
    sizeId: 'xl',
    finishId: 'walnut',
    addonPreset: [
      { productId: 'addon-monitor-mount', sku: 'MOD-MON-SINGLE' },
      { productId: 'addon-file-rack', sku: 'MOD-FILE-BLK' },
    ],
    equippedLabels: ['L-Shaped · Black Walnut', 'Single Monitor Arm', 'Rail-Mounted File Rack'],
    icon: <Compass className="w-3.5 h-3.5" />,
  },
  {
    id: 'developer',
    label: 'Software Developer',
    headline: 'Dual floating screens, zero floor clutter.',
    summary:
      'Executive XL Natural Moso Bamboo mounts side-by-side horizontal and vertical displays on gas-spring arms, with the workstation suspended in the steel CPU rack below.',
    image: '/images/desk/use-developer.jpg',
    shapeId: 'standard',
    sizeId: 'xl',
    finishId: 'bamboo',
    addonPreset: [
      { productId: 'addon-monitor-mount', sku: 'MOD-MON-DUAL' },
      { productId: 'addon-cpu-rack', sku: 'MOD-CPU-BLK' },
      { productId: 'addon-utility-drawer', sku: 'MOD-DRW-BLK' },
    ],
    equippedLabels: ['Standard XL · Moso Bamboo', 'Dual Monitor Arm', 'Under-Desk CPU Rack', 'Sliding Utility Drawer'],
    icon: <Code2 className="w-3.5 h-3.5" />,
  },
  {
    id: 'gamer',
    label: 'Gamer',
    headline: 'Anti-glare Matte Obsidian with diffused bias light.',
    summary:
      'Zero-reflection Matte Obsidian Fenix holds a 34" curved display off the surface, suspends the full-tower rig off the floor in the steel CPU rack, and casts a soft rear RGB glow.',
    image: '/images/desk/use-gamer.jpg',
    shapeId: 'standard',
    sizeId: 'xl',
    finishId: 'obsidian',
    addonPreset: [
      { productId: 'addon-monitor-mount', sku: 'MOD-MON-SINGLE' },
      { productId: 'addon-cpu-rack', sku: 'MOD-CPU-BLK' },
      { productId: 'addon-rgb-lighting', sku: 'MOD-RGB-BAR' },
    ],
    equippedLabels: ['Standard XL · Matte Obsidian', 'Single Monitor Arm', 'Under-Desk CPU Rack', 'Diffused Ambient RGB'],
    icon: <Gamepad2 className="w-3.5 h-3.5" />,
  },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { cms, products, productsById } = useSite();
  const { includeGst, updateSetup, openProductDetail } = useSetupStore();

  const [activeFinish, setActiveFinish] = useState<DeskFinishId>('walnut');
  const [mobileShapeTab, setMobileShapeTab] = useState<DeskShapeId>('standard');
  const [activeHighlight, setActiveHighlight] = useState<string>('hydraulic');
  const [activePersona, setActivePersona] = useState<'architect' | 'developer' | 'gamer'>('architect');

  const finishObj = DESK_FINISHES.find((f) => f.id === activeFinish) || DESK_FINISHES[0];
  const standardDesk = productsById['desk-standard'];
  const lshapeDesk = productsById['desk-lshape'];
  const modularAddons = products.filter((p) => p.type === 'accessory' && p.active);

  const highlightObj =
    BASE_DESK_HIGHLIGHTS.find((h) => h.id === activeHighlight) || BASE_DESK_HIGHLIGHTS[0];
  const personaObj =
    LIFESTYLE_PERSONAS.find((p) => p.id === activePersona) || LIFESTYLE_PERSONAS[0];

  const handleConfigureWith = (patch: {
    shapeId?: DeskShapeId;
    sizeId?: DeskSizeId;
    finishId?: DeskFinishId;
    addonId?: string;
    addonPreset?: Array<{ productId: string; sku: string }>;
  }) => {
    const nextPatch: Record<string, any> = {};
    if (patch.shapeId) nextPatch.shapeId = patch.shapeId;
    if (patch.sizeId) nextPatch.sizeId = patch.sizeId;
    if (patch.finishId) nextPatch.finishId = patch.finishId;
    if (patch.addonPreset) {
      const map: Record<string, { productId: string; sku: string; qty: number }> = {};
      patch.addonPreset.forEach((item) => {
        map[item.productId] = { productId: item.productId, sku: item.sku, qty: 1 };
      });
      nextPatch.addons = map;
    } else if (patch.addonId) {
      const addonProd = productsById[patch.addonId];
      const firstVar = parseProductVariants(addonProd)[0];
      if (firstVar) {
        nextPatch.addons = {
          [patch.addonId]: { productId: patch.addonId, sku: firstVar.sku, qty: 1 },
        };
      }
    }
    updateSetup(nextPatch);
    navigate('/configure');
  };

  const shapeCards = [
    {
      shapeId: 'standard' as DeskShapeId,
      shortLabel: 'Standard',
      title: 'Standard Rectangular Desk',
      dims: '150 × 75 cm (Regular) · 180 × 80 cm (Executive XL)',
      legs: 'Dual-column hydraulic lift · 140 kg load capacity',
      price: (standardDesk?.basePriceInr || 54900) + finishObj.priceDeltaInr,
      image: finishObj.standardImage,
    },
    {
      shapeId: 'lshape' as DeskShapeId,
      shortLabel: 'L-Shaped',
      title: 'L-Shaped Executive Desk',
      dims: '160 × 140 cm (Studio L) · 180 × 160 cm (Executive L)',
      legs: 'Triple-column hydraulic lift · 160 kg load · Reversible Left/Right',
      price: (lshapeDesk?.basePriceInr || 79900) + finishObj.priceDeltaInr,
      image: finishObj.lshapeImage,
    },
  ];

  return (
    <div className="bg-[#FAF9F6] text-[#141413]">
      <SeoHead />

      {/* ================================================================= */}
      {/* 1. CLEAN ARCHITECTURAL HERO — SIMPLE & IMMEDIATE ON MOBILE        */}
      {/* ================================================================= */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-10 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-[11px] font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
              {cms.hero.Eyebrow || 'The Base Desk'}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#141413] leading-[1.08]">
              {cms.hero.Title || 'Solid natural surfaces. Precision motion beneath.'}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {cms.hero.Subtitle ||
                'A sit-to-stand executive desk in five solid natural and architectural finishes — with hydraulic-smooth height lift, concealed cabling, and tool-free modular add-ons.'}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534E]">
              <span>
                From <strong className="text-[#141413]">{formatInr(standardDesk?.basePriceInr || 54900, includeGst)}</strong>
              </span>
              <span className="text-[#D4CEC4]">·</span>
              <span>Hydraulic Lift</span>
              <span className="text-[#D4CEC4]">·</span>
              <span>5-Year Warranty</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                to="/configure"
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#141413] hover:bg-[#292524] text-[#FAF9F6] text-xs sm:text-sm font-semibold transition"
              >
                Customize &amp; Price <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#finishes"
                className="px-5 py-3.5 rounded-full border border-[#D4CEC4] bg-white hover:bg-[#F2EFE9] text-[#141413] text-xs sm:text-sm font-medium transition"
              >
                Finishes
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl sm:rounded-3xl overflow-hidden border border-[#E7E3DC] bg-[#EAE6DF] shadow-sm">
            <img
              src="/images/desk/standard-walnut.jpg"
              alt="VANTAGE Base Desk in solid American Black Walnut"
              className="w-full aspect-[16/10] object-cover"
            />
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. FIVE PREMIUM FINISHES — SINGLE CLEAN SWATCH RAIL               */}
      {/* ================================================================= */}
      <section id="finishes" className="border-y border-[#E7E3DC] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-6 sm:space-y-8">
          <div className="max-w-2xl space-y-2">
            <div className="text-[11px] font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
              Materials &amp; Finishes
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#141413] leading-tight">
              Five architectural tabletops. Tap a finish to inspect.
            </h2>
          </div>

          {/* Horizontal swipeable swatch pills on mobile, 5-column row on desktop */}
          <div className="flex overflow-x-auto no-scrollbar gap-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-5">
            {DESK_FINISHES.map((fin) => {
              const selected = fin.id === activeFinish;
              return (
                <button
                  key={fin.id}
                  type="button"
                  onClick={() => setActiveFinish(fin.id)}
                  className={`shrink-0 sm:shrink p-2.5 sm:p-3 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                    selected
                      ? 'bg-[#141413] border-[#141413] text-white shadow-xs'
                      : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#141413] hover:border-[#A8A29E]'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full border border-black/15 shrink-0 shadow-inner"
                    style={{ backgroundColor: fin.swatchHex }}
                  />
                  <div className="min-w-0 pr-1">
                    <div className="text-xs font-bold whitespace-nowrap sm:truncate">{fin.shortName}</div>
                    <div className={`text-[10px] whitespace-nowrap sm:truncate ${selected ? 'text-white/70' : 'text-[#78716C]'}`}>
                      {fin.priceDeltaInr === 0 ? 'Included' : `+${formatInr(fin.priceDeltaInr)}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Finish Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-8 rounded-2xl sm:rounded-3xl overflow-hidden border border-[#E7E3DC] bg-[#EAE6DF]">
              <img
                src={finishObj.standardImage}
                alt={`VANTAGE Base Desk in ${finishObj.name}`}
                className="w-full aspect-[16/10] sm:aspect-[16/9] object-cover transition duration-300"
              />
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-[11px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: finishObj.swatchHex }}
                  />
                  {finishObj.category}
                </div>
                <h3 className="font-display text-2xl font-bold text-[#141413]">{finishObj.name}</h3>
                <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">{finishObj.origin}</p>
              </div>

              <div className="rounded-2xl bg-[#FAF9F6] border border-[#E7E3DC] divide-y divide-[#E7E3DC] text-xs">
                <div className="px-4 py-2.5 flex justify-between gap-3">
                  <span className="text-[#78716C]">Profile</span>
                  <span className="font-medium text-[#141413] text-right">{finishObj.thickness}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-3">
                  <span className="text-[#78716C]">Surface Feel</span>
                  <span className="font-medium text-[#141413] text-right">{finishObj.feel}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-3">
                  <span className="text-[#78716C]">Durability</span>
                  <span className="font-medium text-[#141413] text-right">{finishObj.care}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between gap-3">
                  <span className="text-[#78716C]">Base Desk From</span>
                  <span className="font-bold text-[#141413]">
                    {formatInr((standardDesk?.basePriceInr || 54900) + finishObj.priceDeltaInr, includeGst)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleConfigureWith({ shapeId: 'standard', finishId: activeFinish })}
                className="w-full py-3.5 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition"
              >
                Customize in {finishObj.shortName} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. TWO SHAPES — COMPACT MOBILE TOGGLE, SIDE-BY-SIDE ON DESKTOP    */}
      {/* ================================================================= */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
              Two Shapes
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#141413]">
              Standard or L-Shaped.
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Shown in <strong className="text-[#141413]">{finishObj.name}</strong> — crafted in all five finishes.
            </p>
          </div>

          {/* Mobile 2-Shape Segmented Toggle */}
          <div className="md:hidden inline-flex p-1 rounded-full bg-[#F2EFE9] border border-[#E7E3DC] self-start">
            {shapeCards.map((c) => (
              <button
                key={c.shapeId}
                type="button"
                onClick={() => setMobileShapeTab(c.shapeId)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition ${
                  mobileShapeTab === c.shapeId
                    ? 'bg-[#141413] text-white shadow-xs'
                    : 'text-[#57534E]'
                }`}
              >
                {c.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {shapeCards.map((card) => {
            const hiddenOnMobile = mobileShapeTab !== card.shapeId;
            return (
              <div
                key={card.shapeId}
                className={`${hiddenOnMobile ? 'hidden md:flex' : 'flex'} surface-card surface-card-hover rounded-2xl sm:rounded-3xl overflow-hidden flex-col justify-between`}
              >
                <div>
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-full aspect-[16/10] object-cover bg-[#EAE6DF]"
                  />
                  <div className="p-5 sm:p-6 space-y-1.5">
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-[#141413]">{card.title}</h3>
                    <div className="text-xs font-mono-spec text-[#8A5A36]">{card.dims}</div>
                    <p className="text-xs sm:text-sm text-[#57534E]">{card.legs}</p>
                  </div>
                </div>
                <div className="px-5 sm:px-6 pb-5 pt-3.5 border-t border-[#F0ECE4] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#78716C]">From ({finishObj.shortName})</div>
                    <div className="font-display text-lg sm:text-xl font-bold text-[#141413]">
                      {formatInr(card.price, includeGst)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleConfigureWith({ shapeId: card.shapeId, finishId: activeFinish })}
                    className="px-4 sm:px-5 py-2.5 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold cursor-pointer transition"
                  >
                    Select Shape →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. CLOSE-UP HIGHLIGHTS — EVERY SMALL ENGINEERING DETAIL           */}
      {/* ================================================================= */}
      <section id="highlights" className="border-y border-[#E7E3DC] bg-[#F2EFE9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-6 sm:space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="text-[11px] font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
              Base Desk Close-Ups
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#141413]">
              Every engineering highlight, up close.
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Hydraulic-smooth height lift, concealed full-length cabling, a tool-free modular steel under-frame, and 160 kg structural support — all included in the base desk.
            </p>
          </div>

          {/* Mobile Interactive Tab Strip + Single Crisp Spotlight Card (Zero Endless Scroll!) */}
          <div className="md:hidden space-y-3.5">
            <div className="flex overflow-x-auto no-scrollbar gap-2 -mx-4 px-4">
              {BASE_DESK_HIGHLIGHTS.map((h) => {
                const active = h.id === activeHighlight;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setActiveHighlight(h.id)}
                    className={`shrink-0 px-3.5 py-2 rounded-full border text-xs font-semibold cursor-pointer transition inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#141413] border-[#141413] text-white'
                        : 'bg-white border-[#E7E3DC] text-[#57534E]'
                    }`}
                  >
                    {h.id === 'hydraulic'
                      ? 'Hydraulic Lift'
                      : h.id === 'cables'
                      ? 'Cable Tray'
                      : h.id === 'modular-rail'
                      ? 'Modular Rail'
                      : '160 kg Frame'}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl overflow-hidden bg-white border border-[#E7E3DC] shadow-xs">
              <img
                src={highlightObj.image}
                alt={highlightObj.title}
                className="w-full aspect-[4/3] object-cover bg-[#EAE6DF]"
              />
              <div className="p-5 space-y-2">
                <div className="text-[10px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                  {highlightObj.tag}
                </div>
                <h3 className="font-display text-lg font-bold text-[#141413]">{highlightObj.title}</h3>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[#E7E3DC] text-[11px] font-medium text-[#141413]">
                  {highlightObj.icon} {highlightObj.spec}
                </div>
                <p className="text-xs text-[#57534E] leading-relaxed pt-1">{highlightObj.body}</p>
              </div>
            </div>
          </div>

          {/* Desktop 2×2 Macro Close-Up Gallery */}
          <div className="hidden md:grid md:grid-cols-2 gap-6">
            {BASE_DESK_HIGHLIGHTS.map((h) => (
              <div
                key={h.id}
                className="rounded-3xl overflow-hidden bg-white border border-[#E7E3DC] shadow-xs flex flex-col"
              >
                <div className="relative bg-[#EAE6DF]">
                  <img
                    src={h.image}
                    alt={h.title}
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/92 backdrop-blur border border-[#E7E3DC] text-[11px] font-semibold text-[#141413]">
                    {h.icon} {h.spec}
                  </span>
                </div>
                <div className="p-6 space-y-1.5">
                  <div className="text-[10px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                    {h.tag}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#141413]">{h.title}</h3>
                  <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">{h.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 5. MODULAR ADD-ONS — QUICK-RELEASE STEEL RAIL SYSTEM              */}
      {/* ================================================================= */}
      <section id="addons" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-6 sm:space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="text-[11px] font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
            Modular Add-Ons
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#141413]">
            Expand underneath &amp; above — remove anytime by hand.
          </h2>
          <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
            The CPU Rack, File Organizer, and Utility Drawer all clamp onto the steel under-frame rail with hand-tightened thumbscrews — zero drilling into your wood or stone desktop, and effortless to reposition or detach.
          </p>
        </div>

        {/* Mobile Horizontal Snap-Carousel · Desktop 3-Column Grid */}
        <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 -mx-4 px-4 pb-2 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3">
          {modularAddons.map((addon, idx) => {
            const firstVar = parseProductVariants(addon)[0];
            const isRailMounted = ['addon-cpu-rack', 'addon-file-rack', 'addon-utility-drawer'].includes(addon.id);
            return (
              <div
                key={addon.id}
                className="w-[82vw] max-w-[310px] sm:w-auto sm:max-w-none shrink-0 snap-start surface-card surface-card-hover rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => openProductDetail(addon.id)}
                    className="relative block w-full text-left cursor-pointer"
                  >
                    <img
                      src={addon.image}
                      alt={addon.name}
                      className="w-full aspect-[4/3] object-cover bg-[#EAE6DF]"
                    />
                    {isRailMounted && (
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/92 backdrop-blur border border-[#E7E3DC] text-[10px] font-semibold text-[#141413]">
                        <Layers className="w-3 h-3 text-[#8A5A36]" /> Quick-Release Steel Rail
                      </span>
                    )}
                  </button>
                  <div className="p-5 space-y-1.5">
                    <div className="text-[10px] font-mono-spec text-[#8A5A36]">
                      0{idx + 1} · MODULAR ADD-ON
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#141413]">{addon.name}</h3>
                    <p className="text-xs text-[#57534E] leading-relaxed line-clamp-3">{addon.description}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#F0ECE4] flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#141413]">
                      {formatInr(firstVar?.bundlePriceInr || addon.bundlePriceInr, includeGst)}
                    </div>
                    <div className="text-[10px] text-[#78716C]">With desk bundle</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openProductDetail(addon.id)}
                      className="px-3 py-2 rounded-full border border-[#D4CEC4] text-[11px] font-medium text-[#141413] hover:bg-[#F2EFE9] cursor-pointer"
                    >
                      Specs
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfigureWith({ finishId: activeFinish, addonId: addon.id })}
                      className="px-3.5 py-2 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="sm:hidden text-[11px] text-[#78716C] text-center">
          Swipe horizontally to view all 5 modular add-ons →
        </div>
      </section>

      {/* ================================================================= */}
      {/* 6. BUILT FOR HOW YOU WORK — ARCHITECT · DEVELOPER · GAMER         */}
      {/* ================================================================= */}
      <section id="setups" className="border-t border-[#E7E3DC] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-6 sm:space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
                In Real Workspaces
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#141413]">
                See how architects, developers &amp; gamers configure it.
              </h2>
            </div>

            {/* 3 Clean Persona Pill Tabs */}
            <div className="inline-flex p-1 rounded-full bg-[#F2EFE9] border border-[#E7E3DC] self-start overflow-x-auto max-w-full">
              {LIFESTYLE_PERSONAS.map((p) => {
                const active = p.id === activePersona;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePersona(p.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                      active ? 'bg-[#141413] text-white shadow-xs' : 'text-[#57534E] hover:text-[#141413]'
                    }`}
                  >
                    {p.icon}
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Persona Photo + 1-Tap Load into Customizer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-8 rounded-2xl sm:rounded-3xl overflow-hidden border border-[#E7E3DC] bg-[#EAE6DF]">
              <img
                src={personaObj.image}
                alt={`VANTAGE desk configured for a ${personaObj.label}`}
                className="w-full aspect-[16/10] sm:aspect-[16/9] object-cover"
              />
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                {personaObj.icon} {personaObj.label} Setup
              </div>
              <h3 className="font-display text-2xl font-bold text-[#141413] leading-snug">
                {personaObj.headline}
              </h3>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                {personaObj.summary}
              </p>

              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] font-mono-spec uppercase tracking-wider text-[#78716C]">
                  Modules Shown
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {personaObj.equippedLabels.map((lbl) => (
                    <span
                      key={lbl}
                      className="px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[#E7E3DC] text-[11px] font-medium text-[#141413]"
                    >
                      {lbl}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleConfigureWith({
                    shapeId: personaObj.shapeId,
                    sizeId: personaObj.sizeId,
                    finishId: personaObj.finishId,
                    addonPreset: personaObj.addonPreset,
                  })
                }
                className="w-full py-3.5 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition"
              >
                Load {personaObj.label} Build <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Desktop 3-Up Quick Preview Strip */}
          <div className="hidden sm:grid sm:grid-cols-3 gap-4 pt-2">
            {LIFESTYLE_PERSONAS.map((p) => {
              const active = p.id === activePersona;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePersona(p.id)}
                  className={`rounded-2xl overflow-hidden border text-left transition cursor-pointer bg-[#FAF9F6] ${
                    active ? 'border-[#141413] ring-1 ring-[#141413]' : 'border-[#E7E3DC] hover:border-[#A8A29E]'
                  }`}
                >
                  <img
                    src={p.image}
                    alt={`${p.label} workspace`}
                    className="w-full aspect-[16/10] object-cover"
                  />
                  <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#141413]">{p.label}</span>
                    <span className="text-[11px] text-[#78716C]">{p.equippedLabels[0]}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 6B. FOR THE GEEKS — OPEN ENGINEERING SCHEMATICS & BOQ             */}
      {/* ================================================================= */}
      <EngineeringGeeksSection />

      {/* ================================================================= */}
      {/* 7. CLEAN PROCEED TO PAGE 2 CTA                                    */}
      {/* ================================================================= */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="rounded-3xl bg-[#141413] text-[#FAF9F6] p-7 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="text-[11px] font-mono-spec uppercase tracking-[0.2em] text-[#D6B08C]">
              Ready to Build
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold">
              Build your desk step by step with live visual preview.
            </h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-white/75 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Floating visual preview
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Live GST pricing calculator
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Automatic bundle pricing
              </span>
            </div>
          </div>

          <Link
            to="/configure"
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-[#FAF9F6] hover:bg-white text-[#141413] text-sm font-bold transition shrink-0"
          >
            Open Customizer <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
};
