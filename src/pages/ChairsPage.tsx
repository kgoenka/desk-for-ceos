import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Package, Ruler, ShoppingBag, Sparkles } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import {
  formatInr,
  parseProductSpecs,
  parseProductVariants,
  resolveSkuStockBadge,
} from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';

export const ChairsPage: React.FC = () => {
  const navigate = useNavigate();
  const { productsById, inventoryBySku } = useSite();
  const { includeGst, addCartItem, updateSetup } = useSetupStore();

  const chair = productsById['vantage-aero-x'];
  const variants = parseProductVariants(chair);
  const specs = parseProductSpecs(chair);

  const [heightCm, setHeightCm] = useState(178);
  const [weightKg, setWeightKg] = useState(76);
  const [selectedSku, setSelectedSku] = useState(variants[1]?.sku || variants[0]?.sku || '');

  if (!chair) return null;

  const recommendedSize: 'small' | 'regular' | 'xl' =
    heightCm <= 169 && weightKg < 90
      ? 'small'
      : heightCm >= 186 || weightKg >= 105
        ? 'xl'
        : 'regular';

  const activeVariant = variants.find((v) => v.sku === selectedSku) || variants[0];
  const stockBadge = resolveSkuStockBadge(activeVariant ? inventoryBySku[activeVariant.sku] : undefined);

  const handleApplyRecommendation = () => {
    const matchSameFinish = variants.find(
      (v) => v.sizeId === recommendedSize && activeVariant && v.colorId === activeVariant.colorId
    );
    const match = matchSameFinish || variants.find((v) => v.sizeId === recommendedSize);
    if (match) setSelectedSku(match.sku);
  };

  const sizeGuideLabel =
    recommendedSize === 'small'
      ? 'Small (≤169 cm · <90 kg)'
      : recommendedSize === 'xl'
        ? 'XL (186–205 cm · up to 160 kg)'
        : 'Regular (170–185 cm · <105 kg)';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <SeoHead />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl overflow-hidden border border-white/10 bg-[#0D1117]">
            <img
              src="/images/vantage/aero-x-chair.jpg"
              alt={chair.name}
              className="w-full aspect-[4/3] object-cover"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            {[
              ['Sculpted Wings', 'Natural shoulder freedom'],
              ['Pebble Seat Base', 'Even pressure relief'],
              ['Cold-Cure Foam', 'Medium-firm all-day'],
            ].map(([t, s]) => (
              <div key={t} className="surface-dark rounded-2xl p-4 space-y-1">
                <div className="font-semibold text-white">{t}</div>
                <div className="text-[11px] text-slate-400">{s}</div>
              </div>
            ))}
          </div>

          {/* 3-Size Ergonomic Fit Guide */}
          <div className="surface-dark rounded-2xl p-5 space-y-3">
            <div className="text-xs font-semibold text-white">AERO X Size Guide</div>
            <div className="grid grid-cols-3 gap-2.5 text-[11px]">
              {[
                ['small', 'Small', '≤ 169 cm', '< 90 kg'],
                ['regular', 'Regular', '170 – 185 cm', '< 105 kg'],
                ['xl', 'XL', '186 – 205 cm', 'Up to 160 kg'],
              ].map(([sid, title, h, w]) => (
                <div
                  key={sid}
                  className={`p-3 rounded-xl border ${
                    recommendedSize === sid
                      ? 'bg-[#E11D48]/12 border-[#E11D48]/60 text-white'
                      : 'bg-black/30 border-white/8 text-slate-400'
                  }`}
                >
                  <div className="font-bold text-white">{title}</div>
                  <div className="font-mono-spec mt-1">{h}</div>
                  <div className="text-[10px] opacity-80">{w}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-[11px] font-bold text-rose-300">
              <Sparkles className="w-3.5 h-3.5" /> PAIR WITH ANY DESK &amp; SAVE ₹4,000
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white">{chair.name}</h1>
            <p className="text-sm text-slate-400 leading-relaxed">{chair.description}</p>
          </div>

          {/* Interactive Size Recommender */}
          <div className="p-5 rounded-2xl bg-[#11151C] border border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-white">
                <Ruler className="w-4 h-4 text-rose-400" /> Find Your Chair Size
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold">
                Recommended: {sizeGuideLabel}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-slate-400">Your Height</span>
                  <strong className="text-white">{heightCm} cm</strong>
                </div>
                <input
                  type="range"
                  min={150}
                  max={205}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="w-full vantage-slider"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-slate-400">Your Weight</span>
                  <strong className="text-white">{weightKg} kg</strong>
                </div>
                <input
                  type="range"
                  min={45}
                  max={160}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full vantage-slider"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleApplyRecommendation}
              className="text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
            >
              Apply Recommended {recommendedSize.toUpperCase()} Size →
            </button>
          </div>

          {/* Variant Selector */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300">Select Size &amp; Upholstery</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {variants.map((v) => {
                const selected = v.sku === activeVariant?.sku;
                const stk = resolveSkuStockBadge(inventoryBySku[v.sku]);
                return (
                  <button
                    key={v.sku}
                    type="button"
                    onClick={() => setSelectedSku(v.sku)}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer space-y-1.5 ${
                      selected
                        ? 'bg-[#E11D48]/12 border-[#E11D48] text-white'
                        : 'bg-[#141923] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: v.swatchHex }}
                      />
                      <span className="text-xs font-bold truncate">{v.label}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-white">
                        {formatInr(v.priceInr, includeGst)}
                      </span>
                      <span className="text-slate-400">
                        {stk.status === 'low_stock' ? `${stk.availableQty} left` : 'In Stock'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price + CTAs */}
          {activeVariant && (
            <div className="p-5 rounded-2xl bg-[#11151C] border border-white/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-3xl font-bold text-white">
                    {formatInr(activeVariant.priceInr, includeGst)}
                  </div>
                  <div className="text-xs text-slate-400">
                    {activeVariant.dimensionsMetric}
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${stockBadge.colorClass}`}>
                  <Package className="w-3.5 h-3.5" /> {stockBadge.label}
                </span>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={!stockBadge.canAddToCart}
                  onClick={() =>
                    addCartItem({
                      productId: chair.id,
                      sku: activeVariant.sku,
                      name: chair.name,
                      variantLabel: activeVariant.label,
                      category: chair.category,
                      image: chair.image,
                      hsn: chair.hsn,
                      unitPriceInr: activeVariant.priceInr,
                      compareAtPriceInr: activeVariant.compareAtPriceInr,
                      quantity: 1,
                      weightKg: activeVariant.weightKg,
                    })
                  }
                  className="flex-1 py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" /> Add Chair to Cart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateSetup({ chairEnabled: true, chairSku: activeVariant.sku, step: 6 });
                    navigate('/configure');
                  }}
                  className="px-5 py-3 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold cursor-pointer"
                >
                  Bundle With Desk (−₹4,000)
                </button>
              </div>
            </div>
          )}

          {/* Specs */}
          <div className="rounded-2xl border border-white/10 overflow-hidden divide-y divide-white/8">
            {Object.entries(specs).map(([k, v]) => (
              <div key={k} className="px-4 py-2.5 bg-[#11151C] flex justify-between gap-4 text-xs">
                <span className="text-slate-400">{k}</span>
                <span className="text-white font-medium text-right flex items-center gap-1.5">
                  <Check className="w-3 h-3 text-emerald-400 shrink-0" /> {v}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
