import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { addDoc, collection } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Info,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { db } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useSetupStore, type CartItem } from '../store/useSetupStore';
import {
  evaluateBestPromo,
  formatInr,
  getMatPatternStyle,
  parseBundleDiscounts,
  parseCompatibilityRules,
  parseCustomizationSteps,
  parseProductVariants,
  resolveSkuStockBadge,
  type ChassisColorId,
  type DeskSizeId,
} from '../data/vantageTypes';
import { InteractiveDeskVisualizer } from '../components/InteractiveDeskVisualizer';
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
    setAddonQty,
    setAddonSku,
    resetSetup,
    includeGst,
    setIncludeGst,
    promoCode,
    addCartBatch,
    openProductDetail,
  } = useSetupStore();

  const [savingBuild, setSavingBuild] = useState(false);
  const [saveToast, setSaveToast] = useState<{ text: string; saved?: boolean } | null>(null);

  useEffect(() => {
    if (routeDeskId && productsById[routeDeskId]?.type === 'desk') {
      updateSetup({ deskId: routeDeskId });
    }
  }, [routeDeskId, productsById, updateSetup]);

  const steps = useMemo(() => parseCustomizationSteps(customizationConfig), [customizationConfig]);
  const rules = useMemo(() => parseCompatibilityRules(customizationConfig), [customizationConfig]);
  const discounts = useMemo(() => parseBundleDiscounts(customizationConfig), [customizationConfig]);

  const desks = products.filter((p) => p.type === 'desk' && p.active);
  const mats = products.filter((p) => p.type === 'mat' && p.active);
  const armAndRiserAddons = products.filter(
    (p) => p.type === 'accessory' && p.active && (p.category === 'Monitor Arms & Lighting' || p.id === 'elevatedeck-riser')
  );
  const ecosystemAddons = products.filter(
    (p) => p.type === 'accessory' && p.active && p.category !== 'Monitor Arms & Lighting' && p.id !== 'elevatedeck-riser'
  );
  const chairProduct = productsById['vantage-aero-x'];
  const chairVariants = parseProductVariants(chairProduct);

  const deskProduct = productsById[setup.deskId] || desks[0];
  const deskVariants = parseProductVariants(deskProduct);
  const activeDeskVar =
    deskVariants.find((v) => v.sizeId === setup.sizeId && v.colorId === setup.colorId) ||
    deskVariants.find((v) => v.sizeId === setup.sizeId) ||
    deskVariants[0];
  const deskStock = resolveSkuStockBadge(activeDeskVar ? inventoryBySku[activeDeskVar.sku] : undefined);

  const matAllowed = rules.fluxpadAllowedDesks.includes(setup.deskId);
  const whiteAllowed = rules.whiteChassisAllowedDesks.includes(setup.deskId);

  const matProduct = matAllowed && setup.matProductId ? productsById[setup.matProductId] : undefined;
  const activeMatVar = matProduct
    ? parseProductVariants(matProduct).find((v) => v.sizeId === setup.sizeId) || parseProductVariants(matProduct)[0]
    : undefined;

  const activeChairVar =
    setup.chairEnabled && chairProduct
      ? chairVariants.find((v) => v.sku === setup.chairSku) || chairVariants[0]
      : undefined;

  // Enforce monitor arm capacity & laptop mount dependency warnings
  const maxArms = rules.maxMonitorArmsBySize[setup.sizeId] ?? 2;
  const equippedArmQty = Object.values(setup.addons).reduce((sum, entry) => {
    if (['orbitarm-single', 'orbitarm-dual', 'orbitarm-heavy-duty', 'orbitstack-vertical-quad'].includes(entry.productId)) {
      return sum + entry.qty;
    }
    return sum;
  }, 0);
  const hasLaptopMount = Boolean(setup.addons['orbitpod-laptop-mount']);
  const laptopRequirementMet = rules.laptopMountRequiresAnyArm.some((id) => Boolean(setup.addons[id]));

  // Calculate complete itemized BOM + bundle discounts + promo tier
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
        variantLabel: activeDeskVar.label,
        category: deskProduct.category,
        image: deskProduct.image,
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

    if (matProduct && activeMatVar) {
      const unitP = discounts.useBundlePriceInConfigurator ? activeMatVar.bundlePriceInr : activeMatVar.priceInr;
      items.push({
        productId: matProduct.id,
        sku: activeMatVar.sku,
        name: matProduct.name,
        variantLabel: activeMatVar.label,
        category: matProduct.category,
        image: matProduct.image,
        hsn: matProduct.hsn,
        unitPriceInr: unitP,
        compareAtPriceInr: activeMatVar.priceInr,
        quantity: 1,
        weightKg: activeMatVar.weightKg,
        bundleSource: 'configurator',
      });
      standaloneTotal += activeMatVar.priceInr;
      bundleTotal += unitP;
      totalWeightKg += activeMatVar.weightKg;
    }

    Object.values(setup.addons).forEach((entry) => {
      const p = productsById[entry.productId];
      if (!p) return;
      // Skip L-Wing if desk changed away from mono-metal
      if (p.id === 'l-wing-extension' && !rules.lWingAllowedDesks.includes(setup.deskId)) return;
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

    if (chairProduct && activeChairVar) {
      const unitP = Math.max(0, activeChairVar.priceInr - discounts.chairComboExtraDiscountInr);
      items.push({
        productId: chairProduct.id,
        sku: activeChairVar.sku,
        name: chairProduct.name,
        variantLabel: `${activeChairVar.label} (Chair Combo)`,
        category: chairProduct.category,
        image: chairProduct.image,
        hsn: chairProduct.hsn,
        unitPriceInr: unitP,
        compareAtPriceInr: activeChairVar.priceInr,
        quantity: 1,
        weightKg: activeChairVar.weightKg,
        bundleSource: 'chair-combo',
      });
      standaloneTotal += activeChairVar.priceInr;
      bundleTotal += unitP;
      totalWeightKg += activeChairVar.weightKg;
    }

    const promoEval = evaluateBestPromo(bundleTotal, promotions, promoCode);
    const bundleSavings = Math.max(0, standaloneTotal - bundleTotal);

    return {
      items,
      standaloneTotal,
      bundleTotal,
      bundleSavings,
      promoEval,
      netAfterPromo: Math.max(0, bundleTotal - promoEval.discountInr),
      totalWeightKg,
    };
  }, [deskProduct, activeDeskVar, matProduct, activeMatVar, setup.addons, chairProduct, activeChairVar, discounts, promotions, promoCode, productsById, rules, setup.deskId]);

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
        title: `${deskProduct?.name || 'VANTAGE Desk'} — ${setup.sizeId.toUpperCase()} (${setup.colorId})`.slice(0, 160),
        pillar: setup.deskId,
        summary: `${pricing.items.length} items · ${pricing.totalWeightKg.toFixed(1)} kg`,
        configJson: JSON.stringify(setup).slice(0, 24000),
        subtotalInr: pricing.bundleTotal,
        totalInclGstInr: Math.round(pricing.netAfterPromo * 1.18),
        createdAt: new Date().toISOString(),
      });
      setSaveToast({ text: 'Saved to your Orders & Saved Setups.', saved: true });
    } catch (err: any) {
      setSaveToast({ text: err?.message || 'Sign in with Google to save your setup.' });
    } finally {
      setSavingBuild(false);
    }
  };

  const handleAddSetupToCart = () => {
    if (pricing.items.length === 0) return;
    addCartBatch(pricing.items);
  };

  const availableSizesForDesk: DeskSizeId[] = Array.from(
    new Set(deskVariants.map((v) => v.sizeId as DeskSizeId))
  );

  const activeStepMeta = steps.find((s) => s.step === setup.step) || steps[0];

  const applyStarterPreset = (preset: 'pure' | 'executive' | 'creator' | 'command') => {
    if (preset === 'pure') {
      updateSetup({
        deskId: 'vantage-apex-pro',
        sizeId: 'xl',
        colorId: 'black',
        matProductId: null,
        addons: {},
        chairEnabled: false,
        step: 1,
      });
    } else if (preset === 'executive') {
      updateSetup({
        deskId: 'vantage-apex-pro',
        sizeId: 'xl',
        colorId: 'black',
        matProductId: 'fluxpad-obsidian-leatherette',
        addons: {
          'orbitarm-dual': { productId: 'orbitarm-dual', sku: 'ORB-2-BLK', qty: 1 },
          'elevatedeck-riser': { productId: 'elevatedeck-riser', sku: 'ELV-RISER-BLK', qty: 1 },
          'lumaarc-light-bar': { productId: 'lumaarc-light-bar', sku: 'LUM-BAR', qty: 1 },
          'maglink-bundle-xl': { productId: 'maglink-bundle-xl', sku: 'MGL-XL-BLK', qty: 1 },
        },
        chairEnabled: false,
      });
    } else if (preset === 'creator') {
      updateSetup({
        deskId: 'vantage-apex-pro',
        sizeId: 'xl',
        colorId: 'black',
        matProductId: 'fluxpad-forged-carbon',
        addons: {
          'orbitarm-heavy-duty': { productId: 'orbitarm-heavy-duty', sku: 'ORB-HD-BLK', qty: 1 },
          'voxarm-boom': { productId: 'voxarm-boom', sku: 'VOX-MIC', qty: 1 },
          'acoustimount-speakers': { productId: 'acoustimount-speakers', sku: 'ACO-SPK', qty: 1 },
          'chromastrip-rgb': { productId: 'chromastrip-rgb', sku: 'CHR-RGB', qty: 1 },
        },
        chairEnabled: false,
      });
    } else {
      updateSetup({
        deskId: 'vantage-apex-pro',
        sizeId: 'xl',
        colorId: 'black',
        matProductId: 'fluxpad-obsidian-leatherette',
        addons: {
          'orbitarm-dual': { productId: 'orbitarm-dual', sku: 'ORB-2-BLK', qty: 1 },
          'elevatedeck-riser': { productId: 'elevatedeck-riser', sku: 'ELV-RISER-BLK', qty: 1 },
          'lumaarc-light-bar': { productId: 'lumaarc-light-bar', sku: 'LUM-BAR', qty: 1 },
          'vaultmount-pc-mount': { productId: 'vaultmount-pc-mount', sku: 'VLT-PC', qty: 1 },
          'maghook-headphone': { productId: 'maghook-headphone', sku: 'MHK-HP-BLK', qty: 1 },
          'chromastrip-rgb': { productId: 'chromastrip-rgb', sku: 'CHR-RGB', qty: 1 },
        },
        chairEnabled: true,
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-32 space-y-6">
      <SeoHead />

      {/* Top Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="text-xs font-mono-spec uppercase tracking-widest text-rose-400">
            Interactive Studio Configurator
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            Build Your {deskProduct?.name || 'VANTAGE Setup'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Begin with the pure steel table, then snap on only the modular accessories you need.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setIncludeGst(!includeGst)}
            className="px-3.5 py-2 rounded-full border border-white/15 bg-white/5 text-slate-200 cursor-pointer"
          >
            {includeGst ? 'Incl. 18% GST' : 'Excl. GST'}
          </button>
          <button
            type="button"
            onClick={resetSetup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-white/15 text-slate-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Start Bare
          </button>
        </div>
      </div>

      {/* Quick Starter Presets */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 mr-1">Quick Presets:</span>
        {(
          [
            ['pure', '01 · Pure Table'],
            ['executive', '02 · Executive Focus'],
            ['creator', '03 · Creator Studio'],
            ['command', '04 · Ultimate Command'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => applyStarterPreset(id)}
            className="px-3 py-1.5 rounded-full bg-[#11151C] border border-white/12 text-slate-300 hover:text-white hover:border-[#E11D48]/60 transition cursor-pointer"
          >
            {label}
          </button>
        ))}
      </div>

      {saveToast && (
        <div className="px-4 py-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 font-medium flex flex-wrap items-center justify-between gap-2">
          <span>{saveToast.text}</span>
          {saveToast.saved && (
            <Link to="/orders" className="underline font-semibold text-white">
              View Saved Setups →
            </Link>
          )}
        </div>
      )}

      {/* Main Split Configurator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sticky Visualizer */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <InteractiveDeskVisualizer
            setup={setup}
            deskProduct={deskProduct}
            matProduct={matProduct}
            stockBadge={deskStock}
            totalWeightKg={pricing.totalWeightKg}
            bundleSavingsInr={pricing.bundleSavings}
            onUpdateSetup={updateSetup}
          />

          {/* Compatibility Warning Strip if any */}
          {hasLaptopMount && !laptopRequirementMet && (
            <div className="p-3.5 rounded-2xl bg-amber-500/12 border border-amber-500/35 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                OrbitPod™ Laptop Mount requires an OrbitArm™ Single or Dual Monitor Arm.
              </span>
              <button
                type="button"
                onClick={() => toggleAddon('orbitarm-single', setup.colorId === 'white' ? 'ORB-1-WHT' : 'ORB-1-BLK')}
                className="px-3 py-1 rounded-full bg-amber-400 text-black font-bold text-[11px] cursor-pointer"
              >
                + Pair OrbitArm Single
              </button>
            </div>
          )}

          {equippedArmQty > maxArms && (
            <div className="p-3.5 rounded-2xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                You have {equippedArmQty} monitor arms selected; {setup.sizeId.toUpperCase()} comfortably fits up to {maxArms} clamp arm(s). Consider upgrading desk size.
              </span>
            </div>
          )}
        </div>

        {/* Right 6-Step Builder Panel */}
        <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#11151C] p-5 sm:p-6 space-y-5">
          {/* Progress Bar + Clickable Step Pills */}
          <div className="space-y-3 border-b border-white/10 pb-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                Step {setup.step} of {steps.length}
              </span>
              <span className="font-mono-spec text-slate-400">
                {Math.round((setup.step / steps.length) * 100)}% Complete
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#E11D48] rounded-full transition-all duration-300"
                style={{ width: `${(setup.step / steps.length) * 100}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {steps.map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => updateSetup({ step: s.step as any })}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                    setup.step === s.step
                      ? 'bg-[#E11D48] text-white'
                      : setup.step > s.step
                        ? 'bg-white/12 text-white'
                        : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {s.step}. {s.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Step Heading */}
          {activeStepMeta && (
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold text-white">{activeStepMeta.title}</h2>
              <p className="text-xs text-slate-400">{activeStepMeta.subtitle}</p>
            </div>
          )}

          {/* STEP 1: Desk Model & Size */}
          {setup.step === 1 && (
            <div className="space-y-5 animate-step-in">
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  1A. Desk Model
                </div>
                {desks.map((d) => {
                  const selected = setup.deskId === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => updateSetup({ deskId: d.id })}
                      className={`w-full p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-[#E11D48]/12 border-[#E11D48] text-white'
                          : 'bg-[#171C26] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">{d.name}</span>
                          {d.badge && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E11D48] text-[9px] font-bold text-white">
                              {d.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{d.tagline}</div>
                      </div>
                      <div className="text-xs font-bold shrink-0">
                        {formatInr(d.basePriceInr, includeGst)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  1B. Desk Size ({availableSizesForDesk.length} Available)
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {availableSizesForDesk.map((sid) => {
                    const v =
                      deskVariants.find((x) => x.sizeId === sid && x.colorId === setup.colorId) ||
                      deskVariants.find((x) => x.sizeId === sid);
                    if (!v) return null;
                    const stk = resolveSkuStockBadge(inventoryBySku[v.sku]);
                    const selected = setup.sizeId === sid;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => updateSetup({ sizeId: sid })}
                        className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                          selected
                            ? 'bg-[#E11D48]/15 border-[#E11D48] text-white'
                            : 'bg-[#171C26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-bold uppercase">{sid}</div>
                        <div className="text-[11px] font-mono-spec text-slate-400 mt-0.5">
                          {v.dimensionsMetric.replace(' × 20 mm', '')}
                        </div>
                        <div className="text-xs font-semibold text-white mt-1.5">
                          {formatInr(v.priceInr, includeGst)}
                        </div>
                        <div className="text-[10px] text-emerald-400 mt-0.5">
                          {stk.status === 'low_stock' ? `${stk.availableQty} left` : 'In Stock'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Chassis Color */}
          {setup.step === 2 && (
            <div className="space-y-3 animate-step-in">
              {(
                [
                  ['black', 'Obsidian Stealth Black', 'Micro-textured anti-glare matte black SPCC steel.', '#181B22', true],
                  ['white', 'Arctic Pure White', 'Minimalist pure matte white powder-coat (+₹2,000).', '#EAECEF', whiteAllowed],
                ] as Array<[ChassisColorId, string, string, string, boolean]>
              ).map(([cid, label, desc, hex, allowed]) => {
                const active = setup.colorId === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    disabled={!allowed}
                    onClick={() => updateSetup({ colorId: cid })}
                    className={`w-full p-4 rounded-2xl border text-left flex items-center gap-3.5 transition ${
                      !allowed
                        ? 'opacity-45 cursor-not-allowed bg-[#141923] border-white/5'
                        : active
                          ? 'bg-[#E11D48]/12 border-[#E11D48] text-white cursor-pointer'
                          : 'bg-[#171C26] border-white/10 text-slate-200 hover:border-white/25 cursor-pointer'
                    }`}
                  >
                    <span
                      className="w-11 h-11 rounded-xl border border-white/20 shrink-0"
                      style={{ backgroundColor: hex }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold">{label}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {allowed ? desc : 'Exclusive to VANTAGE APEX Pro.'}
                      </div>
                    </div>
                    {active && <Check className="w-5 h-5 text-rose-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* STEP 3: FluxPad™ Magnetic Desk Mat */}
          {setup.step === 3 && (
            <div className="space-y-3 animate-step-in max-h-[420px] overflow-y-auto pr-1">
              {!matAllowed ? (
                <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-xs text-amber-200 space-y-2">
                  <div className="font-bold">Full-Top FluxPad™ Not Used on CORE Evo</div>
                  <p>
                    VANTAGE CORE Evo features a built-in soft-touch ultra-matte laminate desktop with dedicated magnetic zones, so no separate full-top magnetic mat is needed.
                  </p>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => updateSetup({ matProductId: null })}
                    className={`w-full p-3 rounded-2xl border text-left text-xs transition cursor-pointer ${
                      !setup.matProductId
                        ? 'bg-[#E11D48]/12 border-[#E11D48] text-white font-semibold'
                        : 'bg-[#171C26] border-white/10 text-slate-300'
                    }`}
                  >
                    No FluxPad™ Mat (Bare Magnetic Steel Surface)
                  </button>
                  {mats.map((m) => {
                    const v =
                      parseProductVariants(m).find((x) => x.sizeId === setup.sizeId) ||
                      parseProductVariants(m)[0];
                    if (!v) return null;
                    const style = getMatPatternStyle(v.patternId);
                    const selected = setup.matProductId === m.id;
                    const pToShow = discounts.useBundlePriceInConfigurator ? v.bundlePriceInr : v.priceInr;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateSetup({ matProductId: m.id })}
                        className={`w-full p-3 rounded-2xl border text-left flex items-center gap-3 transition cursor-pointer ${
                          selected
                            ? 'bg-[#E11D48]/12 border-[#E11D48] text-white'
                            : 'bg-[#171C26] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div
                          className="w-14 h-10 rounded-lg border border-white/20 shrink-0"
                          style={{ background: style.background }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold truncate">
                            {m.name.replace('FluxPad™ ', '')}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {m.badge} · Sized for {setup.sizeId.toUpperCase()}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-bold text-white">
                            {formatInr(pToShow, includeGst)}
                          </div>
                          {pToShow < v.priceInr && (
                            <div className="text-[10px] text-slate-500 line-through">
                              {formatInr(v.priceInr, includeGst)}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          )}

          {/* STEP 4 & STEP 5: Add-On Pickers */}
          {(setup.step === 4 || setup.step === 5) && (
            <div className="space-y-3 animate-step-in max-h-[440px] overflow-y-auto pr-1">
              {(setup.step === 4 ? armAndRiserAddons : ecosystemAddons).map((p) => {
                const variants = parseProductVariants(p);
                const selectedEntry = setup.addons[p.id];
                const defaultVar =
                  variants.find((x) => x.colorId === setup.colorId) || variants[0];
                const currentVar = selectedEntry
                  ? variants.find((x) => x.sku === selectedEntry.sku) || defaultVar
                  : defaultVar;
                if (!currentVar) return null;

                const isLWingBlocked =
                  p.id === 'l-wing-extension' && !rules.lWingAllowedDesks.includes(setup.deskId);
                const stk = resolveSkuStockBadge(inventoryBySku[currentVar.sku]);
                const bundlePrice = discounts.useBundlePriceInConfigurator
                  ? currentVar.bundlePriceInr
                  : currentVar.priceInr;

                return (
                  <div
                    key={p.id}
                    className={`p-3.5 rounded-2xl border space-y-2.5 transition ${
                      isLWingBlocked
                        ? 'opacity-45 bg-[#141923] border-white/5'
                        : selectedEntry
                          ? 'bg-[#E11D48]/10 border-[#E11D48]/70'
                          : 'bg-[#171C26] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-white">{p.name}</span>
                          {p.badge && (
                            <span className="px-1.5 py-0.5 rounded bg-white/15 text-[9px] font-bold text-white">
                              {p.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {isLWingBlocked ? 'Compatible with VANTAGE MONO Metal only.' : p.tagline}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openProductDetail(p.id)}
                        title="View Specs"
                        className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer shrink-0"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <div className="text-xs font-bold text-white">
                          +{formatInr(bundlePrice, includeGst)}
                        </div>
                        {bundlePrice < currentVar.priceInr && (
                          <div className="text-[10px] text-slate-500 line-through">
                            {formatInr(currentVar.priceInr, includeGst)}
                          </div>
                        )}
                        <span className="text-[10px] text-emerald-400">
                          {stk.status === 'preorder' ? 'Pre-Order' : stk.status === 'low_stock' ? `${stk.availableQty} left` : 'In Stock'}
                        </span>
                      </div>

                      {!isLWingBlocked && (
                        <div className="flex items-center gap-1.5">
                          {variants.length > 1 && (
                            <select
                              value={currentVar.sku}
                              onChange={(e) => setAddonSku(p.id, e.target.value)}
                              className="px-2 py-1 rounded-lg bg-black/50 border border-white/15 text-[10px] text-slate-200"
                            >
                              {variants.map((v) => (
                                <option key={v.sku} value={v.sku}>
                                  {v.label.replace('Obsidian Stealth ', '').replace('Arctic Pure ', '')}
                                </option>
                              ))}
                            </select>
                          )}
                          {selectedEntry ? (
                            <div className="inline-flex items-center gap-1 rounded-full bg-black/50 border border-[#E11D48] p-0.5">
                              <button
                                type="button"
                                onClick={() => setAddonQty(p.id, currentVar.sku, selectedEntry.qty - 1)}
                                className="p-1 text-white cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-[11px] font-mono-spec px-1 text-white">{selectedEntry.qty}</span>
                              <button
                                type="button"
                                onClick={() => setAddonQty(p.id, currentVar.sku, selectedEntry.qty + 1)}
                                className="p-1 text-white cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!stk.canAddToCart}
                              onClick={() => toggleAddon(p.id, currentVar.sku)}
                              className="px-3 py-1 rounded-full bg-white text-[#090B0E] text-[11px] font-bold hover:bg-slate-200 cursor-pointer"
                            >
                              Add
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* STEP 6: Pair Chair & Review */}
          {setup.step === 6 && (
            <div className="space-y-4 animate-step-in">
              {chairProduct && (
                <div
                  className={`p-4 rounded-2xl border space-y-3 ${
                    setup.chairEnabled
                      ? 'bg-[#E11D48]/10 border-[#E11D48]'
                      : 'bg-[#171C26] border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-300">
                        <Sparkles className="w-3 h-3" /> SAVE ₹{discounts.chairComboExtraDiscountInr.toLocaleString('en-IN')}
                      </div>
                      <div className="font-display text-sm font-bold text-white mt-0.5">
                        {chairProduct.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Sculpted backrest · Cold-cure foam · Magnetic pillow
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateSetup({ chairEnabled: !setup.chairEnabled })}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                        setup.chairEnabled
                          ? 'bg-[#E11D48] text-white'
                          : 'bg-white text-[#090B0E]'
                      }`}
                    >
                      {setup.chairEnabled ? 'Added ✓' : 'Add Chair'}
                    </button>
                  </div>

                  {setup.chairEnabled && (
                    <select
                      value={setup.chairSku}
                      onChange={(e) => updateSetup({ chairSku: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                    >
                      {chairVariants.map((cv) => (
                        <option key={cv.sku} value={cv.sku}>
                          {cv.label} — {formatInr(cv.priceInr - discounts.chairComboExtraDiscountInr, includeGst)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Itemized BOM Review */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">
                  Your Complete Setup ({pricing.items.length} Items)
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0B0E14] divide-y divide-white/8 max-h-52 overflow-y-auto">
                  {pricing.items.map((it) => (
                    <div key={it.sku} className="px-3.5 py-2.5 flex justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="text-white font-medium truncate">
                          {it.quantity}× {it.name}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono-spec truncate">
                          {it.sku} · {it.variantLabel}
                        </div>
                      </div>
                      <span className="font-semibold text-white shrink-0">
                        {formatInr(it.unitPriceInr * it.quantity, includeGst)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step Navigation Footer */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={setup.step === 1}
              onClick={() => updateSetup({ step: Math.max(1, setup.step - 1) as any })}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-white/15 text-xs font-semibold text-slate-200 disabled:opacity-35 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            {setup.step < 6 ? (
              <button
                type="button"
                onClick={() => updateSetup({ step: Math.min(6, setup.step + 1) as any })}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold cursor-pointer"
              >
                Next: {steps[setup.step]?.shortLabel || 'Continue'} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAddSetupToCart}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Add Setup to Cart
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Summary Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#0A0D12]/95 backdrop-blur-xl border-t border-white/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="font-display text-xl sm:text-2xl font-bold text-white">
                {formatInr(pricing.netAfterPromo, includeGst)}
              </span>
              <span className="text-[11px] text-slate-400">
                {includeGst ? 'Incl. 18% GST' : 'Excl. GST'}
              </span>
              {pricing.bundleSavings + pricing.promoEval.discountInr > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                  Saving {formatInr(pricing.bundleSavings + pricing.promoEval.discountInr)}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {pricing.promoEval.nextTier
                ? `Add ${formatInr(pricing.promoEval.amountToNextTier)} more for ${formatInr(pricing.promoEval.nextTier.discountValue)} OFF (${pricing.promoEval.nextTier.code})`
                : pricing.promoEval.appliedPromo
                  ? `Promo applied: ${pricing.promoEval.appliedPromo.code}`
                  : `${pricing.items.length} items · Free insured shipping`}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={savingBuild}
              onClick={handleSaveSetup}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              {savingBuild ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bookmark className="w-3.5 h-3.5 text-rose-400" />}
              Save Setup
            </button>
            <button
              type="button"
              onClick={handleAddSetupToCart}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs sm:text-sm font-bold shadow-lg shadow-rose-950/50 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              Add Complete Setup ({pricing.items.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
