import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Layers } from 'lucide-react';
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
    title: 'Pick your desk size',
    subtitle: 'Choose the footprint that best fits your room. Every desk is built from matching square tiles.',
  },
  {
    id: 'finish',
    shortLabel: 'Finish',
    title: 'Choose your wood or matte finish',
    subtitle: 'This sets the main look of your desk top. You can still mix accent tiles in the next step.',
  },
  {
    id: 'tiles',
    shortLabel: 'Customize Tiles',
    title: 'Add power, chargers & trays',
    subtitle: 'Click any tile right on the 3D desk (or pick a tile number below) to change what it does.',
  },
  {
    id: 'review',
    shortLabel: 'Legs & Finish Up',
    title: 'Choose legs & review your desk',
    subtitle: 'Pick fixed wooden legs, black steel legs, or motorized sit-stand — then add to cart.',
  },
];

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

  const [step, setStep] = useState(0);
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

  const legLabel =
    chatush.legSystem === 'teak-tapered'
      ? 'Solid Indian Teak Legs'
      : chatush.legSystem === 'deccan-steel'
        ? 'Matte Black Steel Frame'
        : 'Electric Sit-Stand Legs';

  const functionalSummary = chatush.tiles
    .filter((t) => t.moduleId !== 'sama')
    .map((t) => `Tile #${t.index + 1}: ${catalog.modules[t.moduleId]?.shortName}`);

  const handleAddCommission = () => {
    addToCart({
      pillar: 'chatush',
      skuCode: `CHT-${chatush.setId.toUpperCase()}-${chatush.tiles.length}T`,
      name: `Chatush Modular Desk — ${activeSet.name}`,
      subtitle: `${catalog.materials[chatush.baseMaterial]?.name} · ${legLabel}`,
      dimensions: activeSet.dimensions,
      hsn: '940330',
      unitPriceInr: totalExclGst,
      quantity: 1,
      crateWeightKg: activeSet.crateWeightKg + (chatush.legSystem === 'sit-stand-l' ? 18 : 0),
      specsSummary: [
        `${chatush.tiles.length} Modular Tiles`,
        ...functionalSummary.slice(0, 5),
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
          summary: `${activeSet.dimensions} · ${functionalSummary.join(', ') || 'Clean wood top'}`,
          configJson: JSON.stringify(chatush),
          subtotalInr: totalExclGst,
          totalInclGstInr: Math.round(totalExclGst * 1.18),
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'workspace_builds');
      }
      setSavedNotice('Design saved! You can view it anytime under My Orders.');
    } catch {
      // Handled via auth prompt
    } finally {
      setSavingBuild(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <SeoHead />

      {/* Clean Compact Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline-border pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-[#9E7B42]">Modular Tile Desk · Chatush</div>
          <h1 className="font-display text-3xl sm:text-5xl">Design Your Chatush Desk</h1>
          <p className="text-sm text-[var(--ink-secondary)] max-w-2xl">
            Customize your desk in 4 quick steps — swap in power hubs, wireless chargers, or pen
            trays wherever you like.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BatchStatusModal productName={`Chatush ${activeSet.name}`} />
          <button
            type="button"
            onClick={() => setChatushExploded(!chatush.explodedXray)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border transition cursor-pointer ${
              chatush.explodedXray
                ? 'bg-[#9E7B42] text-white border-[#9E7B42]'
                : 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] hairline-border hover:border-[#9E7B42]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {chatush.explodedXray ? 'Close Tile View' : 'See How Tiles Lock'}
          </button>
        </div>
      </div>

      {/* Main Sticky 3D Preview + Step-by-Step Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-20 space-y-3">
          <ExecutiveStage
            stageScale={chatush.setId === 'counsel' || chatush.setId === 'l-command' ? 1.22 : 1.0}
            badgeLabel={
              step === 2
                ? 'Click any tile on the desk to customize it'
                : `Live 3D Preview · ${activeSet.name}`
            }
          >
            <ChatushScene />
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
            onSaveBuild={handleSaveBuildToAccount}
            savingBuild={savingBuild}
            savedNotice={savedNotice}
          >
            {/* STEP 1: SIZE */}
            {step === 0 && (
              <div className="grid grid-cols-1 gap-2.5">
                {(['solo', 'ceo', 'counsel', 'l-command'] as ChatushSetId[]).map((sid) => {
                  const s = catalog.chatushSets[sid];
                  const active = chatush.setId === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setChatushSet(sid)}
                      className={`p-4 text-left border transition cursor-pointer flex items-start justify-between gap-4 ${
                        active
                          ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                          : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-semibold">{s.name}</div>
                        <div
                          className={`text-xs ${
                            active ? 'text-[#C59B57]' : 'text-[#9E7B42]'
                          }`}
                        >
                          {s.dimensions}
                        </div>
                        <p
                          className={`text-xs leading-relaxed ${
                            active ? 'text-[#D0C8BC]' : 'text-[var(--ink-secondary)]'
                          }`}
                        >
                          {s.description}
                        </p>
                      </div>
                      <div className="text-sm font-semibold shrink-0">
                        {formatInr(s.priceInr, includeGst)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* STEP 2: SURFACE FINISH */}
            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DESK_SURFACE_MATERIALS.map((mid) => {
                  const mat = catalog.materials[mid];
                  const active = chatush.baseMaterial === mid;
                  return (
                    <button
                      key={mid}
                      type="button"
                      onClick={() => setChatushBaseMaterial(mid)}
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

            {/* STEP 3: CUSTOMIZE TILES */}
            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-medium text-[var(--ink-secondary)] mb-2">
                    1. Pick a tile slot (or click directly on the 3D desk):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {chatush.tiles.map((tile) => (
                      <button
                        key={tile.index}
                        type="button"
                        onClick={() => selectChatushTile(tile.index)}
                        className={`px-2.5 py-1.5 text-xs border transition cursor-pointer ${
                          selectedTile.index === tile.index
                            ? 'bg-[#181614] text-[#FAF8F3] border-[#9E7B42]'
                            : 'bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hairline-border hover:border-[#9E7B42]'
                        }`}
                      >
                        Tile #{tile.index + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-[var(--bg-canvas)] border border-[#9E7B42]/45 space-y-3">
                  <div className="text-xs font-semibold text-[#9E7B42]">
                    2. Choose what Tile #{selectedTile.index + 1} does:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(catalog.modules) as ModuleId[]).map((modId) => {
                      const mod = catalog.modules[modId];
                      const active = selectedTile.moduleId === modId;
                      return (
                        <button
                          key={modId}
                          type="button"
                          onClick={() => updateChatushTile(selectedTile.index, { moduleId: modId })}
                          className={`p-2.5 text-left border text-xs cursor-pointer ${
                            active
                              ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                              : 'bg-[var(--bg-elevated)] hairline-border hover:border-[#9E7B42]'
                          }`}
                        >
                          <div className="font-medium">{mod.shortName}</div>
                          <div
                            className={`text-[11px] mt-0.5 ${
                              active ? 'text-[#C59B57]' : 'text-[var(--ink-tertiary)]'
                            }`}
                          >
                            {mod.priceDeltaInr > 0
                              ? `+${formatInr(mod.priceDeltaInr, includeGst)}`
                              : 'Included'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t hairline-border">
                    <div className="text-xs text-[var(--ink-secondary)] mb-2">
                      Optional: Give Tile #{selectedTile.index + 1} a different finish (e.g. marble
                      or leather):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {TILE_MATERIALS.map((mid: MaterialId) => {
                        const mat = catalog.materials[mid];
                        return (
                          <button
                            key={mid}
                            type="button"
                            onClick={() =>
                              updateChatushTile(selectedTile.index, { materialId: mid })
                            }
                            className={`inline-flex items-center gap-1.5 px-2 py-1 text-xs border cursor-pointer ${
                              selectedTile.materialId === mid
                                ? 'border-[#9E7B42] bg-[#FAF8F3] font-medium'
                                : 'hairline-border bg-[var(--bg-elevated)]'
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
                </div>
              </div>
            )}

            {/* STEP 4: LEGS & SUMMARY */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#9E7B42]">Choose Desk Legs</div>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        ['teak-tapered', 'Solid Indian Teak Legs', 'Warm fixed wooden legs', 'Included'],
                        ['deccan-steel', 'Matte Black Steel Frame', 'Minimalist dark steel legs', '+₹6,000'],
                        [
                          'sit-stand-l',
                          'Electric Sit-Stand Legs',
                          'Smooth motorized height adjustment at a button touch',
                          '+₹42,000',
                        ],
                      ] as const
                    ).map(([id, label, desc, delta]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setChatushLegSystem(id)}
                        className={`p-3.5 text-left border flex items-center justify-between gap-3 cursor-pointer ${
                          chatush.legSystem === id
                            ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                            : 'bg-[var(--bg-canvas)] hairline-border hover:border-[#9E7B42]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold">{label}</div>
                          <div
                            className={`text-xs ${
                              chatush.legSystem === id ? 'text-[#C9C1B6]' : 'text-[var(--ink-secondary)]'
                            }`}
                          >
                            {desc}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#C59B57] shrink-0">
                          {delta}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clean Final Summary Card */}
                <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2 text-xs">
                  <div className="font-semibold text-sm text-[var(--ink-primary)]">
                    Your Desk Summary
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Size</span>
                    <span className="font-medium">
                      {activeSet.name} ({activeSet.dimensions})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Main Finish</span>
                    <span className="font-medium">{catalog.materials[chatush.baseMaterial]?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-secondary)]">Legs</span>
                    <span className="font-medium">{legLabel}</span>
                  </div>
                  <div className="flex justify-between items-start gap-4">
                    <span className="text-[var(--ink-secondary)]">Upgraded Tiles</span>
                    <span className="font-medium text-right">
                      {functionalSummary.length > 0
                        ? functionalSummary.join(', ')
                        : 'All clean surface tiles'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </StepCustomizerShell>
        </div>
      </div>

      {/* Collapsible Optional Extras */}
      <div className="space-y-4 pt-4">
        <FinishCompareSlider defaultLeft="cp-teak" defaultRight="afx-obsidian" />

        <TechSpecAndManualBlock
          productTitle={`Chatush Modular Desk — ${activeSet.name}`}
          skuCode={`CHT-${chatush.setId.toUpperCase()}-${chatush.tiles.length}T`}
          hsn="940330"
          priceExclGstInr={totalExclGst}
          specs={[
            { label: 'Modular Tiles', value: `${chatush.tiles.length} matching 35 × 35 cm tiles` },
            { label: 'Overall Size', value: activeSet.dimensions },
            { label: 'Surface Finish', value: catalog.materials[chatush.baseMaterial]?.name || '' },
            { label: 'Tile Connectors', value: 'Hidden solid brass connectors & stainless alignment pins' },
            { label: 'Leg Frame', value: legLabel },
            { label: 'GST & HSN Code', value: 'HSN 940330 · 18% GST Invoice Included' },
          ]}
          assemblySteps={[
            'Our delivery team assembles the frame and levels the legs inside your office.',
            'Each wooden tile aligns magnetically and locks underneath with solid brass connectors.',
            'Swap individual tiles or add more tiles anytime without replacing the desk.',
          ]}
        />
      </div>
    </div>
  );
};
