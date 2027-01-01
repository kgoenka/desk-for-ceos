import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Magnet,
  PlugZap,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
  Zap,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore, type SelectedAddonEntry } from '../store/useSetupStore';
import {
  formatInr,
  getMatPatternStyle,
  parseProductVariants,
  resolveSkuStockBadge,
  type ChassisColorId,
  type DeskSizeId,
} from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';

interface TransformationStage {
  id: string;
  step: string;
  label: string;
  headline: string;
  caption: string;
  image: string;
  matProductId: string | null;
  chairEnabled: boolean;
  addons: Record<string, SelectedAddonEntry>;
  moduleLabels: Array<{ productId: string; label: string }>;
}

const TRANSFORMATION_STAGES: TransformationStage[] = [
  {
    id: 'pure',
    step: '01',
    label: 'Pure Table',
    headline: 'Start with architectural stillness.',
    caption:
      'Bare matte SPCC steel, a flush backlit height panel, and zero clutter on the floor. Beautiful before a single accessory touches it.',
    image: '/images/vantage/bare-apex-hero.jpg',
    matProductId: null,
    chairEnabled: false,
    addons: {},
    moduleLabels: [{ productId: 'vantage-apex-pro', label: 'VANTAGE APEX Pro (Bare Steel)' }],
  },
  {
    id: 'executive',
    step: '02',
    label: 'Executive Focus',
    headline: 'Lift screens off the surface. Reclaim your desk.',
    caption:
      'Snap on an Obsidian FluxPad™, float dual displays on OrbitArm™, add an ElevateDeck™ shelf, and bathe your workspace in glare-free LumaArc™ light.',
    image: '/images/vantage/hero-apex-pro.jpg',
    matProductId: 'fluxpad-obsidian-leatherette',
    chairEnabled: false,
    addons: {
      'orbitarm-dual': { productId: 'orbitarm-dual', sku: 'ORB-2-BLK', qty: 1 },
      'lumaarc-light-bar': { productId: 'lumaarc-light-bar', sku: 'LUM-BAR', qty: 1 },
      'elevatedeck-riser': { productId: 'elevatedeck-riser', sku: 'ELV-RISER-BLK', qty: 1 },
      'maglink-bundle-xl': { productId: 'maglink-bundle-xl', sku: 'MGL-XL-BLK', qty: 1 },
    },
    moduleLabels: [
      { productId: 'fluxpad-obsidian-leatherette', label: 'FluxPad™ Obsidian Leatherette' },
      { productId: 'orbitarm-dual', label: 'OrbitArm™ Dual Monitor Arm' },
      { productId: 'elevatedeck-riser', label: 'ElevateDeck™ Steel Riser' },
      { productId: 'lumaarc-light-bar', label: 'LumaArc™ Monitor Light Bar' },
      { productId: 'maglink-bundle-xl', label: 'MagLink™ Cable Bundle XL' },
    ],
  },
  {
    id: 'creator',
    step: '03',
    label: 'Creator Studio',
    headline: 'Broadcast audio, precision lighting, zero stands.',
    caption:
      'Clamp dual studio monitors, float a low-profile VoxArm™ microphone, and trace the rear steel lip with magnetic ChromaStrip™ ambient light.',
    image: '/images/vantage/monitor-arms-studio.jpg',
    matProductId: 'fluxpad-forged-carbon',
    chairEnabled: false,
    addons: {
      'orbitarm-heavy-duty': { productId: 'orbitarm-heavy-duty', sku: 'ORB-HD-BLK', qty: 1 },
      'lumaarc-light-bar': { productId: 'lumaarc-light-bar', sku: 'LUM-BAR', qty: 1 },
      'elevatedeck-riser': { productId: 'elevatedeck-riser', sku: 'ELV-RISER-BLK', qty: 1 },
      'voxarm-boom': { productId: 'voxarm-boom', sku: 'VOX-MIC', qty: 1 },
      'acoustimount-speakers': { productId: 'acoustimount-speakers', sku: 'ACO-SPK', qty: 1 },
      'chromastrip-rgb': { productId: 'chromastrip-rgb', sku: 'CHR-RGB', qty: 1 },
    },
    moduleLabels: [
      { productId: 'fluxpad-forged-carbon', label: 'FluxPad™ Forged Carbon' },
      { productId: 'orbitarm-heavy-duty', label: 'OrbitArm™ Heavy-Duty Ultrawide' },
      { productId: 'voxarm-boom', label: 'VoxArm™ Low-Profile Mic Boom' },
      { productId: 'acoustimount-speakers', label: 'AcoustiMount™ Clamp Speakers' },
      { productId: 'chromastrip-rgb', label: 'ChromaStrip™ Smart RGB' },
    ],
  },
  {
    id: 'command',
    step: '04',
    label: 'Ultimate Command',
    headline: 'Everything suspended. Every wire invisible.',
    caption:
      'Suspend your full PC tower directly on the motorized leg with VaultMount™ so your entire rig rises and lowers in unison — paired with VANTAGE AERO X.',
    image: '/images/vantage/transformed-command-setup.jpg',
    matProductId: 'fluxpad-obsidian-leatherette',
    chairEnabled: true,
    addons: {
      'orbitarm-dual': { productId: 'orbitarm-dual', sku: 'ORB-2-BLK', qty: 1 },
      'elevatedeck-riser': { productId: 'elevatedeck-riser', sku: 'ELV-RISER-BLK', qty: 1 },
      'lumaarc-light-bar': { productId: 'lumaarc-light-bar', sku: 'LUM-BAR', qty: 1 },
      'vaultmount-pc-mount': { productId: 'vaultmount-pc-mount', sku: 'VLT-PC', qty: 1 },
      'voxarm-boom': { productId: 'voxarm-boom', sku: 'VOX-MIC', qty: 1 },
      'acoustimount-speakers': { productId: 'acoustimount-speakers', sku: 'ACO-SPK', qty: 1 },
      'maghook-headphone': { productId: 'maghook-headphone', sku: 'MHK-HP-BLK', qty: 1 },
      'chromastrip-rgb': { productId: 'chromastrip-rgb', sku: 'CHR-RGB', qty: 1 },
    },
    moduleLabels: [
      { productId: 'orbitarm-dual', label: 'OrbitArm™ Dual' },
      { productId: 'elevatedeck-riser', label: 'ElevateDeck™ Riser' },
      { productId: 'lumaarc-light-bar', label: 'LumaArc™ Light Bar' },
      { productId: 'vaultmount-pc-mount', label: 'VaultMount™ Suspended PC' },
      { productId: 'voxarm-boom', label: 'VoxArm™ Mic Boom' },
      { productId: 'acoustimount-speakers', label: 'AcoustiMount™ Speakers' },
      { productId: 'maghook-headphone', label: 'MagHook™ Headphone Hanger' },
      { productId: 'vantage-aero-x', label: 'VANTAGE AERO X Chair (−₹4,000)' },
    ],
  },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { cms, products, productsById, inventoryBySku } = useSite();
  const { includeGst, updateSetup, openProductDetail, addCartItem } = useSetupStore();

  // Act I — Pure Table interactive states
  const [simHeightMm, setSimHeightMm] = useState(735);
  const [trayFlippedOpen, setTrayFlippedOpen] = useState(true);
  const [previewColor, setPreviewColor] = useState<ChassisColorId>('black');
  const [previewSize, setPreviewSize] = useState<DeskSizeId>('xl');

  // Act II — Modular Evolution states
  const [activeStageId, setActiveStageId] = useState<string>('command');
  const [selectedMatId, setSelectedMatId] = useState('fluxpad-forged-carbon');
  const [addonCategory, setAddonCategory] = useState<
    'all' | 'Monitor Arms & Lighting' | 'Mounts, Risers & Extensions' | 'Cable, Power & Lighting'
  >('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const apexProduct = productsById['vantage-apex-pro'];
  const apexVariants = parseProductVariants(apexProduct);
  const selectedApexVariant =
    apexVariants.find((v) => v.sizeId === previewSize && v.colorId === previewColor) ||
    apexVariants[0];
  const selectedApexStock = resolveSkuStockBadge(
    selectedApexVariant ? inventoryBySku[selectedApexVariant.sku] : undefined
  );

  const mats = products.filter((p) => p.type === 'mat' && p.active);
  const activeMat = mats.find((m) => m.id === selectedMatId) || mats[0];
  const activeMatVar = parseProductVariants(activeMat)[0];

  const addons = products.filter(
    (p) =>
      p.type === 'accessory' &&
      p.active &&
      (addonCategory === 'all' || p.category === addonCategory)
  );
  const desks = products.filter((p) => p.type === 'desk' && p.active);
  const chair = productsById['vantage-aero-x'];

  const activeStage =
    TRANSFORMATION_STAGES.find((s) => s.id === activeStageId) || TRANSFORMATION_STAGES[0];

  const sizeInfo: Record<
    DeskSizeId,
    { label: string; badge?: string; metric: string; imperial: string; wPct: number; idealFor: string }
  > = {
    compact: {
      label: 'Compact',
      badge: 'NEW',
      metric: '1200 × 700 mm',
      imperial: '47.2" × 27.6"',
      wPct: 60,
      idealFor: 'Apartments & focused single-screen studios',
    },
    regular: {
      label: 'Regular',
      metric: '1500 × 700 mm',
      imperial: '59.1" × 27.6"',
      wPct: 75,
      idealFor: 'Classic dual-display executive workspaces',
    },
    xl: {
      label: 'XL',
      badge: 'MOST POPULAR',
      metric: '1770 × 800 mm',
      imperial: '70.0" × 31.5"',
      wPct: 88,
      idealFor: 'Deep ultrawide & multi-device setups',
    },
    xxl: {
      label: 'XXL',
      badge: 'NEW',
      metric: '1968 × 800 mm',
      imperial: '77.5" × 31.5"',
      wPct: 100,
      idealFor: 'Full command rigs & dual-person studios',
    },
  };

  const simLiftPx = Math.round(((simHeightMm - 650) / 600) * 86);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLoadStageInBuilder = (stage: TransformationStage) => {
    updateSetup({
      deskId: 'vantage-apex-pro',
      sizeId: 'xl',
      colorId: 'black',
      matProductId: stage.matProductId,
      addons: stage.addons,
      chairEnabled: stage.chairEnabled,
      step: stage.id === 'pure' ? 1 : 6,
    });
    navigate('/configure/vantage-apex-pro');
  };

  return (
    <div className="bg-[#090B0E] text-[#F3F4F6]">
      <SeoHead />

      {/* Quiet Editorial Sub-Bar (5 Clean Chapters) */}
      <div className="sticky top-16 z-30 bg-[#0B0E14]/92 backdrop-blur-lg border-b border-white/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
            <span className="font-display font-bold text-xs tracking-wider text-white whitespace-nowrap">
              VANTAGE APEX Pro
            </span>
            <div className="hidden md:flex items-center gap-5 text-[11px] font-medium text-slate-400">
              {[
                ['The Table', 'craft'],
                ['Motion & Power', 'motion'],
                ['Sizes & Finishes', 'canvas'],
                ['What It Becomes', 'evolution'],
                ['Add-Ons', 'addons'],
              ].map(([lbl, id]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollToSection(id)}
                  className="hover:text-white transition whitespace-nowrap cursor-pointer"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <Link
            to="/configure/vantage-apex-pro"
            className="px-4 py-1.5 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 transition"
          >
            Build Yours
          </Link>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ACT I — ROMANTICIZE THE MAIN TABLE (PURE FORM, STEEL & STILLNESS)   */}
      {/* =================================================================== */}

      {/* 1. Full-Bleed Sculptural Bare-Desk Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="relative min-h-[640px] lg:min-h-[740px] flex items-center">
          <img
            src="/images/vantage/bare-apex-hero.jpg"
            alt="VANTAGE APEX Pro bare matte black full-metal sit-to-stand desk"
            className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090B0E]/92 via-[#090B0E]/58 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B0E] via-transparent to-black/35" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 w-full">
            <div className="max-w-xl space-y-6">
              <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
                {cms.hero.Eyebrow || 'ACT I · THE MAIN TABLE'}
              </div>

              <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-white leading-[1.02]">
                {cms.hero.Title || 'VANTAGE APEX Pro'}
              </h1>

              <p className="text-base sm:text-xl text-slate-200 leading-relaxed font-light">
                {cms.hero.Subtitle ||
                  'One slab of solid matte steel. One hidden wall cord. Designed to look serene completely bare — and transform effortlessly as your work grows.'}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
                <span>
                  From <strong className="text-white">{formatInr(apexProduct?.basePriceInr || 58900, includeGst)}</strong>
                </span>
                <span className="text-white/25">·</span>
                <span>4 Precision Sizes</span>
                <span className="text-white/25">·</span>
                <span>5-Year Warranty</span>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/configure/vantage-apex-pro"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-semibold shadow-xl shadow-rose-950/50 transition"
                >
                  Build Your Desk <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection('craft')}
                  className="px-6 py-3.5 rounded-full border border-white/20 bg-black/35 backdrop-blur hover:bg-white/10 text-white text-sm font-medium transition cursor-pointer"
                >
                  Explore the Craft
                </button>
              </div>

              {cms.hero.PressQuote && (
                <div className="pt-8 border-t border-white/12 space-y-1.5 max-w-md">
                  <div className="text-xs italic text-slate-300 leading-relaxed">
                    {cms.hero.PressQuote}
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono-spec tracking-wider text-rose-400">
                    <Award className="w-3.5 h-3.5" />
                    {cms.hero.PressSource}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. The Purity of the Table — 3 Calm Editorial Pillars */}
      <section id="craft" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-14">
        <div className="max-w-3xl space-y-4">
          <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
            Pure Form First
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.08]">
            {cms.highlights.Title || 'Before a single accessory, an extraordinary table.'}
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-2xl">
            Most desks hide cheap wood cores and tangled power bricks behind clutter. APEX Pro starts as a single, rigid piece of architectural steel — cool to the touch, dead silent in motion, and completely magnetic across every inch.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: <ShieldCheck className="w-5 h-5 text-rose-400" />,
              stat: '20 mm · 120 kg',
              title: cms.highlights.H7Title || 'Solid Cold-Rolled Steel',
              body:
                cms.highlights.H7Body ||
                'Micro-textured matte SPCC steel stays rock-solid even at full standing height — zero wobble, zero veneer peeling, and 100% magnetic across the entire surface.',
            },
            {
              icon: <PlugZap className="w-5 h-5 text-rose-400" />,
              stat: '1 Wall Cord',
              title: cms.highlights.H2Title || 'Single-Cable Power Column™',
              body:
                cms.highlights.H2Body ||
                'Power enters cleanly at the foot of the left leg and emerges inside the hidden rear tray — powering your desk, monitors, and chargers with zero dangling wires.',
            },
            {
              icon: <SlidersHorizontal className="w-5 h-5 text-rose-400" />,
              stat: '650 – 1,250 mm',
              title: cms.highlights.H1Title || 'Whisper-Quiet Dual Lift',
              body:
                cms.highlights.H1Body ||
                'Dual synchronized brushless motors glide at 36 mm/s below 48 dB, controlled by a flush edge OLED readout with 3 memory heights and gyro anti-collision.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="surface-dark rounded-3xl p-8 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className="text-[11px] font-mono-spec text-slate-400">{item.stat}</span>
                </div>
                <h3 className="font-display text-xl font-bold text-white">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Fluid Motion — Interactive Millimeter Height Showcase */}
      <section id="motion" className="border-y border-white/10 bg-[#0C0F15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
              Effortless Elevation
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight">
              Moves with your day. To the millimeter.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              The flush backlit controller sits seamlessly inside the front steel lip — never protruding beneath the table to catch your chair armrests. Tap once to transition smoothly from seated deep work to standing clarity.
            </p>

            {/* Clean Height Controller */}
            <div className="p-6 rounded-3xl bg-[#121721] border border-white/10 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Live Desk Elevation</span>
                <span className="px-3.5 py-1 rounded-xl bg-black border border-white/10 text-xl led-readout text-rose-400 font-bold">
                  {simHeightMm} mm
                </span>
              </div>
              <input
                type="range"
                min={650}
                max={1250}
                step={5}
                aria-label="Simulate desk height in millimeters"
                value={simHeightMm}
                onChange={(e) => setSimHeightMm(Number(e.target.value))}
                className="w-full vantage-slider"
              />
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  [735, 'Sit', '73.5 cm'],
                  [950, 'Focus', '95.0 cm'],
                  [1120, 'Stand', '112.0 cm'],
                ].map(([mm, lbl, sub]) => {
                  const active = Math.abs(simHeightMm - Number(mm)) < 20;
                  return (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setSimHeightMm(Number(mm))}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#E11D48] border-[#E11D48] text-white'
                          : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-bold">{lbl}</div>
                      <div className="text-[11px] opacity-80 font-mono-spec">{sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sleek Architectural Elevation Diagram */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-white/10 bg-[radial-gradient(circle_at_50%_15%,#1C2230,transparent_62%),#080A0E] p-8 sm:p-10 min-h-[410px] flex flex-col justify-between relative overflow-hidden">
              {/* Top Telemetry Bar */}
              <div className="flex items-center justify-between text-[11px] font-mono-spec text-slate-400">
                <span>FLUSH EDGE OLED PANEL · ANTI-COLLISION GYRO</span>
                <span className="text-rose-400">36 mm/s · &lt;48 dB</span>
              </div>

              {/* Scale Ticks on Right */}
              <div className="hidden sm:flex flex-col justify-between h-52 absolute right-7 top-1/2 -translate-y-1/2 text-[10px] font-mono-spec text-slate-600 border-r border-white/10 pr-2.5">
                <span>1250 mm</span>
                <span>1050 mm</span>
                <span>850 mm</span>
                <span>650 mm</span>
              </div>

              {/* Sculptural Steel Desk Silhouette */}
              <div className="flex flex-col items-center justify-end pt-14 pb-2 sm:pr-14">
                {/* Ambient top edge sheen */}
                <div
                  className="w-4/5 transition-all duration-300"
                  style={{ transform: `translateY(-${simLiftPx}px)` }}
                >
                  {/* Rear hinged steel lip */}
                  <div className="mx-auto w-[96%] h-1.5 rounded-t bg-gradient-to-r from-white/5 via-white/25 to-white/5" />
                  {/* Main 20mm steel deck */}
                  <div className="h-6 rounded-md bg-gradient-to-r from-[#1A1F2A] via-[#2B3344] to-[#1A1F2A] border border-white/20 shadow-[0_18px_40px_rgba(0,0,0,0.85)] flex items-center justify-between px-4">
                    <span className="text-[9px] font-mono-spec text-slate-400 tracking-widest">
                      SPCC STEEL · 20 MM
                    </span>
                    <span className="px-2 py-0.5 rounded bg-black/80 border border-rose-500/40 text-[10px] led-readout text-rose-400 font-bold">
                      {simHeightMm}
                    </span>
                  </div>
                </div>

                {/* Telescoping Dual Motorized Columns */}
                <div
                  className="w-[70%] flex justify-between transition-all duration-300"
                  style={{ height: `${110 + simLiftPx}px` }}
                >
                  <div className="relative w-7 h-full bg-gradient-to-b from-[#232938] to-[#141821] border-x border-white/15 flex justify-center">
                    <span className="w-0.5 h-4/5 my-auto rounded-full bg-amber-400/50" title="Internal Power Conduit" />
                  </div>
                  <div className="w-7 h-full bg-gradient-to-b from-[#232938] to-[#141821] border-x border-white/15" />
                </div>

                {/* Heavy-Gauge Steel Feet */}
                <div className="w-[78%] flex justify-between">
                  <div className="w-24 h-2.5 rounded-full bg-[#1C212D] border border-white/15" />
                  <div className="w-24 h-2.5 rounded-full bg-[#1C212D] border border-white/15" />
                </div>
                <div className="w-[90%] h-px bg-gradient-to-r from-transparent via-white/20 to-transparent mt-2" />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2">
                <span>Left Column: Single-Cable Power Conduit</span>
                <span className="font-mono-spec text-slate-300">
                  {(simHeightMm / 25.4).toFixed(1)} in · Max 120 kg
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Hidden Architecture — Cable Tray & Power Column */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 relative rounded-3xl overflow-hidden border border-white/10">
            <img
              src="/images/vantage/cable-tray-cutaway.jpg"
              alt="Full-length hinged steel cable management tray cutaway"
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="absolute top-4 left-4 inline-flex p-1 rounded-full bg-black/80 backdrop-blur border border-white/15 text-xs">
              <button
                type="button"
                onClick={() => setTrayFlippedOpen(true)}
                className={`px-3.5 py-1.5 rounded-full font-semibold cursor-pointer transition ${
                  trayFlippedOpen ? 'bg-[#E11D48] text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Inside the Tray
              </button>
              <button
                type="button"
                onClick={() => setTrayFlippedOpen(false)}
                className={`px-3.5 py-1.5 rounded-full font-semibold cursor-pointer transition ${
                  !trayFlippedOpen ? 'bg-[#E11D48] text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Through the Leg
              </button>
            </div>
            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-2xl bg-black/82 backdrop-blur border border-white/15 text-xs text-slate-200 leading-relaxed">
              {trayFlippedOpen
                ? 'Full-length steel tray (111 mm depth) swallows bulky surge strips, GaN bricks, and coiled cables from above — never crawl under your desk.'
                : 'Single-Cable Power Column™: One AC cord enters the bottom of the left leg and feeds a flush outlet directly inside the rear tray.'}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
              Zero Visible Wires
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight">
              Everything powered. Nothing seen.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Flip open the soft-damped rear steel lid from the top, drop in your power strip and adapters, and close it flush. One concealed cord in the left leg powers the whole table.
            </p>
            <div className="space-y-3 pt-2 text-xs text-slate-300">
              {[
                'Full-span hinged steel cover rated for 10,000 open/close cycles',
                'Supports up to 25 kg across the rear cover for monitor clamps',
                'Zero glue or plastic trays — magnetic channels along every steel leg',
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Choose Your Canvas — 2 Architectural Finishes & 4 Precision Sizes */}
      <section id="canvas" className="border-y border-white/10 bg-[#0C0F15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
                2 Finishes · 4 Precision Sizes
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
                Pick the proportions of your room.
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-full bg-black/50 border border-white/15 text-xs">
              {(
                [
                  ['black', 'Obsidian Stealth Black', '#181B22'],
                  ['white', 'Arctic Pure White', '#EAECEF'],
                ] as const
              ).map(([cid, lbl, hex]) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setPreviewColor(cid)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold cursor-pointer transition ${
                    previewColor === cid ? 'bg-white text-[#090B0E]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full border border-black/25" style={{ backgroundColor: hex }} />
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-white/10 bg-black">
              <img
                src={
                  previewColor === 'white'
                    ? '/images/vantage/apex-pro-white.jpg'
                    : '/images/vantage/bare-apex-hero.jpg'
                }
                alt={`VANTAGE APEX Pro in ${previewColor === 'white' ? 'Arctic Pure White' : 'Obsidian Stealth Black'}`}
                className="w-full aspect-[16/10] object-cover transition duration-300"
              />
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                {(['compact', 'regular', 'xl', 'xxl'] as DeskSizeId[]).map((sid) => {
                  const info = sizeInfo[sid];
                  const active = previewSize === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setPreviewSize(sid)}
                      className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#E11D48]/14 border-[#E11D48] text-white'
                          : 'bg-[#131822] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display font-bold text-base">{info.label}</span>
                        {info.badge && (
                          <span className="px-2 py-0.5 rounded-full bg-white/15 text-[9px] font-bold">
                            {info.badge}
                          </span>
                        )}
                      </div>
                      <div className="font-mono-spec text-xs text-slate-200 mt-1">{info.metric}</div>
                      <div className="text-[11px] text-slate-500 mt-1 line-clamp-1">{info.idealFor}</div>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-[#131822] border border-white/10 space-y-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Desktop Footprint</span>
                  <span className="font-mono-spec text-white font-semibold">
                    {sizeInfo[previewSize].metric} ({sizeInfo[previewSize].imperial})
                  </span>
                </div>
                <div className="h-3 rounded-full bg-black/50 overflow-hidden p-0.5">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      previewColor === 'white' ? 'bg-slate-200' : 'bg-[#E11D48]'
                    }`}
                    style={{ width: `${sizeInfo[previewSize].wPct}%` }}
                  />
                </div>
              </div>

              {selectedApexVariant && (
                <div className="p-5 rounded-2xl bg-[#131822] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] text-slate-400">
                      {selectedApexVariant.label} ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                    </div>
                    <div className="font-display text-2xl font-bold text-white mt-0.5">
                      {formatInr(selectedApexVariant.priceInr, includeGst)}
                    </div>
                    <div className={`inline-flex mt-1.5 px-2 py-0.5 rounded-full border text-[10px] font-medium ${selectedApexStock.colorClass}`}>
                      {selectedApexStock.label}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateSetup({
                        deskId: 'vantage-apex-pro',
                        sizeId: previewSize,
                        colorId: previewColor,
                        matProductId: null,
                        addons: {},
                        chairEnabled: false,
                        step: 3,
                      });
                      navigate('/configure/vantage-apex-pro');
                    }}
                    className="px-6 py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold cursor-pointer transition"
                  >
                    Configure This Size →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* ACT II — WHAT IT CAN BECOME (MODULAR MAGNETIC ECOSYSTEM)            */}
      {/* =================================================================== */}

      {/* 6. Interactive "Bare Desk → Fully Evolved Setup" Transformation Bridge */}
      <section id="evolution" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-12">
        <div className="max-w-3xl space-y-4">
          <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
            ACT II · WHAT IT CAN BECOME
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.08]">
            One pure table. Endless modular forms.
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Because the entire chassis is solid steel, nothing ever needs drilling or permanent glue. Snap on a tactile FluxPad™ mat, clamp floating monitor arms into the rear rail, suspend your PC tower on the leg — add modules today or years from now.
          </p>
        </div>

        {/* 4-Stage Transformation Pill Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {TRANSFORMATION_STAGES.map((stage) => {
            const active = stage.id === activeStage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveStageId(stage.id)}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#E11D48]/14 border-[#E11D48] text-white'
                    : 'bg-[#11151C] border-white/10 text-slate-400 hover:border-white/25 hover:text-white'
                }`}
              >
                <div className="text-[10px] font-mono-spec uppercase tracking-widest text-rose-400">
                  Stage {stage.step}
                </div>
                <div className="font-display text-base font-bold text-white mt-1">{stage.label}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {stage.id === 'pure'
                    ? 'Bare steel table'
                    : `+${stage.moduleLabels.length} snap-on modules`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Transformation Visual Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-3xl border border-white/10 bg-[#0E1218] p-5 sm:p-7">
          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-white/10 bg-black">
            <img
              src={activeStage.image}
              alt={`VANTAGE APEX Pro — ${activeStage.label}`}
              className="w-full aspect-[16/10] object-cover transition duration-500"
            />
            <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-black/75 backdrop-blur border border-white/15 text-[11px] font-mono-spec text-white">
              STAGE {activeStage.step} · {activeStage.label.toUpperCase()}
            </span>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug">
                {activeStage.headline}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">{activeStage.caption}</p>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono-spec uppercase tracking-wider text-slate-500">
                {activeStage.id === 'pure' ? 'Foundation' : 'Modules Snapped Onto This Table'}
              </div>
              <div className="flex flex-wrap gap-2">
                {activeStage.moduleLabels.map((m) => (
                  <button
                    key={m.productId}
                    type="button"
                    onClick={() => openProductDetail(m.productId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/6 hover:bg-white/12 border border-white/10 text-xs text-slate-200 transition cursor-pointer"
                  >
                    <Magnet className="w-3 h-3 text-rose-400 shrink-0" />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleLoadStageInBuilder(activeStage)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold cursor-pointer transition"
              >
                Load {activeStage.label} in Builder <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <Link
                to="/accessories"
                className="px-5 py-3 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white transition"
              >
                Explore All Add-Ons
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Layer 1: FluxPad™ Magnetic Desk Mats */}
      <section id="fluxpad" className="border-t border-white/10 bg-[#0C0F15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
                Layer 01 · Tactile Magnetic Surface
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
                Dress the steel in seconds.
              </h2>
              <p className="text-sm text-slate-400">
                FluxPad™ full-coverage mats snap flush edge-to-edge with brushed aluminum end sleeves — swap between Signature leatherettes and Special Editions whenever your mood changes.
              </p>
            </div>
            <Link to="/accessories?cat=FluxPad" className="text-xs font-semibold text-rose-400 hover:text-rose-300">
              View all {mats.length} FluxPad™ Mats →
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="relative rounded-3xl overflow-hidden border border-white/10">
                <img
                  src="/images/vantage/fluxpad-collection.jpg"
                  alt="FluxPad magnetic desk mats collection"
                  className="w-full aspect-[16/10] object-cover"
                />
              </div>
              {activeMat && activeMatVar && (
                <div className="p-5 rounded-2xl surface-dark flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full border border-white/25"
                        style={{ background: getMatPatternStyle(activeMatVar.patternId).background }}
                      />
                      <span className="font-display font-bold text-white text-base">{activeMat.name}</span>
                    </div>
                    <div className="text-xs text-slate-400">{activeMat.tagline}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openProductDetail(activeMat.id)}
                      className="px-4 py-2 rounded-full border border-white/15 text-xs text-white hover:bg-white/10 cursor-pointer"
                    >
                      Specs
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateSetup({ matProductId: activeMat.id, deskId: 'vantage-apex-pro', step: 3 });
                        navigate('/configure/vantage-apex-pro');
                      }}
                      className="px-4 py-2 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold cursor-pointer"
                    >
                      Equip Mat →
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-3">
              {mats.map((m) => {
                const v = parseProductVariants(m)[0];
                const style = v ? getMatPatternStyle(v.patternId) : undefined;
                const selected = m.id === selectedMatId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMatId(m.id)}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer space-y-2.5 ${
                      selected
                        ? 'bg-white/8 border-[#E11D48]'
                        : 'bg-[#11151C] border-white/8 hover:border-white/20'
                    }`}
                  >
                    <div
                      className="h-12 rounded-xl border border-white/15 flex items-end justify-between p-1.5"
                      style={style ? { background: style.background } : undefined}
                    >
                      {style?.accentLine ? (
                        <span className="h-0.5 w-10 rounded-full" style={{ backgroundColor: style.accentLine }} />
                      ) : (
                        <span />
                      )}
                      <span className="h-full w-1 rounded-full bg-white/20" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white truncate">
                        {m.name.replace('FluxPad™ ', '')}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        From {formatInr(m.basePriceInr, includeGst)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Layer 2: Modular Magnetic & Clamp Add-Ons */}
      <section id="addons" className="border-y border-white/10 bg-[#090B0E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
                Layer 02 · 18 Snap-On &amp; Clamp Modules
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
                Add only what your workflow needs.
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {(
                [
                  ['all', 'All Add-Ons'],
                  ['Monitor Arms & Lighting', 'Monitor Arms & Light'],
                  ['Mounts, Risers & Extensions', 'Mounts & Risers'],
                  ['Cable, Power & Lighting', 'Cable & Smart RGB'],
                ] as const
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAddonCategory(cat)}
                  className={`px-3.5 py-2 rounded-full border font-medium transition cursor-pointer ${
                    addonCategory === cat
                      ? 'bg-[#E11D48] text-white border-[#E11D48]'
                      : 'bg-[#11151C] border-white/12 text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {addons.slice(0, 8).map((p) => {
              const v = parseProductVariants(p)[0];
              const stk = resolveSkuStockBadge(v ? inventoryBySku[v.sku] : undefined);
              return (
                <div
                  key={p.id}
                  className="surface-dark surface-dark-hover rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <button
                    type="button"
                    onClick={() => openProductDetail(p.id)}
                    className="text-left cursor-pointer"
                  >
                    <div className="relative h-44 bg-black overflow-hidden">
                      <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                      {p.badge && (
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur border border-white/15 text-[10px] font-semibold text-white">
                          {p.badge}
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="text-[10px] font-mono-spec text-slate-500 uppercase">{p.category}</div>
                      <h3 className="font-display text-sm font-bold text-white leading-snug">{p.name}</h3>
                      <p className="text-[11px] text-slate-400 line-clamp-2">{p.tagline}</p>
                    </div>
                  </button>
                  <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white">
                        {formatInr(v?.priceInr || p.basePriceInr, includeGst)}
                      </div>
                      <div className="text-[10px] text-emerald-400">
                        {stk.status === 'preorder'
                          ? 'Pre-Order'
                          : stk.status === 'low_stock'
                            ? `${stk.availableQty} left`
                            : 'In Stock'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!stk.canAddToCart}
                      onClick={() => {
                        if (!v) return;
                        addCartItem({
                          productId: p.id,
                          sku: v.sku,
                          name: p.name,
                          variantLabel: v.label,
                          category: p.category,
                          image: p.image,
                          hsn: p.hsn,
                          unitPriceInr: v.priceInr,
                          compareAtPriceInr: v.compareAtPriceInr,
                          quantity: 1,
                          weightKg: v.weightKg,
                        });
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-[#E11D48] text-white text-[11px] font-semibold cursor-pointer transition"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center pt-2">
            <Link
              to="/accessories"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/18 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold transition"
            >
              Browse All 28 Mats &amp; Modular Add-Ons <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 9. Tested to Outlast Decades + 3-Desk Lineup Comparison */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-20">
        {/* Stress Test Proof */}
        <div className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
              Mechanical Endurance
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {cms.testing.Title || 'Tried and tested. Again and again.'}
            </h2>
            <p className="text-sm text-slate-400">{cms.testing.Subtitle}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="surface-dark rounded-3xl p-7 space-y-2">
                <Wrench className="w-5 h-5 text-rose-400" />
                <div className="font-display text-4xl font-bold text-white pt-1">
                  {cms.testing[`T${i}Value`]}
                </div>
                <div className="text-sm font-semibold text-rose-300">
                  {cms.testing[`T${i}Title`]}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {cms.testing[`T${i}Body`]}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 3-Desk Lineup */}
        <div className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
                The Desk Lineup
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Which VANTAGE desk fits your space?
              </h2>
            </div>
            <Link to="/compare" className="text-xs font-semibold text-rose-400 hover:text-rose-300">
              Full Spec &amp; Compatibility Matrix →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {desks.map((d) => {
              const isApex = d.id === 'vantage-apex-pro';
              const isEvo = d.id === 'vantage-core-evo';
              return (
                <div
                  key={d.id}
                  className={`rounded-3xl border p-6 flex flex-col justify-between gap-5 ${
                    isApex ? 'bg-[#170D12] border-[#E11D48]/55' : 'bg-[#11151C] border-white/10'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xl font-bold text-white">{d.name}</span>
                      {d.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-[#E11D48] text-[10px] font-bold text-white">
                          {d.badge}
                        </span>
                      )}
                    </div>
                    <img
                      src={d.image}
                      alt={d.name}
                      className="w-full h-44 object-cover rounded-2xl border border-white/10"
                    />
                    <div className="text-xs text-slate-300 space-y-2">
                      <div className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>
                          {isApex
                            ? '650–1,250 mm Dual-Motor'
                            : isEvo
                              ? '720–1,170 mm Dual-Motor'
                              : '735 mm Fixed (+20 mm level)'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{isEvo ? 'Dedicated Magnetic Zones' : '100% Magnetic Steel Top'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>
                          {isApex
                            ? '4 Sizes · Black & Pure White'
                            : isEvo
                              ? '2 Sizes · Matte Charcoal'
                              : '1.5m · L-Wing™ Corner Ready'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3 pt-4 border-t border-white/10">
                    <div className="font-display text-xl font-bold text-white">
                      From {formatInr(d.basePriceInr, includeGst)}
                    </div>
                    <Link
                      to={`/configure/${d.id}`}
                      className={`block w-full py-2.5 rounded-full text-center text-xs font-semibold transition ${
                        isApex
                          ? 'bg-[#E11D48] hover:bg-[#BE123C] text-white'
                          : 'bg-white/10 hover:bg-white/20 text-white'
                      }`}
                    >
                      Configure {d.name.replace('VANTAGE ', '')} →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Companion Ergonomic Chair — VANTAGE AERO X */}
      {chair && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#12161F] to-[#0A0C10] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <img
                src="/images/vantage/aero-x-chair.jpg"
                alt="VANTAGE AERO X Ergonomic Chair"
                className="w-full aspect-[4/3] object-cover rounded-2xl border border-white/10"
              />
            </div>
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/12 border border-rose-500/30 text-[11px] font-semibold text-rose-300">
                <Zap className="w-3.5 h-3.5" /> Save ₹4,000 when paired with any VANTAGE desk
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
                VANTAGE AERO X
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed max-w-xl">{chair.description}</p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/chairs"
                  className="px-6 py-3 rounded-full bg-white text-[#090B0E] text-xs font-bold hover:bg-slate-200 transition"
                >
                  Find Your Chair Size →
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    updateSetup({ chairEnabled: true, step: 6 });
                    navigate('/configure/vantage-apex-pro');
                  }}
                  className="px-6 py-3 rounded-full border border-white/20 text-white text-xs font-semibold hover:bg-white/10 cursor-pointer transition"
                >
                  Pair With Desk (−₹4,000)
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 11. Frequently Asked Questions */}
      {cms.faqs.length > 0 && (
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 space-y-6">
          <div className="text-center space-y-1.5">
            <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
              Questions &amp; Answers
            </div>
            <h2 className="font-display text-3xl font-bold text-white">
              Everything you need to know
            </h2>
          </div>
          <div className="space-y-3">
            {cms.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-white/10 bg-[#11151C] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left text-sm font-semibold text-white cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
