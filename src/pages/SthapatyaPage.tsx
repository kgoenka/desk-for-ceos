import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Bookmark, Plus, SlidersHorizontal } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { DESK_SURFACE_MATERIALS } from '../data/catalog';
import { formatInr } from '../config/brand';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { SthapatyaScene } from '../three/configurators/SthapatyaScene';
import { QuickDimensionPills } from '../components/QuickDimensionPills';
import { FinishCompareSlider } from '../components/FinishCompareSlider';
import { BatchStatusModal } from '../components/BatchStatusModal';
import { TechSpecAndManualBlock } from '../components/TechSpecAndManualBlock';
import { SeoHead } from '../components/SeoHead';

export const SthapatyaPage: React.FC = () => {
  const { catalog, user, signIn } = useSite();
  const { includeGst, sthapatya, updateSthapatya, addToCart } = useWorkspaceStore();
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const sp = catalog.sthapatyaPricing;
  const widthDelta = Math.max(0, sthapatya.widthCm - 140) * sp.perCmWidthInr;
  const depthDelta = Math.max(0, sthapatya.depthCm - 70) * sp.perCmDepthInr;
  const matDelta = catalog.materials[sthapatya.surfaceMaterial]?.priceDeltaInr || 0;
  const legDelta =
    sthapatya.legSystem === 'sit-stand'
      ? sp.legSitStandDeltaInr
      : sthapatya.legSystem === 'vriksha-steel'
        ? sp.legSteelDeltaInr
        : sp.legTeakDeltaInr;
  const drawerDelta = sthapatya.hasGuptiDrawer ? catalog.accessories.gupti.priceInr : 0;
  const hammockDelta = sthapatya.hasJhulaHammock ? catalog.accessories.jhula.priceInr : 0;

  const totalExclGst =
    sp.basePriceInr + widthDelta + depthDelta + matDelta + legDelta + drawerDelta + hammockDelta;
  const estWeightKg = Math.round(
    36 + (sthapatya.widthCm * sthapatya.depthCm) / 380 + (sthapatya.legSystem === 'sit-stand' ? 24 : 8)
  );

  const handleAddToCart = () => {
    addToCart({
      pillar: 'sthapatya',
      skuCode: `STH-${sthapatya.widthCm}X${sthapatya.depthCm}`,
      name: `Sthapatya Monolith (${sthapatya.widthCm} × ${sthapatya.depthCm} cm)`,
      subtitle: `${catalog.materials[sthapatya.surfaceMaterial]?.name} · ${
        sthapatya.legSystem === 'sit-stand'
          ? 'Dual-Stage 2×800N Brushless Sit-Stand'
          : sthapatya.legSystem === 'vriksha-steel'
            ? 'Vriksha Deccan Charcoal Steel Legs'
            : 'Vriksha Branching Nagpur CP Teak Legs'
      }`,
      dimensions: `${sthapatya.widthCm} × ${sthapatya.depthCm} × ${
        sthapatya.legSystem === 'sit-stand' ? '65–125' : '75'
      } cm`,
      hsn: '940330',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: estWeightKg,
      specsSummary: [
        'Kerala Black Coir Cable Trough',
        'Vidyut 230V + 100W GaN Rotary Brass Puck',
        ...(sthapatya.hasGuptiDrawer ? ['Gupti Lockable Slim Drawer'] : []),
        ...(sthapatya.hasJhulaHammock ? ['Jhula Leather & Kala-Cotton Hammock'] : []),
      ],
      configPayload: { ...sthapatya },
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
          title: `Sthapatya ${sthapatya.widthCm}×${sthapatya.depthCm} cm (${catalog.materials[sthapatya.surfaceMaterial]?.name})`,
          pillar: 'sthapatya',
          summary: `Leg: ${sthapatya.legSystem} · Elevation ${sthapatya.elevationCm} cm`,
          configJson: JSON.stringify(sthapatya),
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <SeoHead />

      <div className="space-y-4 border-b hairline-border pb-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            {sp.storyEyebrow} · HSN 940330
          </span>
          <BatchStatusModal productName={`Sthapatya ${sthapatya.widthCm}×${sthapatya.depthCm} cm`} />
        </div>
        <h1 className="font-display text-4xl sm:text-6xl">
          Sthapatya — Millimeter-Proportioned CEO Monolith
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-3xl leading-relaxed">
          {sp.storyBody}
        </p>

        <QuickDimensionPills
          label="QUICK CABIN WIDTH & SIT-STAND PRESETS"
          pills={[
            {
              id: '120',
              label: '120 × 70 cm',
              active: sthapatya.widthCm === 120,
              onClick: () => updateSthapatya({ widthCm: 120, depthCm: 70 }),
            },
            {
              id: '140',
              label: '140 × 75 cm',
              active: sthapatya.widthCm === 140,
              onClick: () => updateSthapatya({ widthCm: 140, depthCm: 75 }),
            },
            {
              id: '160',
              label: '160 × 80 cm',
              active: sthapatya.widthCm === 160,
              onClick: () => updateSthapatya({ widthCm: 160, depthCm: 80 }),
            },
            {
              id: '180',
              label: '180 × 82 cm',
              active: sthapatya.widthCm === 180,
              onClick: () => updateSthapatya({ widthCm: 180, depthCm: 82 }),
            },
            {
              id: '210',
              label: '210 × 90 cm',
              active: sthapatya.widthCm === 210,
              onClick: () => updateSthapatya({ widthCm: 210, depthCm: 90 }),
            },
            {
              id: 'sitstand',
              label: '2×800N Sit-Stand',
              active: sthapatya.legSystem === 'sit-stand',
              onClick: () =>
                updateSthapatya({
                  legSystem: sthapatya.legSystem === 'sit-stand' ? 'vriksha-teak' : 'sit-stand',
                }),
            },
          ]}
          livePriceInr={totalExclGst}
          includeGst={includeGst}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-3">
          <ExecutiveStage
            stageScale={sthapatya.widthCm > 185 ? 1.18 : 1.0}
            badgeLabel="STHAPATYA PARAMETRIC CAD · UV-COMPENSATED GRAIN · CLICK BRASS PINS"
          >
            <SthapatyaScene />
          </ExecutiveStage>
          <div className="p-3.5 bg-[var(--bg-elevated)] border hairline-border text-xs font-mono-spec text-[var(--ink-secondary)] flex flex-wrap items-center justify-between gap-2">
            <span>
              Interactive Micro-Kinematics: Click brass headphone stanchion, flank briefcase pin, or
              Vidyut rotary puck directly in 3D
            </span>
          </div>
        </div>

        {/* Parametric Controls */}
        <div className="lg:col-span-5 p-6 bg-[var(--bg-elevated)] border hairline-border space-y-6">
          {/* Continuous Sliders */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              01 · Continuous Cabin Proportion Sliders (1 cm Step)
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono-spec mb-1">
                <span>Slab Width</span>
                <strong>
                  {sthapatya.widthCm} cm ({sthapatya.widthCm * 10} mm)
                </strong>
              </div>
              <input
                type="range"
                min={110}
                max={220}
                step={1}
                value={sthapatya.widthCm}
                onChange={(e) => updateSthapatya({ widthCm: Number(e.target.value) })}
                className="w-full accent-[#9E7B42]"
              />
              <div className="flex justify-between text-[10px] font-mono-spec text-[var(--ink-tertiary)]">
                <span>110 cm Compact Alcove</span>
                <span>220 cm Flagship Boardroom</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono-spec mb-1">
                <span>Slab Depth</span>
                <strong>
                  {sthapatya.depthCm} cm ({sthapatya.depthCm * 10} mm)
                </strong>
              </div>
              <input
                type="range"
                min={60}
                max={95}
                step={1}
                value={sthapatya.depthCm}
                onChange={(e) => updateSthapatya({ depthCm: Number(e.target.value) })}
                className="w-full accent-[#9E7B42]"
              />
              <div className="flex justify-between text-[10px] font-mono-spec text-[var(--ink-tertiary)]">
                <span>60 cm Single Display</span>
                <span>95 cm 40&quot; Ultrawide + Counsel</span>
              </div>
            </div>
          </div>

          {/* Surface Material */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              02 · Continuous Top Crown &amp; 45° Gurjan Chamfer
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DESK_SURFACE_MATERIALS.map((mid) => {
                const mat = catalog.materials[mid];
                const active = sthapatya.surfaceMaterial === mid;
                return (
                  <button
                    key={mid}
                    type="button"
                    onClick={() => updateSthapatya({ surfaceMaterial: mid })}
                    className={`p-2.5 text-left border flex items-center gap-2.5 cursor-pointer ${
                      active
                        ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border border-black/20"
                      style={{ backgroundColor: mat.swatchHex }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs truncate">{mat.name}</div>
                      <div className="text-[10px] font-mono-spec text-[var(--ink-tertiary)]">
                        {mat.priceDeltaInr > 0 ? `+${formatInr(mat.priceDeltaInr, includeGst)}` : 'Standard'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Leg System + Live Telescopic Sit-Stand Slider */}
          <div className="space-y-3">
            <label className="block text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              03 · Structural Base &amp; Sit-Stand Actuation
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  ['vriksha-teak', 'Vriksha CP Teak', 'Included'],
                  ['vriksha-steel', 'Vriksha Steel', `+${formatInr(sp.legSteelDeltaInr, includeGst)}`],
                  ['sit-stand', '2×800N Sit-Stand', `+${formatInr(sp.legSitStandDeltaInr, includeGst)}`],
                ] as const
              ).map(([id, label, delta]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateSthapatya({ legSystem: id })}
                  className={`p-2.5 text-left border text-xs cursor-pointer ${
                    sthapatya.legSystem === id
                      ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                      : 'bg-[var(--bg-canvas)] hairline-border'
                  }`}
                >
                  <div className="font-medium">{label}</div>
                  <div className="text-[10px] font-mono-spec text-[#C59B57]">{delta}</div>
                </button>
              ))}
            </div>

            {sthapatya.legSystem === 'sit-stand' && (
              <div className="p-3.5 bg-[var(--bg-canvas)] border border-[#9E7B42]/50 space-y-1.5">
                <div className="flex justify-between text-xs font-mono-spec">
                  <span>Live Dual-Stage Telescopic Elevation</span>
                  <strong className="text-[#9E7B42]">{sthapatya.elevationCm} cm</strong>
                </div>
                <input
                  type="range"
                  min={65}
                  max={125}
                  step={1}
                  value={sthapatya.elevationCm}
                  onChange={(e) => updateSthapatya({ elevationCm: Number(e.target.value) })}
                  className="w-full accent-[#9E7B42]"
                />
                <div className="flex justify-between text-[10px] font-mono-spec text-[var(--ink-tertiary)]">
                  <span>65 cm Seated Focus</span>
                  <span>125 cm Standing Briefing (&lt;42 dB · 140 kg)</span>
                </div>
              </div>
            )}
          </div>

          {/* Clickable 3D Kinematics & Under-Chassis Toggles */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              04 · Micro-Kinematics &amp; Under-Chassis Fitment
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => updateSthapatya({ stanchionUp: !sthapatya.stanchionUp })}
                className="p-2 border hairline-border bg-[var(--bg-canvas)] text-left cursor-pointer"
              >
                Headphone Stanchion:{' '}
                <strong className="font-mono-spec">{sthapatya.stanchionUp ? 'DEPLOYED' : 'FLUSH'}</strong>
              </button>
              <button
                type="button"
                onClick={() => updateSthapatya({ briefcasePinOut: !sthapatya.briefcasePinOut })}
                className="p-2 border hairline-border bg-[var(--bg-canvas)] text-left cursor-pointer"
              >
                Brass Briefcase Pin:{' '}
                <strong className="font-mono-spec">{sthapatya.briefcasePinOut ? 'EXTENDED' : 'FLUSH'}</strong>
              </button>
              <button
                type="button"
                onClick={() => updateSthapatya({ hasGuptiDrawer: !sthapatya.hasGuptiDrawer })}
                className={`p-2 border text-left cursor-pointer ${
                  sthapatya.hasGuptiDrawer
                    ? 'border-[#9E7B42] bg-[#FAF8F3]'
                    : 'hairline-border bg-[var(--bg-canvas)]'
                }`}
              >
                Gupti Slim Drawer (+{formatInr(catalog.accessories.gupti.priceInr, includeGst)})
              </button>
              <button
                type="button"
                onClick={() => updateSthapatya({ hasJhulaHammock: !sthapatya.hasJhulaHammock })}
                className={`p-2 border text-left cursor-pointer ${
                  sthapatya.hasJhulaHammock
                    ? 'border-[#9E7B42] bg-[#FAF8F3]'
                    : 'hairline-border bg-[var(--bg-canvas)]'
                }`}
              >
                Jhula Cable Hammock (+{formatInr(catalog.accessories.jhula.priceInr, includeGst)})
              </button>
            </div>
          </div>

          {/* Total & CTA */}
          <div className="pt-5 border-t hairline-border space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[10px] font-mono-spec uppercase text-[var(--ink-tertiary)]">
                  Custom Milled Specification ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                </div>
                <div className="font-mono-spec text-3xl font-semibold">
                  {formatInr(totalExclGst, includeGst)}
                </div>
              </div>
              <div className="text-right text-[11px] font-mono-spec text-[var(--ink-tertiary)]">
                HSN 940330 · ~{estWeightKg} kg
              </div>
            </div>

            {savedMsg && (
              <div className="p-2.5 bg-[#e6f4ea] text-xs font-mono-spec text-[#137333]">
                {savedMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleAddToCart}
                className="sm:col-span-2 py-3 px-4 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider hover:bg-[#2A2520] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C59B57]" />
                Add Monolith to Commission
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveBuild}
                className="py-3 px-3 border hairline-border bg-[var(--bg-canvas)] hover:border-[#9E7B42] text-xs font-mono-spec uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5 text-[#9E7B42]" />
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <FinishCompareSlider defaultLeft="malabar-rosewood" defaultRight="afx-chalk" />

      <TechSpecAndManualBlock
        productTitle={`Sthapatya Monolith (${sthapatya.widthCm} × ${sthapatya.depthCm} cm)`}
        skuCode={`STH-${sthapatya.widthCm}X${sthapatya.depthCm}`}
        hsn="940330"
        priceExclGstInr={totalExclGst}
        specs={[
          { label: 'Continuous Slab Dimensions', value: `${sthapatya.widthCm * 10} mm × ${sthapatya.depthCm * 10} mm × 36 mm (45° Chamfer)` },
          { label: 'Core & Crown Provenance', value: `21-Ply IS:710 Gurjan BWP · ${catalog.materials[sthapatya.surfaceMaterial]?.name}` },
          { label: 'Base & Actuation', value: sthapatya.legSystem === 'sit-stand' ? 'Pune/Coimbatore Dual-Stage 2×800N (650–1250 mm · <42 dB)' : `Vriksha Architectural Y-Branching (${sthapatya.legSystem})` },
          { label: 'Integrated Cable Trough', value: 'Full-Span Rear Steel Trough + Dense Kerala Black Coir Seal' },
          { label: 'Standard Brass Hardware', value: 'Vidyut 230V/100W GaN Puck + Pivot Headphone Stanchion + Briefcase Pin' },
          { label: 'HSN & GST Schedule', value: 'HSN 940330 · 18% GST Input Tax Credit' },
        ]}
        assemblySteps={[
          'Position the Vriksha branching leg frames or 2×800N sit-stand columns and level the Moradabad brass floor glides.',
          'Bolt the continuous 36 mm Sthapatya slab onto the spreader plates via factory-embedded Jamnagar C36000 brass M6 inserts.',
          'Route display and power leads anywhere through the full-span rear Kerala black coir dust strip into the under-desk hammock.',
        ]}
      />
    </div>
  );
};
