import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Sparkles, Truck, ShieldCheck, Plug, Trees } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { formatInr } from '../config/brand';
import { type PillarId } from '../data/catalog';
import { parseCmsNumber } from '../cms/cmsParser';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { ChatushScene } from '../three/configurators/ChatushScene';
import { SthapatyaScene } from '../three/configurators/SthapatyaScene';
import { VistaraConfigurator } from '../three/configurators/VistaraConfigurator';
import { VyuhConfigurator } from '../three/configurators/VyuhConfigurator';
import { UpakaranaScene } from '../three/configurators/UpakaranaScene';
import { SimhasanaScene } from '../three/configurators/SimhasanaScene';
import { SeoHead } from '../components/SeoHead';

const SIMPLE_PILLAR_META: Record<
  PillarId,
  {
    shortTitle: string;
    plainSubtitle: string;
    bestFor: string;
    sizeHint: string;
  }
> = {
  chatush: {
    shortTitle: 'Modular Tile Desk',
    plainSubtitle: 'Swap power, wireless charging & wood tiles anytime',
    bestFor: 'Best if you like customizing where power & chargers sit',
    sizeHint: '3.5 – 7 ft or L-Shape',
  },
  sthapatya: {
    shortTitle: 'Custom-Size Desk',
    plainSubtitle: 'Seamless wooden desk made to your exact room size',
    bestFor: 'Best for a clean executive desk in any exact width',
    sizeHint: '3.5 – 7.2 ft · Fixed or Sit-Stand',
  },
  vistara: {
    shortTitle: 'Expandable Desk',
    plainSubtitle: 'Start at 4 ft and add side wings or an L-corner anytime',
    bestFor: 'Best if you want flexibility to grow your desk later',
    sizeHint: '4 – 8 ft + Optional L-Corner',
  },
  vyuh: {
    shortTitle: 'Compact Desk + Shelf',
    plainSubtitle: 'Smart vertical wall-shelf & pegboard for smaller rooms',
    bestFor: 'Best for city apartments & compact home offices',
    sizeHint: '4 × 2 ft Compact Footprint',
  },
  upakarana: {
    shortTitle: 'Desk Accessories',
    plainSubtitle: 'Power hubs, leather desk mats, lights & monitor stands',
    bestFor: 'Best for upgrading your desk with clutter-free add-ons',
    sizeHint: 'Fits all our desks',
  },
  simhasana: {
    shortTitle: 'Executive Chairs',
    plainSubtitle: 'Cool, breathable all-day chairs with marble-safe wheels',
    bestFor: 'Best for 10–12 hour comfort in Indian weather',
    sizeHint: '4 Styles · Executive & Visitor',
  },
};

