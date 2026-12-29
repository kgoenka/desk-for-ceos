import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { DESK_SURFACE_MATERIALS } from '../data/catalog';
import { formatInr } from '../config/brand';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { VyuhConfigurator } from '../three/configurators/VyuhConfigurator';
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
    id: 'style',
    shortLabel: 'Style',
    title: 'With top shelf or clean flat desk?',
    subtitle: 'Vyuh fits neatly into compact 4 × 2 ft spaces — add the vertical wall-shelf to double your storage.',
  },
  {
    id: 'finish',
    shortLabel: 'Finish',
    title: 'Pick your wood or matte finish',
    subtitle: 'Choose a warm Indian wood or calm matte finish that matches your room.',
  },
  {
    id: 'storage',
    shortLabel: 'Storage',
    title: 'Set up your shelves & hooks',
    subtitle: 'Choose what hangs on your pegboard and how you want to use the lower under-desk shelf.',
  },
  {
    id: 'review',
    shortLabel: 'Extras & Review',
    title: 'Optional upgrades & review',
    subtitle: 'Add speaker stands or built-in wireless charging, then review your final desk.',
  },
];

export const ProductVyuh: React.FC = () => {
  const { catalog, user, signIn } = useSite();
  const { includeGst, vyuh, updateVyuh, addToCart } = useWorkspaceStore();
  const [step, setStep] = useState(0);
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

  const lowerShelfLabel =
    vyuh.lowerBayPosition === 'low-footrest'
      ? 'Angled Footrest'
      : vyuh.lowerBayPosition === 'mid-ups-bay'
        ? 'UPS / Inverter Shelf'
        : 'PC / Storage Shelf';

  const handleAddCommission = () => {
    addToCart({
      pillar: 'vyuh',
      skuCode: `VYH-120X60-${vyuh.hasJaliSuperstructure ? 'SHELF' : 'FLAT'}`,
      name: `Vyuh Compact Desk (4 × 2 ft)`,
      subtitle: `${catalog.materials[vyuh.surfaceMaterial]?.name} · ${
        vyuh.hasJaliSuperstructure ? 'With Top Shelf & Pegboard' : 'Clean Flat Desk'
      }`,
      dimensions: `120 × 60 × ${vyuh.hasJaliSuperstructure ? '132' : '75'} cm`,
      hsn: '940330',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: estWeightKg,
      specsSummary: [
        `Lower Shelf: ${lowerShelfLabel}`,
        ...(vyuh.hasJaliSuperstructure ? [`${pegCount} Brass Pegboard Attachments`] : []),
        ...(vyuh.hasSpeakerPlinths ? ['Side Speaker Stands'] : []),
        ...(vyuh.hasFlushQi2AndUsbHub ? ['Built-In Wireless Charger & USB Hub'] : []),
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
          title: `Vyuh Compact Desk (${catalog.materials[vyuh.surfaceMaterial]?.name})`,
          pillar: 'vyuh',
          summary: `${vyuh.hasJaliSuperstructure ? 'With Wall Shelf' : 'Flat Desk'} · Lower: ${lowerShelfLabel}`,
          configJson: JSON.stringify(vyuh),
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
      <SeoHead
        titleOverride="Vyuh Compact Wall-Shelf Desk (4×2 ft) | Desk for CEOs"
        descriptionOverride="Compact 4×2 ft solid wood desk with removable vertical pegboard shelf and adjustable lower footrest or UPS shelf."
      />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline-border pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-[#9E7B42]">Compact Desk + Wall Shelf · Vyuh</div>
          <h1 className="font-display text-3xl sm:text-5xl">Design Your Vyuh Compact Desk</h1>
          <p className="text-sm text-[var(--ink-secondary)] max-w-2xl">
            Big organization in a neat 4 × 2 ft space — customize your desk in 4 easy steps.
          </p>
        </div>
        <BatchStatusModal productName="Vyuh Compact Desk" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-20">
          <ExecutiveStage badgeLabel="Live 3D Preview · 4 × 2 ft (120 × 60 cm)">
            <VyuhConfigurator />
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
            onAddToCart={handleAddCommission}
            onSaveBuild={handleSaveBuild}
            savingBuild={saving}
            savedNotice={savedMsg}
          >
            {/* STEP 1: STYLE */}
            {step === 0 && (
              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  onClick={() => updateVyuh({ hasJaliSuperstructure: true })}
                  className={`p-4 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                    vyuh.hasJaliSuperstructure
                      ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                      : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">With Vertical Pegboard &amp; Top Shelf</div>
                    <div
                      className={`text-xs mt-0.5 ${
                        vyuh.hasJaliSuperstructure
                          ? 'text-[#D0C8BC]'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      Includes removable steel &amp; wood back panel plus a sturdy overhead shelf
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#C59B57] shrink-0">+₹18,500</span>
                </button>

                <button
                  type="button"
                  onClick={() => updateVyuh({ hasJaliSuperstructure: false })}
                  className={`p-4 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                    !vyuh.hasJaliSuperstructure
                      ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                      : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">Clean Flat Desk Only</div>
                    <div
                      className={`text-xs mt-0.5 ${
                        !vyuh.hasJaliSuperstructure
                          ? 'text-[#D0C8BC]'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      Minimal 4 × 2 ft solid desk with adjustable lower shelf
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#C59B57] shrink-0">Included</span>
                </button>
              </div>
            )}

            {/* STEP 2: FINISH */}
            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DESK_SURFACE_MATERIALS.map((mid) => {
                  const mat = catalog.materials[mid];
                  const active = vyuh.surfaceMaterial === mid;
                  return (
                    <button
                      key={mid}
                      type="button"
                      onClick={() => updateVyuh({ surfaceMaterial: mid })}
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

            {/* STEP 3: STORAGE & SHELVES */}
            {step === 2 && (
              <div className="space-y-5">
                {vyuh.hasJaliSuperstructure && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#9E7B42]">
                      Pegboard Snap-On Accessories (+₹3,200 each)
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {(
                        [
                          ['pegShelf', 'Brass Display Shelf', vyuh.pegShelf],
                          ['pegPenCup', 'Brass Pen Cup', vyuh.pegPenCup],
                          ['pegHeadphoneCradle', 'Headphone Holder', vyuh.pegHeadphoneCradle],
                          ['pegCableHooks', 'Brass Cable Hooks', vyuh.pegCableHooks],
                        ] as const
                      ).map(([k, label, active]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => updateVyuh({ [k]: !active })}
                          className={`p-3 text-left border cursor-pointer ${
                            active
                              ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                              : 'hairline-border bg-[var(--bg-canvas)]'
                          }`}
                        >
                          {label} {active ? '✓' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#9E7B42]">
                    How will you use the lower under-desk shelf?
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {(
                      [
                        ['low-footrest', 'Footrest'],
                        ['mid-ups-bay', 'UPS / Inverter'],
                        ['high-workstation', 'PC / Books'],
                      ] as const
                    ).map(([pos, label]) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => updateVyuh({ lowerBayPosition: pos })}
                        className={`p-2.5 text-center border font-medium cursor-pointer ${
                          vyuh.lowerBayPosition === pos
                            ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                            : 'bg-[var(--bg-canvas)] hairline-border'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={vyuh.showUpsScaleBlock}
                      onChange={(e) => updateVyuh({ showUpsScaleBlock: e.target.checked })}
                      className="accent-[#9E7B42]"
                    />
                    <span>Show sample UPS box on shelf in 3D</span>
                  </label>
                </div>
              </div>
            )}

            {/* STEP 4: EXTRAS & REVIEW */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#9E7B42]">Optional Upgrades</div>
                  <button
                    type="button"
                    onClick={() => updateVyuh({ hasSpeakerPlinths: !vyuh.hasSpeakerPlinths })}
                    className={`w-full p-3.5 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                      vyuh.hasSpeakerPlinths
                        ? 'border-[#9E7B42] bg-[#FAF8F3]'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">Side Speaker Stands (Pair)</div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        Angled side shelves that keep speakers off your main desk space
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#9E7B42] shrink-0">
                      {vyuh.hasSpeakerPlinths ? 'Added ✓' : '+₹12,400'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateVyuh({ hasFlushQi2AndUsbHub: !vyuh.hasFlushQi2AndUsbHub })}
                    className={`w-full p-3.5 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                      vyuh.hasFlushQi2AndUsbHub
                        ? 'border-[#9E7B42] bg-[#FAF8F3]'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">Built-In Wireless Charger &amp; USB Hub</div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        Flush phone charger + 3 fast USB ports built into the desktop
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#9E7B42] shrink-0">
                      {vyuh.hasFlushQi2AndUsbHub ? 'Added ✓' : '+₹14,500'}
                    </span>
                  </button>
                </div>

                {/* Summary */}
                <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2 text-xs">
                  <div className="font-semibold text-sm text-[var(--ink-primary)]">
                    Your Desk Summary
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Desk Size</span>
                    <span className="font-medium">4 × 2 ft (120 × 60 cm)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Style</span>
                    <span className="font-medium">
                      {vyuh.hasJaliSuperstructure ? 'With Top Shelf & Pegboard' : 'Clean Flat Desk'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Finish</span>
                    <span className="font-medium">
                      {catalog.materials[vyuh.surfaceMaterial]?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Lower Shelf</span>
                    <span className="font-medium">{lowerShelfLabel}</span>
                  </div>
                </div>
              </div>
            )}
          </StepCustomizerShell>
        </div>
      </div>

      <div className="space-y-4 pt-4">
        <FinishCompareSlider defaultLeft="afx-anthracite" defaultRight="cp-teak" />

        <TechSpecAndManualBlock
          productTitle="Vyuh Compact Desk (4 × 2 ft)"
          skuCode={`VYH-120X60-${vyuh.hasJaliSuperstructure ? 'SHELF' : 'FLAT'}`}
          hsn="940330"
          priceExclGstInr={totalExclGst}
          specs={[
            { label: 'Compact Size', value: '120 × 60 cm (4 × 2 ft)' },
            { label: 'Total Height', value: vyuh.hasJaliSuperstructure ? '132 cm (with top shelf)' : '75 cm (flat desk)' },
            { label: 'Surface Finish', value: catalog.materials[vyuh.surfaceMaterial]?.name || '' },
            { label: 'Lower Shelf', value: `${lowerShelfLabel} (holds up to 35 kg)` },
            { label: 'GST & HSN Code', value: 'HSN 940330 · 18% GST Invoice Included' },
          ]}
          assemblySteps={[
            'Attach the steel A-frame legs and set the lower shelf to your preferred height.',
            'Secure the solid desktop onto the frame.',
            'Slide in the vertical pegboard and top shelf, then clip on your brass hooks and pen cup.',
          ]}
        />
      </div>
    </div>
  );
};
