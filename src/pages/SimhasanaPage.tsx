import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Check, Ruler } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import {
  CHAIR_SHELL_MATERIALS,
  CHAIR_UPHOLSTERY_MATERIALS,
  type ChairId,
} from '../data/catalog';
import { formatInr } from '../config/brand';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { SimhasanaScene } from '../three/configurators/SimhasanaScene';
import {
  StepCustomizerShell,
  type ConfiguratorStepDef,
} from '../components/StepCustomizerShell';
import { BatchStatusModal } from '../components/BatchStatusModal';
import { FinishCompareSlider } from '../components/FinishCompareSlider';
import { TechSpecAndManualBlock } from '../components/TechSpecAndManualBlock';
import { SeoHead } from '../components/SeoHead';

const STEPS: ConfiguratorStepDef[] = [
  {
    id: 'model',
    shortLabel: 'Chair Style',
    title: 'Pick your chair style',
    subtitle: 'Slide your height below and we will highlight the best ergonomic match for you.',
  },
  {
    id: 'finish',
    shortLabel: 'Wood & Fabric',
    title: 'Choose wood & upholstery',
    subtitle: 'Pair real Indian wood with soft full-grain leather, breathable cane, or woven wool.',
  },
  {
    id: 'comfort',
    shortLabel: 'Comfort & Mat',
    title: 'Test comfort & optional floor mat',
    subtitle: 'Try reclining and seat depth in 3D, or add our hand-tufted wool chair mat.',
  },
  {
    id: 'review',
    shortLabel: 'Review',
    title: 'Review your custom chair',
    subtitle: 'Every rolling chair comes with soft quiet wheels safe for marble and wooden floors.',
  },
];

function cmToFeetInches(cm: number): string {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}" (${cm} cm)`;
}

