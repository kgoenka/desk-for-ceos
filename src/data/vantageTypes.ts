import {
  DESK_FINISHES,
  SEED_CUSTOMIZATION_CONFIG,
  SEED_INVENTORY,
  SEED_PRODUCTS,
  SEED_PROMOTIONS,
  type DeskFinishMeta,
} from '../../shared/vantageSeedData.mjs';

export { DESK_FINISHES, type DeskFinishMeta };
export type ProductType = 'desk' | 'mat' | 'accessory' | 'chair';
export type DeskShapeId = 'standard' | 'lshape';
export type DeskSizeId = 'compact' | 'regular' | 'xl' | 'xxl';
export type DeskFinishId = 'walnut' | 'bamboo' | 'oak' | 'obsidian' | 'stone';
export type ChassisColorId = 'black' | 'white' | DeskFinishId;

export function getDeskPhotoForConfig(shapeId: DeskShapeId, finishId: DeskFinishId): string {
  const fin = DESK_FINISHES.find((f) => f.id === finishId) || DESK_FINISHES[0];
  return shapeId === 'lshape' ? fin.lshapeImage : fin.standardImage;
}

export interface ProductVariant {
  sku: string;
  label: string;
  sizeId: string;
  colorId: string;
  priceInr: number;
  compareAtPriceInr?: number;
  bundlePriceInr: number;
  dimensionsMetric: string;
  dimensionsImperial: string;
  weightKg: number;
  swatchHex: string;
  patternId: string;
}

export interface VantageProduct {
  id: string;
  type: ProductType;
  category: string;
  name: string;
  tagline: string;
  description: string;
  badge: string;
  image: string;
  basePriceInr: number;
  compareAtPriceInr: number;
  bundlePriceInr: number;
  gstPercent: number;
  hsn: string;
  compatibleDesks: string[];
  variantsJson: string;
  specsJson: string;
  sortOrder: number;
  active: boolean;
  featured: boolean;
  updatedAt: string;
}

export interface InventoryRecord {
  sku: string;
  productId: string;
  variantLabel: string;
  stockOnHand: number;
  reservedQty: number;
  reorderPoint: number;
  allowBackorder: boolean;
  leadTimeLabel: string;
  warehouseBin: string;
  updatedAt: string;
}

export interface CustomizationStepDef {
  step: number;
  id: string;
  title: string;
  shortLabel: string;
  subtitle: string;
}

export interface CompatibilityRules {
  fluxpadAllowedDesks: string[];
  whiteChassisAllowedDesks: string[];
  laptopMountRequiresAnyArm: string[];
  lWingAllowedDesks: string[];
  maxMonitorArmsBySize: Record<string, number>;
}

export interface BundleDiscountsConfig {
  useBundlePriceInConfigurator: boolean;
  chairComboExtraDiscountInr: number;
  threePlusAccessoriesBonusPct: number;
}

export interface CustomizationConfig {
  id: string;
  stepsJson: string;
  compatibilityRulesJson: string;
  bundleDiscountsJson: string;
  updatedAt: string;
}

export interface PromotionRecord {
  id: string;
  code: string;
  label: string;
  minSpendInr: number;
  discountType: 'flat_inr' | 'percent';
  discountValue: number;
  autoApply: boolean;
  active: boolean;
  endsAt: string;
  updatedAt: string;
}

export interface StockBadgeInfo {
  status: 'in_stock' | 'low_stock' | 'preorder' | 'out_of_stock';
  label: string;
  colorClass: string;
  canAddToCart: boolean;
  availableQty: number;
}

export const FALLBACK_PRODUCTS = SEED_PRODUCTS as VantageProduct[];
export const FALLBACK_INVENTORY = SEED_INVENTORY as InventoryRecord[];
export const FALLBACK_CUSTOMIZATION_CONFIG = SEED_CUSTOMIZATION_CONFIG as CustomizationConfig;
export const FALLBACK_PROMOTIONS = SEED_PROMOTIONS as PromotionRecord[];

