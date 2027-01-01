import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Package, RotateCcw, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import {
  formatInr,
  getMatPatternStyle,
  parseProductVariants,
  resolveSkuStockBadge,
} from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';

export const AccessoriesStorePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCat = searchParams.get('cat') || 'all';

  const { products, inventoryBySku } = useSite();
  const { includeGst, openProductDetail, addCartItem } = useSetupStore();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(urlCat);
  const [deskFilter, setDeskFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'preorder'>('all');

  useEffect(() => {
    setCategoryFilter(urlCat);
  }, [urlCat]);

  const allCatalogItems = useMemo(
    () => products.filter((p) => (p.type === 'mat' || p.type === 'accessory') && p.active),
    [products]
  );

  const categoryCounts = useMemo(() => {
    const countFor = (needle: string) =>
      needle === 'all'
        ? allCatalogItems.length
        : allCatalogItems.filter((p) => p.category.toLowerCase().includes(needle.toLowerCase())).length;
    return {
      all: countFor('all'),
      FluxPad: countFor('FluxPad'),
      Monitor: countFor('Monitor'),
      Mounts: countFor('Mounts'),
      Cable: countFor('Cable'),
    };
  }, [allCatalogItems]);

  const items = useMemo(() => {
    return allCatalogItems.filter((p) => {
      if (categoryFilter !== 'all' && !p.category.toLowerCase().includes(categoryFilter.toLowerCase())) {
        return false;
      }
      if (deskFilter !== 'all' && !p.compatibleDesks.includes(deskFilter)) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.tagline.toLowerCase().includes(q) &&
          !p.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (stockFilter !== 'all') {
        const firstVar = parseProductVariants(p)[0];
        const stk = resolveSkuStockBadge(firstVar ? inventoryBySku[firstVar.sku] : undefined);
        if (stockFilter === 'in_stock' && stk.status === 'out_of_stock') return false;
        if (stockFilter === 'preorder' && stk.status !== 'preorder') return false;
      }
      return true;
    });
  }, [allCatalogItems, categoryFilter, deskFilter, query, stockFilter, inventoryBySku]);

  const handleSelectCategory = (cat: string) => {
    setCategoryFilter(cat);
    if (cat === 'all') {
      searchParams.delete('cat');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ cat }, { replace: true });
    }
  };

  const resetFilters = () => {
    setQuery('');
    setDeskFilter('all');
    setStockFilter('all');
    handleSelectCategory('all');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <SeoHead />

      <div className="space-y-3 border-b border-white/10 pb-8">
        <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
          Modular Magnetic Ecosystem
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white">
          FluxPad™ Mats &amp; Desk Add-Ons
        </h1>
        <p className="text-sm text-slate-400 max-w-2xl">
          Every module snaps or clamps cleanly onto VANTAGE metal desks — click any item for full specs, finish options, live inventory, and instant bundle pricing.
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2 text-xs">
        {(
          [
            ['all', `All (${categoryCounts.all})`],
            ['FluxPad', `FluxPad™ Mats (${categoryCounts.FluxPad})`],
            ['Monitor', `Monitor Arms & Light (${categoryCounts.Monitor})`],
            ['Mounts', `Mounts & Risers (${categoryCounts.Mounts})`],
            ['Cable', `Cable & Smart RGB (${categoryCounts.Cable})`],
          ] as const
        ).map(([key, label]) => {
          const active = categoryFilter.toLowerCase() === key.toLowerCase();
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectCategory(key)}
              className={`px-4 py-2 rounded-full border font-medium transition cursor-pointer ${
                active
                  ? 'bg-[#E11D48] text-white border-[#E11D48]'
                  : 'bg-[#11151C] border-white/12 text-slate-300 hover:text-white hover:border-white/25'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Search + Secondary Filters Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mats, monitor arms, PC mount, RGB..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#11151C] border border-white/12 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E11D48]"
          />
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <select
            value={deskFilter}
            onChange={(e) => setDeskFilter(e.target.value)}
            className="px-4 py-2.5 rounded-full bg-[#11151C] border border-white/12 text-slate-200"
          >
            <option value="all">Any VANTAGE Desk</option>
            <option value="vantage-apex-pro">Compatible: APEX Pro</option>
            <option value="vantage-core-evo">Compatible: CORE Evo</option>
            <option value="vantage-mono-metal">Compatible: MONO Metal</option>
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as any)}
            className="px-4 py-2.5 rounded-full bg-[#11151C] border border-white/12 text-slate-200"
          >
            <option value="all">All Availability</option>
            <option value="in_stock">In Stock</option>
            <option value="preorder">Pre-Order</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-xs text-slate-400">
        Showing <strong className="text-white">{items.length}</strong> modular accessories &amp; desk mats
      </div>

      {/* Empty State or Product Grid */}
      {items.length === 0 ? (
        <div className="p-12 rounded-3xl surface-dark text-center space-y-4">
          <div className="text-base font-display font-bold text-white">No matching add-ons found</div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Try clearing your search term or switching desk compatibility filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#E11D48] text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((p) => {
            const v = parseProductVariants(p)[0];
            const stk = resolveSkuStockBadge(v ? inventoryBySku[v.sku] : undefined);
            const isMat = p.type === 'mat';
            const matStyle = isMat && v ? getMatPatternStyle(v.patternId) : null;

            return (
              <div
                key={p.id}
                className="surface-dark surface-dark-hover rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => openProductDetail(p.id)}
                  className="text-left cursor-pointer"
                >
                  {isMat && matStyle ? (
                    <div
                      className="relative h-44 p-4 flex flex-col justify-between overflow-hidden border-b border-white/10"
                      style={{ background: matStyle.background }}
                    >
                      {/* Brushed Aluminum Magnetic End Sleeves */}
                      <div className="absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-white/25 to-transparent" />
                      <div className="absolute inset-y-0 right-0 w-2 bg-gradient-to-l from-white/25 to-transparent" />
                      <div className="flex items-center justify-between">
                        {p.badge ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur border border-white/15 text-[10px] font-semibold text-white">
                            {p.badge}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="px-2 py-0.5 rounded bg-black/60 text-[9px] font-mono-spec text-slate-200">
                          4 SIZES
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {matStyle.accentLine && (
                          <div
                            className="h-0.5 w-14 rounded-full"
                            style={{ backgroundColor: matStyle.accentLine }}
                          />
                        )}
                        <div className="text-[10px] font-mono-spec uppercase tracking-widest text-white/80 drop-shadow">
                          FluxPad™ Magnetic Surface
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-44 bg-black overflow-hidden">
                      <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                      {p.badge && (
                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur border border-white/15 text-[10px] font-semibold text-white">
                          {p.badge}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="p-4 space-y-1.5">
                    <div className="text-[10px] font-mono-spec text-slate-500 uppercase">{p.category}</div>
                    <h2 className="font-display text-sm font-bold text-white leading-snug">{p.name}</h2>
                    <p className="text-[11px] text-slate-400 line-clamp-2">{p.tagline}</p>
                  </div>
                </button>

                <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-white">
                        {formatInr(v?.priceInr || p.basePriceInr, includeGst)}
                      </div>
                      {v && v.bundlePriceInr < v.priceInr && (
                        <div className="text-[10px] text-emerald-400">
                          Bundle: {formatInr(v.bundlePriceInr, includeGst)}
                        </div>
                      )}
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-medium ${stk.colorClass}`}>
                      <Package className="w-2.5 h-2.5" />
                      {stk.status === 'preorder'
                        ? 'Pre-Order'
                        : stk.status === 'low_stock'
                          ? `${stk.availableQty} left`
                          : stk.status === 'out_of_stock'
                            ? 'Sold Out'
                            : 'In Stock'}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openProductDetail(p.id)}
                      className="flex-1 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-white inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3 h-3" /> Specs
                    </button>
                    <button
                      type="button"
                      disabled={!stk.canAddToCart}
                      onClick={() => {
                        if (!v) return;
                        addCartItem({
                          productId: p.id,
                          sku: v.sku,
                          name: p.name,
                          variantLabel: v.label,
                          category: p.category,
                          image: p.image,
                          hsn: p.hsn,
                          unitPriceInr: v.priceInr,
                          compareAtPriceInr: v.compareAtPriceInr,
                          quantity: 1,
                          weightKg: v.weightKg,
                        });
                      }}
                      className="flex-1 py-2 rounded-full bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-40 text-[11px] font-bold text-white inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ShoppingBag className="w-3 h-3" /> Add
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