export const SimhasanaPage: React.FC = () => {
  const { catalog, user, signIn } = useSite();
  const { includeGst, simhasana, updateSimhasana, addToCart } = useWorkspaceStore();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const activeChair = catalog.chairs[simhasana.chairId] || catalog.chairs.apex;
  const shellDelta = Math.round(
    (catalog.materials[simhasana.shellTimber]?.priceDeltaInr || 0) * 0.5
  );
  const uphDelta = Math.round((catalog.materials[simhasana.upholstery]?.priceDeltaInr || 0) * 0.6);
  const baseDelta = simhasana.baseFinish === 'teak-clad' ? 7500 : 0;
  const matAddon = simhasana.showBhadohiMat ? catalog.accessories['bhadohi-mat']?.priceInr || 16800 : 0;
  const totalExclGst = activeChair.priceInr + shellDelta + uphDelta + baseDelta + matAddon;

  const recSeatHeightCm = Math.min(54, Math.max(44, Math.round(simhasana.statureCm * 0.27)));
  const recSeatDepthMm = Math.min(50, Math.max(0, Math.round((simhasana.statureCm - 165) * 1.35)));
  const recommendedId: ChairId =
    simhasana.statureCm >= 182 ? 'apex' : simhasana.statureCm >= 166 ? 'meru' : 'vayu';
  const recLabel =
    recommendedId === 'apex'
      ? 'Apex High-Back Leather Chair (great for taller frames)'
      : recommendedId === 'meru'
        ? 'Meru Spine-Support Chair (cool airflow + sliding seat)'
        : 'Vayu Woven Cane Chair (compact & super breathable)';

  const handleAddChair = () => {
    addToCart({
      pillar: 'simhasana',
      skuCode: `SIM-${simhasana.chairId.toUpperCase()}`,
      name: `${activeChair.name}${simhasana.showBhadohiMat ? ' + Wool Chair Floor Mat' : ''}`,
      subtitle: `${catalog.materials[simhasana.shellTimber]?.name} · ${
        catalog.materials[simhasana.upholstery]?.name
      }`,
      dimensions: activeChair.dimensions,
      hsn: '940130',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: activeChair.crateWeightKg + (simhasana.showBhadohiMat ? 5.2 : 0),
      specsSummary: [
        'Marble-Safe Soft Quiet Wheels',
        ...(simhasana.showBhadohiMat ? ['4 × 5 ft Hand-Tufted Wool Chair Mat'] : []),
      ],
      configPayload: { ...simhasana },
    });
  };

  const handleSaveChairBuild = async () => {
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
          title: `${activeChair.shortName} (${catalog.materials[simhasana.upholstery]?.name})`,
          pillar: 'simhasana',
          summary: `${catalog.materials[simhasana.shellTimber]?.name} frame`,
          configJson: JSON.stringify(simhasana),
          subtotalInr: totalExclGst,
          totalInclGstInr: Math.round(totalExclGst * 1.18),
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'workspace_builds');
      }
      setSavedMsg('Chair design saved! View it anytime under My Orders.');
    } catch {
      // Handled
    } finally {
      setSaving(false);
    }
  };

  const maxRecline = simhasana.chairId === 'apex' ? 155 : 132;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <SeoHead />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline-border pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-[#9E7B42]">Executive &amp; Visitor Chairs · Simhasana</div>
          <h1 className="font-display text-3xl sm:text-5xl">Choose Your Executive Chair</h1>
          <p className="text-sm text-[var(--ink-secondary)] max-w-2xl">
            Built for 12-hour Indian workdays — cool breathable options, smooth recline, and quiet
            wheels safe for marble floors.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BatchStatusModal productName={activeChair.shortName} />
          <button
            type="button"
            onClick={() =>
              updateSimhasana({ pairWithDeskPreview: !simhasana.pairWithDeskPreview })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border transition cursor-pointer ${
              simhasana.pairWithDeskPreview
                ? 'bg-[#9E7B42] text-white border-[#9E7B42]'
                : 'bg-[var(--bg-elevated)] hairline-border hover:border-[#9E7B42]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            {simhasana.pairWithDeskPreview ? 'Hide Desk Preview' : 'See Next to a Desk'}
          </button>
        </div>
      </div>

      {/* Sticky 3D Preview + 4-Step Customizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-20">
          <ExecutiveStage
            stageScale={simhasana.pairWithDeskPreview ? 1.15 : 0.94}
            badgeLabel={`Live 3D Preview · ${activeChair.shortName}`}
          >
            <SimhasanaScene />
          </ExecutiveStage>
        </div>

        <div className="lg:col-span-5">
          <StepCustomizerShell
            steps={STEPS}
            currentStep={step}
            onStepChange={setStep}
            totalExclGst={totalExclGst}
            includeGst={includeGst}
            addToCartLabel="Add Chair to Cart"
            onAddToCart={handleAddChair}
            onSaveBuild={handleSaveChairBuild}
            savingBuild={saving}
            savedNotice={savedMsg}
          >
            {/* STEP 1: CHAIR STYLE + HEIGHT HELPER */}
            {step === 0 && (
              <div className="space-y-4">
                <div className="p-3.5 bg-[var(--bg-canvas)] border hairline-border space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[var(--ink-secondary)]">
                      Your Height (helps pick the best fit)
                    </span>
                    <strong className="text-[#9E7B42]">
                      {cmToFeetInches(simhasana.statureCm)}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={155}
                    max={205}
                    value={simhasana.statureCm}
                    onChange={(e) => updateSimhasana({ statureCm: Number(e.target.value) })}
                    className="w-full accent-[#9E7B42]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                    <span className="text-[var(--ink-secondary)]">
                      Suggested: <strong className="text-[var(--ink-primary)]">{recLabel}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSimhasana({
                          chairId: recommendedId,
                          seatHeightCm: recSeatHeightCm,
                          seatDepthMm: recSeatDepthMm,
                        })
                      }
                      className="text-[#9E7B42] font-medium underline cursor-pointer"
                    >
                      Select Suggested
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {(['meru', 'apex', 'vayu', 'sabha'] as ChairId[]).map((cid) => {
                    const ch = catalog.chairs[cid];
                    const active = simhasana.chairId === cid;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() =>
                          updateSimhasana({
                            chairId: cid,
                            upholstery:
                              cid === 'vayu' || cid === 'meru'
                                ? 'malabar-cane'
                                : simhasana.upholstery,
                            reclineDeg: Math.min(simhasana.reclineDeg, cid === 'apex' ? 155 : 132),
                          })
                        }
                        className={`p-3.5 text-left border flex items-start justify-between gap-3 cursor-pointer ${
                          active
                            ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                            : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="text-sm font-semibold">{ch.name}</div>
                          <div
                            className={`text-xs ${
                              active ? 'text-[#D0C8BC]' : 'text-[var(--ink-secondary)]'
                            }`}
                          >
                            {ch.subtitle}
                          </div>
                        </div>
                        <div className="text-sm font-semibold text-[#C59B57] shrink-0">
                          {formatInr(ch.priceInr, includeGst)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: WOOD & UPHOLSTERY */}
            {step === 1 && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#9E7B42]">1. Wood Frame Finish</div>
                  <div className="grid grid-cols-1 gap-2">
                    {CHAIR_SHELL_MATERIALS.map((mid) => {
                      const mat = catalog.materials[mid];
                      return (
                        <button
                          key={mid}
                          type="button"
                          onClick={() =>
                            updateSimhasana({
                              shellTimber: mid as 'cp-teak' | 'malabar-rosewood' | 'sheesham',
                            })
                          }
                          className={`p-3 text-left border flex items-center gap-3 cursor-pointer ${
                            simhasana.shellTimber === mid
                              ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                              : 'hairline-border bg-[var(--bg-canvas)]'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: mat.swatchHex }}
                          />
                          <div className="text-sm">{mat.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#9E7B42]">
                    2. Seat &amp; Back Material
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CHAIR_UPHOLSTERY_MATERIALS.map((mid) => {
                      const mat = catalog.materials[mid];
                      return (
                        <button
                          key={mid}
                          type="button"
                          onClick={() =>
                            updateSimhasana({
                              upholstery: mid as typeof simhasana.upholstery,
                            })
                          }
                          className={`p-3 text-left border flex items-center gap-2.5 cursor-pointer ${
                            simhasana.upholstery === mid
                              ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                              : 'hairline-border bg-[var(--bg-canvas)]'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: mat.swatchHex }}
                          />
                          <span className="text-xs">{mat.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: COMFORT TEST & FLOOR MAT */}
            {step === 2 && (
              <div className="space-y-4">
                {simhasana.chairId !== 'sabha' && (
                  <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-3.5">
                    <div className="text-xs font-semibold text-[#9E7B42]">
                      Preview Adjustments in 3D
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span>Backrest Recline</span>
                        <strong>{simhasana.reclineDeg}°</strong>
                      </div>
                      <input
                        type="range"
                        min={90}
                        max={maxRecline}
                        value={simhasana.reclineDeg}
                        onChange={(e) => updateSimhasana({ reclineDeg: Number(e.target.value) })}
                        className="w-full accent-[#9E7B42]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span>Seat Depth</span>
                          <strong>+{simhasana.seatDepthMm / 10} cm</strong>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={50}
                          value={simhasana.seatDepthMm}
                          onChange={(e) =>
                            updateSimhasana({ seatDepthMm: Number(e.target.value) })
                          }
                          className="w-full accent-[#9E7B42]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span>Seat Height</span>
                          <strong>{simhasana.seatHeightCm} cm</strong>
                        </div>
                        <input
                          type="range"
                          min={44}
                          max={54}
                          value={simhasana.seatHeightCm}
                          onChange={(e) =>
                            updateSimhasana({ seatHeightCm: Number(e.target.value) })
                          }
                          className="w-full accent-[#9E7B42]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => updateSimhasana({ showBhadohiMat: !simhasana.showBhadohiMat })}
                  className={`w-full p-4 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                    simhasana.showBhadohiMat
                      ? 'border-[#9E7B42] bg-[#FAF8F3]'
                      : 'hairline-border bg-[var(--bg-canvas)]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">Add Hand-Tufted Wool Chair Mat</div>
                    <div className="text-xs text-[var(--ink-secondary)]">
                      4 × 5 ft non-slip Bhadohi wool mat — quiet glide and warm underfoot
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#9E7B42] shrink-0">
                    {simhasana.showBhadohiMat ? 'Added ✓' : '+₹16,800'}
                  </span>
                </button>
              </div>
            )}

            {/* STEP 4: SUMMARY */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2 text-xs">
                  <div className="font-semibold text-sm text-[var(--ink-primary)]">
                    Your Chair Summary
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Chair Model</span>
                    <span className="font-medium">{activeChair.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Wood Finish</span>
                    <span className="font-medium">
                      {catalog.materials[simhasana.shellTimber]?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Upholstery</span>
                    <span className="font-medium">
                      {catalog.materials[simhasana.upholstery]?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Floor Mat</span>
                    <span className="font-medium">
                      {simhasana.showBhadohiMat ? 'Included (4 × 5 ft Wool)' : 'Not added'}
                    </span>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-[var(--ink-secondary)]">
                  {activeChair.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#9E7B42] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </StepCustomizerShell>
        </div>
      </div>

      <div className="space-y-4 pt-4">
        <FinishCompareSlider defaultLeft="malabar-rosewood" defaultRight="cp-teak" />

        <TechSpecAndManualBlock
          productTitle={activeChair.name}
          skuCode={`SIM-${simhasana.chairId.toUpperCase()}`}
          hsn="940130"
          priceExclGstInr={totalExclGst}
          specs={[
            { label: 'Chair Model', value: activeChair.name },
            { label: 'Wood Frame', value: catalog.materials[simhasana.shellTimber]?.name || '' },
            { label: 'Upholstery', value: catalog.materials[simhasana.upholstery]?.name || '' },
            { label: 'Weight Rating', value: 'Tested up to 150 kg' },
            { label: 'Floor Wheels', value: 'Soft quiet wheels safe for marble, stone & hardwood' },
            { label: 'GST & HSN Code', value: 'HSN 940130 · 18% GST Invoice Included' },
          ]}
          assemblySteps={[
            'Delivered ready-to-roll or assembled on-site by our team in minutes.',
            'Adjust the seat height, seat depth, and backrest recline tension to match your comfort.',
          ]}
        />
      </div>
    </div>
  );
};