export function parseProductVariants(product?: VantageProduct | null): ProductVariant[] {
  if (!product?.variantsJson) return [];
  try {
    const parsed = JSON.parse(product.variantsJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseProductSpecs(product?: VantageProduct | null): Record<string, string> {
  if (!product?.specsJson) return {};
  try {
    const parsed = JSON.parse(product.specsJson);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function parseCustomizationSteps(cfg: CustomizationConfig): CustomizationStepDef[] {
  try {
    const parsed = JSON.parse(cfg.stepsJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseCompatibilityRules(cfg: CustomizationConfig): CompatibilityRules {
  const defaults: CompatibilityRules = {
    fluxpadAllowedDesks: ['vantage-apex-pro', 'vantage-mono-metal'],
    whiteChassisAllowedDesks: ['vantage-apex-pro'],
    laptopMountRequiresAnyArm: ['orbitarm-single', 'orbitarm-dual'],
    lWingAllowedDesks: ['vantage-mono-metal'],
    maxMonitorArmsBySize: { compact: 1, regular: 2, xl: 3, xxl: 3 },
  };
  try {
    const parsed = JSON.parse(cfg.compatibilityRulesJson);
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function parseBundleDiscounts(cfg: CustomizationConfig): BundleDiscountsConfig {
  const defaults: BundleDiscountsConfig = {
    useBundlePriceInConfigurator: true,
    chairComboExtraDiscountInr: 4000,
    threePlusAccessoriesBonusPct: 5,
  };
  try {
    const parsed = JSON.parse(cfg.bundleDiscountsJson);
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function resolveSkuStockBadge(inv?: InventoryRecord | null): StockBadgeInfo {
  if (!inv) {
    return {
      status: 'in_stock',
      label: 'In Stock · Ships in 2–4 days',
      colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      canAddToCart: true,
      availableQty: 15,
    };
  }
  if (inv.stockOnHand <= 0) {
    if (inv.allowBackorder) {
      return {
        status: 'preorder',
        label: inv.leadTimeLabel || 'Crafted to Order · 7–10 days',
        colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
        canAddToCart: true,
        availableQty: 0,
      };
    }
    return {
      status: 'out_of_stock',
      label: 'Sold Out',
      colorClass: 'bg-rose-50 text-rose-800 border-rose-200',
      canAddToCart: false,
      availableQty: 0,
    };
  }
  if (inv.stockOnHand <= inv.reorderPoint) {
    return {
      status: 'low_stock',
      label: `Limited Stock · ${inv.stockOnHand} left`,
      colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
      canAddToCart: true,
      availableQty: inv.stockOnHand,
    };
  }
  return {
    status: 'in_stock',
    label: inv.leadTimeLabel || 'In Stock · Ships in 2–4 days',
    colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    canAddToCart: true,
    availableQty: inv.stockOnHand,
  };
}

export function formatInr(amount: number, includeGst = false): string {
  const value = includeGst ? Math.round(amount * 1.18) : Math.round(amount);
  return `₹${value.toLocaleString('en-IN')}`;
}

export function evaluateBestPromo(
  subtotalInr: number,
  promotions: PromotionRecord[],
  manualCode?: string
): {
  appliedPromo: PromotionRecord | null;
  discountInr: number;
  nextTier: PromotionRecord | null;
  amountToNextTier: number;
} {
  const now = Date.now();
  const activePromos = promotions.filter(
    (p) => p.active && (!p.endsAt || new Date(p.endsAt).getTime() > now)
  );

  const calcAmt = (p: PromotionRecord) =>
    p.discountType === 'percent'
      ? Math.round((subtotalInr * p.discountValue) / 100)
      : Math.round(p.discountValue);

  let bestAuto: PromotionRecord | null = null;
  let bestAutoAmt = 0;

  for (const p of activePromos.filter((x) => x.autoApply)) {
    if (subtotalInr >= p.minSpendInr) {
      const amt = calcAmt(p);
      if (amt > bestAutoAmt) {
        bestAutoAmt = amt;
        bestAuto = p;
      }
    }
  }

  let appliedPromo = bestAuto;
  let discountInr = bestAutoAmt;

  if (manualCode && manualCode.trim()) {
    const clean = manualCode.trim().toUpperCase();
    const matched = activePromos.find((x) => x.code.toUpperCase() === clean);
    if (matched && subtotalInr >= matched.minSpendInr) {
      const mAmt = calcAmt(matched);
      if (mAmt >= discountInr) {
        appliedPromo = matched;
        discountInr = mAmt;
      }
    }
  }

  const futureAutoTiers = activePromos
    .filter((x) => x.autoApply && x.minSpendInr > subtotalInr)
    .sort((a, b) => a.minSpendInr - b.minSpendInr);
  const nextTier = futureAutoTiers[0] || null;

  return {
    appliedPromo,
    discountInr: Math.min(subtotalInr, discountInr),
    nextTier,
    amountToNextTier: nextTier ? Math.max(0, nextTier.minSpendInr - subtotalInr) : 0,
  };
}

export function getMatPatternStyle(patternId: string): {
  background: string;
  accentLine?: string;
} {
  switch (patternId) {
    case 'arctic-ash':
      return { background: 'linear-gradient(135deg, #D8DCE2 0%, #C7CDD6 100%)' };
    case 'microsuede':
      return { background: 'linear-gradient(135deg, #323842 0%, #242931 100%)' };
    case 'espresso':
      return { background: 'linear-gradient(135deg, #5B3D2E 0%, #3E281D 100%)' };
    case 'carbon':
      return {
        background:
          'repeating-linear-gradient(45deg, #1E222A 0px, #1E222A 4px, #2B303A 4px, #2B303A 8px)',
      };
    case 'cyber':
      return {
        background:
          'linear-gradient(125deg, #17131E 0%, #23192D 60%, #3B1221 100%)',
        accentLine: '#E11D48',
      };
    case 'sumie':
      return {
        background:
          'radial-gradient(circle at 75% 45%, rgba(225,29,72,0.55), transparent 55%), linear-gradient(135deg, #1E191B 0%, #32151B 100%)',
        accentLine: '#F43F5E',
      };
    case 'orbital':
      return {
        background:
          'radial-gradient(circle at 30% 35%, rgba(96,165,250,0.35), transparent 55%), linear-gradient(135deg, #0E172A 0%, #172542 100%)',
        accentLine: '#60A5FA',
      };
    case 'topo':
      return {
        background:
          'repeating-radial-gradient(circle at 40% 60%, #1D2129 0px, #1D2129 10px, #292F3A 11px, #1D2129 12px)',
      };
    case 'solaris':
      return {
        background:
          'linear-gradient(135deg, #171614 0%, #2B2416 65%, #4A391A 100%)',
        accentLine: '#F59E0B',
      };
    default:
      return { background: 'linear-gradient(135deg, #1A1D24 0%, #121419 100%)' };
  }
}

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Delhi NCR',
  'Goa',
  'Gujarat',
  'Haryana',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
];

export const DELIVERY_CITIES = [
  'Mumbai',
  'Delhi NCR',
  'Bengaluru',
  'Hyderabad',
  'Chennai',
  'Pune',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Kochi',
];
