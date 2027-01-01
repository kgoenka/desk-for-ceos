import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { addDoc, collection } from 'firebase/firestore';
import {
  Bookmark,
  Check,
  Info,
  Loader2,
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

  // Photo stage view mode: 'desk' shows exact Shape x Finish photo; 'equipped' shows sample full setup; or specific add-on productId
  const [stageView, setStageView] = useState<'desk' | 'equipped' | string>('desk');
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

  // Resolve exact photorealistic studio image for the current view
  const activeStageImage = useMemo(() => {
    if (stageView === 'equipped') return '/images/desk/addon-full-setup.jpg';
    if (stageView !== 'desk') {
      const addonProd = productsById[stageView];
      if (addonProd?.image) return addonProd.image;
    }
    return getDeskPhotoForConfig(setup.shapeId, setup.finishId);
  }, [stageView, setup.shapeId, setup.finishId, productsById]);

  const activeStageCaption = useMemo(() => {
    if (stageView === 'equipped') {
      return 'Example Modular Layout (shown in Walnut) — Monitor Mounts, CPU Rack, File Rack, Drawer & RGB';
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
  }, [deskProduct, activeDeskVar, setup.shapeId, setup.finishId, setup.lReturnSide, setup.addons, discounts, promotions, promoCode, productsById]);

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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 pb-28 lg:pb-14 space-y-8">
      <SeoHead />

      {/* Clean Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7E3DC] pb-6">
        <div>
          <div className="text-xs font-mono-spec uppercase tracking-[0.2em] text-[#8A5A36]">
            Visual Customizer &amp; Pricing Calculator
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] mt-1">
            Configure Your VANTAGE Desk
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setIncludeGst(!includeGst)}
            className="px-3.5 py-2 rounded-full border border-[#D4CEC4] bg-white text-[#141413] font-medium hover:bg-[#F2EFE9] cursor-pointer"
          >
            {includeGst ? 'Showing: Incl. 18% GST' : 'Showing: Excl. GST'}
          </button>
          <button
            type="button"
            onClick={() => {
              resetSetup();
              setStageView('desk');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D4CEC4] text-[#57534E] hover:text-[#141413] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {saveToast && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium flex flex-wrap items-center justify-between gap-2">
          <span>{saveToast.text}</span>
          {saveToast.saved && (
            <Link to="/orders" className="underline font-semibold">
              View Saved Configurations →
            </Link>
          )}
        </div>
      )}

      {/* Main Two-Column Visual Customizer & Pricing Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN — Sticky Realistic Image Stage */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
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
              {hasRgbSelected && (
                <span className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/92 backdrop-blur border border-amber-300 text-[11px] font-semibold text-amber-900 shadow-xs">
                  <Sparkles className="w-3 h-3 text-amber-600" /> Ambient RGB Equipped
                </span>
              )}
            </div>

            <div className="p-4 sm:p-5 bg-white border-t border-[#E7E3DC] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#141413]">{activeStageCaption}</div>
                <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${deskStock.colorClass}`}>
                  {deskStock.label}
                </span>
              </div>

              {/* Primary Photo Switcher */}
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
                  Example Modular Layout (Walnut)
                </button>
              </div>
            </div>
          </div>

          {/* Equipped Add-Ons Realistic Thumbnail Strip */}
          {selectedAddonIds.length > 0 && (
            <div className="p-4 rounded-2xl bg-white border border-[#E7E3DC] space-y-2.5">
              <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                Equipped Add-Ons ({selectedAddonIds.length}) — Click to Inspect
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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

          {/* Clean Spec Summary Row */}
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-white border border-[#E7E3DC]">
              <div className="text-[#78716C] text-[11px]">Dimensions</div>
              <div className="font-mono-spec font-semibold text-[#141413] mt-0.5">
                {activeDeskVar?.dimensionsMetric || '1500 × 750 × 30 mm'}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#E7E3DC]">
              <div className="text-[#78716C] text-[11px]">Load &amp; Lift</div>
              <div className="font-semibold text-[#141413] mt-0.5">
                {setup.shapeId === 'lshape' ? '160 kg · 3-Leg' : '140 kg · 2-Leg'} · 650–1250 mm
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#E7E3DC]">
              <div className="text-[#78716C] text-[11px]">Warranty</div>
              <div className="font-semibold text-[#141413] mt-0.5 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" /> 5 Years Included
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN — Simple Selector & Live Pricing Calculator */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Shape & Size */}
          <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="text-xs font-mono-spec uppercase tracking-wider text-[#8A5A36]">
              1. Shape &amp; Size
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['standard', 'Standard Desk', 'Dual-column · 140 kg'],
                  ['lshape', 'L-Shaped Desk', 'Triple-column · 160 kg'],
                ] as Array<[DeskShapeId, string, string]>
              ).map(([sid, title, sub]) => {
                const selected = setup.shapeId === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      updateSetup({ shapeId: sid });
                      setStageView('desk');
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                      selected
                        ? 'bg-[#141413] border-[#141413] text-white'
                        : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#141413] hover:border-[#A8A29E]'
                    }`}
                  >
                    <div className="text-xs font-bold">{title}</div>
                    <div className={`text-[11px] mt-0.5 ${selected ? 'text-white/70' : 'text-[#78716C]'}`}>
                      {sub}
                    </div>
                  </button>
                );
              })}
            </div>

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
                    className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                      selected
                        ? 'bg-[#F2EFE9] border-[#141413] text-[#141413]'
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

            {setup.shapeId === 'lshape' && (
              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-[#57534E]">Corner Return Side</span>
                <div className="inline-flex p-0.5 rounded-full bg-[#F2EFE9] border border-[#E7E3DC]">
                  {(['left', 'right'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => updateSetup({ lReturnSide: side })}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium capitalize cursor-pointer ${
                        setup.lReturnSide === side ? 'bg-white text-[#141413] shadow-xs' : 'text-[#78716C]'
                      }`}
                    >
                      {side}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. Desktop Finish */}
          <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3.5">
            <div className="text-xs font-mono-spec uppercase tracking-wider text-[#8A5A36]">
              2. Desktop Finish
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
                        ? 'bg-[#141413] border-[#141413] text-white'
                        : 'bg-[#FAF9F6] border-[#E7E3DC] text-[#141413] hover:border-[#A8A29E]'
                    }`}
                  >
                    <span
                      className="w-9 h-9 rounded-xl border border-black/15 shrink-0"
                      style={{ backgroundColor: fin.swatchHex }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold truncate">{fin.name}</div>
                      <div className={`text-[11px] truncate ${selected ? 'text-white/70' : 'text-[#78716C]'}`}>
                        {fin.category} · {fin.thickness}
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

          {/* 3. Modular Add-Ons */}
          <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-mono-spec uppercase tracking-wider text-[#8A5A36]">
                3. Modular Add-Ons (Optional)
              </div>
              <span className="text-[11px] text-emerald-700 font-medium">Bundle pricing active</span>
            </div>

            <div className="space-y-2.5">
              {modularAddons.map((addon) => {
                const variants = parseProductVariants(addon);
                const selectedEntry = setup.addons[addon.id];
                const isMultiVariant = variants.length > 1;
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
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#141413]">{addon.name}</div>
                        <div className="text-[11px] text-[#57534E] mt-0.5">{addon.tagline}</div>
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
                      /* Clean 3-state segmented pills for Single / Dual Monitor Mounts (Zero ambiguity!) */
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
                      <div className="flex flex-wrap items-center justify-between gap-2">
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
                          className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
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

          {/* 4. Live Pricing Calculator Card */}
          <div className="rounded-3xl bg-[#141413] text-[#FAF9F6] p-6 space-y-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-white/12 pb-3.5">
              <div className="text-xs font-mono-spec uppercase tracking-wider text-[#D6B08C]">
                Live Pricing Calculator
              </div>
              <span className="text-[11px] text-white/65">{pricing.items.length} item(s)</span>
            </div>

            {/* Itemized Lines */}
            <div className="space-y-2 text-xs">
              {pricing.items.map((it) => (
                <div key={it.sku} className="flex justify-between gap-3">
                  <span className="text-white/80 truncate">{it.name}</span>
                  <span className="font-mono-spec text-white shrink-0">
                    {formatInr(it.unitPriceInr * it.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Quiet Bundle-Tier Progress Hint */}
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
          </div>
        </div>
      </div>

      {/* Slim Mobile-Only Sticky Price Bar */}
      <div className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-xl border-t border-[#E7E3DC] px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-[10px] text-[#78716C]">
            {pricing.items.length} item(s) · Incl. 18% GST
          </div>
          <div className="font-display text-lg font-bold text-[#141413]">
            {formatInr(pricing.grandTotalInclGst)}
          </div>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          className="px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
        </button>
      </div>
    </div>
  );
};
