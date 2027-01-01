import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { addDoc, collection } from 'firebase/firestore';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bookmark,
  Check,
  Info,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { db } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useSetupStore, type CartItem } from '../store/useSetupStore';
import {
  DESK_FINISHES,
  evaluateBestPromo,
  formatInr,
  getDeskPhotoForConfig,
  parseBundleDiscounts,
  parseProductVariants,
  resolveSkuStockBadge,
  type DeskShapeId,
  type DeskSizeId,
} from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';

type ConfigStage = 1 | 2 | 3 | 4;

const STAGES: Array<{ id: ConfigStage; short: string; label: string }> = [
  { id: 1, short: 'Shape', label: '1. Shape & Size' },
  { id: 2, short: 'Finish', label: '2. Desktop Finish' },
  { id: 3, short: 'Add-Ons', label: '3. Modular Add-Ons' },
  { id: 4, short: 'Price', label: '4. Review & Price' },
];

export const ConfigureDeskPage: React.FC = () => {
  const { deskId: routeDeskId } = useParams<{ deskId?: string }>();
  const {
    products,
    productsById,
    inventoryBySku,
    customizationConfig,
    promotions,
    user,
    signIn,
  } = useSite();

  const {
    setup,
    updateSetup,
    toggleAddon,
    setAddonSku,
    resetSetup,
    includeGst,
    setIncludeGst,
    promoCode,
    addCartBatch,
    openProductDetail,
  } = useSetupStore();

  const [activeStage, setActiveStage] = useState<ConfigStage>(1);
  const [stageView, setStageView] = useState<'desk' | 'equipped' | string>('desk');
  const [mobilePreviewExpanded, setMobilePreviewExpanded] = useState(false);
  const [savingBuild, setSavingBuild] = useState(false);
  const [saveToast, setSaveToast] = useState<{ text: string; saved?: boolean } | null>(null);

  useEffect(() => {
    if (routeDeskId === 'desk-lshape') {
      updateSetup({ shapeId: 'lshape' });
    } else if (routeDeskId === 'desk-standard') {
      updateSetup({ shapeId: 'standard' });
    }
  }, [routeDeskId, updateSetup]);

  const discounts = useMemo(() => parseBundleDiscounts(customizationConfig), [customizationConfig]);

  const deskProduct =
    productsById[setup.deskId] || products.find((p) => p.type === 'desk' && p.active);
  const deskVariants = parseProductVariants(deskProduct);
  const activeDeskVar =
    deskVariants.find((v) => v.sizeId === setup.sizeId && v.colorId === setup.finishId) ||
    deskVariants.find((v) => v.colorId === setup.finishId) ||
    deskVariants[0];

  const deskStock = resolveSkuStockBadge(activeDeskVar ? inventoryBySku[activeDeskVar.sku] : undefined);
  const activeFinish = DESK_FINISHES.find((f) => f.id === setup.finishId) || DESK_FINISHES[0];
  const modularAddons = products.filter((p) => p.type === 'accessory' && p.active);

  const selectedAddonIds = Object.keys(setup.addons);
  const hasRgbSelected = Boolean(setup.addons['addon-rgb-lighting']);

  // Keep the desk finish front and center when switching to stages 1, 2, or 4
  const goToStage = (next: ConfigStage) => {
    setActiveStage(next);
    if (next === 1 || next === 2 || next === 4) {
      setStageView('desk');
    }
  };

  const activeStageImage = useMemo(() => {
    if (stageView === 'equipped') return '/images/desk/addon-full-setup.jpg';
    if (stageView !== 'desk') {
      const addonProd = productsById[stageView];
      if (addonProd?.image) return addonProd.image;
    }
    return getDeskPhotoForConfig(setup.shapeId, setup.finishId);
  }, [stageView, setup.shapeId, setup.finishId, productsById]);

  const compactBuildLabel = useMemo(() => {
    const shapeShort = setup.shapeId === 'lshape' ? 'L-Shaped' : 'Standard';
    const sizeShort = activeDeskVar ? activeDeskVar.label.split(' · ')[0] : '';
    return `${shapeShort} · ${activeFinish.shortName}${sizeShort ? ` · ${sizeShort.split(' ')[0]}` : ''}`;
  }, [setup.shapeId, activeFinish.shortName, activeDeskVar]);

  const activeStageCaption = useMemo(() => {
    if (stageView === 'equipped') {
      return 'Example Modular Layout (Walnut) — Monitor Arms, CPU Rack, File Rack, Drawer & RGB';
    }
    if (stageView !== 'desk' && productsById[stageView]) {
      return `${productsById[stageView].name} — ${productsById[stageView].tagline}`;
    }
    const shapeLbl =
      setup.shapeId === 'lshape'
        ? `L-Shaped Executive (${setup.lReturnSide === 'left' ? 'Left Return' : 'Right Return'})`
        : 'Standard Rectangular';
    return `${shapeLbl} · ${activeFinish.name} (${activeFinish.thickness})`;
  }, [stageView, setup.shapeId, setup.lReturnSide, activeFinish, productsById]);

  // Live Itemized Pricing Calculator
  const pricing = useMemo(() => {
    const items: Array<Omit<CartItem, 'uid'>> = [];
    let standaloneTotal = 0;
    let bundleTotal = 0;
    let totalWeightKg = 0;

    if (deskProduct && activeDeskVar) {
      items.push({
        productId: deskProduct.id,
        sku: activeDeskVar.sku,
        name: deskProduct.name,
        variantLabel:
          setup.shapeId === 'lshape'
            ? `${activeDeskVar.label} (${setup.lReturnSide === 'left' ? 'Left Return' : 'Right Return'})`
            : activeDeskVar.label,
        category: deskProduct.category,
        image: getDeskPhotoForConfig(setup.shapeId, setup.finishId),
        hsn: deskProduct.hsn,
        unitPriceInr: activeDeskVar.priceInr,
        compareAtPriceInr: activeDeskVar.compareAtPriceInr,
        quantity: 1,
        weightKg: activeDeskVar.weightKg,
        bundleSource: 'configurator',
      });
      standaloneTotal += activeDeskVar.priceInr;
      bundleTotal += activeDeskVar.priceInr;
      totalWeightKg += activeDeskVar.weightKg;
    }

    Object.values(setup.addons).forEach((entry) => {
      const p = productsById[entry.productId];
      if (!p) return;
      const vs = parseProductVariants(p);
      const v = vs.find((x) => x.sku === entry.sku) || vs[0];
      if (!v) return;
      const unitP = discounts.useBundlePriceInConfigurator ? v.bundlePriceInr : v.priceInr;
      items.push({
        productId: p.id,
        sku: v.sku,
        name: p.name,
        variantLabel: v.label,
        category: p.category,
        image: p.image,
        hsn: p.hsn,
        unitPriceInr: unitP,
        compareAtPriceInr: v.priceInr,
        quantity: entry.qty,
        weightKg: v.weightKg,
        bundleSource: 'configurator',
      });
      standaloneTotal += v.priceInr * entry.qty;
      bundleTotal += unitP * entry.qty;
      totalWeightKg += v.weightKg * entry.qty;
    });

    const promoEval = evaluateBestPromo(bundleTotal, promotions, promoCode);
    const bundleSavings = Math.max(0, standaloneTotal - bundleTotal);
    const netExclGst = Math.max(0, bundleTotal - promoEval.discountInr);
    const gstAmount = Math.round(netExclGst * 0.18);
    const grandTotalInclGst = netExclGst + gstAmount;

    return {
      items,
      standaloneTotal,
      bundleTotal,
      bundleSavings,
      promoEval,
      netExclGst,
      gstAmount,
      grandTotalInclGst,
      totalWeightKg,
    };
  }, [
    deskProduct,
    activeDeskVar,
    setup.shapeId,
    setup.finishId,
    setup.lReturnSide,
    setup.addons,
    discounts,
    promotions,
    promoCode,
    productsById,
  ]);

  const handleSaveSetup = async () => {
    setSavingBuild(true);
    setSaveToast(null);
    try {
      let activeUser = user;
      if (!activeUser) {
        const res = await signIn();
        activeUser = res.user;
      }
      await addDoc(collection(db, 'workspace_builds'), {
        ownerId: activeUser.uid,
        ownerEmail: activeUser.email || '',
        title: `${deskProduct?.name || 'VANTAGE Desk'} — ${activeFinish.shortName}`.slice(0, 160),
        pillar: setup.deskId,
        summary: `${pricing.items.length} items · ${activeDeskVar?.dimensionsMetric || ''}`,
        configJson: JSON.stringify(setup).slice(0, 24000),
        subtotalInr: pricing.netExclGst,
        totalInclGstInr: pricing.grandTotalInclGst,
        createdAt: new Date().toISOString(),
      });
      setSaveToast({ text: 'Configuration saved to your account.', saved: true });
    } catch (err: any) {
      setSaveToast({ text: err?.message || 'Sign in with Google to save your configuration.' });
    } finally {
      setSavingBuild(false);
    }
  };

  const handleAddToCart = () => {
    if (pricing.items.length === 0) return;
    addCartBatch(pricing.items);
  };

  const handleRemoveAddon = (productId: string) => {
    const entry = setup.addons[productId];
    if (entry) {
      toggleAddon(productId, entry.sku);
      if (stageView === productId) setStageView('desk');
    }
  };

  const nextStageLabel =
    activeStage === 1
      ? 'Next: Finish'
      : activeStage === 2
      ? 'Next: Add-Ons'
      : activeStage === 3
      ? 'Review Price'
      : 'Add to Cart';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-28 lg:pb-14 space-y-5 sm:space-y-7">
      <SeoHead />

      {/* Compact Top Bar + 4-Stage Pill Switcher */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] sm:text-xs font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
              Visual Customizer &amp; Pricing
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141413]">
              Build Your VANTAGE Desk
            </h1>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs">
            <button
              type="button"
              onClick={() => setIncludeGst(!includeGst)}
              className="px-3 py-1.5 rounded-full border border-[#D4CEC4] bg-white text-[#141413] font-medium hover:bg-[#F2EFE9] cursor-pointer"
            >
              {includeGst ? 'Incl. 18% GST' : 'Excl. GST'}
            </button>
            <button
              type="button"
              onClick={() => {
                resetSetup();
                setStageView('desk');
                setActiveStage(1);
              }}
              aria-label="Reset configuration"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#D4CEC4] text-[#57534E] hover:text-[#141413] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* 4-Stage Step Navigation Bar */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 p-1 rounded-2xl bg-[#F2EFE9] border border-[#E7E3DC]">
          {STAGES.map((st) => {
            const isCurrent = activeStage === st.id;
            const isCompleted = activeStage > st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => goToStage(st.id)}
                className={`py-2 sm:py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  isCurrent
                    ? 'bg-[#141413] text-white shadow-xs'
                    : isCompleted
                    ? 'bg-white text-[#141413] border border-[#E7E3DC]'
                    : 'text-[#57534E] hover:text-[#141413]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full text-[10px] inline-flex items-center justify-center shrink-0 ${
                    isCurrent
                      ? 'bg-white/20 text-white'
                      : isCompleted
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-[#E7E3DC] text-[#57534E]'
                  }`}
                >
                  {isCompleted ? <Check className="w-2.5 h-2.5" /> : st.id}
                </span>
                <span className="truncate">{st.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {saveToast && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium flex flex-wrap items-center justify-between gap-2">
          <span>{saveToast.text}</span>
          {saveToast.saved && (
            <Link to="/orders" className="underline font-semibold">
              View Saved Builds →
            </Link>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* MOBILE FLOATING BUILD VISUALIZER — PINNED AT EVERY STAGE          */}
      {/* ================================================================= */}
      <div className="lg:hidden sticky top-14 z-30 -mx-4 px-4 py-2.5 bg-[#FAF9F6]/92 backdrop-blur-md border-b border-[#E7E3DC]">
        <div
          className="rounded-2xl overflow-hidden bg-white border border-[#E7E3DC] shadow-md transition-shadow duration-300"
          style={
            hasRgbSelected && stageView === 'desk'
              ? { boxShadow: '0 0 0 1px rgba(217,119,6,0.45), 0 14px 32px -12px rgba(217,119,6,0.32)' }
              : undefined
          }
        >
          <div className="relative bg-[#EAE6DF]">
            <img
              src={activeStageImage}
              alt={activeStageCaption}
              className={`w-full object-cover transition-all duration-300 ${
                mobilePreviewExpanded ? 'aspect-[16/10]' : 'h-36 sm:h-44'
              }`}
            />

            {/* Top-left Live Build Pill */}
            <div className="absolute top-2.5 left-2.5 max-w-[68%] px-2.5 py-1 rounded-full bg-[#141413]/82 backdrop-blur text-white text-[10px] font-semibold truncate">
              {stageView === 'desk'
                ? compactBuildLabel
                : stageView === 'equipped'
                ? 'Full Modular Reference'
                : productsById[stageView]?.name || compactBuildLabel}
            </div>

            {/* Top-right Expand / RGB Controls */}
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
              {hasRgbSelected && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-50/95 border border-amber-300 text-[10px] font-semibold text-amber-900">
                  <Sparkles className="w-2.5 h-2.5 text-amber-600" /> RGB
                </span>
              )}
              <button
                type="button"
                onClick={() => setMobilePreviewExpanded(!mobilePreviewExpanded)}
                aria-label={mobilePreviewExpanded ? 'Compact preview' : 'Expand preview'}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/92 backdrop-blur border border-[#E7E3DC] text-[10px] font-semibold text-[#141413] cursor-pointer"
              >
                {mobilePreviewExpanded ? (
                  <>
                    <Minimize2 className="w-3 h-3" /> Compact
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3 h-3" /> Expand
                  </>
                )}
              </button>
            </div>

            {/* Bottom-right Add-on Count Pill */}
            <div className="absolute bottom-2 right-2.5 px-2.5 py-0.5 rounded-full bg-white/92 backdrop-blur border border-[#E7E3DC] text-[10px] font-semibold text-[#141413]">
              {selectedAddonIds.length > 0
                ? `+${selectedAddonIds.length} Add-On${selectedAddonIds.length > 1 ? 's' : ''}`
                : 'Base Desk'}
            </div>
          </div>

          {/* Floating Preview Interactive Chip Bar (Desk + Equipped Add-On Thumbnails) */}
          <div className="px-2.5 py-2 bg-white border-t border-[#E7E3DC] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setStageView('desk')}
              className={`shrink-0 inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border text-[10px] font-semibold cursor-pointer transition ${
                stageView === 'desk'
                  ? 'bg-[#141413] border-[#141413] text-white'
                  : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#57534E]'
              }`}
            >
              <img
                src={getDeskPhotoForConfig(setup.shapeId, setup.finishId)}
                alt="Desk"
                className="w-5 h-5 rounded-full object-cover"
              />
              Desk ({activeFinish.shortName})
            </button>

            {selectedAddonIds.map((aid) => {
              const p = productsById[aid];
              if (!p) return null;
              const active = stageView === aid;
              return (
                <button
                  key={aid}
                  type="button"
                  onClick={() => setStageView(active ? 'desk' : aid)}
                  className={`shrink-0 inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border text-[10px] font-semibold cursor-pointer transition ${
                    active
                      ? 'bg-[#141413] border-[#141413] text-white'
                      : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#141413]'
                  }`}
                >
                  <img src={p.image} alt={p.name} className="w-5 h-5 rounded-full object-cover" />
                  {p.name.replace('Under-Desk ', '').replace('Single & Dual ', '')}
                </button>
              );
            })}

            {selectedAddonIds.length === 0 && (
              <span className="text-[10px] text-[#78716C] whitespace-nowrap px-1">
                Hydraulic Lift (650–1,250 mm) · 5-Yr Warranty
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MAIN TWO-COLUMN LAYOUT (DESKTOP FLOATING VISUALIZER + STAGE CARD) */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* DESKTOP FLOATING VISUALIZER (STICKY AT EVERY STAGE) */}
        <div className="hidden lg:block lg:col-span-7 lg:sticky lg:top-20 space-y-4">
          <div
            className="rounded-3xl overflow-hidden border border-[#E7E3DC] bg-white shadow-sm transition-shadow duration-500"
            style={
              hasRgbSelected && stageView === 'desk'
                ? { boxShadow: '0 0 0 1px rgba(217,119,6,0.35), 0 24px 60px -18px rgba(217,119,6,0.28)' }
                : undefined
            }
          >
            <div className="relative bg-[#EAE6DF]">
              <img
                src={activeStageImage}
                alt={activeStageCaption}
                className="w-full aspect-[16/10] object-cover transition duration-300"
              />
              <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141413]/82 backdrop-blur text-[11px] font-semibold text-white">
                Stage {activeStage} of 4 · {STAGES[activeStage - 1].short}
              </span>
              {hasRgbSelected && (
                <span className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/92 backdrop-blur border border-amber-300 text-[11px] font-semibold text-amber-900 shadow-xs">
                  <Sparkles className="w-3 h-3 text-amber-600" /> Ambient RGB Equipped
                </span>
              )}
            </div>

            <div className="p-5 bg-white border-t border-[#E7E3DC] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#141413]">{activeStageCaption}</div>
                <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${deskStock.colorClass}`}>
                  {deskStock.label}
                </span>
              </div>

              {/* Photo Switcher Chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setStageView('desk')}
                  className={`px-3 py-1.5 rounded-full border font-medium transition cursor-pointer ${
                    stageView === 'desk'
                      ? 'bg-[#141413] border-[#141413] text-white'
                      : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  Your Desk ({activeFinish.shortName})
                </button>
                <button
                  type="button"
                  onClick={() => setStageView('equipped')}
                  className={`px-3 py-1.5 rounded-full border font-medium transition cursor-pointer ${
                    stageView === 'equipped'
                      ? 'bg-[#141413] border-[#141413] text-white'
                      : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  Full Modular Reference
                </button>
              </div>
            </div>
          </div>

          {/* Equipped Add-Ons Strip */}
          {selectedAddonIds.length > 0 && (
            <div className="p-4 rounded-2xl bg-white border border-[#E7E3DC] space-y-2.5">
              <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                Equipped Add-Ons ({selectedAddonIds.length}) — Click to Inspect
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {selectedAddonIds.map((aid) => {
                  const p = productsById[aid];
                  if (!p) return null;
                  const active = stageView === aid;
                  return (
                    <button
                      key={aid}
                      type="button"
                      onClick={() => setStageView(active ? 'desk' : aid)}
                      className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#141413] border-[#141413] text-white'
                          : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#141413] hover:border-[#A8A29E]'
                      }`}
                    >
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-11 h-9 rounded-lg object-cover shrink-0 bg-[#EAE6DF]"
                      />
                      <span className="text-[11px] font-semibold leading-tight line-clamp-2">
                        {p.name.replace('Under-Desk ', '').replace('Single & Dual ', '')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Included Base Desk Specs Bar */}
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-white border border-[#E7E3DC]">
              <div className="text-[#78716C] text-[10px] uppercase font-mono-spec">Dimensions</div>
              <div className="font-mono-spec font-semibold text-[#141413] mt-0.5 text-[11px]">
                {activeDeskVar?.dimensionsMetric || '1500 × 750 × 30 mm'}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-[#E7E3DC]">
              <div className="text-[#78716C] text-[10px] uppercase font-mono-spec">Hydraulic Lift</div>
              <div className="font-semibold text-[#141413] mt-0.5 text-[11px] inline-flex items-center gap-1">
                <ArrowUpDown className="w-3 h-3 text-[#8A5A36]" /> 650–1,250 mm · {setup.shapeId === 'lshape' ? '160 kg' : '140 kg'}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white border border-[#E7E3DC]">
              <div className="text-[#78716C] text-[10px] uppercase font-mono-spec">Warranty</div>
              <div className="font-semibold text-[#141413] mt-0.5 text-[11px] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" /> 5 Years Included
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* RIGHT COLUMN — CLEAN SINGLE-STAGE INTERACTIVE BUILDER             */}
        {/* ================================================================= */}
        <div className="lg:col-span-5 space-y-5">
          {/* STAGE 1: SHAPE & SIZE */}
          {activeStage === 1 && (
            <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
              <div>
                <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                  Step 1 of 4
                </div>
                <h2 className="font-display text-xl font-bold text-[#141413] mt-0.5">
                  Choose Your Desk Shape &amp; Size
                </h2>
                <p className="text-xs text-[#57534E] mt-1">
                  Both shapes include hydraulic-smooth height lift (650–1,250 mm), concealed cable tray, and our quick-release steel under-frame.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['standard', 'Standard Desk', 'Dual-column · 140 kg', activeFinish.standardImage],
                    ['lshape', 'L-Shaped Desk', 'Triple-column · 160 kg', activeFinish.lshapeImage],
                  ] as Array<[DeskShapeId, string, string, string]>
                ).map(([sid, title, sub, thumb]) => {
                  const selected = setup.shapeId === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => {
                        updateSetup({ shapeId: sid });
                        setStageView('desk');
                      }}
                      className={`rounded-2xl border overflow-hidden text-left transition cursor-pointer ${
                        selected
                          ? 'bg-[#141413] border-[#141413] text-white shadow-sm'
                          : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#141413] hover:border-[#A8A29E]'
                      }`}
                    >
                      <img src={thumb} alt={title} className="w-full aspect-[16/10] object-cover bg-[#EAE6DF]" />
                      <div className="p-3">
                        <div className="text-xs font-bold">{title}</div>
                        <div className={`text-[10px] mt-0.5 ${selected ? 'text-white/70' : 'text-[#78716C]'}`}>
                          {sub}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[#57534E]">Select Footprint</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['regular', 'xl'] as DeskSizeId[]).map((sz) => {
                    const v = deskVariants.find((x) => x.sizeId === sz && x.colorId === setup.finishId);
                    if (!v) return null;
                    const selected = setup.sizeId === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => updateSetup({ sizeId: sz })}
                        className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                          selected
                            ? 'bg-[#F2EFE9] border-[#141413] text-[#141413] ring-1 ring-[#141413]'
                            : 'bg-white border-[#E7E3DC] text-[#57534E] hover:border-[#A8A29E]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#141413]">
                          {v.label.split(' · ')[0]}
                        </div>
                        <div className="text-[11px] font-semibold text-[#8A5A36] mt-0.5">
                          {formatInr(v.priceInr, includeGst)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {setup.shapeId === 'lshape' && (
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-[#57534E] font-medium">Corner Return Side</span>
                  <div className="inline-flex p-0.5 rounded-full bg-[#F2EFE9] border border-[#E7E3DC]">
                    {(['left', 'right'] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => updateSetup({ lReturnSide: side })}
                        className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold capitalize cursor-pointer ${
                          setup.lReturnSide === side ? 'bg-[#141413] text-white' : 'text-[#57534E]'
                        }`}
                      >
                        {side}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STAGE 2: DESKTOP FINISH */}
          {activeStage === 2 && (
            <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div>
                <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                  Step 2 of 4
                </div>
                <h2 className="font-display text-xl font-bold text-[#141413] mt-0.5">
                  Choose Your Tabletop Material
                </h2>
                <p className="text-xs text-[#57534E] mt-1">
                  Tap any finish to see it immediately in your floating desk visualizer.
                </p>
              </div>

              <div className="space-y-2">
                {DESK_FINISHES.map((fin) => {
                  const selected = setup.finishId === fin.id;
                  return (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() => {
                        updateSetup({ finishId: fin.id });
                        setStageView('desk');
                      }}
                      className={`w-full p-3 rounded-2xl border text-left flex items-center gap-3 transition cursor-pointer ${
                        selected
                          ? 'bg-[#141413] border-[#141413] text-white shadow-xs'
                          : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#141413] hover:border-[#A8A29E]'
                      }`}
                    >
                      <span
                        className="w-10 h-10 rounded-xl border border-black/15 shrink-0 shadow-inner"
                        style={{ backgroundColor: fin.swatchHex }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold truncate">{fin.name}</div>
                        <div className={`text-[11px] truncate ${selected ? 'text-white/75' : 'text-[#78716C]'}`}>
                          {fin.thickness} · {fin.category}
                        </div>
                      </div>
                      <div className="text-xs font-semibold shrink-0">
                        {fin.priceDeltaInr === 0
                          ? 'Included'
                          : `+${formatInr(fin.priceDeltaInr, includeGst)}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAGE 3: MODULAR ADD-ONS */}
          {activeStage === 3 && (
            <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                    Step 3 of 4 · Optional
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#141413] mt-0.5">
                    Add Modular Accessories
                  </h2>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800">
                  Bundle pricing
                </span>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-[#FAF9F6] border border-[#E7E3DC] text-[11px] text-[#57534E] flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-[#8A5A36] shrink-0" />
                <span>
                  Underside add-ons clamp modularly to the steel rail by hand — remove or slide anytime with zero wood drilling.
                </span>
              </div>

              <div className="space-y-2.5">
                {modularAddons.map((addon) => {
                  const variants = parseProductVariants(addon);
                  const selectedEntry = setup.addons[addon.id];
                  const isMultiVariant = variants.length > 1;
                  const isRailMounted = ['addon-cpu-rack', 'addon-file-rack', 'addon-utility-drawer'].includes(addon.id);
                  const currentVar = selectedEntry
                    ? variants.find((v) => v.sku === selectedEntry.sku) || variants[0]
                    : variants[0];
                  if (!currentVar) return null;

                  const price = discounts.useBundlePriceInConfigurator
                    ? currentVar.bundlePriceInr
                    : currentVar.priceInr;

                  return (
                    <div
                      key={addon.id}
                      className={`p-3.5 rounded-2xl border space-y-2.5 transition ${
                        selectedEntry
                          ? 'bg-[#F2EFE9] border-[#141413]'
                          : 'bg-[#FAF9F6] border-[#E7E3DC]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => setStageView(addon.id)}
                          className="shrink-0 cursor-pointer"
                          aria-label={`Preview ${addon.name}`}
                        >
                          <img
                            src={addon.image}
                            alt={addon.name}
                            className="w-14 h-12 rounded-xl object-cover bg-[#EAE6DF] border border-[#E7E3DC]"
                          />
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-[#141413]">{addon.name}</span>
                            {isRailMounted && (
                              <span className="px-1.5 py-0.5 rounded bg-white border border-[#E7E3DC] text-[9px] font-mono-spec text-[#8A5A36]">
                                Steel Rail
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#57534E] mt-0.5 line-clamp-2">
                            {addon.tagline}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openProductDetail(addon.id)}
                          aria-label={`View specs for ${addon.name}`}
                          className="p-1 rounded-full text-[#78716C] hover:text-[#141413] cursor-pointer shrink-0"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {isMultiVariant ? (
                        /* Clean 3-State Segmented Pills: None / Single Arm / Dual Arm */
                        <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleRemoveAddon(addon.id)}
                            className={`py-2 px-2 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${
                              !selectedEntry
                                ? 'bg-[#141413] border-[#141413] text-white'
                                : 'bg-white border-[#D4CEC4] text-[#57534E] hover:text-[#141413]'
                            }`}
                          >
                            None
                          </button>
                          {variants.map((v) => {
                            const vPrice = discounts.useBundlePriceInConfigurator
                              ? v.bundlePriceInr
                              : v.priceInr;
                            const isSelected = selectedEntry?.sku === v.sku;
                            return (
                              <button
                                key={v.sku}
                                type="button"
                                onClick={() => {
                                  setAddonSku(addon.id, v.sku);
                                  setStageView(addon.id);
                                }}
                                className={`py-2 px-2 rounded-xl border text-[11px] font-semibold transition cursor-pointer leading-tight ${
                                  isSelected
                                    ? 'bg-[#141413] border-[#141413] text-white'
                                    : 'bg-white border-[#D4CEC4] text-[#141413] hover:border-[#141413]'
                                }`}
                              >
                                <div>{v.sizeId === 'dual' ? 'Dual Arm' : 'Single Arm'}</div>
                                <div className={`text-[10px] font-normal ${isSelected ? 'text-white/75' : 'text-[#78716C]'}`}>
                                  +{formatInr(vPrice, includeGst)}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <div className="flex items-baseline gap-2">
                            <span className="text-xs font-bold text-[#141413]">
                              +{formatInr(price, includeGst)}
                            </span>
                            {price < currentVar.priceInr && (
                              <span className="text-[10px] text-[#78716C] line-through">
                                {formatInr(currentVar.priceInr, includeGst)}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const willSelect = !selectedEntry;
                              toggleAddon(addon.id, currentVar.sku);
                              if (willSelect) setStageView(addon.id);
                              else if (stageView === addon.id) setStageView('desk');
                            }}
                            className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                              selectedEntry
                                ? 'bg-[#141413] text-white'
                                : 'bg-white border border-[#D4CEC4] text-[#141413] hover:bg-[#141413] hover:text-white'
                            }`}
                          >
                            {selectedEntry ? (
                              <>
                                <Check className="w-3 h-3" /> Added
                              </>
                            ) : (
                              '+ Add'
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAGE 4: LIVE PRICING CALCULATOR & CHECKOUT */}
          {activeStage === 4 && (
            <div className="rounded-3xl bg-[#141413] text-[#FAF9F6] p-6 space-y-5 shadow-lg">
              <div className="flex items-center justify-between border-b border-white/12 pb-3.5">
                <div>
                  <div className="text-[10px] font-mono-spec uppercase tracking-wider text-[#D6B08C]">
                    Step 4 of 4 · Summary
                  </div>
                  <h2 className="font-display text-xl font-bold text-white mt-0.5">
                    Your Build &amp; Live Price
                  </h2>
                </div>
                <span className="text-[11px] text-white/65">{pricing.items.length} item(s)</span>
              </div>

              {/* Itemized Breakdown */}
              <div className="space-y-2.5 text-xs">
                {pricing.items.map((it) => (
                  <div key={it.sku} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-white font-medium truncate">{it.name}</div>
                      <div className="text-[10px] text-white/55 truncate">{it.variantLabel}</div>
                    </div>
                    <span className="font-mono-spec text-white shrink-0">
                      {formatInr(it.unitPriceInr * it.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Quiet Tier Progress Hint */}
              {pricing.promoEval.nextTier && (
                <div className="px-3.5 py-2.5 rounded-xl bg-white/6 border border-white/10 text-[11px] text-[#E6C9A8]">
                  Add <strong>{formatInr(pricing.promoEval.amountToNextTier)}</strong> more to unlock{' '}
                  <strong>{formatInr(pricing.promoEval.nextTier.discountValue)} off</strong> ({pricing.promoEval.nextTier.code})
                </div>
              )}

              <div className="border-t border-white/12 pt-3 space-y-1.5 text-xs">
                {pricing.bundleSavings > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Add-On Bundle Savings</span>
                    <span>−{formatInr(pricing.bundleSavings)}</span>
                  </div>
                )}
                {pricing.promoEval.discountInr > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Setup Discount ({pricing.promoEval.appliedPromo?.code})</span>
                    <span>−{formatInr(pricing.promoEval.discountInr)}</span>
                  </div>
                )}
                <div className="flex justify-between text-white/70">
                  <span>Subtotal (Excl. GST)</span>
                  <span>{formatInr(pricing.netExclGst)}</span>
                </div>
                <div className="flex justify-between text-white/70">
                  <span>GST (18%)</span>
                  <span>{formatInr(pricing.gstAmount)}</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-white/12">
                  <span className="text-sm font-semibold">Total (Incl. GST)</span>
                  <span className="font-display text-2xl font-bold text-white">
                    {formatInr(pricing.grandTotalInclGst)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={savingBuild}
                  onClick={handleSaveSetup}
                  className="px-4 py-3 rounded-full border border-white/20 hover:bg-white/10 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {savingBuild ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bookmark className="w-3.5 h-3.5" />}
                  Save
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 py-3 rounded-full bg-[#FAF9F6] hover:bg-white text-[#141413] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <ShoppingBag className="w-4 h-4" /> Add to Cart &amp; Checkout
                </button>
              </div>

              <div className="text-[11px] text-white/60 text-center">
                Free insured pan-India delivery · 5-year comprehensive warranty · GST invoice included
              </div>
            </div>
          )}

          {/* DESKTOP STAGE NAVIGATION & LIVE RUNNING TOTAL BAR (STAGES 1-3) */}
          <div className="hidden lg:flex items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-[#E7E3DC]">
            <div>
              <div className="text-[10px] font-mono-spec uppercase tracking-wider text-[#78716C]">
                Live Total · {pricing.items.length} item(s) · Incl. GST
              </div>
              <div className="font-display text-xl font-bold text-[#141413]">
                {formatInr(pricing.grandTotalInclGst)}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeStage > 1 && (
                <button
                  type="button"
                  onClick={() => goToStage((activeStage - 1) as ConfigStage)}
                  className="px-4 py-2.5 rounded-full border border-[#D4CEC4] text-xs font-semibold text-[#141413] hover:bg-[#F2EFE9] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
              )}
              {activeStage < 4 ? (
                <button
                  type="button"
                  onClick={() => goToStage((activeStage + 1) as ConfigStage)}
                  className="px-5 py-2.5 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  {nextStageLabel} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="px-5 py-2.5 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MOBILE FIXED THUMB-ZONE STEP & LIVE PRICE BAR                     */}
      {/* ================================================================= */}
      <div className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FAF9F6]/96 backdrop-blur-xl border-t border-[#E7E3DC] px-4 py-2.5 flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => goToStage(4)}
          className="text-left cursor-pointer min-w-0"
        >
          <div className="text-[10px] text-[#78716C] truncate">
            {pricing.items.length} item(s) · Incl. GST
          </div>
          <div className="font-display text-lg font-bold text-[#141413] leading-tight">
            {formatInr(pricing.grandTotalInclGst)}
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {activeStage > 1 && (
            <button
              type="button"
              onClick={() => goToStage((activeStage - 1) as ConfigStage)}
              aria-label="Previous step"
              className="w-10 h-10 rounded-full border border-[#D4CEC4] bg-white text-[#141413] inline-flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (activeStage < 4) goToStage((activeStage + 1) as ConfigStage);
              else handleAddToCart();
            }}
            className="px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {activeStage === 4 ? (
              <>
                <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
              </>
            ) : (
              <>
                {nextStageLabel} <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
