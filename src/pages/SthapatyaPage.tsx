import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { DESK_SURFACE_MATERIALS } from '../data/catalog';
import { formatInr } from '../config/brand';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { SthapatyaScene } from '../three/configurators/SthapatyaScene';
import {
  StepCustomizerShell,
  type ConfiguratorStepDef,
} from '../components/StepCustomizerShell';
import { FinishCompareSlider } from '../components/FinishCompareSlider';
import { BatchStatusModal } from '../components/BatchStatusModal';
import { TechSpecAndManualBlock } from '../components/TechSpecAndManualBlock';
import { SeoHead } from '../components/SeoHead';

const STEPS: ConfiguratorStepDef[] = [
  {
    id: 'size',
    shortLabel: 'Size',
    title: 'Choose your exact desk size',
    subtitle: 'Tap a popular preset or slide to the exact width and depth that fits your office.',
  },
  {
    id: 'finish',
    shortLabel: 'Finish',
    title: 'Pick your wood or matte top',
    subtitle: 'Real kiln-dried Indian hardwood or soft-touch fingerprint-free matte.',
  },
  {
    id: 'legs',
    shortLabel: 'Legs',
    title: 'Fixed legs or electric sit-stand?',
    subtitle: 'Choose sculpted wood legs, sleek steel legs, or smooth motorized height adjustment.',
  },
  {
    id: 'extras',
    shortLabel: 'Extras & Review',
    title: 'Add useful extras & review',
    subtitle: 'Built-in power hub, cable channel, headphone holder & bag hook are already included.',
  },
];

function cmToFeetLabel(cm: number): string {
  const feet = (cm / 30.48).toFixed(1);
  return `${feet} ft (${cm} cm)`;
}

