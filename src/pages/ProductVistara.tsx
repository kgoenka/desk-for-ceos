import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore, type WingSpanCm } from '../store/useWorkspaceStore';
import { DESK_SURFACE_MATERIALS } from '../data/catalog';
import { formatInr } from '../config/brand';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { VistaraConfigurator } from '../three/configurators/VistaraConfigurator';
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
    shortLabel: 'Size & Shape',
    title: 'Choose width & optional L-corner',
    subtitle: 'Start with a 4 ft core and add side wings or an L-corner — you can also expand later.',
  },
  {
    id: 'finish',
    shortLabel: 'Finish',
    title: 'Pick your wood or matte finish',
    subtitle: 'Matching seamless finish across the main desk, side wings, and corner return.',
  },
  {
    id: 'height',
    shortLabel: 'Height',
    title: 'Manual 5-step height or Sit-Stand?',
    subtitle: 'Choose sturdy 5-step manual height legs or whisper-quiet electric sit-stand.',
  },
  {
    id: 'extras',
    shortLabel: 'Extras & Review',
    title: 'Add lighting, cup holder & review',
    subtitle: 'Complete your expandable desk with glare-free desk lighting and tidy cable storage.',
  },
];

export const ProductVistara: React.FC = () => {
  const { catalog, user, signIn } = useSite();
  const { includeGst, vistara, updateVistara, addToCart } = useWorkspaceStore();
  const [step, setStep] = useState(0);
  const [showCustomWings, setShowCustomWings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const pillar = catalog.pillars.find((p) => p.id === 'vistara')!;
  const baseInr = pillar?.startingPriceInr || 124000;
  const wingPricePerCm = 360;
  const leftWingInr = vistara.leftWingCm > 0 ? 6500 + vistara.leftWingCm * wingPricePerCm : 0;
  const rightWingInr = vistara.rightWingCm > 0 ? 6500 + vistara.rightWingCm * wingPricePerCm : 0;
  const cornerInr =
    vistara.cornerReturn !== 'off' ? catalog.accessories['vistara-kona']?.priceInr || 28500 : 0;
  const matInr = catalog.materials[vistara.surfaceMaterial]?.priceDeltaInr || 0;
  const liftInr = vistara.elevationMode === 'sit-stand' ? 44000 : 0;
  const prabhaInr =
    vistara.prabhaPosition !== 'detached' ? catalog.accessories.prabha?.priceInr || 15800 : 0;
  const trayInr = vistara.hasVistarTray ? catalog.accessories['vistar-tray']?.priceInr || 8900 : 0;

  const totalExclGst =
    baseInr + leftWingInr + rightWingInr + cornerInr + matInr + liftInr + prabhaInr + trayInr;
  const totalSpanCm = 120 + vistara.leftWingCm + vistara.rightWingCm;
  const totalSpanFt = (totalSpanCm / 30.48).toFixed(1);
  const totalDepthCm = vistara.cornerReturn !== 'off' ? 155 : 75;
  const activeHeightCm =
    vistara.elevationMode === 'sit-stand' ? vistara.sitStandCm : vistara.pinHeightCm;
  const estWeightKg = Math.round(
    52 + (vistara.leftWingCm + vistara.rightWingCm) * 0.22 + (vistara.cornerReturn !== 'off' ? 15 : 0)
  );

  const handleAddCommission = () => {
    addToCart({
      pillar: 'vistara',
      skuCode: `VST-${totalSpanCm}X${totalDepthCm}`,
      name: `Vistara Expandable Desk (${totalSpanFt} ft / ${totalSpanCm} cm)`,
      subtitle: `${catalog.materials[vistara.surfaceMaterial]?.name} · ${
        vistara.cornerReturn !== 'off' ? `${vistara.cornerReturn === 'left' ? 'Left' : 'Right'} L-Corner` : 'Straight'
      }`,
      dimensions: `${totalSpanCm} × ${totalDepthCm} × ${activeHeightCm} cm`,
      hsn: '940330',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: estWeightKg,
      specsSummary: [
        vistara.elevationMode === 'pin-lock'
          ? `5-Step Height Legs (${vistara.pinHeightCm} cm)`
          : 'Electric Sit-Stand Legs (65–125 cm)',
        ...(vistara.cornerReturn !== 'off' ? ['Reversible L-Corner Extension'] : []),
        ...(vistara.prabhaPosition !== 'detached' ? ['Adjustable Desk Light Bar'] : []),
        'Tuck-Away Swivel Cup Holder',
      ],
      configPayload: { ...vistara },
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
          title: `Vistara ${totalSpanCm} cm (${catalog.materials[vistara.surfaceMaterial]?.name})`,
          pillar: 'vistara',
          summary: `Width ${totalSpanCm} cm · L-Corner: ${vistara.cornerReturn}`,
          configJson: JSON.stringify(vistara),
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
        titleOverride="Vistara Expandable & L-Corner Executive Desk | Desk for CEOs"
        descriptionOverride="Start with a 4 ft solid wood desk and expand with side wings or a reversible L-corner anytime."
      />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline-border pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-[#9E7B42]">Expandable Desk · Vistara</div>
          <h1 className="font-display text-3xl sm:text-5xl">Design Your Vistara Desk</h1>
          <p className="text-sm text-[var(--ink-secondary)] max-w-2xl">
            Start compact or go full L-shaped — customize your expandable desk in 4 easy steps.
          </p>
        </div>
        <BatchStatusModal productName="Vistara Expandable Desk" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-20 space-y-3">
          <ExecutiveStage
            stageScale={totalSpanCm >= 200 || vistara.cornerReturn !== 'off' ? 1.24 : 1.05}
            badgeLabel={`Live 3D Preview · ${totalSpanFt} ft (${totalSpanCm} cm) wide`}
          >
            <VistaraConfigurator />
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
            {/* STEP 1: WIDTH & SHAPE */}
            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-medium text-[var(--ink-secondary)] mb-2">
                    1. Pick your desk width:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: '4 ft Compact', sub: '120 cm (No wings)', l: 0 as WingSpanCm, r: 0 as WingSpanCm },
                      { label: '5 ft Standard', sub: '150 cm (+1 wing)', l: 0 as WingSpanCm, r: 30 as WingSpanCm },
                      { label: '6 ft Executive', sub: '180 cm (+2 wings)', l: 30 as WingSpanCm, r: 30 as WingSpanCm },
                      { label: '7.2 ft Wide', sub: '220 cm (+2 wide wings)', l: 50 as WingSpanCm, r: 50 as WingSpanCm },
                    ].map((p) => {
                      const active = vistara.leftWingCm === p.l && vistara.rightWingCm === p.r;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => updateVistara({ leftWingCm: p.l, rightWingCm: p.r })}
                          className={`p-3 text-left border transition cursor-pointer ${
                            active
                              ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                              : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                          }`}
                        >
                          <div className="text-sm font-semibold">{p.label}</div>
                          <div
                            className={`text-xs ${
                              active ? 'text-[#C59B57]' : 'text-[var(--ink-tertiary)]'
                            }`}
                          >
                            {p.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-[var(--ink-secondary)] mb-2">
                    2. Want an L-shaped corner return? (+₹28,500)
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {(
                      [
                        ['off', 'Straight Desk'],
                        ['left', 'Left L-Corner'],
                        ['right', 'Right L-Corner'],
                      ] as const
                    ).map(([cid, label]) => (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => updateVistara({ cornerReturn: cid })}
                        className={`py-2.5 px-2 border font-medium cursor-pointer ${
                          vistara.cornerReturn === cid
                            ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                            : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional asymmetric wing customization tucked away */}
                <div className="border-t hairline-border pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCustomWings(!showCustomWings)}
                    className="text-xs text-[#9E7B42] font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    {showCustomWings ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                    Need different left &amp; right wing sizes? (Optional)
                  </button>

                  {showCustomWings && (
                    <div className="grid grid-cols-2 gap-3 mt-3 p-3 bg-[var(--bg-canvas)] border hairline-border">
                      <div>
                        <div className="text-xs text-[var(--ink-secondary)] mb-1.5">Left Wing</div>
                        <div className="grid grid-cols-3 gap-1">
                          {([0, 30, 40, 50, 60] as WingSpanCm[]).map((cm) => (
                            <button
                              key={cm}
                              type="button"
                              onClick={() => updateVistara({ leftWingCm: cm })}
                              className={`py-1 text-xs border cursor-pointer ${
                                vistara.leftWingCm === cm
                                  ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                                  : 'bg-[var(--bg-elevated)] hairline-border'
                              }`}
                            >
                              {cm === 0 ? 'None' : `+${cm}`}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[var(--ink-secondary)] mb-1.5">Right Wing</div>
                        <div className="grid grid-cols-3 gap-1">
                          {([0, 30, 40, 50, 60] as WingSpanCm[]).map((cm) => (
                            <button
                              key={cm}
                              type="button"
                              onClick={() => updateVistara({ rightWingCm: cm })}
                              className={`py-1 text-xs border cursor-pointer ${
                                vistara.rightWingCm === cm
                                  ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                                  : 'bg-[var(--bg-elevated)] hairline-border'
                              }`}
                            >
                              {cm === 0 ? 'None' : `+${cm}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: FINISH */}
            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DESK_SURFACE_MATERIALS.map((mid) => {
                  const mat = catalog.materials[mid];
                  const active = vistara.surfaceMaterial === mid;
                  return (
                    <button
                      key={mid}
                      type="button"
                      onClick={() => updateVistara({ surfaceMaterial: mid })}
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

            {/* STEP 3: HEIGHT */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={() => updateVistara({ elevationMode: 'pin-lock' })}
                    className={`p-4 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                      vistara.elevationMode === 'pin-lock'
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">5-Step Adjustable Height Legs</div>
                      <div
                        className={`text-xs mt-0.5 ${
                          vistara.elevationMode === 'pin-lock'
                            ? 'text-[#D0C8BC]'
                            : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        Set your ideal desk height between 70 cm and 90 cm using brass lock pins
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#C59B57] shrink-0">Included</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateVistara({ elevationMode: 'sit-stand' })}
                    className={`p-4 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                      vistara.elevationMode === 'sit-stand'
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">Electric Sit-Stand Legs</div>
                      <div
                        className={`text-xs mt-0.5 ${
                          vistara.elevationMode === 'sit-stand'
                            ? 'text-[#D0C8BC]'
                            : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        Switch smoothly from sitting to standing (65–125 cm) with one button
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#C59B57] shrink-0">
                      +₹44,000
                    </span>
                  </button>
                </div>

                {vistara.elevationMode === 'pin-lock' ? (
                  <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2">
                    <div className="text-xs font-medium text-[var(--ink-secondary)]">
                      Preview height setting (75 cm is standard):
                    </div>
                    <div className="flex gap-1.5">
                      {([70, 75, 80, 85, 90] as const).map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => updateVistara({ pinHeightCm: h })}
                          className={`flex-1 py-2 text-xs border cursor-pointer ${
                            vistara.pinHeightCm === h
                              ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                              : 'hairline-border bg-[var(--bg-elevated)]'
                          }`}
                        >
                          {h} cm
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-[var(--bg-canvas)] border border-[#9E7B42]/50 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span>Test Sit-Stand Height in 3D</span>
                      <strong className="text-[#9E7B42]">{vistara.sitStandCm} cm</strong>
                    </div>
                    <input
                      type="range"
                      min={65}
                      max={125}
                      value={vistara.sitStandCm}
                      onChange={(e) => updateVistara({ sitStandCm: Number(e.target.value) })}
                      className="w-full accent-[#9E7B42]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: EXTRAS & REVIEW */}
            {step === 3 && (
              <div className="space-y-4">
                {/* Desk Light Bar */}
                <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold">Adjustable Desk Light Bar</div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        Soft glare-free lighting along the back edge (+₹15,800)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateVistara({
                          prabhaPosition:
                            vistara.prabhaPosition === 'detached' ? 'rear-center' : 'detached',
                        })
                      }
                      className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                        vistara.prabhaPosition !== 'detached'
                          ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                          : 'bg-[var(--bg-elevated)] hairline-border'
                      }`}
                    >
                      {vistara.prabhaPosition !== 'detached' ? 'Added ✓' : 'Add Light'}
                    </button>
                  </div>

                  {vistara.prabhaPosition !== 'detached' && (
                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t hairline-border text-xs">
                      {(
                        [
                          [2200, 'Warm Glow'],
                          [3500, 'Natural'],
                          [5000, 'Daylight'],
                        ] as const
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => updateVistara({ prabhaKelvin: k })}
                          className={`py-1.5 border cursor-pointer ${
                            vistara.prabhaKelvin === k
                              ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                              : 'bg-[var(--bg-elevated)] hairline-border'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Under-Desk Power Tray */}
                <button
                  type="button"
                  onClick={() => updateVistara({ hasVistarTray: !vistara.hasVistarTray })}
                  className={`w-full p-3.5 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                    vistara.hasVistarTray
                      ? 'border-[#9E7B42] bg-[#FAF8F3]'
                      : 'hairline-border bg-[var(--bg-canvas)]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">Expandable Under-Desk Power Tray</div>
                    <div className="text-xs text-[var(--ink-secondary)]">
                      Hides your surge strip and laptop chargers underneath
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#9E7B42] shrink-0">
                    {vistara.hasVistarTray ? 'Added ✓' : '+₹8,900'}
                  </span>
                </button>

                {/* Summary */}
                <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2 text-xs">
                  <div className="font-semibold text-sm text-[var(--ink-primary)]">
                    Your Desk Summary
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Width &amp; Shape</span>
                    <span className="font-medium">
                      {totalSpanFt} ft ({totalSpanCm} cm) ·{' '}
                      {vistara.cornerReturn === 'off'
                        ? 'Straight'
                        : `${vistara.cornerReturn === 'left' ? 'Left' : 'Right'} L-Corner`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Finish</span>
                    <span className="font-medium">
                      {catalog.materials[vistara.surfaceMaterial]?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Height Style</span>
                    <span className="font-medium">
                      {vistara.elevationMode === 'sit-stand'
                        ? 'Electric Sit-Stand'
                        : `5-Step Height (${vistara.pinHeightCm} cm)`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Included Free</span>
                    <span className="font-medium">Tuck-away cup holder &amp; headphone hook</span>
                  </div>
                </div>
              </div>
            )}
          </StepCustomizerShell>
        </div>
      </div>

      <div className="space-y-4 pt-4">
        <FinishCompareSlider defaultLeft="cp-teak" defaultRight="afx-anthracite" />

        <TechSpecAndManualBlock
          productTitle={`Vistara Expandable Desk (${totalSpanCm} × ${totalDepthCm} cm)`}
          skuCode={`VST-${totalSpanCm}X${totalDepthCm}`}
          hsn="940330"
          priceExclGstInr={totalExclGst}
          specs={[
            { label: 'Configured Size', value: `${totalSpanCm} × ${totalDepthCm} cm` },
            { label: 'Surface Finish', value: catalog.materials[vistara.surfaceMaterial]?.name || '' },
            { label: 'Expandable Frame', value: 'Powder-coated steel frame with concealed brass locks' },
            { label: 'Height Adjustment', value: vistara.elevationMode === 'sit-stand' ? 'Electric Sit-Stand (65–125 cm)' : `5-Step Manual Pin Height (70–90 cm)` },
            { label: 'Weight Capacity', value: 'Up to 140 kg' },
            { label: 'GST & HSN Code', value: 'HSN 940330 · 18% GST Invoice Included' },
          ]}
          assemblySteps={[
            'Extend the steel frame to your chosen width and tighten the brass thumb bolts.',
            'Attach the main desk top and lock any side wings or L-corner flush with concealed brass cam locks.',
            'Set your preferred desk height and clip on the optional desk light bar and cable tray.',
          ]}
        />
      </div>
    </div>
  );
};
