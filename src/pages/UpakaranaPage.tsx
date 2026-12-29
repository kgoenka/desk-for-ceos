import React, { useEffect } from 'react';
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

  // Default to the intuitive Desk Accessories preview first
  useEffect(() => {
    if (!upakarana.mode) {
      updateUpakarana({ mode: 'cockpit-builder' });
    }
  }, [upakarana.mode, updateUpakarana]);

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
      skuCode: `ACC-BUNDLE-${cockpitItems.length}`,
      name: `Custom Desk Accessories Bundle (${cockpitItems.length} Items)`,
      subtitle: cockpitItems
        .map((i) => `${i.qty > 1 ? `${i.qty}× ` : ''}${catalog.accessories[i.id]?.name}`)
        .join(', '),
      dimensions: 'Fits all Desk for CEOs desks',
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

  const allAccessories = Object.keys(catalog.accessories) as AccessoryId[];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      <SeoHead />

      {/* Clean Header + 2 Simple Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline-border pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-[#9E7B42]">Matching Add-Ons · Upakarana</div>
          <h1 className="font-display text-3xl sm:text-5xl">Desk Accessories &amp; Upgrades</h1>
          <p className="text-sm text-[var(--ink-secondary)] max-w-2xl">
            Add leather desk mats, desk lights, monitor stands, hidden drawers, or extra modular
            tiles — and preview them live in 3D.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BatchStatusModal productName="Desk Accessories" />
          <div className="inline-flex border hairline-border bg-[var(--bg-elevated)]">
            <button
              type="button"
              onClick={() => updateUpakarana({ mode: 'cockpit-builder' })}
              className={`px-3.5 py-2 text-xs font-medium cursor-pointer ${
                upakarana.mode === 'cockpit-builder'
                  ? 'bg-[#181614] text-[#FAF8F3]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Desk Accessories
            </button>
            <button
              type="button"
              onClick={() => updateUpakarana({ mode: 'macro-module' })}
              className={`px-3.5 py-2 text-xs font-medium cursor-pointer ${
                upakarana.mode === 'macro-module'
                  ? 'bg-[#181614] text-[#FAF8F3]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Extra Modular Tiles
            </button>
          </div>
        </div>
      </div>

      {/* Live 3D Preview + Simple Picker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-20">
          <ExecutiveStage
            badgeLabel={
              upakarana.mode === 'cockpit-builder'
                ? 'Live 3D Preview · Turn Accessories On or Off'
                : `Live 3D Tile Preview · ${activeModule.name}`
            }
          >
            <UpakaranaScene />
          </ExecutiveStage>
        </div>

        <div className="lg:col-span-5 p-6 bg-[var(--bg-elevated)] border hairline-border space-y-5">
          {upakarana.mode === 'cockpit-builder' ? (
            <>
              <div>
                <h2 className="font-display text-2xl">Build Your Accessory Kit</h2>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  Tap any item below to see it on the 3D desk and add it to your bundle.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 max-h-[360px] overflow-y-auto pr-1">
                {(
                  [
                    ['aasana', c.aasana, () => updateUpakaranaCockpit({ aasana: !c.aasana })],
                    ['setu', c.setu, () => updateUpakaranaCockpit({ setu: !c.setu })],
                    ['prabha', c.prabha, () => updateUpakaranaCockpit({ prabha: !c.prabha })],
                    ['chashak', c.chashak, () => updateUpakaranaCockpit({ chashak: !c.chashak })],
                    ['gupti', c.gupti, () => updateUpakaranaCockpit({ gupti: !c.gupti })],
                    ['jhula', c.jhula, () => updateUpakaranaCockpit({ jhula: !c.jhula })],
                    ['vistar-tray', c.vistarTray, () => updateUpakaranaCockpit({ vistarTray: !c.vistarTray })],
                    ['bhadohi-mat', c.bhadohiMat, () => updateUpakaranaCockpit({ bhadohiMat: !c.bhadohiMat })],
                    ['kosh', c.kosh, () => updateUpakaranaCockpit({ kosh: !c.kosh })],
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
                          : 'hairline-border bg-[var(--bg-canvas)] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold">
                          {acc.name} {enabled ? '✓' : ''}
                        </div>
                        <div className="text-[11px] text-[var(--ink-secondary)]">
                          {acc.subtitle}
                        </div>
                      </div>
                      <div className="text-xs font-semibold shrink-0">
                        {formatInr(acc.priceInr, includeGst)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <div className="text-xs text-[var(--ink-secondary)] mb-1">Monitor Arm</div>
                  <select
                    value={c.bahu}
                    onChange={(e) =>
                      updateUpakaranaCockpit({ bahu: e.target.value as 'none' | 'single' | 'dual' })
                    }
                    className="w-full px-2.5 py-2 text-xs bg-[var(--bg-canvas)] border hairline-border"
                  >
                    <option value="none">No Monitor Arm</option>
                    <option value="single">1 Monitor Arm</option>
                    <option value="dual">2 Monitor Arms</option>
                  </select>
                </div>
                {c.setu && (
                  <div>
                    <div className="text-xs text-[var(--ink-secondary)] mb-1">Stand Light Tone</div>
                    <button
                      type="button"
                      onClick={() =>
                        updateUpakaranaCockpit({
                          setuKelvin: c.setuKelvin === 2700 ? 4500 : 2700,
                        })
                      }
                      className="w-full px-2.5 py-2 text-xs border border-[#9E7B42] bg-[var(--bg-canvas)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-[#9E7B42]" />
                      {c.setuKelvin === 2700 ? 'Warm Light' : 'Daylight'}
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t hairline-border space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-[var(--ink-secondary)]">
                    Selected Kit ({cockpitItems.length} items)
                  </span>
                  <span className="text-2xl font-semibold">
                    {formatInr(cockpitTotalInr, includeGst)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddCockpitBundle}
                  disabled={cockpitItems.length === 0}
                  className="w-full py-3 bg-[#181614] text-[#FAF8F3] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4 text-[#C59B57]" />
                  Add Selected Kit to Cart
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <h2 className="font-display text-2xl">Extra Modular Desk Tiles</h2>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  Already own a Chatush desk? Order individual replacement or upgrade tiles anytime.
                </p>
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
                      <div className="text-[11px] text-[#C59B57] mt-0.5">
                        {formatInr(mod.standalonePriceInr, includeGst)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-[var(--ink-secondary)]">Tile Finish</div>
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
                        <span>{mat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {upakarana.inspectedModule === 'vidyut' && (
                  <button
                    type="button"
                    onClick={() => updateUpakarana({ vidyutOpen: !upakarana.vidyutOpen })}
                    className="px-3 py-1.5 text-xs border border-[#9E7B42] bg-[var(--bg-canvas)] cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5 inline mr-1.5 text-[#9E7B42]" />
                    {upakarana.vidyutOpen ? 'Close Brass Cover' : 'Open Brass Cover'}
                  </button>
                )}
                {upakarana.inspectedModule === 'chakra' && (
                  <div className="w-full">
                    <div className="text-xs mb-1">Test Swivel Angle: {upakarana.chakraAngleDeg}°</div>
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
              </div>

              <div className="p-3.5 bg-[var(--bg-canvas)] border hairline-border space-y-1">
                <div className="font-semibold text-sm">{activeModule.name}</div>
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
                className="w-full py-3 bg-[#181614] text-[#FAF8F3] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C59B57]" />
                Add Single Tile ({formatInr(activeModule.standalonePriceInr, includeGst)})
              </button>
            </>
          )}
        </div>
      </div>

      {/* Simple Individual Accessories Grid */}
      <section className="space-y-6 pt-6 border-t hairline-border">
        <div>
          <h2 className="font-display text-3xl">Shop Individual Accessories</h2>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            Order any item individually — shipped ready to place or attach to your desk.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {allAccessories.map((aid) => {
            const acc = catalog.accessories[aid];
            return (
              <div
                key={aid}
                className="p-5 bg-[var(--bg-elevated)] border hairline-border flex flex-col justify-between space-y-4"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-[#9E7B42]">{acc.dimensions}</div>
                  <h3 className="font-display text-2xl">{acc.name}</h3>
                  <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                    {acc.description}
                  </p>
                </div>
                <div className="pt-3 border-t hairline-border flex items-center justify-between">
                  <span className="text-sm font-semibold">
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
                    className="px-3.5 py-1.5 bg-[#181614] text-[#FAF8F3] text-xs font-medium cursor-pointer"
                  >
                    + Add to Cart
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <TechSpecAndManualBlock
        productTitle="Desk Accessories & Expansion Kits"
        skuCode="UPK-ACCESSORIES"
        hsn="940330"
        priceExclGstInr={cockpitTotalInr || activeModule.standalonePriceInr}
        specs={[
          { label: 'Built-In Power Hub', value: 'Certified Indian 3-pin socket + dual 100W fast USB-C ports' },
          { label: 'Wireless Charger', value: 'Hidden 15W magnetic phone charger in honed marble or teak' },
          { label: 'Desk Lighting', value: 'Adjustable warm-to-daylight glare-free LED bar' },
          { label: 'Materials', value: 'Full-grain Kanpur leather, solid brass, Indian teak & Bhadohi wool' },
          { label: 'GST & HSN Code', value: 'HSN 940330 · 18% GST Invoice Included' },
        ]}
        assemblySteps={[
          'Place leather mats, monitor stands, and brass organizers directly onto your desk.',
          'Under-desk drawers, cable trays, and swivel cup holders attach cleanly using the pre-fitted inserts.',
        ]}
      />
    </div>
  );
};
