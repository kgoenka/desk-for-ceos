import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Bookmark, Check, Plus, Ruler, UserCheck } from 'lucide-react';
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
import { BatchStatusModal } from '../components/BatchStatusModal';
import { FinishCompareSlider } from '../components/FinishCompareSlider';
import { TechSpecAndManualBlock } from '../components/TechSpecAndManualBlock';
import { SeoHead } from '../components/SeoHead';

export const SimhasanaPage: React.FC = () => {
  const { catalog, user, signIn } = useSite();
  const { includeGst, simhasana, updateSimhasana, addToCart } = useWorkspaceStore();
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

  // Biomechanical Stature Fit Calculator (155–205 cm)
  const recSeatHeightCm = Math.min(54, Math.max(44, Math.round(simhasana.statureCm * 0.27)));
  const recSeatDepthMm = Math.min(
    50,
    Math.max(0, Math.round((simhasana.statureCm - 165) * 1.35))
  );
  const recModelLabel =
    simhasana.statureCm >= 182
      ? 'Simhasana Apex (56.5 cm Wide Tall-Stature Frog Multiblock)'
      : simhasana.statureCm >= 166
        ? 'Simhasana Meru (8-Rib Dynamic Lumbar Exoskeleton + 50 mm Depth Slide)'
        : 'Simhasana Vayu (Compact Tropical Rattan Cane Task Geometry)';

  const handleAddChair = () => {
    addToCart({
      pillar: 'simhasana',
      skuCode: `SIM-${simhasana.chairId.toUpperCase()}`,
      name: `${activeChair.name}${simhasana.showBhadohiMat ? ' + Bhadohi Wool Floor Mat' : ''}`,
      subtitle: `${catalog.materials[simhasana.shellTimber]?.name} Shell · ${
        catalog.materials[simhasana.upholstery]?.name
      }`,
      dimensions: activeChair.dimensions,
      hsn: '940130',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: activeChair.crateWeightKg + (simhasana.showBhadohiMat ? 5.2 : 0),
      specsSummary: [
        `Base: ${simhasana.baseFinish} · 60 mm MakhanGlide PU Casters`,
        `Seat Depth +${simhasana.seatDepthMm} mm · Recline ${simhasana.reclineDeg}°`,
        ...(simhasana.showBhadohiMat ? ['Bhadohi 120×150 cm Wool/Rubber Chair Mat'] : []),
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
          summary: `${catalog.materials[simhasana.shellTimber]?.name} · Depth +${simhasana.seatDepthMm}mm`,
          configJson: JSON.stringify(simhasana),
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

  const maxRecline = simhasana.chairId === 'apex' ? 155 : 132;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <SeoHead />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end border-b hairline-border pb-8">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
              06 · EXECUTIVE &amp; SPINAL EXOSKELETON SEATING · HSN 940130
            </span>
            <BatchStatusModal productName={activeChair.shortName} />
          </div>
          <h1 className="font-display text-4xl sm:text-6xl">
            Simhasana — 8-Rib Biomechanics &amp; 155° Command Poise
          </h1>
          <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-2xl">
            Compare the 8-rib articulated <strong>Meru-Danda</strong> spinal exoskeleton, the
            tall-stature 155° Frog Multiblock <strong>Apex</strong>, breathable{' '}
            <strong>Vayu</strong> rattan cane, and <strong>Sabha</strong> counsel seating in live
            3D.
          </p>
        </div>
        <div className="lg:col-span-4 flex flex-wrap gap-2 lg:justify-end">
          <button
            type="button"
            onClick={() =>
              updateSimhasana({ pairWithDeskPreview: !simhasana.pairWithDeskPreview })
            }
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-mono-spec uppercase border transition cursor-pointer ${
              simhasana.pairWithDeskPreview
                ? 'bg-[#9E7B42] text-white border-[#9E7B42]'
                : 'bg-[var(--bg-elevated)] hairline-border hover:border-[#9E7B42]'
            }`}
          >
            <Ruler className="w-4 h-4" />
            {simhasana.pairWithDeskPreview ? 'Hide Desk Bevel' : 'Pair With Desk'}
          </button>
          <button
            type="button"
            onClick={() => updateSimhasana({ showBhadohiMat: !simhasana.showBhadohiMat })}
            className={`px-3.5 py-2 text-xs font-mono-spec uppercase border cursor-pointer ${
              simhasana.showBhadohiMat
                ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                : 'bg-[var(--bg-elevated)] hairline-border'
            }`}
          >
            Bhadohi Floor Mat: {simhasana.showBhadohiMat ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Interactive Stature Fit Helper (155–205 cm) */}
      <div className="p-5 bg-[var(--bg-elevated)] border hairline-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 space-y-1.5">
          <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42] flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5" /> Interactive Executive Stature Fit Calculator
          </div>
          <div className="flex justify-between text-xs font-mono-spec">
            <span>Your Stature Height</span>
            <strong>{simhasana.statureCm} cm</strong>
          </div>
          <input
            type="range"
            min={155}
            max={205}
            value={simhasana.statureCm}
            onChange={(e) => updateSimhasana({ statureCm: Number(e.target.value) })}
            className="w-full accent-[#9E7B42]"
          />
        </div>
        <div className="lg:col-span-5 text-xs space-y-1">
          <div>
            Recommended Silhouette: <strong className="text-[#9E7B42]">{recModelLabel}</strong>
          </div>
          <div className="font-mono-spec text-[var(--ink-secondary)]">
            Calibrated Seat Height: <strong>{recSeatHeightCm} cm</strong> · Sliding Seat-Pan Depth:{' '}
            <strong>+{recSeatDepthMm} mm</strong>
          </div>
        </div>
        <div className="lg:col-span-2 flex lg:justify-end">
          <button
            type="button"
            onClick={() =>
              updateSimhasana({
                chairId: simhasana.statureCm >= 182 ? 'apex' : 'meru',
                seatHeightCm: recSeatHeightCm,
                seatDepthMm: recSeatDepthMm,
              })
            }
            className="px-3.5 py-2 bg-[#181614] text-[#FAF8F3] text-[11px] font-mono-spec uppercase cursor-pointer"
          >
            Apply 3D Fit
          </button>
        </div>
      </div>

      {/* 3D Stage + Biomechanical Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <ExecutiveStage
            stageScale={simhasana.pairWithDeskPreview ? 1.15 : 0.94}
            badgeLabel={`SIMHASANA 3D BIOMECHANICS · ${activeChair.shortName.toUpperCase()}`}
          >
            <SimhasanaScene />
          </ExecutiveStage>
        </div>

        <div className="lg:col-span-5 p-6 bg-[var(--bg-elevated)] border hairline-border space-y-5">
          {/* 1. 4 Seating Silhouettes */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              01 · Executive Seating Silhouette (4 Models)
            </label>
            <div className="grid grid-cols-2 gap-2">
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
                          cid === 'vayu' || cid === 'meru' ? 'malabar-cane' : simhasana.upholstery,
                        reclineDeg: Math.min(simhasana.reclineDeg, cid === 'apex' ? 155 : 132),
                      })
                    }
                    className={`p-2.5 text-left border text-xs cursor-pointer ${
                      active
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border'
                    }`}
                  >
                    <div className="font-semibold">{ch.shortName.replace('Simhasana ', '')}</div>
                    <div className="text-[10px] font-mono-spec text-[#C59B57]">
                      {formatInr(ch.priceInr, includeGst)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Dorsal Shell Hardwood */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              02 · Dorsal Shell / Exoskeleton Rib Timber
            </label>
            <div className="flex flex-wrap gap-1.5">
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
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border cursor-pointer ${
                      simhasana.shellTimber === mid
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

          {/* 3. Upholstery */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              03 · Saddle Leather, VayuWeave Cane &amp; Kutch Wool
            </label>
            <div className="flex flex-wrap gap-1.5">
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
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border cursor-pointer ${
                      simhasana.upholstery === mid
                        ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/20"
                      style={{ backgroundColor: mat.swatchHex }}
                    />
                    <span>{mat.name.replace('Kanpur Saddle Leather — ', 'Kanpur ')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Live Biomechanical Kinematics Sliders */}
          {simhasana.chairId !== 'sabha' && (
            <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-3">
              <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
                04 · Live Biomechanics ({simhasana.chairId === 'apex' ? '90°–155° Frog Multiblock' : '8-Rib Meru-Danda'})
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono-spec">
                  <span>Multi-Angle Lock Recline</span>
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
                  <div className="flex justify-between text-xs font-mono-spec">
                    <span>Seat Depth Slide</span>
                    <strong>+{simhasana.seatDepthMm} mm</strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={simhasana.seatDepthMm}
                    onChange={(e) => updateSimhasana({ seatDepthMm: Number(e.target.value) })}
                    className="w-full accent-[#9E7B42]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-mono-spec">
                    <span>Seat Height</span>
                    <strong>{simhasana.seatHeightCm} cm</strong>
                  </div>
                  <input
                    type="range"
                    min={44}
                    max={54}
                    value={simhasana.seatHeightCm}
                    onChange={(e) => updateSimhasana({ seatHeightCm: Number(e.target.value) })}
                    className="w-full accent-[#9E7B42]"
                  />
                </div>
              </div>

              {simhasana.chairId === 'meru' && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="text-[10px] font-mono-spec uppercase mb-1">
                      8-Rib Lumbar Elevation
                    </div>
                    <div className="flex gap-1">
                      {([1, 2, 3] as const).map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => updateSimhasana({ lumbarSlot: slot })}
                          className={`flex-1 py-1 text-xs font-mono-spec border cursor-pointer ${
                            simhasana.lumbarSlot === slot
                              ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                              : 'bg-white hairline-border'
                          }`}
                        >
                          L{slot}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono-spec">
                      <span>2-Axis Headrest</span>
                      <strong>{simhasana.headrestTiltDeg}°</strong>
                    </div>
                    <input
                      type="range"
                      min={-15}
                      max={25}
                      value={simhasana.headrestTiltDeg}
                      onChange={(e) =>
                        updateSimhasana({ headrestTiltDeg: Number(e.target.value) })
                      }
                      className="w-full accent-[#9E7B42]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <ul className="space-y-1 text-xs">
            {activeChair.highlights.map((h, i) => (
              <li key={i} className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#9E7B42] shrink-0 mt-0.5" />
                <span>{h}</span>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t hairline-border space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[10px] font-mono-spec uppercase text-[var(--ink-tertiary)]">
                  Configured Seating ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                </div>
                <div className="font-mono-spec text-3xl font-semibold">
                  {formatInr(totalExclGst, includeGst)}
                </div>
              </div>
              <span className="text-[11px] font-mono-spec text-[var(--ink-tertiary)]">
                HSN 940130 · 150 kg Rated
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
                onClick={handleAddChair}
                className="col-span-2 py-3 px-4 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C59B57]" /> Add Chair to Commission
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveChairBuild}
                className="py-3 px-3 border hairline-border bg-[var(--bg-canvas)] text-xs font-mono-spec uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5 text-[#9E7B42]" /> Save
              </button>
            </div>
          </div>
        </div>
      </div>

      <FinishCompareSlider defaultLeft="malabar-rosewood" defaultRight="cp-teak" />

      <TechSpecAndManualBlock
        productTitle={activeChair.name}
        skuCode={`SIM-${simhasana.chairId.toUpperCase()}`}
        hsn="940130"
        priceExclGstInr={totalExclGst}
        specs={[
          { label: 'Spinal & Dorsal Structure', value: simhasana.chairId === 'meru' ? '8-Rib Meru-Danda Spring-Steel & CP Teak Exoskeleton' : `11-Ply Molded ${catalog.materials[simhasana.shellTimber]?.name}` },
          { label: 'Tilt & Lock Mechanism', value: simhasana.chairId === 'apex' ? 'Frog Synchronized Multi-Block (90°–155° Multi-Angle Lock)' : 'Synchronized Weight-Sensing Knee-Tilt' },
          { label: 'Seat-Pan Depth Travel', value: `+0 to +50 mm Sliding Depth (Set: +${simhasana.seatDepthMm} mm)` },
          { label: 'Pneumatic & Base Rating', value: '150 kg Class-4 Cylinder · Forged 5-Arm All-Metal Base' },
          { label: 'Floor Protection Casters', value: '60 mm MakhanGlide Marble-Safe Soft Polyurethane' },
          { label: 'HSN & B2B GST', value: 'HSN 940130 · 18% GST Input Tax Credit' },
        ]}
        assemblySteps={[
          'Press the five 60 mm MakhanGlide soft polyurethane caster stems firmly into the forged 5-arm metal base sockets and seat the Class-4 150 kg pneumatic cylinder.',
          'Lower the pre-assembled Frog Multi-Block / knee-tilt seat chassis onto the cylinder taper.',
          'Calibrate seat height, +0–50 mm seat-pan slide, and lumbar arch tension to match your stature fit.',
        ]}
      />
    </div>
  );
};
