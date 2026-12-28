import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Bookmark, Layers, Plus, Sparkles } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import {
  DESK_SURFACE_MATERIALS,
  TILE_MATERIALS,
  type ChatushSetId,
  type MaterialId,
  type ModuleId,
} from '../data/catalog';
import { formatInr } from '../config/brand';
import { ExecutiveStage } from '../three/stage/ExecutiveStage';
import { ChatushScene } from '../three/configurators/ChatushScene';
import { QuickDimensionPills } from '../components/QuickDimensionPills';
import { FinishCompareSlider } from '../components/FinishCompareSlider';
import { BatchStatusModal } from '../components/BatchStatusModal';
import { TechSpecAndManualBlock } from '../components/TechSpecAndManualBlock';
import { SeoHead } from '../components/SeoHead';

export const ChatushPage: React.FC = () => {
  const { catalog, user, signIn } = useSite();
  const {
    includeGst,
    chatush,
    setChatushSet,
    setChatushBaseMaterial,
    setChatushLegSystem,
    setChatushExploded,
    selectChatushTile,
    updateChatushTile,
    addToCart,
  } = useWorkspaceStore();

  const [savingBuild, setSavingBuild] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeSet = catalog.chatushSets[chatush.setId];
  const selectedTile = chatush.tiles[chatush.selectedTileIndex] || chatush.tiles[0];

  const tilesDeltaInr = chatush.tiles.reduce((acc, t) => {
    const modDelta = catalog.modules[t.moduleId]?.priceDeltaInr || 0;
    const matDelta =
      t.materialId === chatush.baseMaterial
        ? 0
        : Math.round((catalog.materials[t.materialId]?.priceDeltaInr || 0) * 0.35);
    return acc + modDelta + matDelta;
  }, 0);

  const baseMatDelta = catalog.materials[chatush.baseMaterial]?.priceDeltaInr || 0;
  const legDelta =
    chatush.legSystem === 'sit-stand-l'
      ? 42000
      : chatush.legSystem === 'deccan-steel'
        ? 6000
        : 0;
  const totalExclGst = activeSet.priceInr + baseMatDelta + tilesDeltaInr + legDelta;

  const functionalSummary = chatush.tiles
    .filter((t) => t.moduleId !== 'sama')
    .map((t) => `#${t.index + 1} ${catalog.modules[t.moduleId]?.shortName}`)
    .slice(0, 5);

  const handleAddCommission = () => {
    addToCart({
      pillar: 'chatush',
      skuCode: `CHT-${chatush.setId.toUpperCase()}-${chatush.tiles.length}T`,
      name: `Chatush ${activeSet.name}`,
      subtitle: `${catalog.materials[chatush.baseMaterial]?.name} · ${
        chatush.legSystem === 'teak-tapered'
          ? 'Tapered Nagpur CP Teak Legs'
          : chatush.legSystem === 'deccan-steel'
            ? 'Deccan Charcoal Tata Steel Frame'
            : 'Motorized Sit-Stand L-Wing Columns'
      }`,
      dimensions: activeSet.dimensions,
      hsn: '940330',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: activeSet.crateWeightKg + (chatush.legSystem === 'sit-stand-l' ? 18 : 0),
      specsSummary: [
        `${chatush.tiles.length} Interlocking 350×350 mm Modules`,
        ...functionalSummary,
      ],
      configPayload: { ...chatush },
    });
  };

  const handleSaveBuildToAccount = async () => {
    setSavingBuild(true);
    setSavedNotice(null);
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
          title: `Chatush ${activeSet.name} (${catalog.materials[chatush.baseMaterial]?.name})`,
          pillar: 'chatush',
          summary: `${activeSet.dimensions} · ${functionalSummary.join(', ') || 'All Sama surface'}`,
          configJson: JSON.stringify(chatush),
          subtotalInr: totalExclGst,
          totalInclGstInr: Math.round(totalExclGst * 1.18),
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'workspace_builds');
      }
      setSavedNotice('Saved to your profile builds (/orders).');
    } catch {
      // Handled via auth prompt or structured FirestoreErrorInfo
    } finally {
      setSavingBuild(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <SeoHead />

      {/* Header */}
      <div className="space-y-5 border-b hairline-border pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-8 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
                01 · MODULAR EXECUTIVE DESK SYSTEM · HSN 940330
              </span>
              <BatchStatusModal productName={`Chatush ${activeSet.name}`} />
            </div>
            <h1 className="font-display text-4xl sm:text-6xl">
              Chatush — Interlocking 350 mm Command Grid
            </h1>
            <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-2xl">
              Click any individual 350 × 350 × 42 mm tile directly on the 3D surface to swap its
              function and material — or activate Exploded X-Ray Joinery to inspect the concealed
              Jamnagar C36000 solid brass M6 couplers.
            </p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <button
              type="button"
              onClick={() => setChatushExploded(!chatush.explodedXray)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-mono-spec uppercase tracking-wider border transition cursor-pointer ${
                chatush.explodedXray
                  ? 'bg-[#9E7B42] text-white border-[#9E7B42]'
                  : 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] hairline-border hover:border-[#9E7B42]'
              }`}
            >
              <Layers className="w-4 h-4" />
              {chatush.explodedXray ? 'Collapse X-Ray Joinery' : 'Exploded X-Ray Joinery (65 mm)'}
            </button>
          </div>
        </div>

        <QuickDimensionPills
          label="QUICK 4-WAY GRID FOOTPRINTS"
          pills={(['solo', 'ceo', 'counsel', 'l-command'] as ChatushSetId[]).map((sid) => ({
            id: sid,
            label: `${catalog.chatushSets[sid].name.split('(')[0].trim()} (${catalog.chatushSets[sid].dimensions.replace(' × 75 cm', '')})`,
            active: chatush.setId === sid,
            onClick: () => setChatushSet(sid),
          }))}
          livePriceInr={totalExclGst}
          includeGst={includeGst}
        />
      </div>

      {/* Main 3D Composer + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <ExecutiveStage
            stageScale={chatush.setId === 'counsel' || chatush.setId === 'l-command' ? 1.22 : 1.0}
            badgeLabel="CHATUSH 3D COMPOSER · CLICK ANY TILE TO CUSTOMIZE"
          >
            <ChatushScene />
          </ExecutiveStage>

          {/* Tile Grid Mini-Selector Map */}
          <div className="p-4 bg-[var(--bg-elevated)] border hairline-border">
            <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[var(--ink-tertiary)] mb-2.5">
              Direct Tile Matrix Selector ({chatush.tiles.length} Modules · Click tile in 3D or below)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {chatush.tiles.map((tile) => (
                <button
                  key={tile.index}
                  type="button"
                  onClick={() => selectChatushTile(tile.index)}
                  className={`px-2.5 py-1.5 text-[11px] font-mono-spec border transition cursor-pointer ${
                    selectedTile.index === tile.index
                      ? 'bg-[#181614] text-[#FAF8F3] border-[#9E7B42]'
                      : 'bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hairline-border hover:border-[#9E7B42]'
                  }`}
                >
                  #{tile.index + 1} · {catalog.modules[tile.moduleId]?.shortName}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Configuration Inspector Column */}
        <div className="lg:col-span-5 p-6 bg-[var(--bg-elevated)] border hairline-border space-y-6">
          {/* 1. Footprint Scale */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              01 · Footprint Evolution (6 → 12 Tiles)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['solo', 'ceo', 'counsel', 'l-command'] as ChatushSetId[]).map((sid) => {
                const s = catalog.chatushSets[sid];
                const active = chatush.setId === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setChatushSet(sid)}
                    className={`p-3 text-left border transition cursor-pointer ${
                      active
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{s.name}</div>
                    <div
                      className={`text-[10px] font-mono-spec mt-0.5 ${
                        active ? 'text-[#C59B57]' : 'text-[var(--ink-tertiary)]'
                      }`}
                    >
                      {s.dimensions}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Primary Field Material */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              02 · Primary Surface Timber / AFX Nano-Matte
            </label>
            <div className="flex flex-wrap gap-2">
              {DESK_SURFACE_MATERIALS.map((mid) => {
                const mat = catalog.materials[mid];
                const active = chatush.baseMaterial === mid;
                return (
                  <button
                    key={mid}
                    type="button"
                    onClick={() => setChatushBaseMaterial(mid)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs border cursor-pointer ${
                      active
                        ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: mat.swatchHex }}
                    />
                    <span>{mat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Selected Individual Tile Customizer */}
          <div className="p-4 bg-[var(--bg-canvas)] border border-[#9E7B42]/45 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
                03 · Selected Module #{selectedTile.index + 1} (350 × 350 mm)
              </span>
              <Sparkles className="w-3.5 h-3.5 text-[#9E7B42]" />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(catalog.modules) as ModuleId[]).map((modId) => {
                const mod = catalog.modules[modId];
                const active = selectedTile.moduleId === modId;
                return (
                  <button
                    key={modId}
                    type="button"
                    onClick={() => updateChatushTile(selectedTile.index, { moduleId: modId })}
                    className={`px-2.5 py-2 text-left border text-xs cursor-pointer ${
                      active
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-elevated)] hairline-border hover:border-[#9E7B42]'
                    }`}
                  >
                    <div className="font-medium">{mod.shortName}</div>
                    <div
                      className={`text-[10px] font-mono-spec ${
                        active ? 'text-[#C59B57]' : 'text-[var(--ink-tertiary)]'
                      }`}
                    >
                      {mod.priceDeltaInr > 0 ? `+${formatInr(mod.priceDeltaInr, includeGst)}` : 'Included'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <div className="text-[10px] font-mono-spec uppercase text-[var(--ink-tertiary)] mb-1.5">
                Tile #{selectedTile.index + 1} Inlay Material (Mix Wood, Leather &amp; Marble)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TILE_MATERIALS.map((mid: MaterialId) => {
                  const mat = catalog.materials[mid];
                  return (
                    <button
                      key={mid}
                      type="button"
                      onClick={() => updateChatushTile(selectedTile.index, { materialId: mid })}
                      title={mat.name}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] border cursor-pointer ${
                        selectedTile.materialId === mid
                          ? 'border-[#9E7B42] bg-[#FAF8F3] font-medium'
                          : 'hairline-border bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/20"
                        style={{ backgroundColor: mat.swatchHex }}
                      />
                      <span>{mat.name.split('—')[0].replace('Kanpur Saddle Leather', 'Leather').trim()}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. Chassis & Leg Architecture */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
              04 · Under-Chassis &amp; Leg Architecture
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  ['teak-tapered', 'Solid CP Teak', 'Included'],
                  ['deccan-steel', 'Deccan Steel', '+₹6,000'],
                  ['sit-stand-l', '2×800N Sit-Stand', '+₹42,000'],
                ] as const
              ).map(([id, label, delta]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setChatushLegSystem(id)}
                  className={`p-2.5 text-left border text-xs cursor-pointer ${
                    chatush.legSystem === id
                      ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                      : 'bg-[var(--bg-canvas)] hairline-border'
                  }`}
                >
                  <div className="font-medium">{label}</div>
                  <div className="text-[10px] font-mono-spec text-[#C59B57]">{delta}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Price & Commission Actions */}
          <div className="pt-5 border-t hairline-border space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[10px] font-mono-spec uppercase text-[var(--ink-tertiary)]">
                  Configured Chatush Specification ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                </div>
                <div className="font-mono-spec text-3xl font-semibold">
                  {formatInr(totalExclGst, includeGst)}
                </div>
              </div>
              <div className="text-right text-[11px] font-mono-spec text-[var(--ink-tertiary)]">
                HSN 940330 · 18% ITC
                <div>{activeSet.crateWeightKg} kg Gurjan Crate</div>
              </div>
            </div>

            {savedNotice && (
              <div className="p-2.5 bg-[#e6f4ea] border border-[#137333]/30 text-xs text-[#137333] font-mono-spec">
                {savedNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleAddCommission}
                className="sm:col-span-2 py-3 px-4 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider hover:bg-[#2C2722] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C59B57]" />
                Add to Workspace Commission
              </button>
              <button
                type="button"
                disabled={savingBuild}
                onClick={handleSaveBuildToAccount}
                className="py-3 px-3 border hairline-border bg-[var(--bg-canvas)] hover:border-[#9E7B42] text-xs font-mono-spec uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5 text-[#9E7B42]" />
                {savingBuild ? 'Saving...' : 'Save Build'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tool-Free Jamnagar Brass Assembly Walkthrough */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t hairline-border">
        {[
          {
            step: 'STEP 01 · MAGNETIC PRE-ALIGNMENT',
            title: 'N52 Neodymium & Jindal SS316L Dowels',
            body: 'Bring any two 350 × 350 mm Chatush tiles together—embedded N52 magnets draw the stainless steel dowels into ±0.15 mm flush surface registration automatically.',
          },
          {
            step: 'STEP 02 · JAMNAGAR BRASS TIE-RODS',
            title: 'Quarter-Turn Solid C36000 Brass M6 Couplers',
            body: 'Thread the knurled Jamnagar solid brass tie-rod from underneath using the included Sheesham-handled hex driver—zero wood screws, zero stripping across 50+ reconfigurations.',
          },
          {
            step: 'STEP 03 · FUTURE TILE EVOLUTION',
            title: 'Swap Power, Stone Qi2, or Expand Anytime',
            body: 'Move from an 8-tile study to a 12-tile L-Command Wing or drop in an extra Vidyut 100W GaN rotary brass puck without replacing your desk.',
          },
        ].map((card) => (
          <div key={card.step} className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-2">
            <div className="text-[11px] font-mono-spec text-[#9E7B42]">{card.step}</div>
            <h3 className="font-display text-2xl">{card.title}</h3>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{card.body}</p>
          </div>
        ))}
      </section>

      <FinishCompareSlider defaultLeft="cp-teak" defaultRight="afx-obsidian" />

      <TechSpecAndManualBlock
        productTitle={`Chatush ${activeSet.name}`}
        skuCode={`CHT-${chatush.setId.toUpperCase()}-${chatush.tiles.length}T`}
        hsn="940330"
        priceExclGstInr={totalExclGst}
        specs={[
          { label: 'Module Precision Grid', value: `${chatush.tiles.length} × (350 × 350 × 42 mm) Interlocking Tiles` },
          { label: 'Overall Footprint', value: activeSet.dimensions },
          { label: 'Core & Surface Crown', value: `21-Ply IS:710 Gurjan BWP · ${catalog.materials[chatush.baseMaterial]?.name}` },
          { label: 'Coupler Architecture', value: 'Jamnagar C36000 Solid Brass M6 + Jindal SS316L + N52 Magnets' },
          { label: 'Chassis Frame', value: '40 × 25 × 3 mm Tata Structura Deccan Charcoal Steel' },
          { label: 'HSN & GST Classification', value: 'HSN 940330 · 18% GST Input Tax Credit' },
        ]}
        assemblySteps={[
          'Assemble the 40 × 25 × 3 mm Tata Structura under-chassis rails onto your tapered Nagpur CP Teak or Deccan Steel legs.',
          'Arrange your 350 × 350 × 42 mm Chatush modules according to your 3D tile matrix; N52 neodymium magnets pre-align Jindal SS316L dowels.',
          'Thread the Jamnagar C36000 brass M6 coupler rods from underneath with the included Sheesham hex driver until flush.',
        ]}
      />
    </div>
  );
};
