import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Package, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import {
  formatInr,
  getMatPatternStyle,
  parseProductSpecs,
  parseProductVariants,
  resolveSkuStockBadge,
} from '../data/vantageTypes';

export const AddonDetailDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { productsById, inventoryBySku } = useSite();
  const {
    activeDetailProductId,
    openProductDetail,
    includeGst,
    addCartItem,
    setup,
    updateSetup,
    toggleAddon,
    setAddonSku,
  } = useSetupStore();

  const product = activeDetailProductId ? productsById[activeDetailProductId] : null;
  const variants = parseProductVariants(product);
  const specs = parseProductSpecs(product);
  const [selectedSku, setSelectedSku] = useState<string>('');

  useEffect(() => {
    if (variants.length > 0) {
      setSelectedSku(variants[0].sku);
    }
  }, [activeDetailProductId]);

  useEffect(() => {
    if (!activeDetailProductId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') openProductDetail(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDetailProductId, openProductDetail]);

  if (!product) return null;

  const activeVariant = variants.find((v) => v.sku === selectedSku) || variants[0];
  const inv = activeVariant ? inventoryBySku[activeVariant.sku] : undefined;
  const stockBadge = resolveSkuStockBadge(inv);
  const isDesk = product.type === 'desk';
  const isMat = product.type === 'mat';
  const isChair = product.type === 'chair';
  const matStyle = isMat && activeVariant ? getMatPatternStyle(activeVariant.patternId) : null;

  const handleEquipInBuilder = () => {
    if (!activeVariant) return;
    if (isDesk) {
      updateSetup({
        deskId: product.id,
        sizeId: (activeVariant.sizeId as any) || 'xl',
        colorId: (activeVariant.colorId as any) || 'black',
        step: 1,
      });
    } else if (isMat) {
      updateSetup({ matProductId: product.id, step: 3 });
    } else if (isChair) {
      updateSetup({ chairEnabled: true, chairSku: activeVariant.sku, step: 6 });
    } else {
      if (setup.addons[product.id]) {
        setAddonSku(product.id, activeVariant.sku);
      } else {
        toggleAddon(product.id, activeVariant.sku);
      }
      updateSetup({ step: product.category.includes('Monitor') ? 4 : 5 });
    }
    openProductDetail(null);
    navigate('/configure');
  };

  const handleAddStandalone = () => {
    if (!activeVariant || !stockBadge.canAddToCart) return;
    addCartItem({
      productId: product.id,
      sku: activeVariant.sku,
      name: product.name,
      variantLabel: activeVariant.label,
      category: product.category,
      image: product.image,
      hsn: product.hsn,
      unitPriceInr: activeVariant.priceInr,
      compareAtPriceInr: activeVariant.compareAtPriceInr,
      quantity: 1,
      weightKg: activeVariant.weightKg || 2,
    });
    openProductDetail(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
      onClick={() => openProductDetail(null)}
    >
      <div
        className="w-full max-w-lg bg-[#0E1218] border-l border-white/10 h-full overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top image / material banner */}
        <div
          className="relative h-60 bg-[#141923] shrink-0 overflow-hidden"
          style={isMat && matStyle ? { background: matStyle.background } : undefined}
        >
          {!isMat && (
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          )}
          {isMat && (
            <>
              <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-white/30 to-transparent" />
              <div className="absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-white/30 to-transparent" />
            </>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E1218] via-black/25 to-transparent" />
          <button
            type="button"
            onClick={() => openProductDetail(null)}
            aria-label="Close specifications"
            className="absolute top-4 right-4 p-2 rounded-full bg-black/60 border border-white/15 text-white hover:bg-black cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur text-[11px] font-medium text-white">
              {product.category}
            </span>
            {product.badge && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#E11D48] text-[10px] font-bold text-white tracking-wide">
                {product.badge}
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 flex-1">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-white">{product.name}</h2>
            <p className="text-sm text-rose-300 font-medium">{product.tagline}</p>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{product.description}</p>
          </div>

          {/* Pricing + live stock */}
          {activeVariant && (
            <div className="p-4 rounded-2xl bg-[#141923] border border-white/10 space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] text-slate-400">
                    Standalone Price ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                  </div>
                  <div className="flex items-baseline gap-2.5 mt-0.5">
                    <span className="font-display text-2xl font-bold text-white">
                      {formatInr(activeVariant.priceInr, includeGst)}
                    </span>
                    {activeVariant.compareAtPriceInr && activeVariant.compareAtPriceInr > activeVariant.priceInr && (
                      <span className="text-xs text-slate-500 line-through">
                        {formatInr(activeVariant.compareAtPriceInr, includeGst)}
                      </span>
                    )}
                  </div>
                </div>
                {!isDesk && activeVariant.bundlePriceInr < activeVariant.priceInr && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                    Bundle: {formatInr(activeVariant.bundlePriceInr, includeGst)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8 text-xs">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${stockBadge.colorClass}`}>
                  <Package className="w-3 h-3" /> {stockBadge.label}
                </span>
                <span className="font-mono-spec text-[11px] text-slate-500">
                  SKU: {activeVariant.sku}
                </span>
              </div>
            </div>
          )}

          {/* Variant Selector */}
          {variants.length > 1 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">Select Option / Size</div>
              <div className="grid grid-cols-1 gap-2">
                {variants.map((v) => {
                  const vStock = resolveSkuStockBadge(inventoryBySku[v.sku]);
                  const selected = v.sku === activeVariant?.sku;
                  return (
                    <button
                      key={v.sku}
                      type="button"
                      onClick={() => setSelectedSku(v.sku)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                        selected
                          ? 'bg-[#E11D48]/12 border-[#E11D48] text-white'
                          : 'bg-[#141923] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-full border border-white/20 shrink-0"
                          style={{ backgroundColor: v.swatchHex }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{v.label}</div>
                          <div className="text-[11px] text-slate-500">{v.dimensionsMetric}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-semibold">{formatInr(v.priceInr, includeGst)}</div>
                        <div className="text-[10px] text-slate-400">
                          {vStock.status === 'preorder'
                            ? 'Pre-Order'
                            : vStock.status === 'out_of_stock'
                              ? 'Sold Out'
                              : vStock.status === 'low_stock'
                                ? `${vStock.availableQty} left`
                                : 'In Stock'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compatible Desks */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">Compatible Desks</div>
            <div className="flex flex-wrap gap-1.5">
              {product.compatibleDesks.map((dId) => (
                <span
                  key={dId}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/6 border border-white/10 text-[11px] text-slate-200"
                >
                  <Check className="w-3 h-3 text-emerald-400" />
                  {dId === 'vantage-apex-pro'
                    ? 'APEX Pro'
                    : dId === 'vantage-core-evo'
                      ? 'CORE Evo'
                      : 'MONO Metal'}
                </span>
              ))}
            </div>
          </div>

          {/* Tech Specs Table */}
          {Object.keys(specs).length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Specifications</div>
              <div className="rounded-2xl border border-white/10 overflow-hidden divide-y divide-white/8">
                {Object.entries(specs).map(([k, v]) => (
                  <div key={k} className="px-4 py-2.5 bg-[#11151C] flex justify-between gap-4 text-xs">
                    <span className="text-slate-400">{k}</span>
                    <span className="text-slate-100 text-right font-medium">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action footer */}
        <div className="p-5 bg-[#0A0D12] border-t border-white/10 space-y-2.5">
          <button
            type="button"
            disabled={!stockBadge.canAddToCart}
            onClick={handleAddStandalone}
            className="w-full py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <ShoppingBag className="w-4 h-4" />
            {stockBadge.status === 'preorder'
              ? `Pre-Order · ${formatInr(activeVariant?.priceInr || 0, includeGst)}`
              : stockBadge.canAddToCart
                ? `Add to Cart · ${formatInr(activeVariant?.priceInr || 0, includeGst)}`
                : 'Currently Sold Out'}
          </button>
          <button
            type="button"
            onClick={handleEquipInBuilder}
            className="w-full py-2.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-rose-400" />
            Equip Inside Desk Configurator
          </button>
        </div>
      </div>
    </div>
  );
};
