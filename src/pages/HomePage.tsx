import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Layers,
  Magnet,
  Maximize2,
  PlugZap,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import {
  formatInr,
  getMatPatternStyle,
  parseProductVariants,
  resolveSkuStockBadge,
  type ChassisColorId,
  type DeskSizeId,
} from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { cms, products, productsById, inventoryBySku } = useSite();
  const { includeGst, updateSetup, openProductDetail, addCartItem } = useSetupStore();

  // Interactive section states
  const [simHeightMm, setSimHeightMm] = useState(735);
  const [trayFlippedOpen, setTrayFlippedOpen] = useState(true);
  const [previewColor, setPreviewColor] = useState<ChassisColorId>('black');
  const [previewSize, setPreviewSize] = useState<DeskSizeId>('xl');
  const [selectedMatId, setSelectedMatId] = useState('fluxpad-forged-carbon');
  const [addonCategory, setAddonCategory] = useState<'all' | 'Monitor Arms & Lighting' | 'Mounts, Risers & Extensions' | 'Cable, Power & Lighting'>('all');
  const [diffTab, setDiffTab] = useState<'panel' | 'tray' | 'rgb'>('panel');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const apexProduct = productsById['vantage-apex-pro'];
  const apexVariants = parseProductVariants(apexProduct);
  const selectedApexVariant =
    apexVariants.find((v) => v.sizeId === previewSize && v.colorId === previewColor) ||
    apexVariants[0];
  const selectedApexStock = resolveSkuStockBadge(
    selectedApexVariant ? inventoryBySku[selectedApexVariant.sku] : undefined
  );

  const mats = products.filter((p) => p.type === 'mat');
  const activeMat = mats.find((m) => m.id === selectedMatId) || mats[0];
  const activeMatVar = parseProductVariants(activeMat)[0];

  const addons = products.filter(
    (p) => p.type === 'accessory' && (addonCategory === 'all' || p.category === addonCategory)
  );
  const desks = products.filter((p) => p.type === 'desk');
  const chair = productsById['vantage-aero-x'];

  const sizeInfo: Record<DeskSizeId, { label: string; badge?: string; metric: string; imperial: string; wPct: number }> = {
    compact: { label: 'Compact', badge: 'NEW', metric: '1200 × 700 mm', imperial: '47.2" × 27.6"', wPct: 60 },
    regular: { label: 'Regular', metric: '1500 × 700 mm', imperial: '59.1" × 27.6"', wPct: 75 },
    xl: { label: 'XL', badge: 'POPULAR', metric: '1770 × 800 mm', imperial: '70.0" × 31.5"', wPct: 88 },
    xxl: { label: 'XXL', badge: 'NEW', metric: '1968 × 800 mm', imperial: '77.5" × 31.5"', wPct: 100 },
  };

  const simLiftPx = Math.round(((simHeightMm - 650) / 600) * 68);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-[#090B0E] text-[#F3F4F6]">
      <SeoHead />

      {/* Sticky Sub-Navbar (product section anchor bar) */}
      <div className="sticky top-16 z-30 bg-[#0D1117]/95 backdrop-blur border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
            <span className="font-display font-bold text-xs tracking-wider text-white whitespace-nowrap">
              VANTAGE APEX Pro
            </span>
            <div className="hidden md:flex items-center gap-4 text-[11px] font-medium text-slate-400">
              {[
                ['Highlights', 'highlights'],
                ['Height', 'height'],
                ['Power & Tray', 'cables'],
                ['Sizes', 'sizes'],
                ['FluxPad™', 'fluxpad'],
                ['Add-Ons', 'addons'],
                ['Testing', 'testing'],
                ['Compare', 'compare'],
                ['FAQ', 'faq'],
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
            className="px-4 py-1.5 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-[11px] font-bold tracking-wide whitespace-nowrap shrink-0 transition"
          >
            BUY / CONFIGURE
          </Link>
        </div>
      </div>

      {/* 1. Full-Bleed Dark Studio Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="relative min-h-[620px] lg:min-h-[680px] flex items-center">
          <img
            src="/images/vantage/hero-apex-pro.jpg"
            alt="VANTAGE APEX Pro sit-to-stand full-metal desk"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090B0E] via-[#090B0E]/82 to-[#090B0E]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B0E] via-transparent to-black/30" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
            <div className="max-w-2xl space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur border border-white/15 text-xs font-medium text-rose-300">
                <Sparkles className="w-3.5 h-3.5" />
                {cms.hero.Eyebrow || 'Sit-to-Stand Metal Desk with Magnetic Ecosystem'}
              </div>

              <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-white leading-[1.02]">
                {cms.hero.Title || 'VANTAGE APEX Pro'}
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                {cms.hero.Subtitle}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/configure/vantage-apex-pro"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-bold shadow-xl shadow-rose-950/50 transition"
                >
                  Configure &amp; Buy <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection('highlights')}
                  className="px-6 py-3.5 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold transition cursor-pointer"
                >
                  Explore Features
                </button>
              </div>

              {/* Press Award Quote */}
              <div className="pt-6 border-t border-white/15 space-y-1.5 max-w-lg">
                <div className="text-xs italic text-slate-200 leading-relaxed">
                  {cms.hero.PressQuote}
                </div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-spec text-rose-400">
                  <Award className="w-3.5 h-3.5" />
                  {cms.hero.PressSource}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 7-Card Highlights Scroller */}
      <section id="highlights" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-10">
        <div className="max-w-3xl space-y-3">
          <div className="text-xs font-mono-spec uppercase tracking-widest text-rose-400">
            NEW · NOW AVAILABLE IN 4 SIZES
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight">
            {cms.highlights.Title || 'The most powerful cable management system on a standing desk.'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: <SlidersHorizontal className="w-5 h-5 text-rose-400" />, n: 1 },
            { icon: <PlugZap className="w-5 h-5 text-rose-400" />, n: 2 },
            { icon: <Layers className="w-5 h-5 text-rose-400" />, n: 3 },
            { icon: <Magnet className="w-5 h-5 text-rose-400" />, n: 4 },
            { icon: <Sparkles className="w-5 h-5 text-rose-400" />, n: 5 },
            { icon: <Maximize2 className="w-5 h-5 text-rose-400" />, n: 6 },
            { icon: <ShieldCheck className="w-5 h-5 text-rose-400" />, n: 7 },
          ].map(({ icon, n }) => (
            <div
              key={n}
              className={`surface-dark rounded-2xl p-6 space-y-3 ${n === 7 ? 'sm:col-span-2 lg:col-span-2 flex flex-col justify-between' : ''}`}
            >
              <div className="w-10 h-10 rounded-xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center">
                {icon}
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                {cms.highlights[`H${n}Title`]}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {cms.highlights[`H${n}Body`]}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Interactive Millimeter-Precise Height Adjustment Simulator */}
      <section id="height" className="border-y border-white/10 bg-[#0D1117]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/8 text-[11px] font-mono-spec text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" /> ERGONOMICS CERTIFIED
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight">
              Millimeter-precise height adjustment.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Rise effortlessly from 650mm to 1,250mm on dual synchronized brushless motors. Save 3 custom memory presets on the flush edge-integrated backlit OLED panel with anti-collision gyro protection.
            </p>

            {/* Interactive Slider + Memory Presets */}
            <div className="p-5 rounded-2xl bg-[#141923] border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Live Desk Elevation</span>
                <span className="px-3 py-1 rounded-lg bg-black border border-white/10 text-lg led-readout text-rose-400 font-bold">
                  {simHeightMm} mm
                </span>
              </div>
              <input
                type="range"
                min={650}
                max={1250}
                step={5}
                value={simHeightMm}
                onChange={(e) => setSimHeightMm(Number(e.target.value))}
                className="w-full vantage-slider"
              />
              <div className="grid grid-cols-3 gap-2">
                {[
                  [735, 'Preset 1', 'Sit · 73.5 cm'],
                  [950, 'Preset 2', 'Craft · 95 cm'],
                  [1120, 'Preset 3', 'Stand · 112 cm'],
                ].map(([mm, lbl, sub]) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setSimHeightMm(Number(mm))}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      Math.abs(simHeightMm - Number(mm)) < 20
                        ? 'bg-[#E11D48] border-[#E11D48] text-white'
                        : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold">{lbl}</div>
                    <div className="text-[10px] opacity-80">{sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                <div className="text-slate-400">Height Range</div>
                <div className="font-mono-spec font-bold text-white text-sm mt-0.5">650 – 1,250 mm</div>
              </div>
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                <div className="text-slate-400">Max Dynamic Load</div>
                <div className="font-mono-spec font-bold text-white text-sm mt-0.5">120 kg (265 lbs)</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-white/10 bg-[#090B0E] p-8 min-h-[360px] flex flex-col justify-end items-center relative overflow-hidden">
              <div className="absolute top-5 right-6 text-right font-mono-spec text-xs text-slate-500">
                <div>DUAL BRUSHLESS DC MOTORS</div>
                <div className="text-rose-400">36 mm/s · &lt;48 dB</div>
              </div>
              <div
                className="w-4/5 h-5 rounded-t-md bg-gradient-to-r from-[#222733] via-[#2C3242] to-[#222733] border border-white/20 flex items-center justify-end pr-4 transition-all duration-200"
                style={{ transform: `translateY(-${simLiftPx}px)` }}
              >
                <span className="text-[9px] led-readout text-rose-400">{simHeightMm}</span>
              </div>
              <div
                className="w-3/4 flex justify-between transition-all duration-200"
                style={{ height: `${95 + simLiftPx}px` }}
              >
                <div className="w-7 h-full bg-[#191E28] border-x border-white/15" />
                <div className="w-7 h-full bg-[#191E28] border-x border-white/15" />
              </div>
              <div className="w-5/6 h-3 rounded-full bg-[#191E28] border border-white/10" />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Cable Management & Single-Cable Power Column */}
      <section id="cables" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="text-xs font-mono-spec uppercase tracking-widest text-rose-400">
            Zero-Clutter Architecture
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
            All your cables, managed.
          </h2>
          <p className="text-sm text-slate-400">
            One concealed cord runs up inside the left motorized leg to power your entire setup inside a full-length rear hinged steel tray.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 relative rounded-3xl overflow-hidden border border-white/10">
            <img
              src="/images/vantage/cable-tray-cutaway.jpg"
              alt="Full-length hinged steel cable management tray cutaway"
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="absolute top-4 left-4 inline-flex p-1 rounded-full bg-black/75 backdrop-blur border border-white/15 text-xs">
              <button
                type="button"
                onClick={() => setTrayFlippedOpen(true)}
                className={`px-3.5 py-1.5 rounded-full font-semibold cursor-pointer ${trayFlippedOpen ? 'bg-[#E11D48] text-white' : 'text-slate-300'}`}
              >
                Hinged Cover Open
              </button>
              <button
                type="button"
                onClick={() => setTrayFlippedOpen(false)}
                className={`px-3.5 py-1.5 rounded-full font-semibold cursor-pointer ${!trayFlippedOpen ? 'bg-[#E11D48] text-white' : 'text-slate-300'}`}
              >
                Wall-Plug Path
              </button>
            </div>
            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-2xl bg-black/80 backdrop-blur border border-white/15 text-xs text-slate-200">
              {trayFlippedOpen
                ? 'Full-length steel tray (111 mm depth) swallows bulky surge strips, GaN bricks, and coiled excess cables with top-down access — never crawl under your desk.'
                : 'Single-Cable Power Column™: One BIS IS:1293 AC cable enters the bottom of the left leg and exits a flush outlet at the top inside the tray.'}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="surface-dark rounded-2xl p-6 space-y-2.5">
              <PlugZap className="w-5 h-5 text-rose-400" />
              <h3 className="font-display text-xl font-bold text-white">
                One cable to power your entire setup
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Our internal conduit column eliminates dangling power-strip cords during height transitions and keeps floors completely bare.
              </p>
            </div>
            <div className="surface-dark rounded-2xl p-6 space-y-2.5">
              <Layers className="w-5 h-5 text-rose-400" />
              <h3 className="font-display text-xl font-bold text-white">
                Full-length top-access hinged tray
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Spanning the full rear edge with soft-damped steel hinges, rated for 10,000 open/close cycles and up to 25 kg on the rear cover.
              </p>
            </div>
            <div className="surface-dark rounded-2xl p-6 space-y-2.5">
              <Magnet className="w-5 h-5 text-rose-400" />
              <h3 className="font-display text-xl font-bold text-white">
                Magnetic channels on every leg
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Snap MagLink™ cable sheaths and anchors onto either steel leg or underside without glue, screws, or peeling tape.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Select from 2 Colors & 4 Sizes Explorer */}
      <section id="sizes" className="border-y border-white/10 bg-[#0D1117]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="text-xs font-mono-spec uppercase tracking-widest text-rose-400">
                2 Colors · 4 Precision Sizes
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
                A desk for every setup.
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
                    previewColor === cid ? 'bg-white text-[#090B0E]' : 'text-slate-300'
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
                src={previewColor === 'white' ? '/images/vantage/apex-pro-white.jpg' : '/images/vantage/hero-apex-pro.jpg'}
                alt={`VANTAGE APEX Pro ${previewColor}`}
                className="w-full aspect-[16/10] object-cover transition duration-300"
              />
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="grid grid-cols-2 gap-2.5">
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
                          ? 'bg-[#E11D48]/15 border-[#E11D48] text-white'
                          : 'bg-[#141923] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-base">{info.label}</span>
                        {info.badge && (
                          <span className="px-2 py-0.5 rounded-full bg-white/15 text-[9px] font-bold">
                            {info.badge}
                          </span>
                        )}
                      </div>
                      <div className="font-mono-spec text-xs text-slate-300 mt-1">{info.metric}</div>
                      <div className="font-mono-spec text-[11px] text-slate-500">{info.imperial}</div>
                    </button>
                  );
                })}
              </div>

              {/* Scaled footprint bar */}
              <div className="p-4 rounded-2xl bg-[#141923] border border-white/10 space-y-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Relative Desktop Span</span>
                  <span className="font-mono-spec text-white font-semibold">{sizeInfo[previewSize].metric}</span>
                </div>
                <div className="h-4 rounded-full bg-black/50 overflow-hidden p-0.5">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      previewColor === 'white' ? 'bg-slate-200' : 'bg-[#E11D48]'
                    }`}
                    style={{ width: `${sizeInfo[previewSize].wPct}%` }}
                  />
                </div>
              </div>

              {selectedApexVariant && (
                <div className="p-5 rounded-2xl bg-[#141923] border border-white/10 flex flex-wrap items-center justify-between gap-4">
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
                        step: 3,
                      });
                      navigate('/configure/vantage-apex-pro');
                    }}
                    className="px-6 py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold cursor-pointer"
                  >
                    Configure This Size →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6. FluxPad™ Magnetic Desk Mat Switcher */}
      <section id="fluxpad" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-mono-spec uppercase tracking-widest text-rose-400">
              FluxPad™ Magnetic Ecosystem
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
              A fresh new look. Anytime you want.
            </h2>
            <p className="text-sm text-slate-400">
              Full-coverage magnetic mats snap flush edge-to-edge with brushed aluminum sleeves. Swap Signature leatherettes and Special Collector artwork in seconds.
            </p>
          </div>
          <Link to="/accessories?cat=FluxPad" className="text-xs font-semibold text-rose-400 hover:text-rose-300">
            Browse all 10 FluxPad™ Mats →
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
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateSetup({ matProductId: activeMat.id, deskId: 'vantage-apex-pro', step: 3 });
                      navigate('/configure/vantage-apex-pro');
                    }}
                    className="px-4 py-2 rounded-full bg-[#E11D48] text-white text-xs font-semibold cursor-pointer"
                  >
                    Equip Mat →
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-2 gap-3">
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
                    className="h-12 rounded-xl border border-white/15 flex items-end p-1.5"
                    style={style ? { background: style.background } : undefined}
                  >
                    {style?.accentLine && (
                      <span className="h-0.5 w-10 rounded-full" style={{ backgroundColor: style.accentLine }} />
                    )}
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
      </section>

      {/* 7. Complete Modular Magnetic Add-Ons Showcase Grid */}
      <section id="addons" className="border-y border-white/10 bg-[#0D1117]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-mono-spec uppercase tracking-widest text-rose-400">
                18 Modular Desk Add-Ons
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
                Build your space to fit you.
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
                      : 'bg-black/40 border-white/15 text-slate-300 hover:text-white'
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
                    <div className="relative h-40 bg-black overflow-hidden">
                      <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                      {p.badge && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#E11D48] text-[10px] font-bold text-white">
                          {p.badge}
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="text-[10px] font-mono-spec text-slate-400 uppercase">{p.category}</div>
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
                        {stk.status === 'preorder' ? 'Pre-Order' : stk.status === 'low_stock' ? `${stk.availableQty} left` : 'In Stock'}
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
                      className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-[#E11D48] text-white text-[11px] font-semibold cursor-pointer transition"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center">
            <Link
              to="/accessories"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold transition"
            >
              View All 18 Add-Ons &amp; Accessories <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8. Not All Desks Are Created Equal + Mechanical Stress Lab */}
      <section id="testing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-16">
        <div className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-xs font-mono-spec uppercase tracking-widest text-rose-400">
              Engineering Difference
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
              Not all desks are created equal.
            </h2>
          </div>

          <div className="flex flex-wrap justify-center gap-2 text-xs">
            {(
              [
                ['panel', 'Flush Edge Controller'],
                ['tray', 'Full-Length Steel Tray'],
                ['rgb', 'Magnetic Smart Lighting'],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDiffTab(id)}
                className={`px-5 py-2.5 rounded-full border font-semibold cursor-pointer transition ${
                  diffTab === id ? 'bg-white text-[#090B0E] border-white' : 'border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-7 rounded-3xl bg-[#1A0D13] border border-[#E11D48]/40 space-y-2.5">
              <div className="text-xs font-mono-spec text-rose-400 font-bold">VANTAGE APEX PRO</div>
              <h3 className="font-display text-2xl font-bold text-white">
                {diffTab === 'panel'
                  ? 'Flush-Integrated Edge OLED Panel'
                  : diffTab === 'tray'
                    ? 'Full-Span Hinged Steel Cable Tray'
                    : 'Zero-Adhesive Magnetic Track RGB'}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {diffTab === 'panel'
                  ? 'Built flush into the front steel edge so your chair armrests glide smoothly underneath with zero bumps or protruding plastic control boxes.'
                  : diffTab === 'tray'
                    ? 'Spans the entire rear width with 111 mm vertical clearance and soft-damped top-access lid so adding gear never requires flipping the desk.'
                    : 'ChromaStrip™ snaps magnetically to the rear steel lip in 3 seconds — zero peeling glue strips or messy adhesive residue.'}
              </p>
            </div>
            <div className="p-7 rounded-3xl bg-[#11151C] border border-white/10 space-y-2.5">
              <div className="text-xs font-mono-spec text-slate-500">ORDINARY STANDING DESKS</div>
              <h3 className="font-display text-2xl font-bold text-slate-300">
                {diffTab === 'panel'
                  ? 'Protruding Screw-On Control Box'
                  : diffTab === 'tray'
                    ? 'Single Cup-Sized Plastic Grommet'
                    : 'Cheap Adhesive-Tape LED Strips'}
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                {diffTab === 'panel'
                  ? 'Hangs beneath the lip like an afterthought, catching knees and chair arms every time you turn.'
                  : diffTab === 'tray'
                    ? 'Forces separate aftermarket wire baskets that leave power bricks dangling and visible beneath the desk.'
                    : 'Unsticks within weeks from warm surface heat, leaving residue across wood veneer or laminate.'}
              </p>
            </div>
          </div>
        </div>

        {/* Stress Test Numbers */}
        <div className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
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
      </section>

      {/* 9. Which VANTAGE Desk Is Right For You? */}
      <section id="compare" className="border-y border-white/10 bg-[#0D1117]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-mono-spec uppercase tracking-widest text-rose-400">
                Lineup Comparison
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Which VANTAGE desk is right for you?
              </h2>
            </div>
            <Link to="/compare" className="text-xs font-semibold text-rose-400 hover:text-rose-300">
              Full Compatibility Matrix →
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
                    isApex ? 'bg-[#1A0D13] border-[#E11D48]/60' : 'bg-[#11151C] border-white/10'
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
                      className="w-full h-40 object-cover rounded-2xl border border-white/10"
                    />
                    <div className="text-xs text-slate-300 space-y-2">
                      <div className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{isApex ? '650–1,250 mm Dual-Motor' : isEvo ? '720–1,170 mm Dual-Motor' : '735 mm Fixed (+20 mm level)'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{isEvo ? 'Dedicated Magnetic Zones' : '100% Magnetic Steel Top'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{isApex ? '4 Sizes · Black & Pure White' : isEvo ? '2 Sizes · Black Only' : '1.5m · L-Wing Ready'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3 pt-4 border-t border-white/10">
                    <div className="font-display text-xl font-bold text-white">
                      From {formatInr(d.basePriceInr, includeGst)}
                    </div>
                    <Link
                      to={`/configure/${d.id}`}
                      className={`block w-full py-2.5 rounded-full text-center text-xs font-bold transition ${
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
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#12161F] to-[#0A0C10] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <img
                src="/images/vantage/aero-x-chair.jpg"
                alt="VANTAGE AERO X Ergonomic Chair"
                className="w-full aspect-[4/3] object-cover rounded-2xl border border-white/10"
              />
            </div>
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-[11px] font-bold text-rose-300">
                <Zap className="w-3.5 h-3.5" /> PAIR WITH ANY DESK · SAVE EXTRA ₹4,000
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
                VANTAGE AERO X
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
                {chair.description}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {[
                  ['Sculpted Backrest', 'Contoured shoulder wings for free natural movement.'],
                  ['Pebble Seat Base', 'Gently sloped edges distribute seated pressure evenly.'],
                  ['Cold-Cure Foam', 'Responsive medium-firm support with magnetic head pillow.'],
                ].map(([t, d]) => (
                  <div key={t} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                    <div className="font-semibold text-white">{t}</div>
                    <div className="text-[11px] text-slate-400">{d}</div>
                  </div>
                ))}
              </div>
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
                  className="px-6 py-3 rounded-full border border-white/20 text-white text-xs font-semibold hover:bg-white/10 cursor-pointer"
                >
                  Bundle With Desk (−₹4,000)
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 11. Frequently Asked Questions */}
      {cms.faqs.length > 0 && (
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-6">
          <h2 className="font-display text-3xl font-bold text-white text-center">
            Frequently Asked Questions
          </h2>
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