export const SthapatyaPage: React.FC = () => {
  const { catalog, user, signIn } = useSite();
  const { includeGst, sthapatya, updateSthapatya, addToCart } = useWorkspaceStore();
  const [step, setStep] = useState(0);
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

  const legLabel =
    sthapatya.legSystem === 'sit-stand'
      ? 'Electric Sit-Stand (65–125 cm)'
      : sthapatya.legSystem === 'vriksha-steel'
        ? 'Matte Black Steel Legs'
        : 'Solid Indian Teak Legs';

  const handleAddToCart = () => {
    addToCart({
      pillar: 'sthapatya',
      skuCode: `STH-${sthapatya.widthCm}X${sthapatya.depthCm}`,
      name: `Sthapatya Custom-Size Desk (${sthapatya.widthCm} × ${sthapatya.depthCm} cm)`,
      subtitle: `${catalog.materials[sthapatya.surfaceMaterial]?.name} · ${legLabel}`,
      dimensions: `${sthapatya.widthCm} × ${sthapatya.depthCm} × ${
        sthapatya.legSystem === 'sit-stand' ? '65–125' : '75'
      } cm`,
      hsn: '940330',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: estWeightKg,
      specsSummary: [
        'Hidden Rear Cable Channel',
        'Built-In 3-Pin & Fast USB-C Power Hub',
        ...(sthapatya.hasGuptiDrawer ? ['Lockable Under-Desk Drawer'] : []),
        ...(sthapatya.hasJhulaHammock ? ['Under-Desk Cable Hammock'] : []),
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
          summary: `${legLabel}`,
          configJson: JSON.stringify(sthapatya),
          subtotalInr: totalExclGst,
          totalInclGstInr: Math.round(totalExclGst * 1.18),
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'workspace_builds');
      }
      setSavedMsg('Design saved! View it anytime under My Orders.');
    } catch {
      // Handled
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <SeoHead />

      {/* Clean Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline-border pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-[#9E7B42]">Custom-Size Desk · Sthapatya</div>
          <h1 className="font-display text-3xl sm:text-5xl">Design Your Custom-Size Desk</h1>
          <p className="text-sm text-[var(--ink-secondary)] max-w-2xl">
            Build a clean, seamless desk tailored to your exact room dimensions in 4 simple steps.
          </p>
        </div>
        <BatchStatusModal productName={`Sthapatya ${sthapatya.widthCm}×${sthapatya.depthCm} cm`} />
      </div>

      {/* Sticky 3D Preview + 4-Step Wizard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-20 space-y-3">
          <ExecutiveStage
            stageScale={sthapatya.widthCm > 185 ? 1.18 : 1.0}
            badgeLabel={`Live 3D Preview · ${cmToFeetLabel(sthapatya.widthCm)} × ${sthapatya.depthCm} cm`}
          >
            <SthapatyaScene />
          </ExecutiveStage>
        </div>

        <div className="lg:col-span-5">
          <StepCustomizerShell
            steps={STEPS}
            currentStep={step}
            onStepChange={setStep}
            totalExclGst={totalExclGst}
            includeGst={includeGst}
            addToCartLabel="Add Custom Desk to Cart"
            onAddToCart={handleAddToCart}
            onSaveBuild={handleSaveBuild}
            savingBuild={saving}
            savedNotice={savedMsg}
          >
            {/* STEP 1: SIZE */}
            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-medium text-[var(--ink-secondary)] mb-2">
                    Popular sizes (tap to select):
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Compact · 4 ft', sub: '120 × 70 cm', w: 120, d: 70 },
                      { label: 'Standard · 5 ft', sub: '150 × 75 cm', w: 150, d: 75 },
                      { label: 'Executive · 6 ft', sub: '180 × 80 cm', w: 180, d: 80 },
                      { label: 'Boardroom · 7 ft', sub: '210 × 90 cm', w: 210, d: 90 },
                    ].map((preset) => {
                      const active = sthapatya.widthCm === preset.w && sthapatya.depthCm === preset.d;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => updateSthapatya({ widthCm: preset.w, depthCm: preset.d })}
                          className={`p-3 text-left border transition cursor-pointer ${
                            active
                              ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                              : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                          }`}
                        >
                          <div className="text-sm font-semibold">{preset.label}</div>
                          <div
                            className={`text-xs ${
                              active ? 'text-[#C59B57]' : 'text-[var(--ink-tertiary)]'
                            }`}
                          >
                            {preset.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-4">
                  <div className="text-xs font-semibold text-[#9E7B42]">
                    Or fine-tune to your exact room size:
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[var(--ink-secondary)]">Width (Left to Right)</span>
                      <strong>{cmToFeetLabel(sthapatya.widthCm)}</strong>
                    </div>
                    <input
                      type="range"
                      min={110}
                      max={220}
                      step={5}
                      value={sthapatya.widthCm}
                      onChange={(e) => updateSthapatya({ widthCm: Number(e.target.value) })}
                      className="w-full accent-[#9E7B42]"
                    />
                    <div className="flex justify-between text-[11px] text-[var(--ink-tertiary)]">
                      <span>3.6 ft (110 cm)</span>
                      <span>7.2 ft (220 cm)</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[var(--ink-secondary)]">Depth (Front to Back)</span>
                      <strong>{cmToFeetLabel(sthapatya.depthCm)}</strong>
                    </div>
                    <input
                      type="range"
                      min={60}
                      max={95}
                      step={5}
                      value={sthapatya.depthCm}
                      onChange={(e) => updateSthapatya({ depthCm: Number(e.target.value) })}
                      className="w-full accent-[#9E7B42]"
                    />
                    <div className="flex justify-between text-[11px] text-[var(--ink-tertiary)]">
                      <span>2 ft (Single screen)</span>
                      <span>3.1 ft (Large screens)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: FINISH */}
            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DESK_SURFACE_MATERIALS.map((mid) => {
                  const mat = catalog.materials[mid];
                  const active = sthapatya.surfaceMaterial === mid;
                  return (
                    <button
                      key={mid}
                      type="button"
                      onClick={() => updateSthapatya({ surfaceMaterial: mid })}
                      className={`p-3.5 text-left border flex items-start gap-3 transition cursor-pointer ${
                        active
                          ? 'border-[#9E7B42] bg-[#FAF8F3] ring-1 ring-[#9E7B42]'
                          : 'hairline-border bg-[var(--bg-canvas)] hover:border-[#9E7B42]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full shrink-0 border border-black/20 mt-0.5"
                        style={{ backgroundColor: mat.swatchHex }}
                      />
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-semibold">{mat.name}</div>
                        <div className="text-xs text-[#9E7B42]">
                          {mat.priceDeltaInr > 0
                            ? `+${formatInr(mat.priceDeltaInr, includeGst)}`
                            : 'Included'}
                        </div>
                        <p className="text-xs text-[var(--ink-secondary)] leading-snug">
                          {mat.spec}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* STEP 3: LEGS & SIT-STAND */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5">
                  {(
                    [
                      [
                        'vriksha-teak',
                        'Solid Indian Teak Legs',
                        'Warm architectural wood legs at standard 75 cm seated height',
                        'Included',
                      ],
                      [
                        'vriksha-steel',
                        'Matte Black Steel Legs',
                        'Clean dark steel legs for a modern minimalist look',
                        `+${formatInr(sp.legSteelDeltaInr, includeGst)}`,
                      ],
                      [
                        'sit-stand',
                        'Electric Sit-Stand Legs',
                        'Quiet dual-motor lift — switch between sitting and standing anytime',
                        `+${formatInr(sp.legSitStandDeltaInr, includeGst)}`,
                      ],
                    ] as const
                  ).map(([id, label, desc, delta]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => updateSthapatya({ legSystem: id })}
                      className={`p-4 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                        sthapatya.legSystem === id
                          ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                          : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold">{label}</div>
                        <div
                          className={`text-xs mt-0.5 ${
                            sthapatya.legSystem === id
                              ? 'text-[#D0C8BC]'
                              : 'text-[var(--ink-secondary)]'
                          }`}
                        >
                          {desc}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#C59B57] shrink-0">{delta}</span>
                    </button>
                  ))}
                </div>

                {sthapatya.legSystem === 'sit-stand' && (
                  <div className="p-4 bg-[var(--bg-canvas)] border border-[#9E7B42]/50 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">Test Sit-Stand Height in 3D</span>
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
                    <div className="flex justify-between text-[11px] text-[var(--ink-tertiary)]">
                      <span>Sitting (75 cm)</span>
                      <span>Standing (115+ cm)</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: EXTRAS & REVIEW */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#9E7B42]">Optional Add-Ons</div>
                  <button
                    type="button"
                    onClick={() => updateSthapatya({ hasGuptiDrawer: !sthapatya.hasGuptiDrawer })}
                    className={`w-full p-3.5 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                      sthapatya.hasGuptiDrawer
                        ? 'border-[#9E7B42] bg-[#FAF8F3]'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">Lockable Under-Desk Drawer</div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        Slim soft-close drawer for notebooks, wallet &amp; keys
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#9E7B42] shrink-0">
                      {sthapatya.hasGuptiDrawer
                        ? 'Added ✓'
                        : `+${formatInr(catalog.accessories.gupti.priceInr, includeGst)}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateSthapatya({ hasJhulaHammock: !sthapatya.hasJhulaHammock })}
                    className={`w-full p-3.5 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                      sthapatya.hasJhulaHammock
                        ? 'border-[#9E7B42] bg-[#FAF8F3]'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">Under-Desk Cable Hammock</div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        Keeps power strips and laptop bricks hidden off the floor
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#9E7B42] shrink-0">
                      {sthapatya.hasJhulaHammock
                        ? 'Added ✓'
                        : `+${formatInr(catalog.accessories.jhula.priceInr, includeGst)}`}
                    </span>
                  </button>
                </div>

                {/* Final Summary */}
                <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2 text-xs">
                  <div className="font-semibold text-sm text-[var(--ink-primary)]">
                    Your Desk Summary
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Custom Size</span>
                    <span className="font-medium">
                      {cmToFeetLabel(sthapatya.widthCm)} × {sthapatya.depthCm} cm
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Surface Finish</span>
                    <span className="font-medium">
                      {catalog.materials[sthapatya.surfaceMaterial]?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Legs</span>
                    <span className="font-medium">{legLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Included Free</span>
                    <span className="font-medium text-right">
                      Power hub, cable channel, headphone holder &amp; bag hook
                    </span>
                  </div>
                </div>
              </div>
            )}
          </StepCustomizerShell>
        </div>
      </div>

      {/* Collapsible Optional Details */}
      <div className="space-y-4 pt-4">
        <FinishCompareSlider defaultLeft="malabar-rosewood" defaultRight="afx-chalk" />

        <TechSpecAndManualBlock
          productTitle={`Sthapatya Custom-Size Desk (${sthapatya.widthCm} × ${sthapatya.depthCm} cm)`}
          skuCode={`STH-${sthapatya.widthCm}X${sthapatya.depthCm}`}
          hsn="940330"
          priceExclGstInr={totalExclGst}
          specs={[
            { label: 'Desktop Size', value: `${sthapatya.widthCm} × ${sthapatya.depthCm} cm (3.6 cm thick)` },
            { label: 'Top Finish', value: catalog.materials[sthapatya.surfaceMaterial]?.name || '' },
            { label: 'Legs', value: legLabel },
            { label: 'Cable Management', value: 'Full-width rear cable channel with soft coir brush seal' },
            { label: 'Included Hardware', value: 'Built-in 3-pin + dual 100W USB-C power hub, headphone stand & bag hook' },
            { label: 'GST & HSN Code', value: 'HSN 940330 · 18% GST Invoice Included' },
          ]}
          assemblySteps={[
            'Our delivery team positions and levels the frame inside your office.',
            'The custom-sized desktop attaches securely via solid brass inserts.',
            'All monitor and laptop cables route cleanly through the rear brush channel.',
          ]}
        />
      </div>
    </div>
  );
};
