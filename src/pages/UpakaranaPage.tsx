import React from 'react';
import { Lightbulb, Plus, RotateCw } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import {
  TILE_MATERIALS,
  type AccessoryId,
  type ModuleId,
} from '../data/catalog';
import { formatInr } from '../config/brand';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { UpakaranaScene } from '../three/configurators/UpakaranaScene';
import { BatchStatusModal } from '../components/BatchStatusModal';
import { TechSpecAndManualBlock } from '../components/TechSpecAndManualBlock';
import { SeoHead } from '../components/SeoHead';

export const UpakaranaPage: React.FC = () => {
  const { catalog } = useSite();
  const {
    includeGst,
    upakarana,
    updateUpakarana,
    updateUpakaranaCockpit,
    addToCart,
  } = useWorkspaceStore();

  const activeModule = catalog.modules[upakarana.inspectedModule];

  const c = upakarana.cockpit;
  const cockpitItems: Array<{ id: AccessoryId; qty: number }> = [];
  if (c.aasana) cockpitItems.push({ id: 'aasana', qty: 1 });
  if (c.setu) cockpitItems.push({ id: 'setu', qty: 1 });
  if (c.bahu === 'single') cockpitItems.push({ id: 'bahu', qty: 1 });
  if (c.bahu === 'dual') cockpitItems.push({ id: 'bahu', qty: 2 });
  if (c.kosh) cockpitItems.push({ id: 'kosh', qty: 1 });
  if (c.gupti) cockpitItems.push({ id: 'gupti', qty: 1 });
  if (c.jhula) cockpitItems.push({ id: 'jhula', qty: 1 });
  if (c.stambha) cockpitItems.push({ id: 'stambha', qty: 1 });
  if (c.koshaCpu) cockpitItems.push({ id: 'kosha-cpu', qty: 1 });
  if (c.prabha) cockpitItems.push({ id: 'prabha', qty: 1 });
  if (c.chashak) cockpitItems.push({ id: 'chashak', qty: 1 });
  if (c.vistarTray) cockpitItems.push({ id: 'vistar-tray', qty: 1 });
  if (c.bhadohiMat) cockpitItems.push({ id: 'bhadohi-mat', qty: 1 });

  const cockpitTotalInr = cockpitItems.reduce(
    (sum, item) => sum + (catalog.accessories[item.id]?.priceInr || 0) * item.qty,
    0
  );

  const handleAddCockpitBundle = () => {
    if (cockpitItems.length === 0) return;
    addToCart({
      pillar: 'upakarana',
      skuCode: `UPK-BUNDLE-${cockpitItems.length}`,
      name: `Upakarana Executive Cockpit Loadout (${cockpitItems.length} Instruments)`,
      subtitle: cockpitItems
        .map((i) => `${i.qty > 1 ? `${i.qty}× ` : ''}${catalog.accessories[i.id]?.shortName}`)
        .join(' · '),
      dimensions: 'Compatible with Chatush, Vistara, Vyuh, Sthapatya & Executive Desks',
      hsn: '940330',
      unitPriceInr: cockpitTotalInr,
      quantity: 1,
      crateWeightKg: Number(
        cockpitItems
          .reduce((w, i) => w + (catalog.accessories[i.id]?.crateWeightKg || 2) * i.qty, 0)
          .toFixed(1)
      ),
      specsSummary: cockpitItems.map((i) => catalog.accessories[i.id]?.name || i.id),
      configPayload: { ...upakarana.cockpit },
    });
  };

  const coreAccessories = (Object.keys(catalog.accessories) as AccessoryId[]).filter(
    (id) => !catalog.accessories[id].isExpansionOrPerimeter
  );
  const expansionAccessories = (Object.keys(catalog.accessories) as AccessoryId[]).filter(
    (id) => catalog.accessories[id].isExpansionOrPerimeter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <SeoHead />

      {/* Header + Mode Switcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end border-b hairline-border pb-8">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
              05 · DESKTOP INSTRUMENTS, EXPANSION WINGS &amp; INLAYS · HSN 940330
            </span>
            <BatchStatusModal productName="Upakarana Desktop Instruments" />
          </div>
          <h1 className="font-display text-4xl sm:text-6xl">
            Upakarana — Every Instrument Flush With the Timber
          </h1>
          <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-2xl">
            Inspect all eight 350 × 350 × 42 mm Chatush functional modules at macro CAD scale, or
            switch to the Full Desktop Cockpit Builder to compose blotters, Prabha quartz lighting,
            risers, Chashak vessel rings, and Bhadohi wool floor mats.
          </p>
        </div>

        <div className="lg:col-span-4 flex gap-2 lg:justify-end">
          <button
            type="button"
            onClick={() => updateUpakarana({ mode: 'macro-module' })}
            className={`px-3.5 py-2.5 text-xs font-mono-spec uppercase border cursor-pointer ${
              upakarana.mode === 'macro-module'
                ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                : 'bg-[var(--bg-elevated)] hairline-border'
            }`}
          >
            Mode A · Macro Tile CAD
          </button>
          <button
            type="button"
            onClick={() => updateUpakarana({ mode: 'cockpit-builder' })}
            className={`px-3.5 py-2.5 text-xs font-mono-spec uppercase border cursor-pointer ${
              upakarana.mode === 'cockpit-builder'
                ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                : 'bg-[var(--bg-elevated)] hairline-border'
            }`}
          >
            Mode B · Cockpit Builder
          </button>
        </div>
      </div>

      {/* Interactive 3D Stage + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <ExecutiveStage
            badgeLabel={
              upakarana.mode === 'macro-module'
                ? `MACRO CAD TURNTABLE · ${activeModule.shortName.toUpperCase()}`
                : 'UPAKARANA FULL DESKTOP COCKPIT & PERIMETER BUILDER'
            }
          >
            <UpakaranaScene />
          </ExecutiveStage>
        </div>

        <div className="lg:col-span-5 p-6 bg-[var(--bg-elevated)] border hairline-border space-y-5">
          {upakarana.mode === 'macro-module' ? (
            <>
              <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
                Inspect 8 Swappable 350 × 350 × 42 mm Modules
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(catalog.modules) as ModuleId[]).map((mid) => {
                  const mod = catalog.modules[mid];
                  const active = upakarana.inspectedModule === mid;
                  return (
                    <button
                      key={mid}
                      type="button"
                      onClick={() =>
                        updateUpakarana({
                          inspectedModule: mid,
                          inspectedMaterial:
                            mid === 'urja' ? 'makrana-marble' : upakarana.inspectedMaterial,
                        })
                      }
                      className={`p-2.5 text-left border text-xs cursor-pointer ${
                        active
                          ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                          : 'bg-[var(--bg-canvas)] hairline-border'
                      }`}
                    >
                      <div className="font-medium">{mod.shortName}</div>
                      <div className="text-[10px] font-mono-spec text-[#C59B57]">
                        {formatInr(mod.standalonePriceInr, includeGst)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono-spec uppercase text-[var(--ink-tertiary)]">
                  Module Material Swatch
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {TILE_MATERIALS.map((matId) => {
                    const mat = catalog.materials[matId];
                    return (
                      <button
                        key={matId}
                        type="button"
                        onClick={() => updateUpakarana({ inspectedMaterial: matId })}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border cursor-pointer ${
                          upakarana.inspectedMaterial === matId
                            ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                            : 'hairline-border bg-[var(--bg-canvas)]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/20"
                          style={{ backgroundColor: mat.swatchHex }}
                        />
                        <span>{mat.name.split('—')[0].trim()}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {upakarana.inspectedModule === 'vidyut' && (
                  <button
                    type="button"
                    onClick={() => updateUpakarana({ vidyutOpen: !upakarana.vidyutOpen })}
                    className="px-3 py-1.5 text-xs font-mono-spec border border-[#9E7B42] bg-[var(--bg-canvas)] cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5 inline mr-1.5 text-[#9E7B42]" />
                    Rotary Brass Lid: {upakarana.vidyutOpen ? 'OPEN (230V + 100W GaN)' : 'CLOSED'}
                  </button>
                )}
                {upakarana.inspectedModule === 'chakra' && (
                  <div className="w-full">
                    <div className="text-xs font-mono-spec mb-1">
                      Chakra 360° Turret Angle: {upakarana.chakraAngleDeg}°
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      value={upakarana.chakraAngleDeg}
                      onChange={(e) => updateUpakarana({ chakraAngleDeg: Number(e.target.value) })}
                      className="w-full accent-[#9E7B42]"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => updateUpakarana({ undersideCutaway: !upakarana.undersideCutaway })}
                  className="px-3 py-1.5 text-xs font-mono-spec border hairline-border bg-[var(--bg-canvas)] cursor-pointer"
                >
                  {upakarana.undersideCutaway
                    ? 'Return to Top Surface View'
                    : 'Flip 180° Underside Milled Pocket'}
                </button>
              </div>

              <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-1.5">
                <div className="font-display text-2xl">{activeModule.name}</div>
                <div className="text-xs font-mono-spec text-[#9E7B42]">
                  {activeModule.materialNote}
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {activeModule.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  addToCart({
                    pillar: 'upakarana',
                    skuCode: `MOD-${activeModule.id.toUpperCase()}`,
                    name: `${activeModule.name} (${catalog.materials[upakarana.inspectedMaterial]?.name})`,
                    subtitle: activeModule.subtitle,
                    dimensions: activeModule.dimensions,
                    hsn: '940330',
                    unitPriceInr: activeModule.standalonePriceInr,
                    quantity: 1,
                    crateWeightKg: 2.8,
                    specsSummary: [activeModule.materialNote],
                    configPayload: {
                      moduleId: activeModule.id,
                      materialId: upakarana.inspectedMaterial,
                    },
                  })
                }
                className="w-full py-3 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C59B57]" />
                Add Spare Chatush Tile ({formatInr(activeModule.standalonePriceInr, includeGst)})
              </button>
            </>
          ) : (
            <>
              <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
                Toggle Desktop, Perimeter &amp; Floor Instruments in 3D
              </div>
              <div className="grid grid-cols-1 gap-2 max-h-[340px] overflow-y-auto pr-1">
                {(
                  [
                    ['aasana', c.aasana, () => updateUpakaranaCockpit({ aasana: !c.aasana })],
                    ['setu', c.setu, () => updateUpakaranaCockpit({ setu: !c.setu })],
                    ['prabha', c.prabha, () => updateUpakaranaCockpit({ prabha: !c.prabha })],
                    ['chashak', c.chashak, () => updateUpakaranaCockpit({ chashak: !c.chashak })],
                    ['vistar-tray', c.vistarTray, () => updateUpakaranaCockpit({ vistarTray: !c.vistarTray })],
                    ['bhadohi-mat', c.bhadohiMat, () => updateUpakaranaCockpit({ bhadohiMat: !c.bhadohiMat })],
                    ['kosh', c.kosh, () => updateUpakaranaCockpit({ kosh: !c.kosh })],
                    ['gupti', c.gupti, () => updateUpakaranaCockpit({ gupti: !c.gupti })],
                    ['jhula', c.jhula, () => updateUpakaranaCockpit({ jhula: !c.jhula })],
                    ['stambha', c.stambha, () => updateUpakaranaCockpit({ stambha: !c.stambha })],
                    ['kosha-cpu', c.koshaCpu, () => updateUpakaranaCockpit({ koshaCpu: !c.koshaCpu })],
                  ] as Array<[AccessoryId, boolean, () => void]>
                ).map(([aid, enabled, toggle]) => {
                  const acc = catalog.accessories[aid];
                  return (
                    <button
                      key={aid}
                      type="button"
                      onClick={toggle}
                      className={`p-3 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                        enabled
                          ? 'border-[#9E7B42] bg-[#FAF8F3]'
                          : 'hairline-border bg-[var(--bg-canvas)] opacity-75'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold">{acc.name}</div>
                        <div className="text-[11px] text-[var(--ink-secondary)]">{acc.subtitle}</div>
                      </div>
                      <div className="text-xs font-mono-spec shrink-0">
                        {formatInr(acc.priceInr, includeGst)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <div className="text-[10px] font-mono-spec uppercase mb-1">Bahu Monitor Arm</div>
                  <select
                    value={c.bahu}
                    onChange={(e) =>
                      updateUpakaranaCockpit({ bahu: e.target.value as 'none' | 'single' | 'dual' })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-canvas)] border hairline-border"
                  >
                    <option value="none">None</option>
                    <option value="single">Single VESA Arm</option>
                    <option value="dual">Dual VESA Arms</option>
                  </select>
                </div>
                {c.setu && (
                  <div>
                    <div className="text-[10px] font-mono-spec uppercase mb-1">Setu CRI 97+ LED</div>
                    <button
                      type="button"
                      onClick={() =>
                        updateUpakaranaCockpit({
                          setuKelvin: c.setuKelvin === 2700 ? 4500 : 2700,
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono-spec border border-[#9E7B42] bg-[var(--bg-canvas)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-[#9E7B42]" />
                      {c.setuKelvin}K {c.setuKelvin === 2700 ? 'Warm' : 'Daylight'}
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t hairline-border space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-mono-spec text-[var(--ink-secondary)]">
                    Bundled Cockpit Kit ({cockpitItems.length} items)
                  </span>
                  <span className="font-mono-spec text-2xl font-semibold">
                    {formatInr(cockpitTotalInr, includeGst)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddCockpitBundle}
                  disabled={cockpitItems.length === 0}
                  className="w-full py-3 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4 text-[#C59B57]" />
                  Add Cockpit Loadout to Commission
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* NEW SECTION: Modular Wing Expansions & Perimeter Instruments */}
      <section className="space-y-6 pt-8 border-t hairline-border">
        <div>
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            Telescopic Expansions, Quartz Illumination &amp; Floor Architecture
          </div>
          <h2 className="font-display text-3xl sm:text-4xl">
            Modular Wing Expansions &amp; Perimeter Instruments
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {expansionAccessories.map((aid) => {
            const acc = catalog.accessories[aid];
            return (
              <div
                key={aid}
                className="p-6 bg-[var(--bg-elevated)] border hairline-border flex flex-col justify-between space-y-4"
              >
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono-spec text-[#9E7B42]">
                    HSN 940330 · {acc.dimensions}
                  </div>
                  <h3 className="font-display text-2xl">{acc.name}</h3>
                  <div className="text-xs font-medium text-[var(--ink-primary)]">{acc.subtitle}</div>
                  <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                    {acc.description}
                  </p>
                </div>
                <div className="pt-3 border-t hairline-border flex items-center justify-between">
                  <span className="font-mono-spec text-sm font-semibold">
                    {formatInr(acc.priceInr, includeGst)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      addToCart({
                        pillar: 'upakarana',
                        skuCode: `ACC-${acc.id.toUpperCase()}`,
                        name: acc.name,
                        subtitle: acc.subtitle,
                        dimensions: acc.dimensions,
                        hsn: '940330',
                        unitPriceInr: acc.priceInr,
                        quantity: 1,
                        crateWeightKg: acc.crateWeightKg,
                        specsSummary: [acc.dimensions],
                        configPayload: { accessoryId: acc.id },
                      })
                    }
                    className="px-3 py-1.5 bg-[#181614] text-[#FAF8F3] text-[11px] font-mono-spec uppercase cursor-pointer"
                  >
                    + Add to BOM
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Standalone & Under-Chassis Instruments */}
      <section className="space-y-6 pt-8 border-t hairline-border">
        <div>
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            Desktop Saddlery, Display Ergonomics &amp; Under-Chassis Fitment
          </div>
          <h2 className="font-display text-3xl sm:text-4xl">
            8 Core Standalone &amp; Under-Chassis Instruments
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {coreAccessories.map((aid) => {
            const acc = catalog.accessories[aid];
            return (
              <div
                key={aid}
                className="p-5 bg-[var(--bg-elevated)] border hairline-border flex flex-col justify-between space-y-4"
              >
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono-spec text-[#9E7B42]">
                    HSN 940330 · {acc.dimensions}
                  </div>
                  <h3 className="font-display text-2xl">{acc.name}</h3>
                  <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                    {acc.description}
                  </p>
                </div>
                <div className="pt-3 border-t hairline-border flex items-center justify-between">
                  <span className="font-mono-spec text-sm font-semibold">
                    {formatInr(acc.priceInr, includeGst)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      addToCart({
                        pillar: 'upakarana',
                        skuCode: `ACC-${acc.id.toUpperCase()}`,
                        name: acc.name,
                        subtitle: acc.subtitle,
                        dimensions: acc.dimensions,
                        hsn: '940330',
                        unitPriceInr: acc.priceInr,
                        quantity: 1,
                        crateWeightKg: acc.crateWeightKg,
                        specsSummary: [acc.dimensions],
                        configPayload: { accessoryId: acc.id },
                      })
                    }
                    className="px-3 py-1.5 bg-[#181614] text-[#FAF8F3] text-[11px] font-mono-spec uppercase cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <TechSpecAndManualBlock
        productTitle="Upakarana Desktop Instruments & Modular Expansion Ecosystem"
        skuCode="UPK-ECOSYSTEM"
        hsn="940330"
        priceExclGstInr={cockpitTotalInr || activeModule.standalonePriceInr}
        specs={[
          { label: 'Bharat Rotary Power Spec', value: 'BIS IS:1293 230V/50Hz 6A/16A + Dual 100W GaN USB-C PD 3.1' },
          { label: 'Sub-Surface Stone Qi2', value: '3.0 mm Under-Milled Makrana/Udaipur Marble · 15W Magnetic Qi2' },
          { label: 'Halo & Riser Illumination', value: 'CRI 97+ Frosted Quartz (2200K–5000K Prabha / 2700K–4500K Setu)' },
          { label: 'Saddlery & Floor Textiles', value: '3.5 mm Kanpur Full-Grain Leather + Bhadohi Wool & Kerala Rubber' },
          { label: 'Wing Cam-Coupler Tolerance', value: '< 0.1 mm Zero-Seam Jamnagar C36000 Solid Brass' },
          { label: 'HSN & GST Classification', value: 'HSN 940330 · 18% GST Input Tax Credit' },
        ]}
        assemblySteps={[
          'Position magnetic Kanpur leather blotters and Kosh valet blocks directly on deck; micro-suede undersides protect beeswax timber finishes.',
          'Mount Gupti slim drawers, Vistar-Tray 50–95 cm surge cradles, and Chashak swivel brass/cork rings into the pre-threaded M6 brass inserts underneath your desk chassis.',
          'Unroll the Bhadohi 120 × 150 cm worsted wool & Kerala natural rubber mat flat beneath your executive chair zone.',
        ]}
      />
    </div>
  );
};
