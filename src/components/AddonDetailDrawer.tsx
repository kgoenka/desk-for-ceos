import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Package, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import {
  formatInr,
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

  const handleEquipInBuilder = () => {
    if (!activeVariant) return;
    if (!isDesk) {
      if (setup.addons[product.id]) {
        setAddonSku(product.id, activeVariant.sku);
      } else {
        toggleAddon(product.id, activeVariant.sku);
      }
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
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs"
      onClick={() => openProductDetail(null)}
    >
      <div
        className="w-full max-w-lg bg-[#FAF9F6] border-l border-[#E7E3DC] h-full overflow-y-auto flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-64 bg-[#EAE6DF] shrink-0 overflow-hidden">
          <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={() => openProductDetail(null)}
            aria-label="Close specifications"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/90 border border-[#E7E3DC] text-[#141413] hover:bg-white cursor-pointer shadow-sm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#8A5A36]">
              {product.category}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#141413]">{product.name}</h2>
            <p className="text-sm text-[#57534E] leading-relaxed">{product.description}</p>
          </div>

          {activeVariant && (
            <div className="p-4 rounded-2xl bg-white border border-[#E7E3DC] space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] text-[#78716C]">
                    Standalone Price ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
                  </div>
                  <div className="font-display text-2xl font-bold text-[#141413] mt-0.5">
                    {formatInr(activeVariant.priceInr, includeGst)}
                  </div>
                </div>
                {!isDesk && activeVariant.bundlePriceInr < activeVariant.priceInr && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                    With Desk: {formatInr(activeVariant.bundlePriceInr, includeGst)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F0ECE4] text-xs">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${stockBadge.colorClass}`}>
                  <Package className="w-3 h-3" /> {stockBadge.label}
                </span>
                <span className="font-mono-spec text-[11px] text-[#78716C]">SKU: {activeVariant.sku}</span>
              </div>
            </div>
          )}

          {variants.length > 1 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#141413]">Select Option</div>
              <div className="grid grid-cols-1 gap-2">
                {variants.map((v) => {
                  const selected = v.sku === activeVariant?.sku;
                  return (
                    <button
                      key={v.sku}
                      type="button"
                      onClick={() => setSelectedSku(v.sku)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                        selected
                          ? 'bg-[#141413] border-[#141413] text-white'
                          : 'bg-white border-[#E7E3DC] text-[#141413] hover:border-[#A8A29E]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{v.label}</div>
                        <div className={`text-[11px] ${selected ? 'text-white/70' : 'text-[#78716C]'}`}>
                          {v.dimensionsMetric}
                        </div>
                      </div>
                      <span className="text-xs font-bold shrink-0">{formatInr(v.priceInr, includeGst)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {Object.keys(specs).length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#141413]">Specifications</div>
              <div className="rounded-2xl border border-[#E7E3DC] bg-white overflow-hidden divide-y divide-[#F0ECE4]">
                {Object.entries(specs).map(([k, v]) => (
                  <div key={k} className="px-4 py-2.5 flex justify-between gap-4 text-xs">
                    <span className="text-[#78716C]">{k}</span>
                    <span className="text-[#141413] text-right font-medium inline-flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-emerald-700 shrink-0" /> {v}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-5 bg-white border-t border-[#E7E3DC] space-y-2">
          <button
            type="button"
            disabled={!stockBadge.canAddToCart}
            onClick={handleEquipInBuilder}
            className="w-full py-3 rounded-full bg-[#141413] hover:bg-[#292524] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Add Inside Desk Customizer
          </button>
          <button
            type="button"
            disabled={!stockBadge.canAddToCart}
            onClick={handleAddStandalone}
            className="w-full py-2.5 rounded-full border border-[#D4CEC4] bg-[#FAF9F6] hover:bg-[#F2EFE9] text-[#141413] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Add Standalone · {formatInr(activeVariant?.priceInr || 0, includeGst)}
          </button>
        </div>
      </div>
    </div>
  );
};
