import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Bookmark, Grid, Plus } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { DESK_SURFACE_MATERIALS } from '../data/catalog';
import { formatInr } from '../config/brand';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { VyuhConfigurator } from '../three/configurators/VyuhConfigurator';
import { FinishCompareSlider } from '../components/FinishCompareSlider';
import { BatchStatusModal } from '../components/BatchStatusModal';
import { TechSpecAndManualBlock } from '../components/TechSpecAndManualBlock';
import { SeoHead } from '../components/SeoHead';

export const ProductVyuh: React.FC = () => {
  const { catalog, user, signIn } = useSite();
  const { includeGst, vyuh, updateVyuh, addToCart } = useWorkspaceStore();
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const pillar = catalog.pillars.find((p) => p.id === 'vyuh')!;
  const baseInr = pillar?.startingPriceInr || 108000;
  const matDelta = catalog.materials[vyuh.surfaceMaterial]?.priceDeltaInr || 0;
  const jaliDelta = vyuh.hasJaliSuperstructure ? 18500 : 0;
  const pegCount =
    (vyuh.pegShelf ? 1 : 0) +
    (vyuh.pegPenCup ? 1 : 0) +
    (vyuh.pegHeadphoneCradle ? 1 : 0) +
    (vyuh.pegCableHooks ? 1 : 0);
  const pegDelta = vyuh.hasJaliSuperstructure ? pegCount * 3200 : 0;
  const speakerDelta = vyuh.hasSpeakerPlinths ? 12400 : 0;
  const techDelta = vyuh.hasFlushQi2AndUsbHub ? 14500 : 0;

  const totalExclGst = baseInr + matDelta + jaliDelta + pegDelta + speakerDelta + techDelta;
  const estWeightKg =
    42 + (vyuh.hasJaliSuperstructure ? 14 : 0) + (vyuh.hasSpeakerPlinths ? 5 : 0);

  const handleAddCommission = () => {
    addToCart({
      pillar: 'vyuh',
      skuCode: `VYH-120X60-${vyuh.hasJaliSuperstructure ? 'JALI' : 'FLAT'}`,
      name: `Vyuh Compact Vertical Study (120 × 60 cm)`,
      subtitle: `${catalog.materials[vyuh.surfaceMaterial]?.name} · ${
        vyuh.hasJaliSuperstructure ? 'Full Jali Pegboard & 15 kg Bridge' : 'Minimal Flat Mode'
      }`,
      dimensions: `120 × 60 × ${vyuh.hasJaliSuperstructure ? '132' : '75'} cm`,
      hsn: '940330',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: estWeightKg,
      specsSummary: [
        `Lower Bay: ${vyuh.lowerBayPosition}`,
        ...(vyuh.hasJaliSuperstructure ? [`${pegCount} Moradabad Brass Jali Attachments`] : []),
        ...(vyuh.hasSpeakerPlinths ? ['Dual Acoustic Speaker Outrigger Plinths'] : []),
        ...(vyuh.hasFlushQi2AndUsbHub ? ['15W Qi2 + 3-Port 10Gbps USB-C/A Hub'] : []),
      ],
      configPayload: { ...vyuh },
    });
  };

  const handleSaveBuild = async () => {
    setSaving(true);
    setSavedMsg(null);
    try {
      let activeUser = user;
      if (!activeUser) {
        const res = await signIn();
        activeUser = res.user;
      }
      try {
        await addDoc(collection(db, 'workspace_builds'), {
          ownerId: activeUser.uid,
          ownerEmail: activeUser.email || '',
          title: `Vyuh 120×60 cm (${catalog.materials[vyuh.surfaceMaterial]?.name})`,
          pillar: 'vyuh',
          summary: `Jali: ${vyuh.hasJaliSuperstructure ? 'Yes' : 'Flat'} · Lower Bay: ${vyuh.lowerBayPosition}`,
          configJson: JSON.stringify(vyuh),
          subtotalInr: totalExclGst,
          totalInclGstInr: Math.round(totalExclGst * 1.18),
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'workspace_builds');
      }
      setSavedMsg('Saved to your profile builds (/orders).');
    } catch {
      // Handled
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <SeoHead
        titleOverride="Vyuh 120×60 cm Compact Vertical Jali Executive Desk | Desk for CEOs"
        descriptionOverride="Configure Vyuh 120×60 cm compact urban founder study with removable laser-cut Deccan steel & CP Teak Jali pegboard bridge and 3-height under-desk UPS shelf."
      />

      <div className="space-y-4 border-b hairline-border pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            04 · VYUH COMPACT VERTICAL COMMAND · 120 × 60 CM · HSN 940330
          </div>
          <BatchStatusModal productName="Vyuh Vertical Jali Study" />
        </div>
        <h1 className="font-display text-4xl sm:text-6xl">
          Vyuh — Vertical Command Without a Larger Floor Footprint
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-3xl leading-relaxed">
          {pillar?.summary}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <ExecutiveStage badgeLabel="VYUH 3D VERTICAL JALI & 3-SLOT UPS/FOOTREST BAY">
            <VyuhConfigurator />
          </ExecutiveStage>
        </div>

        <div className="lg:col-span-5 p-6 bg-[var(--bg-elevated)] border hairline-border space-y-5">
          {/* 1. Superstructure Mode */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono-spec uppercase text-[#9E7B42]">
              01 · Upper Jali Pegboard &amp; 15 kg Bridge Superstructure
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => updateVyuh({ hasJaliSuperstructure: true })}
                className={`p-3 text-left border cursor-pointer ${
                  vyuh.hasJaliSuperstructure
                    ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                    : 'bg-[var(--bg-canvas)] hairline-border'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <Grid className="w-3.5 h-3.5 text-[#C59B57]" /> Full Vertical Jali
                </div>
                <div className="text-[10px] font-mono-spec text-[#C59B57]">+₹18,500</div>
              </button>
              <button
                type="button"
                onClick={() => updateVyuh({ hasJaliSuperstructure: false })}
                className={`p-3 text-left border cursor-pointer ${
                  !vyuh.hasJaliSuperstructure
                    ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                    : 'bg-[var(--bg-canvas)] hairline-border'
                }`}
              >
                <div className="font-semibold">Minimal Flat Mode</div>
                <div className="text-[10px] font-mono-spec text-[#C59B57]">120 × 60 cm Deck</div>
              </button>
            </div>
          </div>

          {/* 2. Snap-On Moradabad Brass Pegboard Loadout */}
          {vyuh.hasJaliSuperstructure && (
            <div className="p-3.5 bg-[var(--bg-canvas)] border hairline-border space-y-2">
              <div className="text-[11px] font-mono-spec uppercase text-[#9E7B42]">
                02 · Snap-On Moradabad Brass Jali Loadout (+₹3,200 each)
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {(
                  [
                    ['pegShelf', 'Floating Brass-Lip Shelf', vyuh.pegShelf],
                    ['pegPenCup', 'Turned Brass Pen Cup', vyuh.pegPenCup],
                    ['pegHeadphoneCradle', 'Reference Headphone Cradle', vyuh.pegHeadphoneCradle],
                    ['pegCableHooks', 'Brass Cable Hooks Set', vyuh.pegCableHooks],
                  ] as const
                ).map(([k, label, active]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => updateVyuh({ [k]: !active })}
                    className={`p-2 text-left border cursor-pointer ${
                      active ? 'border-[#9E7B42] bg-[#FAF8F3] font-medium' : 'hairline-border bg-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. Surface Material */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-mono-spec uppercase text-[#9E7B42]">
              03 · Work Surface Finish
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DESK_SURFACE_MATERIALS.map((mid) => {
                const mat = catalog.materials[mid];
                return (
                  <button
                    key={mid}
                    type="button"
                    onClick={() => updateVyuh({ surfaceMaterial: mid })}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border cursor-pointer ${
                      vyuh.surfaceMaterial === mid
                        ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/20"
                      style={{ backgroundColor: mat.swatchHex }}
                    />
                    <span>{mat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. 3-Height Under-Desk Equipment / Online-UPS / Footrest Bay */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono-spec uppercase text-[#9E7B42]">
              04 · 3-Position Lower Equipment / Online-UPS / Footrest Bay
            </label>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {(
                [
                  ['low-footrest', 'Pos 1 · Angled Footrest'],
                  ['mid-ups-bay', 'Pos 2 · Online-UPS Bay'],
                  ['high-workstation', 'Pos 3 · Compact Studio'],
                ] as const
              ).map(([pos, label]) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateVyuh({ lowerBayPosition: pos })}
                  className={`p-2 text-left border cursor-pointer ${
                    vyuh.lowerBayPosition === pos
                      ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                      : 'bg-[var(--bg-canvas)] hairline-border'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={vyuh.showUpsScaleBlock}
                onChange={(e) => updateVyuh({ showUpsScaleBlock: e.target.checked })}
              />
              <span>Preview 3D Online-UPS / Compact Workstation Scale Block on Shelf</span>
            </label>
          </div>

          {/* 5. Acoustic Speaker Plinths & Embedded Qi2/10Gbps Hub */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => updateVyuh({ hasSpeakerPlinths: !vyuh.hasSpeakerPlinths })}
              className={`p-2.5 text-left border cursor-pointer ${
                vyuh.hasSpeakerPlinths
                  ? 'border-[#9E7B42] bg-[#FAF8F3] font-medium'
                  : 'hairline-border bg-[var(--bg-canvas)]'
              }`}
            >
              Acoustic Speaker Plinths (+₹12,400)
            </button>
            <button
              type="button"
              onClick={() => updateVyuh({ hasFlushQi2AndUsbHub: !vyuh.hasFlushQi2AndUsbHub })}
              className={`p-2.5 text-left border cursor-pointer ${
                vyuh.hasFlushQi2AndUsbHub
                  ? 'border-[#9E7B42] bg-[#FAF8F3] font-medium'
                  : 'hairline-border bg-[var(--bg-canvas)]'
              }`}
            >
              15W Qi2 + 10Gbps USB-C Hub (+₹14,500)
            </button>
          </div>

          {/* Pricing & CTA */}
          <div className="pt-4 border-t hairline-border space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[10px] font-mono-spec uppercase text-[var(--ink-tertiary)]">
                  Configured Vyuh Specification ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                </div>
                <div className="font-mono-spec text-3xl font-semibold">
                  {formatInr(totalExclGst, includeGst)}
                </div>
              </div>
              <span className="text-[11px] font-mono-spec text-[var(--ink-tertiary)]">
                HSN 940330 · {estWeightKg} kg
              </span>
            </div>

            {savedMsg && (
              <div className="p-2 bg-[#e6f4ea] text-xs font-mono-spec text-[#137333]">
                {savedMsg}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleAddCommission}
                className="col-span-2 py-3 px-4 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C59B57]" /> Add to Commission
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveBuild}
                className="py-3 px-3 border hairline-border bg-[var(--bg-canvas)] text-xs font-mono-spec uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5 text-[#9E7B42]" /> Save
              </button>
            </div>
          </div>
        </div>
      </div>

      <FinishCompareSlider defaultLeft="afx-anthracite" defaultRight="cp-teak" />

      <TechSpecAndManualBlock
        productTitle="Vyuh 120 × 60 cm Compact Vertical Command Study"
        skuCode={`VYH-120X60-${vyuh.hasJaliSuperstructure ? 'JALI' : 'FLAT'}`}
        hsn="940330"
        priceExclGstInr={totalExclGst}
        specs={[
          { label: 'Compact Urban Footprint', value: '1200 mm Width × 600 mm Depth' },
          { label: 'Overall Elevation', value: vyuh.hasJaliSuperstructure ? '1320 mm (750 mm Deck + 570 mm Jali Bridge)' : '750 mm Minimal Flat Deck' },
          { label: 'Tabletop Core', value: `32 mm 21-Ply IS:710 Gurjan BWP · ${catalog.materials[vyuh.surfaceMaterial]?.name}` },
          { label: 'Jali Backplane & Bridge', value: 'Laser-Slotted Deccan Charcoal Steel + Fluted CP Teak (15 kg Bridge)' },
          { label: 'Lower Equipment Bay', value: `3-Position Adjustable (${vyuh.lowerBayPosition} · 35 kg UPS Rated)` },
          { label: 'Embedded Desktop Tech', value: vyuh.hasFlushQi2AndUsbHub ? '15W Magnetic Qi2 + 3-Port 10Gbps USB-C/A Hub' : 'Passive Cable Drop' },
          { label: 'Acoustic Outriggers', value: vyuh.hasSpeakerPlinths ? 'Dual 9° Toe-In Teak & Steel Studio Plinths' : 'Optional' },
          { label: 'HSN & GST Schedule', value: 'HSN 940330 · 18% GST Input Tax Credit' },
        ]}
        assemblySteps={[
          'Bolt the two welded A-frame Deccan-steel leg assemblies to the 3-slot lower equipment bay at Position 1 (Footrest), Position 2 (Online-UPS Bay), or Position 3 (Workstation Shelf).',
          'Lower the 120 × 60 cm Gurjan slab onto the top rails using the pre-installed Jamnagar brass M6 inserts.',
          'If equipped with the Jali Superstructure, slide the three vertical uprights into the rear spine pockets, tighten the six M6 collar bolts, and hang your Moradabad brass pegboard shelves and cups.',
        ]}
      />
    </div>
  );
};
