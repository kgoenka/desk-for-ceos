import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Bookmark, Lightbulb, Plus } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore, type WingSpanCm } from '../store/useWorkspaceStore';
import { DESK_SURFACE_MATERIALS } from '../data/catalog';
import { formatInr } from '../config/brand';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { VistaraConfigurator } from '../three/configurators/VistaraConfigurator';
import { QuickDimensionPills } from '../components/QuickDimensionPills';
import { FinishCompareSlider } from '../components/FinishCompareSlider';
import { BatchStatusModal } from '../components/BatchStatusModal';
import { TechSpecAndManualBlock } from '../components/TechSpecAndManualBlock';
import { SeoHead } from '../components/SeoHead';

export const ProductVistara: React.FC = () => {
  const { catalog, user, signIn } = useSite();
  const { includeGst, vistara, updateVistara, addToCart } = useWorkspaceStore();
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
  const totalDepthCm = vistara.cornerReturn !== 'off' ? 155 : 75;
  const activeHeightCm =
    vistara.elevationMode === 'sit-stand' ? vistara.sitStandCm : vistara.pinHeightCm;
  const estWeightKg = Math.round(
    52 + (vistara.leftWingCm + vistara.rightWingCm) * 0.22 + (vistara.cornerReturn !== 'off' ? 15 : 0)
  );

  const quickPills = [
    {
      id: '120',
      label: '120 cm Core',
      active: totalSpanCm === 120 && vistara.cornerReturn === 'off',
      onClick: () => updateVistara({ leftWingCm: 0, rightWingCm: 0, cornerReturn: 'off' }),
    },
    {
      id: '150',
      label: '150 cm (+30 Wing)',
      active: totalSpanCm === 150,
      onClick: () => updateVistara({ leftWingCm: 0, rightWingCm: 30 }),
    },
    {
      id: '180',
      label: '180 cm (+30/+30)',
      active: totalSpanCm === 180,
      onClick: () => updateVistara({ leftWingCm: 30, rightWingCm: 30 }),
    },
    {
      id: '220',
      label: '220 cm (+50/+50)',
      active: totalSpanCm === 220,
      onClick: () => updateVistara({ leftWingCm: 50, rightWingCm: 50 }),
    },
    {
      id: 'corner-l',
      label: '+L-Corner Return',
      active: vistara.cornerReturn === 'left',
      onClick: () =>
        updateVistara({ cornerReturn: vistara.cornerReturn === 'left' ? 'off' : 'left' }),
    },
    {
      id: 'corner-r',
      label: '+R-Corner Return',
      active: vistara.cornerReturn === 'right',
      onClick: () =>
        updateVistara({ cornerReturn: vistara.cornerReturn === 'right' ? 'off' : 'right' }),
    },
  ];

  const handleAddCommission = () => {
    addToCart({
      pillar: 'vistara',
      skuCode: `VST-${totalSpanCm}X${totalDepthCm}`,
      name: `Vistara Telescopic Wing Desk (${totalSpanCm} × ${totalDepthCm} cm)`,
      subtitle: `${catalog.materials[vistara.surfaceMaterial]?.name} · L+${vistara.leftWingCm}cm / Core 120cm / R+${vistara.rightWingCm}cm`,
      dimensions: `${totalSpanCm} × ${totalDepthCm} × ${activeHeightCm} cm`,
      hsn: '940330',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: estWeightKg,
      specsSummary: [
        vistara.elevationMode === 'pin-lock'
          ? `5-Pin Brass Detent (${vistara.pinHeightCm} cm)`
          : '2×800N Brushless Sit-Stand (65–125 cm)',
        ...(vistara.cornerReturn !== 'off'
          ? [`Reversible ${vistara.cornerReturn.toUpperCase()} 80×50 cm Corner Return`]
          : []),
        ...(vistara.prabhaPosition !== 'detached'
          ? [`Prabha ${vistara.prabhaKelvin}K Tilting Quartz Halo Bar`]
          : []),
        'Chashak Brass/Cork Vessel Ring + 72 mm 16A Grommet',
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
          title: `Vistara ${totalSpanCm}×${totalDepthCm} cm (${catalog.materials[vistara.surfaceMaterial]?.name})`,
          pillar: 'vistara',
          summary: `L+${vistara.leftWingCm} / R+${vistara.rightWingCm} · Corner: ${vistara.cornerReturn}`,
          configJson: JSON.stringify(vistara),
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
        titleOverride="Vistara Telescopic Expandable Wing & Corner CEO Desk | Desk for CEOs"
        descriptionOverride="Configure Vistara 120–240 cm telescopic Tata steel & solid CP Teak executive desk with asymmetric 30–60 cm Jamnagar brass cam-coupled wings and Prabha quartz halo lighting."
      />

      {/* Hero + Batch Status Pill + Above-the-Fold Quick Dimension Pills */}
      <div className="space-y-5 border-b hairline-border pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            03 · VISTARA TELESCOPIC MODULAR SPAN · HSN 940330
          </div>
          <BatchStatusModal productName="Vistara Telescopic Wing Desk" />
        </div>
        <h1 className="font-display text-4xl sm:text-6xl">
          Vistara — One Telescopic Rack. Infinite Executive Span.
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-3xl leading-relaxed">
          {pillar?.summary}
        </p>

        <QuickDimensionPills
          label="INSTANT TELESCOPIC SPAN & CORNER PRESETS"
          pills={quickPills}
          livePriceInr={totalExclGst}
          includeGst={includeGst}
        />
      </div>

      {/* Real-Time 3D Stage + Kinematic Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-3">
          <ExecutiveStage
            stageScale={totalSpanCm >= 200 || vistara.cornerReturn !== 'off' ? 1.24 : 1.05}
            badgeLabel="VISTARA 3D TELESCOPIC RACK · ASYMMETRIC WINGS & PRABHA HALO"
          >
            <VistaraConfigurator />
          </ExecutiveStage>
          <div className="p-3 bg-[var(--bg-elevated)] border hairline-border text-xs font-mono-spec text-[var(--ink-secondary)]">
            Interactive Perimeter Hardware: Click the Chashak brass/cork vessel ring (right front)
            or Stambha brass headphone hook (left front) in 3D to pivot 180° under the slab.
          </div>
        </div>

        <div className="lg:col-span-5 p-6 bg-[var(--bg-elevated)] border hairline-border space-y-5">
          {/* 1. Asymmetric Left & Right Wing Selectors */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono-spec uppercase text-[#9E7B42] mb-1.5">
                01A · Left Wing Expansion
              </label>
              <div className="grid grid-cols-3 gap-1">
                {([0, 30, 40, 50, 60] as WingSpanCm[]).map((cm) => (
                  <button
                    key={cm}
                    type="button"
                    onClick={() => updateVistara({ leftWingCm: cm })}
                    className={`py-1.5 text-xs font-mono-spec border cursor-pointer ${
                      vistara.leftWingCm === cm
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border'
                    }`}
                  >
                    {cm === 0 ? 'None' : `+${cm}`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono-spec uppercase text-[#9E7B42] mb-1.5">
                01B · Right Wing Expansion
              </label>
              <div className="grid grid-cols-3 gap-1">
                {([0, 30, 40, 50, 60] as WingSpanCm[]).map((cm) => (
                  <button
                    key={cm}
                    type="button"
                    onClick={() => updateVistara({ rightWingCm: cm })}
                    className={`py-1.5 text-xs font-mono-spec border cursor-pointer ${
                      vistara.rightWingCm === cm
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border'
                    }`}
                  >
                    {cm === 0 ? 'None' : `+${cm}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Reversible 80x50 cm L-Corner Return */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-mono-spec uppercase text-[#9E7B42]">
              02 · Reversible 80 × 50 cm L-Corner Return (+5th Brass-Glide Column)
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs font-mono-spec">
              {(
                [
                  ['off', 'Straight Desk'],
                  ['left', 'Left Return'],
                  ['right', 'Right Return'],
                ] as const
              ).map(([cid, label]) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => updateVistara({ cornerReturn: cid })}
                  className={`py-2 px-2 border cursor-pointer ${
                    vistara.cornerReturn === cid
                      ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                      : 'bg-[var(--bg-canvas)] hairline-border'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. 32 mm Gurjan Core Crown Finish */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-mono-spec uppercase text-[#9E7B42]">
              03 · 32 mm IS:710 Gurjan Core Surface (Incl. Deccan Anthracite AFX)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DESK_SURFACE_MATERIALS.map((mid) => {
                const mat = catalog.materials[mid];
                return (
                  <button
                    key={mid}
                    type="button"
                    onClick={() => updateVistara({ surfaceMaterial: mid })}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border cursor-pointer ${
                      vistara.surfaceMaterial === mid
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

          {/* 4. Dual Elevation Mode: 5-Pin Brass Detent (70-90cm) vs Electric Sit-Stand (65-125cm) */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono-spec uppercase text-[#9E7B42]">
              04 · Elevation Architecture
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => updateVistara({ elevationMode: 'pin-lock' })}
                className={`p-2.5 text-left border cursor-pointer ${
                  vistara.elevationMode === 'pin-lock'
                    ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                    : 'bg-[var(--bg-canvas)] hairline-border'
                }`}
              >
                <div className="font-semibold">5-Pin Brass Detent</div>
                <div className="text-[10px] font-mono-spec text-[#C59B57]">70–90 cm · Included</div>
              </button>
              <button
                type="button"
                onClick={() => updateVistara({ elevationMode: 'sit-stand' })}
                className={`p-2.5 text-left border cursor-pointer ${
                  vistara.elevationMode === 'sit-stand'
                    ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                    : 'bg-[var(--bg-canvas)] hairline-border'
                }`}
              >
                <div className="font-semibold">2×800N Sit-Stand</div>
                <div className="text-[10px] font-mono-spec text-[#C59B57]">65–125 cm · +₹44,000</div>
              </button>
            </div>

            {vistara.elevationMode === 'pin-lock' ? (
              <div className="flex gap-1.5 pt-1">
                {([70, 75, 80, 85, 90] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => updateVistara({ pinHeightCm: h })}
                    className={`flex-1 py-1.5 text-xs font-mono-spec border cursor-pointer ${
                      vistara.pinHeightCm === h
                        ? 'border-[#9E7B42] bg-[#FAF8F3] font-bold'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    {h} cm
                  </button>
                ))}
              </div>
            ) : (
              <div className="pt-1">
                <div className="flex justify-between text-xs font-mono-spec">
                  <span>Motorized Sit-Stand Height</span>
                  <strong>{vistara.sitStandCm} cm</strong>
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

          {/* 5. Prabha Tilting CRI 97+ Halo Light Bar & Perimeter Instruments */}
          <div className="p-3.5 bg-[var(--bg-canvas)] border hairline-border space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-mono-spec text-[11px] text-[#9E7B42]">
              <span className="flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" /> 05 · PRABHA CRI 97+ QUARTZ HALO BAR
              </span>
              <select
                value={vistara.prabhaPosition}
                onChange={(e) =>
                  updateVistara({
                    prabhaPosition: e.target.value as typeof vistara.prabhaPosition,
                  })
                }
                className="px-2 py-0.5 bg-white border hairline-border text-[11px]"
              >
                <option value="rear-center">Rear Center</option>
                <option value="left-wing">Left Wing</option>
                <option value="right-wing">Right Wing</option>
                <option value="detached">Detached</option>
              </select>
            </div>

            {vistara.prabhaPosition !== 'detached' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="font-mono-spec text-[10px]">
                    Beam Tilt: {vistara.prabhaTiltDeg}°
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    value={vistara.prabhaTiltDeg}
                    onChange={(e) => updateVistara({ prabhaTiltDeg: Number(e.target.value) })}
                    className="w-full accent-[#9E7B42]"
                  />
                </div>
                <div className="flex gap-1 items-end">
                  {([2200, 3500, 5000] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => updateVistara({ prabhaKelvin: k })}
                      className={`flex-1 py-1 font-mono-spec text-[10px] border cursor-pointer ${
                        vistara.prabhaKelvin === k
                          ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                          : 'bg-white hairline-border'
                      }`}
                    >
                      {k}K
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5 pt-1 font-mono-spec text-[10px]">
              <button
                type="button"
                onClick={() => updateVistara({ chashakDeployed: !vistara.chashakDeployed })}
                className="p-1.5 border hairline-border bg-white cursor-pointer"
              >
                Chashak: {vistara.chashakDeployed ? 'OUT' : 'TUCKED'}
              </button>
              <button
                type="button"
                onClick={() => updateVistara({ stambhaHookDeployed: !vistara.stambhaHookDeployed })}
                className="p-1.5 border hairline-border bg-white cursor-pointer"
              >
                Hook: {vistara.stambhaHookDeployed ? 'OUT' : 'TUCKED'}
              </button>
              <button
                type="button"
                onClick={() => updateVistara({ hasVistarTray: !vistara.hasVistarTray })}
                className="p-1.5 border hairline-border bg-white cursor-pointer"
              >
                Tray: {vistara.hasVistarTray ? '50-95cm' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Pricing & CTA */}
          <div className="pt-4 border-t hairline-border space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[10px] font-mono-spec uppercase text-[var(--ink-tertiary)]">
                  Configured Vistara Span ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                </div>
                <div className="font-mono-spec text-3xl font-semibold">
                  {formatInr(totalExclGst, includeGst)}
                </div>
              </div>
              <span className="text-[11px] font-mono-spec text-[var(--ink-tertiary)]">
                HSN 940330 · ~{estWeightKg} kg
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

      <FinishCompareSlider defaultLeft="cp-teak" defaultRight="afx-anthracite" />

      <TechSpecAndManualBlock
        productTitle={`Vistara Telescopic Wing Desk (${totalSpanCm} × ${totalDepthCm} cm)`}
        skuCode={`VST-${totalSpanCm}X${totalDepthCm}`}
        hsn="940330"
        priceExclGstInr={totalExclGst}
        specs={[
          { label: 'Tabletop Core & Crown', value: `32 mm 21-Ply IS:710 Gurjan BWP · ${catalog.materials[vistara.surfaceMaterial]?.name}` },
          { label: 'Telescopic Frame Steel', value: 'Tata Structura IS:513 CRCA (50×30×2.5 mm / 44×24×3 mm)' },
          { label: 'Configured Width × Depth', value: `${totalSpanCm * 10} mm × ${totalDepthCm * 10} mm` },
          { label: 'Wing Cam-Couplers', value: 'Jamnagar CNC C36000 Brass (< 0.1 mm seam tolerance)' },
          { label: 'Elevation Range', value: vistara.elevationMode === 'sit-stand' ? '650–1250 mm Dual-Stage 2×800N' : `700–900 mm 5-Pin Brass Detent (Set: ${vistara.pinHeightCm * 10} mm)` },
          { label: 'Dynamic Load Rating', value: '140 kg Distributed Structural Payload' },
          { label: 'Halo Illumination', value: vistara.prabhaPosition !== 'detached' ? `Prabha CRI 97+ Frosted Quartz (${vistara.prabhaKelvin}K · ${vistara.prabhaTiltDeg}° Tilt)` : 'Not Equipped' },
          { label: 'Electrical & Cable Bay', value: '72 mm Brass 16A Plug Grommet + Vistar-Tray 50–95 cm Cradle' },
          { label: 'HSN & GST Classification', value: 'HSN 940330 · 18% B2B GST Input Tax Credit' },
          { label: 'Estimated Crate Mass', value: `${estWeightKg} kg` },
        ]}
        assemblySteps={[
          'Extend the laser-slotted Tata Structura telescopic crossbeams to match your selected core + wing span and finger-tighten the four CNC Moradabad brass thumb-bolts.',
          'Seat the 120 × 75 cm core Gurjan slab onto the frame elastomer isolators; slide any left/right Vistara-Paksha wing panels onto the Jindal SS316L shear dowels and quarter-turn the Jamnagar C36000 brass cam-couplers to pull joints flush (< 0.1 mm).',
          'Set all columns to your chosen brass detent pin height (70–90 cm) or connect the 2×800N brushless sit-stand harness into the Vistar-Tray 50–95 cm under-desk power cradle.',
          'Snap the magnetic Prabha frosted-quartz halo bar onto the rear spine and pair the wireless knurled brass rotary dimmer puck.',
        ]}
      />
    </div>
  );
};
