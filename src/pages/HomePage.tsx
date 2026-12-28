import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Filter, Pause, Play, Sparkles } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { formatInr } from '../config/brand';
import { INDIAN_PROVENANCE_MATRIX, type PillarId } from '../data/catalog';
import { parseCmsNumber } from '../cms/cmsParser';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { ChatushScene } from '../three/configurators/ChatushScene';
import { SthapatyaScene } from '../three/configurators/SthapatyaScene';
import { VistaraConfigurator } from '../three/configurators/VistaraConfigurator';
import { VyuhConfigurator } from '../three/configurators/VyuhConfigurator';
import { UpakaranaScene } from '../three/configurators/UpakaranaScene';
import { SimhasanaScene } from '../three/configurators/SimhasanaScene';
import { SeoHead } from '../components/SeoHead';

export const HomePage: React.FC = () => {
  const { hash } = useLocation();
  const { cms, catalog, siteSettings } = useSite();
  const { includeGst } = useWorkspaceStore();

  const [activePillar, setActivePillar] = useState<PillarId>('chatush');
  const [catFacet, setCatFacet] = useState<'all' | 'desks' | 'accessories' | 'chairs'>('all');
  const [heightFacet, setHeightFacet] = useState<'all' | 'electric' | 'pin' | 'fixed'>('all');
  const [setupsPaused, setSetupsPaused] = useState(
    !siteSettings.featureFlags.enableMarqueeAutoScroll
  );
  const [detailsPaused, setDetailsPaused] = useState(
    !siteSettings.featureFlags.enableMarqueeAutoScroll
  );

  useEffect(() => {
    if (hash === '#products' || hash === '#proizvodi') {
      setTimeout(() => {
        document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [hash]);

  const filteredPillars = catalog.pillars.filter((p) => {
    if (catFacet !== 'all' && p.categoryGroup !== catFacet) return false;
    if (heightFacet === 'electric' && !p.heightSystemLabel.toLowerCase().includes('electric'))
      return false;
    if (heightFacet === 'pin' && !p.heightSystemLabel.toLowerCase().includes('5-pin')) return false;
    if (heightFacet === 'fixed' && !p.heightSystemLabel.toLowerCase().includes('fixed'))
      return false;
    return true;
  });

  const currentPillar =
    filteredPillars.find((p) => p.id === activePillar) ||
    filteredPillars[0] ||
    catalog.pillars[0];

  const heroCards = [
    {
      idx: '01',
      title: 'Chatush',
      sub: '4-Way 350×350 mm Interlocking Tile Grid',
      price: catalog.pillars.find((p) => p.id === 'chatush')?.startingPriceInr || 118000,
      to: '/product/chatush',
    },
    {
      idx: '02',
      title: 'Sthapatya',
      sub: '1 cm Parametric Monolith & 2×800N Sit-Stand',
      price: catalog.pillars.find((p) => p.id === 'sthapatya')?.startingPriceInr || 145000,
      to: '/product/sthapatya',
    },
    {
      idx: '03',
      title: 'Vistara',
      sub: '120–240 cm Telescopic Wing & L-Corner Frame',
      price: catalog.pillars.find((p) => p.id === 'vistara')?.startingPriceInr || 124000,
      to: '/product/vistara',
    },
    {
      idx: '04',
      title: 'Vyuh',
      sub: '120×60 cm Compact Vertical Jali & UPS Study',
      price: catalog.pillars.find((p) => p.id === 'vyuh')?.startingPriceInr || 108000,
      to: '/product/vyuh',
    },
    {
      idx: '05',
      title: 'Upakarana',
      sub: '230V/100W GaN Brass Pucks, Qi2 Stone & Wings',
      price: catalog.pillars.find((p) => p.id === 'upakarana')?.startingPriceInr || 9500,
      to: '/product/upakarana',
    },
    {
      idx: '06',
      title: 'Simhasana',
      sub: '8-Rib Meru Exoskeleton & 155° Command Chairs',
      price: catalog.pillars.find((p) => p.id === 'simhasana')?.startingPriceInr || 68000,
      to: '/product/simhasana',
    },
  ];

  const deskArchitectures = [
    {
      code: 'ARCH 01 · CHATUSH',
      title: '4-Way Interlocking Tile Grid',
      span: '105 – 210 cm + L-Wing',
      elevation: 'Fixed 75 cm / Electric L-Wing',
      ideal: 'Founders who want mixed timber, marble Qi2, leather & brass modules swappable anytime.',
      to: '/product/chatush',
    },
    {
      code: 'ARCH 02 · STHAPATYA',
      title: 'Continuous Parametric Monolith',
      span: '110 – 220 cm (1 cm steps)',
      elevation: 'Vriksha Teak/Steel or 65–125 cm Electric',
      ideal: 'Corner suites & alcoves requiring an unbroken slab milled to the exact centimeter.',
      to: '/product/sthapatya',
    },
    {
      code: 'ARCH 03 · VISTARA',
      title: 'Telescopic Asymmetric Wing Rack',
      span: '120 cm Core + 30–60 cm L/R Wings + Corner',
      elevation: '5-Pin Brass Detent (70–90 cm) or Electric',
      ideal: 'Growing mandates: start at 120 cm today and bolt on zero-seam wings or an L-return later.',
      to: '/product/vistara',
    },
    {
      code: 'ARCH 04 · VYUH',
      title: 'Compact Vertical Jali Superstructure',
      span: '120 × 60 cm Urban Study',
      elevation: '75 cm Deck + 132 cm Bridge + 3-Slot UPS Bay',
      ideal: 'Compact city cabins needing maximum vertical display, pegboard & online-UPS density.',
      to: '/product/vyuh',
    },
  ];

  const doubledArchetypes = [...cms.archetypes, ...cms.archetypes];
  const doubledMacros = [...cms.macroDetails, ...cms.macroDetails];

  return (
    <div>
      <SeoHead />

      {/* 1. HERO ARCHITECTURAL BENTO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-10 border-b hairline-border">
          <div className="lg:col-span-8 space-y-5">
            <div className="text-[11px] font-mono-spec uppercase tracking-[0.2em] text-[#9E7B42]">
              {cms.hero.Eyebrow || 'JAIPUR KARKHANA · EXECUTIVE WORKSPACE ARCHITECTURE'}
            </div>
            <h1 className="font-display text-4xl sm:text-6xl lg:text-[64px] leading-[1.04] font-normal text-[var(--ink-primary)]">
              {cms.hero.Headline ||
                'Your work carries a mandate no catalogue desk was built for.'}
            </h1>
            <p className="text-base sm:text-lg text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
              {cms.hero.Subheadline}
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <a
              href="#products"
              className="inline-flex items-center justify-between px-5 py-3.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider hover:bg-[#2C2824] transition"
            >
              <span>{cms.hero.PrimaryCTA || 'Explore the Collection'}</span>
              <ArrowRight className="w-4 h-4 text-[#C59B57]" />
            </a>
            <Link
              to="/bespoke-desks"
              className="inline-flex items-center justify-between px-5 py-3.5 border hairline-border bg-[var(--bg-elevated)] text-xs font-mono-spec uppercase tracking-wider hover:border-[#9E7B42] transition"
            >
              <span>{cms.hero.SecondaryCTA || 'Commission a Bespoke Cabin Desk'}</span>
              <ArrowRight className="w-4 h-4 text-[#9E7B42]" />
            </Link>
          </div>
        </div>

        {/* 6 Interactive Entry Cards Bento */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 pt-8">
          {heroCards.map((card) => (
            <Link
              key={card.idx}
              to={card.to}
              className="group p-4 bg-[var(--bg-elevated)] border hairline-border hover:border-[#9E7B42] transition flex flex-col justify-between min-h-[185px]"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono-spec text-[#9E7B42] mb-2.5">
                  <span>{card.idx}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
                <div className="font-display text-2xl font-medium mb-1">{card.title}</div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{card.sub}</p>
              </div>
              <div className="pt-3 mt-3 border-t hairline-border text-[11px] font-mono-spec text-[var(--ink-tertiary)]">
                From{' '}
                <span className="text-[var(--ink-primary)] font-semibold">
                  {formatInr(card.price, includeGst)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 2. ATELIER LEAD-IN QUOTE */}
      <section className="bg-[var(--bg-surface)] border-y hairline-border py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <p className="font-display italic text-2xl sm:text-4xl leading-snug text-[var(--ink-primary)]">
            &ldquo;{cms.hero.AtelierQuote}&rdquo;
          </p>
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            {cms.hero.AtelierAttribution}
          </div>
        </div>
      </section>

      {/* 3. PAUSEABLE SELECTED SETUPS MARQUEE */}
      <section className="py-16 border-b hairline-border overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
              Selected Executive Setups · 01–06
            </div>
            <h2 className="font-display text-3xl sm:text-4xl">
              Six Command Archetypes — Pure Desks, Instruments &amp; Seating
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSetupsPaused(!setupsPaused)}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-[11px] font-mono-spec border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] cursor-pointer"
          >
            {setupsPaused ? (
              <Play className="w-3.5 h-3.5 text-[#9E7B42]" />
            ) : (
              <Pause className="w-3.5 h-3.5 text-[#9E7B42]" />
            )}
            {setupsPaused ? 'Resume scrolling' : 'Pause scrolling'}
          </button>
        </div>

        <div
          className={`animate-marquee-left hover:[animation-play-state:paused] gap-4 px-4 ${
            setupsPaused ? 'marquee-paused' : ''
          }`}
        >
          {doubledArchetypes.map((item, idx) => {
            const price = parseCmsNumber(item.PriceInr, 240000);
            return (
              <div
                key={idx}
                className="w-[340px] sm:w-[390px] shrink-0 p-6 bg-[var(--bg-elevated)] border hairline-border flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono-spec text-[#9E7B42]">
                    <span>{item.Code}</span>
                    <span>{item.Footprint}</span>
                  </div>
                  <h3 className="font-display text-2xl">{item.Title}</h3>
                  <div className="text-xs font-medium text-[var(--ink-secondary)]">
                    {item.Subtitle}
                  </div>
                  <p className="text-xs text-[var(--ink-tertiary)] leading-relaxed pt-1">
                    {item.Composition}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t hairline-border flex items-center justify-between text-xs font-mono-spec">
                  <span>Complete Suite {formatInr(price, includeGst)}</span>
                  <Link
                    to={idx % 2 === 0 ? '/product/vistara' : '/product/sthapatya'}
                    className="text-[#9E7B42] hover:underline"
                  >
                    Configure →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3.5 CHOOSE YOUR DESK ARCHITECTURE — 4-CARD COMPARISON MATRIX */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="space-y-2 mb-6">
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            Architectural Selection Matrix
          </div>
          <h2 className="font-display text-3xl sm:text-4xl">
            Choose Your Desk Engineering Architecture
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {deskArchitectures.map((arch) => (
            <Link
              key={arch.code}
              to={arch.to}
              className="p-5 bg-[var(--bg-elevated)] border hairline-border hover:border-[#9E7B42] transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="text-[10px] font-mono-spec text-[#9E7B42]">{arch.code}</div>
                <h3 className="font-display text-2xl">{arch.title}</h3>
                <div className="text-[11px] font-mono-spec text-[var(--ink-primary)] bg-[var(--bg-canvas)] px-2.5 py-1 border hairline-border">
                  Span: {arch.span}
                </div>
                <div className="text-[11px] font-mono-spec text-[var(--ink-secondary)]">
                  Elevation: {arch.elevation}
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed pt-1">
                  {arch.ideal}
                </p>
              </div>
              <div className="text-xs font-mono-spec text-[#9E7B42] pt-2 border-t hairline-border">
                Launch 3D Configurator →
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. #PRODUCTS — FACETED QUICK-FILTER BAR + LIVE 3D COLLECTION SHOWCASE */}
      <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl space-y-2">
            <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
              {cms.collectionOverview.Eyebrow || '01 — THE COLLECTION'}
            </div>
            <h2 className="font-display text-4xl sm:text-5xl">
              {cms.collectionOverview.Title ||
                'Six instruments of executive focus. Zero non-desk distractions.'}
            </h2>
          </div>

          {/* Faceted Quick-Filter Bar */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-spec">
            <span className="inline-flex items-center gap-1 text-[#9E7B42] mr-1">
              <Filter className="w-3.5 h-3.5" /> Filter:
            </span>
            {(
              [
                ['all', 'All Pillars'],
                ['desks', 'Desks (4)'],
                ['accessories', 'Wings & Instruments'],
                ['chairs', 'Seating'],
              ] as const
            ).map(([cid, label]) => (
              <button
                key={cid}
                type="button"
                onClick={() => setCatFacet(cid)}
                className={`px-2.5 py-1 border cursor-pointer ${
                  catFacet === cid
                    ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                    : 'bg-[var(--bg-elevated)] hairline-border'
                }`}
              >
                {label}
              </button>
            ))}
            <select
              value={heightFacet}
              onChange={(e) => setHeightFacet(e.target.value as typeof heightFacet)}
              className="px-2.5 py-1 bg-[var(--bg-elevated)] border hairline-border"
            >
              <option value="all">All Height Systems</option>
              <option value="electric">Electric 65–125 cm</option>
              <option value="pin">5-Pin 70–90 cm</option>
              <option value="fixed">Fixed 75 cm</option>
            </select>
          </div>
        </div>

        {/* Pillar Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border hairline-border bg-[var(--bg-surface)] mb-8">
          {filteredPillars.map((pillar) => {
            const active = pillar.id === currentPillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setActivePillar(pillar.id)}
                className={`p-3.5 text-left border-r last:border-r-0 hairline-border transition cursor-pointer ${
                  active
                    ? 'bg-[#181614] text-[#FAF8F3]'
                    : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-canvas)]'
                }`}
              >
                <div className="text-[10px] font-mono-spec text-[#C59B57]">
                  {pillar.index} · {pillar.modularityType}
                </div>
                <div className="font-display text-2xl mt-0.5">{pillar.name}</div>
                <div
                  className={`text-[11px] truncate mt-0.5 ${
                    active ? 'text-[#C9C1B6]' : 'text-[var(--ink-tertiary)]'
                  }`}
                >
                  From {formatInr(pillar.startingPriceInr, includeGst)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Pillar Live 3D Stage + Architectural Spec Column */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <ExecutiveStage
              heightClass="h-[440px] sm:h-[520px]"
              compactControls
              badgeLabel={`${currentPillar.index} · ${currentPillar.name.toUpperCase()} LIVE 3D PREVIEW`}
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
            <div className="flex items-center justify-between text-[11px] font-mono-spec text-[#9E7B42]">
              <span>HSN {currentPillar.hsn} · 18% GST ITC</span>
              <span>{currentPillar.leadTime}</span>
            </div>
            <div>
              <h3 className="font-display text-4xl">{currentPillar.name}</h3>
              <div className="text-xs font-mono-spec text-[var(--ink-tertiary)] mt-1">
                {currentPillar.sanskritMeaning}
              </div>
            </div>
            <p className="font-display italic text-xl text-[var(--ink-primary)]">
              &ldquo;{currentPillar.tagline}&rdquo;
            </p>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              {currentPillar.summary}
            </p>

            <ul className="space-y-2 pt-2">
              {currentPillar.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2.5 text-xs text-[var(--ink-primary)]">
                  <Check className="w-3.5 h-3.5 text-[#9E7B42] shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>

            <div className="pt-5 border-t hairline-border flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-mono-spec uppercase text-[var(--ink-tertiary)]">
                  Starting Specification ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                </div>
                <div className="font-mono-spec text-2xl font-semibold">
                  {formatInr(currentPillar.startingPriceInr, includeGst)}
                </div>
              </div>
              <Link
                to={currentPillar.route}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider hover:bg-[#2E2924] transition"
              >
                Configure in 3D <ArrowRight className="w-4 h-4 text-[#C59B57]" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. "WORTH A CLOSER LOOK" 11-DETAIL MACRO ENGINEERING RIBBON */}
      <section className="py-16 bg-[#131210] text-[#F5F1E8] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#C59B57]">
              Worth a Closer Look · 11 Karkhana Micro-Details
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-[#FAF8F3]">
              Where plastic grommets and imported particleboard are replaced by brass, marble &amp;
              Gurjan
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDetailsPaused(!detailsPaused)}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-[11px] font-mono-spec border border-white/20 bg-white/5 hover:border-[#C59B57] cursor-pointer"
          >
            {detailsPaused ? (
              <Play className="w-3.5 h-3.5 text-[#C59B57]" />
            ) : (
              <Pause className="w-3.5 h-3.5 text-[#C59B57]" />
            )}
            {detailsPaused ? 'Resume scrolling' : 'Pause scrolling'}
          </button>
        </div>

        <div
          className={`animate-marquee-right hover:[animation-play-state:paused] gap-4 px-4 ${
            detailsPaused ? 'marquee-paused' : ''
          }`}
        >
          {doubledMacros.map((d, idx) => (
            <div
              key={idx}
              className="w-[310px] sm:w-[340px] shrink-0 p-5 bg-[#1B1916] border border-white/10 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px] font-mono-spec text-[#C59B57]">
                <span>DETAIL {d.Code}</span>
                <span>{d.Material}</span>
              </div>
              <h3 className="font-display text-2xl text-[#FAF8F3]">{d.Title}</h3>
              <p className="text-xs text-[#B7AFA3] leading-relaxed">{d.Description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. ENGINEERING PROVENANCE BENCHMARKS & INDIAN MATERIAL MATRIX */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-3">
            <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
              {cms.benchmarks.Eyebrow}
            </div>
            <h2 className="font-display text-4xl sm:text-5xl">{cms.benchmarks.Title}</h2>
          </div>
          <p className="lg:col-span-5 text-sm text-[var(--ink-secondary)] leading-relaxed">
            {cms.benchmarks.Description}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-2"
            >
              <div className="font-mono-spec text-3xl sm:text-4xl font-semibold text-[#9E7B42]">
                {cms.benchmarks[`Stat${n}Value`]}
              </div>
              <div className="text-xs text-[var(--ink-secondary)] leading-snug">
                {cms.benchmarks[`Stat${n}Label`]}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-[var(--bg-elevated)] border hairline-border overflow-hidden">
          <div className="px-6 py-4 bg-[var(--bg-surface)] border-b hairline-border flex flex-wrap items-center justify-between gap-2">
            <div className="font-display text-2xl">
              100% Indian Material, Electrical &amp; Hardware Provenance Ledger
            </div>
            <span className="text-[11px] font-mono-spec text-[#9E7B42]">
              BIS IS:1293 · IS:710 BWP · IS:513 CRCA
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b hairline-border font-mono-spec text-[11px] uppercase text-[var(--ink-tertiary)]">
                  <th className="py-3 px-5">Subsystem</th>
                  <th className="py-3 px-5">Indian Origin &amp; Specification</th>
                  <th className="py-3 px-5">Engineering Standard</th>
                </tr>
              </thead>
              <tbody className="divide-y hairline-border">
                {INDIAN_PROVENANCE_MATRIX.map((row, i) => (
                  <tr key={i} className="hover:bg-[var(--bg-canvas)]/60">
                    <td className="py-3.5 px-5 font-medium text-[var(--ink-primary)]">
                      {row.subsystem}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-[#7A5C2E]">{row.indianSource}</td>
                    <td className="py-3.5 px-5 text-[var(--ink-secondary)]">{row.specification}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-8 sm:p-12 bg-[#181614] text-[#FAF8F3] border border-[#9E7B42]/40 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-spec uppercase tracking-widest text-[#C59B57]">
              <Sparkles className="w-3.5 h-3.5" /> Sitapura Karkhana Custom Architecture
            </div>
            <h3 className="font-display text-3xl sm:text-4xl">{cms.bespoke.Title}</h3>
            <p className="text-sm text-[#C6BEB2] leading-relaxed">{cms.bespoke.FleetNote}</p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <Link
              to="/bespoke-desks"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#9E7B42] text-white text-xs font-mono-spec uppercase tracking-wider hover:bg-[#B28C4E] transition"
            >
              Launch 4-Step Cabin Brief Wizard <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