export const HomePage: React.FC = () => {
  const { hash } = useLocation();
  const { cms, catalog } = useSite();
  const { includeGst } = useWorkspaceStore();

  const [activePillar, setActivePillar] = useState<PillarId>('sthapatya');

  useEffect(() => {
    if (hash === '#products' || hash === '#proizvodi') {
      setTimeout(() => {
        document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [hash]);

  const currentPillar =
    catalog.pillars.find((p) => p.id === activePillar) || catalog.pillars[0];

  const deskPillars = catalog.pillars.filter((p) => p.categoryGroup === 'desks');
  const chairPillar = catalog.pillars.find((p) => p.id === 'simhasana');
  const accPillar = catalog.pillars.find((p) => p.id === 'upakarana');

  return (
    <div>
      <SeoHead />

      {/* 1. CALM, CLEAR HERO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14">
        <div className="max-w-3xl space-y-5">
          <div className="text-xs font-medium uppercase tracking-widest text-[#9E7B42]">
            {cms.hero.Eyebrow || 'HANDCRAFTED IN JAIPUR · MADE FOR INDIAN OFFICES'}
          </div>
          <h1 className="font-display text-4xl sm:text-6xl leading-[1.06] font-normal text-[var(--ink-primary)]">
            {cms.hero.Headline ||
              'Executive desks and chairs, made to fit the way you work.'}
          </h1>
          <p className="text-base sm:text-lg text-[var(--ink-secondary)] leading-relaxed">
            {cms.hero.Subheadline}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="#products"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#181614] text-[#FAF8F3] text-sm font-medium hover:bg-[#2C2824] transition"
            >
              <span>{cms.hero.PrimaryCTA || 'Explore Desks & Chairs'}</span>
              <ArrowRight className="w-4 h-4 text-[#C59B57]" />
            </a>
            <Link
              to="/bespoke-desks"
              className="inline-flex items-center gap-2 px-6 py-3.5 border hairline-border bg-[var(--bg-elevated)] text-sm font-medium hover:border-[#9E7B42] transition"
            >
              <span>{cms.hero.SecondaryCTA || 'Request a Custom Size'}</span>
              <ArrowRight className="w-4 h-4 text-[#9E7B42]" />
            </Link>
          </div>
        </div>

        {/* Simple 4-Step Promise Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-12 pt-8 border-t hairline-border">
          {[
            {
              icon: Trees,
              title: 'Real Indian Hardwood',
              desc: 'Solid Teak, Sheesham & Rosewood — zero particleboard.',
            },
            {
              icon: Plug,
              title: 'Hidden Power & Chargers',
              desc: 'Built-in Indian 3-pin sockets, fast USB-C & wireless charging.',
            },
            {
              icon: Truck,
              title: 'Free Setup in 8 Cities',
              desc: 'Delivered, assembled, and leveled in your office by our team.',
            },
            {
              icon: ShieldCheck,
              title: '18% GST Invoice Included',
              desc: 'Ready for instant company Input Tax Credit (B2B GSTIN).',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3">
                <div className="p-2 bg-[var(--bg-elevated)] border hairline-border shrink-0">
                  <Icon className="w-4 h-4 text-[#9E7B42]" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">{item.title}</div>
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. SIMPLE "WHICH DESK FITS YOU?" PICKER */}
      <section className="bg-[var(--bg-surface)] border-y hairline-border py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-medium uppercase tracking-widest text-[#9E7B42]">
              Step 1 · Choose Your Desk Style
            </div>
            <h2 className="font-display text-3xl sm:text-5xl">
              Four simple desk styles. Customize any one in 4 easy steps.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {deskPillars.map((desk) => {
              const meta = SIMPLE_PILLAR_META[desk.id];
              return (
                <Link
                  key={desk.id}
                  to={desk.route}
                  className="group p-6 bg-[var(--bg-elevated)] border hairline-border hover:border-[#9E7B42] transition flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-2.5">
                    <div className="text-xs font-medium text-[#9E7B42]">{meta.sizeHint}</div>
                    <h3 className="font-display text-3xl text-[var(--ink-primary)]">
                      {meta.shortTitle}
                    </h3>
                    <div className="text-xs text-[var(--ink-tertiary)]">
                      Collection: {desk.id.charAt(0).toUpperCase() + desk.id.slice(1)}
                    </div>
                    <p className="text-sm text-[var(--ink-secondary)] leading-relaxed pt-1">
                      {meta.plainSubtitle}
                    </p>
                    <div className="text-xs text-[var(--ink-primary)] bg-[var(--bg-canvas)] border hairline-border px-3 py-2">
                      {meta.bestFor}
                    </div>
                  </div>
                  <div className="pt-4 border-t hairline-border flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[var(--ink-tertiary)]">Starting from</div>
                      <div className="text-base font-semibold">
                        {formatInr(desk.startingPriceInr, includeGst)}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#9E7B42] group-hover:translate-x-1 transition-transform">
                      Customize <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Matching Chairs & Accessories Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            {chairPillar && (
              <Link
                to="/product/simhasana"
                className="group p-6 bg-[var(--bg-elevated)] border hairline-border hover:border-[#9E7B42] transition flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-md">
                  <div className="text-xs font-medium text-[#9E7B42]">
                    Executive &amp; Visitor Chairs · Simhasana
                  </div>
                  <h3 className="font-display text-3xl">Comfortable All-Day Chairs</h3>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    Breathable cane, spine-support mesh, or soft leather — with quiet wheels safe
                    for marble floors.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[var(--ink-tertiary)]">From</div>
                  <div className="text-lg font-semibold">
                    {formatInr(chairPillar.startingPriceInr, includeGst)}
                  </div>
                  <div className="text-xs font-medium text-[#9E7B42] mt-1 inline-flex items-center gap-1">
                    Explore Chairs <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            )}

            {accPillar && (
              <Link
                to="/product/upakarana"
                className="group p-6 bg-[var(--bg-elevated)] border hairline-border hover:border-[#9E7B42] transition flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-md">
                  <div className="text-xs font-medium text-[#9E7B42]">
                    Matching Add-Ons · Upakarana
                  </div>
                  <h3 className="font-display text-3xl">Desk Accessories &amp; Power</h3>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    Leather desk mats, monitor stands with warm lights, hidden power hubs, drawers &amp;
                    wool chair mats.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[var(--ink-tertiary)]">From</div>
                  <div className="text-lg font-semibold">
                    {formatInr(accPillar.startingPriceInr, includeGst)}
                  </div>
                  <div className="text-xs font-medium text-[#9E7B42] mt-1 inline-flex items-center gap-1">
                    Browse Add-Ons <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE 3D PREVIEW (SIMPLE TABS, NO CLUTTER) */}
      <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-medium uppercase tracking-widest text-[#9E7B42]">
            Interactive 3D Preview
          </div>
          <h2 className="font-display text-3xl sm:text-5xl">
            Take a quick 360° look before you customize.
          </h2>
        </div>

        {/* Clean Tab Bar */}
        <div className="flex flex-wrap gap-2">
          {catalog.pillars.map((pillar) => {
            const active = pillar.id === currentPillar.id;
            const meta = SIMPLE_PILLAR_META[pillar.id];
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setActivePillar(pillar.id)}
                className={`px-4 py-2.5 text-sm font-medium border transition cursor-pointer ${
                  active
                    ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                    : 'bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hairline-border hover:border-[#9E7B42]'
                }`}
              >
                {meta.shortTitle}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <ExecutiveStage
              heightClass="h-[420px] sm:h-[480px]"
              compactControls
              badgeLabel={`${SIMPLE_PILLAR_META[currentPillar.id].shortTitle} · Interactive 3D`}
            >
              {currentPillar.id === 'chatush' && <ChatushScene />}
              {currentPillar.id === 'sthapatya' && <SthapatyaScene />}
              {currentPillar.id === 'vistara' && <VistaraConfigurator />}
              {currentPillar.id === 'vyuh' && <VyuhConfigurator />}
              {currentPillar.id === 'upakarana' && <UpakaranaScene />}
              {currentPillar.id === 'simhasana' && <SimhasanaScene />}
            </ExecutiveStage>
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 bg-[var(--bg-elevated)] border hairline-border space-y-5">
            <div className="text-xs font-medium text-[#9E7B42]">{currentPillar.leadTime}</div>
            <div>
              <h3 className="font-display text-4xl">
                {SIMPLE_PILLAR_META[currentPillar.id].shortTitle}
              </h3>
              <div className="text-xs text-[var(--ink-tertiary)] mt-1">{currentPillar.name}</div>
            </div>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              {currentPillar.summary}
            </p>

            <ul className="space-y-2.5 pt-1">
              {currentPillar.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-[var(--ink-primary)]">
                  <Check className="w-4 h-4 text-[#9E7B42] shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>

            <div className="pt-5 border-t hairline-border flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[var(--ink-tertiary)]">
                  Starting from ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                </div>
                <div className="text-2xl font-semibold">
                  {formatInr(currentPillar.startingPriceInr, includeGst)}
                </div>
              </div>
              <Link
                to={currentPillar.route}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#181614] text-[#FAF8F3] text-sm font-medium hover:bg-[#2E2924] transition"
              >
                Customize Step-by-Step <ArrowRight className="w-4 h-4 text-[#C59B57]" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. POPULAR READY-MADE SETUPS (STATIC, CALM, EASY TO SCAN) */}
      <section className="bg-[var(--bg-surface)] border-y hairline-border py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-medium uppercase tracking-widest text-[#9E7B42]">
              Popular Combinations
            </div>
            <h2 className="font-display text-3xl sm:text-4xl">
              Not sure where to start? See what other CEOs pick.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {cms.archetypes.slice(0, 3).map((item, idx) => {
              const price = parseCmsNumber(item.PriceInr, 240000);
              const linkTo =
                idx === 0
                  ? '/product/chatush'
                  : idx === 1
                    ? '/product/vistara'
                    : '/product/sthapatya';
              return (
                <div
                  key={idx}
                  className="p-6 bg-[var(--bg-elevated)] border hairline-border flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-[#9E7B42]">{item.Footprint}</div>
                    <h3 className="font-display text-2xl">{item.Title}</h3>
                    <p className="text-sm text-[var(--ink-secondary)]">{item.Subtitle}</p>
                    <p className="text-xs text-[var(--ink-tertiary)] leading-relaxed pt-1">
                      Includes: {item.Composition}
                    </p>
                  </div>
                  <div className="pt-4 border-t hairline-border flex items-center justify-between text-sm">
                    <span className="font-semibold">{formatInr(price, includeGst)}</span>
                    <Link
                      to={linkTo}
                      className="text-[#9E7B42] font-medium hover:underline inline-flex items-center gap-1"
                    >
                      Customize <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. CUSTOM SIZE / TEAM OFFICE CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="p-8 sm:p-12 bg-[#181614] text-[#FAF8F3] border border-[#9E7B42]/40 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-[#C59B57]">
              <Sparkles className="w-3.5 h-3.5" /> Custom Sizes &amp; Office Teams
            </div>
            <h3 className="font-display text-3xl sm:text-4xl">{cms.bespoke.Title}</h3>
            <p className="text-sm text-[#C6BEB2] leading-relaxed">{cms.bespoke.FleetNote}</p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <Link
              to="/bespoke-desks"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#9E7B42] text-white text-sm font-medium hover:bg-[#B28C4E] transition"
            >
              Request Custom Quote <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
