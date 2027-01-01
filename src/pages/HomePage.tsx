import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpDown,
  Cable,
  Check,
  ShieldCheck,
  Weight,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import {
  DESK_FINISHES,
  formatInr,
  getDeskPhotoForConfig,
  parseProductVariants,
  type DeskFinishId,
  type DeskShapeId,
} from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { cms, products, productsById } = useSite();
  const { includeGst, updateSetup, openProductDetail } = useSetupStore();

  const [activeFinish, setActiveFinish] = useState<DeskFinishId>('walnut');
  const [heroShape, setHeroShape] = useState<DeskShapeId>('standard');

  const finishObj = DESK_FINISHES.find((f) => f.id === activeFinish) || DESK_FINISHES[0];
  const standardDesk = productsById['desk-standard'];
  const lshapeDesk = productsById['desk-lshape'];
  const modularAddons = products.filter((p) => p.type === 'accessory' && p.active);

  const handleConfigureWith = (patch: {
    shapeId?: DeskShapeId;
    finishId?: DeskFinishId;
    addonId?: string;
  }) => {
    const nextPatch: Record<string, any> = {};
    if (patch.shapeId) nextPatch.shapeId = patch.shapeId;
    if (patch.finishId) nextPatch.finishId = patch.finishId;
    if (patch.addonId) {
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

  return (
    <div className="bg-[#FAF9F6] text-[#141413]">
      <SeoHead />

      {/* ================================================================= */}
      {/* 1. CLEAN ARCHITECTURAL HERO — INTRODUCING THE BASE DESK           */}
      {/* ================================================================= */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-24 space-y-10">
        <div className="max-w-3xl space-y-5">
          <div className="text-xs font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
            {cms.hero.Eyebrow || 'The Base Desk'}
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[#141413] leading-[1.06]">
            {cms.hero.Title || 'Solid natural surfaces. Precision motion beneath.'}
          </h1>
          <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-2xl">
            {cms.hero.Subtitle ||
              'Start with a timeless sit-to-stand desk crafted in solid hardwood, sustainable bamboo, matte Fenix, or honed sintered stone — then add only the modular accessories your work calls for.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/configure"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#141413] hover:bg-[#292524] text-[#FAF9F6] text-sm font-semibold transition"
            >
              Customize &amp; Calculate Price <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#finishes"
              className="px-6 py-3.5 rounded-full border border-[#D4CEC4] bg-white hover:bg-[#F2EFE9] text-[#141413] text-sm font-medium transition"
            >
              Explore Finishes
            </a>
          </div>
        </div>

        {/* Hero Realistic Studio Photo */}
        <div className="rounded-3xl overflow-hidden border border-[#E7E3DC] bg-[#EAE6DF] shadow-sm">
          <img
            src="/images/desk/standard-walnut.jpg"
            alt="VANTAGE Base Desk in solid American Black Walnut"
            className="w-full aspect-[16/9] object-cover"
          />
        </div>

        {/* Concise Spec Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          {[
            ['5 Finishes', 'Walnut, Bamboo, Oak, Fenix & Stone'],
            ['2 Shapes', 'Standard & L-Shaped Executive'],
            ['140–160 kg', 'Reinforced Steel Load Capacity'],
            ['5-Year Warranty', 'Frame, Hydraulic Lift & Electronics'],
          ].map(([title, sub]) => (
            <div key={title} className="p-4 rounded-2xl bg-white border border-[#E7E3DC]">
              <div className="font-display text-lg font-bold text-[#141413]">{title}</div>
              <div className="text-xs text-[#78716C] mt-0.5">{sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. PREMIUM TABLETOP FINISHES (CORE MATERIAL SHOWCASE)             */}
      {/* ================================================================= */}
      <section id="finishes" className="border-y border-[#E7E3DC] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="text-xs font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
                Materials &amp; Finishes
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#141413] leading-tight">
                Five architectural tabletops. Choose the surface you want to touch every day.
              </h2>
            </div>

            {/* Shape preview toggle inside finishes */}
            <div className="inline-flex p-1 rounded-full bg-[#F2EFE9] border border-[#E7E3DC] text-xs self-start">
              {(
                [
                  ['standard', 'Standard Desk'],
                  ['lshape', 'L-Shaped Desk'],
                ] as const
              ).map(([sid, lbl]) => (
                <button
                  key={sid}
                  type="button"
                  onClick={() => setHeroShape(sid)}
                  className={`px-4 py-2 rounded-full font-medium transition cursor-pointer ${
                    heroShape === sid
                      ? 'bg-white text-[#141413] shadow-xs'
                      : 'text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Finish Swatch Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {DESK_FINISHES.map((fin) => {
              const selected = fin.id === activeFinish;
              return (
                <button
                  key={fin.id}
                  type="button"
                  onClick={() => setActiveFinish(fin.id)}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-3 ${
                    selected
                      ? 'bg-[#141413] border-[#141413] text-white shadow-sm'
                      : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#141413] hover:border-[#A8A29E]'
                  }`}
                >
                  <span
                    className="w-8 h-8 rounded-full border border-black/15 shrink-0 shadow-inner"
                    style={{ backgroundColor: fin.swatchHex }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{fin.shortName}</div>
                    <div className={`text-[10px] truncate ${selected ? 'text-white/70' : 'text-[#78716C]'}`}>
                      {fin.category}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Main Photorealistic Finish Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 rounded-3xl overflow-hidden border border-[#E7E3DC] bg-[#EAE6DF]">
              <img
                src={getDeskPhotoForConfig(heroShape, activeFinish)}
                alt={`VANTAGE ${heroShape === 'lshape' ? 'L-Shaped' : 'Standard'} Desk in ${finishObj.name}`}
                className="w-full aspect-[16/9] object-cover transition duration-300"
              />
            </div>

            <div className="lg:col-span-4 space-y-5">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-[11px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                  <span
                    className="w-3 h-3 rounded-full border border-black/15"
                    style={{ backgroundColor: finishObj.swatchHex }}
                  />
                  {finishObj.category}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#141413]">
                  {finishObj.name}
                </h3>
                <p className="text-sm text-[#57534E] leading-relaxed">{finishObj.origin}</p>
              </div>

              <div className="rounded-2xl bg-[#FAF9F6] border border-[#E7E3DC] divide-y divide-[#E7E3DC] text-xs">
                <div className="px-4 py-3 flex justify-between gap-3">
                  <span className="text-[#78716C]">Profile</span>
                  <span className="font-medium text-[#141413] text-right">{finishObj.thickness}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-3">
                  <span className="text-[#78716C]">Texture</span>
                  <span className="font-medium text-[#141413] text-right">{finishObj.feel}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-3">
                  <span className="text-[#78716C]">Durability</span>
                  <span className="font-medium text-[#141413] text-right">{finishObj.care}</span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-3">
                  <span className="text-[#78716C]">Base Desk From</span>
                  <span className="font-bold text-[#141413]">
                    {formatInr(
                      (heroShape === 'lshape'
                        ? lshapeDesk?.basePriceInr || 79900
                        : standardDesk?.basePriceInr || 54900) + finishObj.priceDeltaInr,
                      includeGst
                    )}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleConfigureWith({ shapeId: heroShape, finishId: activeFinish })}
                className="w-full py-3.5 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition"
              >
                Customize in {finishObj.shortName} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* All 5 Finishes At-a-Glance Visual Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            {DESK_FINISHES.map((fin) => (
              <button
                key={fin.id}
                type="button"
                onClick={() => setActiveFinish(fin.id)}
                className={`group rounded-2xl overflow-hidden border text-left transition cursor-pointer bg-[#FAF9F6] ${
                  fin.id === activeFinish
                    ? 'border-[#141413] ring-1 ring-[#141413]'
                    : 'border-[#E7E3DC] hover:border-[#A8A29E]'
                }`}
              >
                <img
                  src={heroShape === 'lshape' ? fin.lshapeImage : fin.standardImage}
                  alt={fin.name}
                  className="w-full aspect-[16/10] object-cover"
                />
                <div className="p-2.5">
                  <div className="text-xs font-semibold text-[#141413] truncate">{fin.name}</div>
                  <div className="text-[10px] text-[#78716C]">
                    {fin.priceDeltaInr === 0 ? 'Included' : `+${formatInr(fin.priceDeltaInr)}`}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. TWO ARCHITECTURAL SHAPES — STANDARD & L-SHAPED                 */}
      {/* ================================================================= */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 space-y-10">
        <div className="max-w-2xl space-y-2.5">
          <div className="text-xs font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
            Two Silhouettes
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#141413]">
            Standard or L-Shaped. Same precision frame.
          </h2>
          <p className="text-sm sm:text-base text-[#57534E]">
            Both shapes are available in every finish above, shown here in {finishObj.name}.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              shapeId: 'standard' as DeskShapeId,
              title: 'Standard Rectangular Desk',
              dims: '150 × 75 cm (Regular) · 180 × 80 cm (Executive XL)',
              legs: 'Dual-column synchronized lift · 140 kg load capacity',
              price: (standardDesk?.basePriceInr || 54900) + finishObj.priceDeltaInr,
              image: finishObj.standardImage,
            },
            {
              shapeId: 'lshape' as DeskShapeId,
              title: 'L-Shaped Executive Desk',
              dims: '160 × 140 cm (Studio L) · 180 × 160 cm (Executive L)',
              legs: 'Triple-column synchronized lift · 160 kg load · Reversible Left/Right',
              price: (lshapeDesk?.basePriceInr || 79900) + finishObj.priceDeltaInr,
              image: finishObj.lshapeImage,
            },
          ].map((card) => (
            <div
              key={card.shapeId}
              className="surface-card surface-card-hover rounded-3xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full aspect-[16/10] object-cover bg-[#EAE6DF]"
                />
                <div className="p-6 sm:p-7 space-y-2.5">
                  <h3 className="font-display text-2xl font-bold text-[#141413]">{card.title}</h3>
                  <div className="text-xs font-mono-spec text-[#8A5A36]">{card.dims}</div>
                  <p className="text-sm text-[#57534E]">{card.legs}</p>
                </div>
              </div>
              <div className="px-6 sm:px-7 pb-6 pt-4 border-t border-[#F0ECE4] flex items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] text-[#78716C]">Starting in {finishObj.shortName}</div>
                  <div className="font-display text-xl font-bold text-[#141413]">
                    {formatInr(card.price, includeGst)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleConfigureWith({ shapeId: card.shapeId, finishId: activeFinish })}
                  className="px-5 py-2.5 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold cursor-pointer transition"
                >
                  Select Shape →
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. BASE DESK ENGINEERING & BUILD QUALITY                          */}
      {/* ================================================================= */}
      <section className="border-y border-[#E7E3DC] bg-[#F2EFE9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 space-y-12">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-xs font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
              Base Desk Engineering
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#141413]">
              Quiet mechanics. Zero visible clutter. Built to last.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: <ArrowUpDown className="w-5 h-5 text-[#8A5A36]" />,
                  title: 'Precision Hydraulic-Smooth Lift',
                  body: '650 to 1,250 mm millimeter-accurate travel below 45 dB, with a flush edge controller, 3 memory presets, and gyroscopic anti-collision.',
                },
                {
                  icon: <Cable className="w-5 h-5 text-[#8A5A36]" />,
                  title: 'Concealed Cable Management',
                  body: 'Full-length steel under-desk tray hides power strips, adapters, and excess cords — leaving only one clean cord to the wall.',
                },
                {
                  icon: <Weight className="w-5 h-5 text-[#8A5A36]" />,
                  title: '140–160 kg Load Support',
                  body: 'Heavy-gauge cold-rolled steel columns engineered for rock-solid lateral stability even at standing height under multi-monitor setups.',
                },
                {
                  icon: <ShieldCheck className="w-5 h-5 text-[#8A5A36]" />,
                  title: '5-Year Comprehensive Warranty',
                  body: 'Covers steel frame, synchronized lift columns, controller, power electronics, and surface workmanship — with pan-India insured delivery.',
                },
              ].map((feat) => (
                <div key={feat.title} className="p-6 rounded-2xl bg-white border border-[#E7E3DC] space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FAF9F6] border border-[#E7E3DC] flex items-center justify-center">
                    {feat.icon}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#141413]">{feat.title}</h3>
                  <p className="text-xs text-[#57534E] leading-relaxed">{feat.body}</p>
                </div>
              ))}
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="rounded-3xl overflow-hidden border border-[#E7E3DC] bg-white">
                <img
                  src="/images/desk/cable-tray.jpg"
                  alt="Concealed full-length under-desk steel cable tray"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
              <p className="text-xs text-[#57534E] px-1">
                Full-length concealed steel cable tray keeps surge strips, chargers, and display cords completely out of sight at every desk height.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 5. MODULAR ADD-ONS — WHAT YOUR BASE DESK CAN BECOME               */}
      {/* ================================================================= */}
      <section id="addons" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
              Modular Add-Ons
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#141413]">
              Keep it minimal — or expand cleanly underneath and above.
            </h2>
            <p className="text-sm sm:text-base text-[#57534E]">
              Every module bolts into pre-threaded underside steel rails or clamps cleanly to the rear edge — zero permanent drilling into your wood or stone surface.
            </p>
          </div>
        </div>

        {/* Full Equipped Transformation Hero Photo */}
        <div className="rounded-3xl overflow-hidden border border-[#E7E3DC] bg-white">
          <img
            src="/images/desk/addon-full-setup.jpg"
            alt="Solid walnut VANTAGE desk equipped with dual monitor arms, under-desk CPU rack, file rack, sliding drawer, and diffused RGB lighting"
            className="w-full aspect-[16/9] object-cover"
          />
          <div className="px-6 py-4 bg-white border-t border-[#E7E3DC] flex flex-wrap items-center justify-between gap-3 text-xs text-[#57534E]">
            <span>
              Shown: <strong className="text-[#141413]">American Black Walnut</strong> equipped with Dual Monitor Mount, Under-Desk CPU Rack, File Rack, Sliding Utility Drawer &amp; Diffused Ambient RGB.
            </span>
            <Link to="/configure" className="font-semibold text-[#141413] underline underline-offset-2">
              Build this exact setup →
            </Link>
          </div>
        </div>

        {/* The 5 Modular Add-Ons Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {modularAddons.map((addon, idx) => {
            const firstVar = parseProductVariants(addon)[0];
            return (
              <div
                key={addon.id}
                className="surface-card surface-card-hover rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => openProductDetail(addon.id)}
                    className="block w-full text-left cursor-pointer"
                  >
                    <img
                      src={addon.image}
                      alt={addon.name}
                      className="w-full aspect-[4/3] object-cover bg-[#EAE6DF]"
                    />
                  </button>
                  <div className="p-6 space-y-2">
                    <div className="text-[11px] font-mono-spec text-[#8A5A36]">
                      0{idx + 1} · MODULAR ADD-ON
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#141413]">{addon.name}</h3>
                    <p className="text-xs text-[#57534E] leading-relaxed">{addon.description}</p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#F0ECE4] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#141413]">
                      {formatInr(firstVar?.bundlePriceInr || addon.bundlePriceInr, includeGst)}
                    </div>
                    <div className="text-[11px] text-[#78716C]">With desk bundle</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openProductDetail(addon.id)}
                      className="px-3.5 py-2 rounded-full border border-[#D4CEC4] text-xs font-medium text-[#141413] hover:bg-[#F2EFE9] cursor-pointer"
                    >
                      Specs
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfigureWith({ finishId: activeFinish, addonId: addon.id })}
                      className="px-4 py-2 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Clean Proceed to Page 2 Band */}
        <div className="rounded-3xl bg-[#141413] text-[#FAF9F6] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="text-xs font-mono-spec uppercase tracking-[0.2em] text-[#D6B08C]">
              Ready to Build
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold">
              Configure your desk and calculate your exact price.
            </h2>
            <div className="flex flex-wrap gap-4 text-xs text-white/75 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Instant realistic preview
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Live GST pricing calculator
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Automatic bundle savings
              </span>
            </div>
          </div>
          <Link
            to="/configure"
            className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-[#FAF9F6] hover:bg-white text-[#141413] text-sm font-bold shrink-0 transition"
          >
            Open Visual Customizer <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
};
