import {
  parseCmsNumber,
  splitPipeList,
  type ParsedCmsContent,
} from '../cms/cmsParser';

export type PillarId =
  | 'chatush'
  | 'sthapatya'
  | 'vistara'
  | 'vyuh'
  | 'upakarana'
  | 'simhasana';

export type ChatushSetId = 'solo' | 'ceo' | 'counsel' | 'l-command';

export type ModuleId =
  | 'sama'
  | 'sutram'
  | 'lekhani'
  | 'darpan'
  | 'chakra'
  | 'urja'
  | 'vidyut'
  | 'vakra';

export type AccessoryId =
  | 'aasana'
  | 'setu'
  | 'bahu'
  | 'gupti'
  | 'jhula'
  | 'kosh'
  | 'stambha'
  | 'kosha-cpu'
  | 'vistara-paksha'
  | 'vistara-kona'
  | 'prabha'
  | 'chashak'
  | 'vistar-tray'
  | 'bhadohi-mat';

export type ChairId = 'apex' | 'meru' | 'vayu' | 'sabha';

export type MaterialId =
  | 'cp-teak'
  | 'sheesham'
  | 'malabar-rosewood'
  | 'afx-obsidian'
  | 'afx-anthracite'
  | 'afx-chalk'
  | 'kanpur-tan'
  | 'kanpur-espresso'
  | 'kanpur-obsidian'
  | 'malabar-cane'
  | 'kutch-wool'
  | 'makrana-marble'
  | 'udaipur-marble';

export interface MaterialSpec {
  id: MaterialId;
  name: string;
  origin: string;
  category: 'timber' | 'nano-matte' | 'leather' | 'textile' | 'stone';
  swatchHex: string;
  priceDeltaInr: number;
  spec: string;
}

export interface PillarSpec {
  id: PillarId;
  route: string;
  index: string;
  name: string;
  sanskritMeaning: string;
  tagline: string;
  summary: string;
  startingPriceInr: number;
  hsn: '940330' | '940130';
  leadTime: string;
  highlights: string[];
  categoryGroup: 'desks' | 'accessories' | 'chairs';
  modularityType: string;
  widthSpanLabel: string;
  heightSystemLabel: string;
}

export interface ChatushSetSpec {
  id: ChatushSetId;
  name: string;
  tilesCount: number;
  gridCols: number;
  gridRows: number;
  isLCorner?: boolean;
  dimensions: string;
  priceInr: number;
  crateWeightKg: number;
  description: string;
}

export interface ModuleSpec {
  id: ModuleId;
  name: string;
  shortName: string;
  subtitle: string;
  dimensions: string;
  priceDeltaInr: number;
  standalonePriceInr: number;
  materialNote: string;
  description: string;
}

export interface AccessorySpec {
  id: AccessoryId;
  name: string;
  shortName: string;
  subtitle: string;
  dimensions: string;
  priceInr: number;
  crateWeightKg: number;
  hsn: '940330';
  isExpansionOrPerimeter?: boolean;
  description: string;
}

export interface ChairSpec {
  id: ChairId;
  name: string;
  shortName: string;
  subtitle: string;
  dimensions: string;
  priceInr: number;
  crateWeightKg: number;
  hsn: '940130';
  ratingNote: string;
  description: string;
  highlights: string[];
}

export interface CatalogOverrideRecord {
  id: string;
  priceInr?: number;
  name?: string;
  subtitle?: string;
  description?: string;
  dimensions?: string;
  leadTime?: string;
  active?: boolean;
}

export const MATERIAL_SWATCH_META: Record<
  MaterialId,
  { category: MaterialSpec['category']; swatchHex: string }
> = {
  'cp-teak': { category: 'timber', swatchHex: '#9A6B3E' },
  sheesham: { category: 'timber', swatchHex: '#5A3824' },
  'malabar-rosewood': { category: 'timber', swatchHex: '#46261B' },
  'afx-obsidian': { category: 'nano-matte', swatchHex: '#18181A' },
  'afx-anthracite': { category: 'nano-matte', swatchHex: '#252629' },
  'afx-chalk': { category: 'nano-matte', swatchHex: '#EFECE5' },
  'kanpur-tan': { category: 'leather', swatchHex: '#A56336' },
  'kanpur-espresso': { category: 'leather', swatchHex: '#3B251B' },
  'kanpur-obsidian': { category: 'leather', swatchHex: '#1D1C1B' },
  'malabar-cane': { category: 'textile', swatchHex: '#C9A875' },
  'kutch-wool': { category: 'textile', swatchHex: '#3D3C3A' },
  'makrana-marble': { category: 'stone', swatchHex: '#F3F0EA' },
  'udaipur-marble': { category: 'stone', swatchHex: '#254233' },
};

export const DESK_SURFACE_MATERIALS: MaterialId[] = [
  'cp-teak',
  'sheesham',
  'malabar-rosewood',
  'afx-obsidian',
  'afx-anthracite',
  'afx-chalk',
];

export const TILE_MATERIALS: MaterialId[] = [
  'cp-teak',
  'sheesham',
  'malabar-rosewood',
  'afx-obsidian',
  'afx-anthracite',
  'afx-chalk',
  'kanpur-tan',
  'kanpur-espresso',
  'makrana-marble',
  'udaipur-marble',
];

export const CHAIR_SHELL_MATERIALS: MaterialId[] = [
  'cp-teak',
  'malabar-rosewood',
  'sheesham',
];

export const CHAIR_UPHOLSTERY_MATERIALS: MaterialId[] = [
  'kanpur-tan',
  'kanpur-espresso',
  'kanpur-obsidian',
  'malabar-cane',
  'kutch-wool',
];

export interface ProvenanceRow {
  subsystem: string;
  indianSource: string;
  specification: string;
}

export const INDIAN_PROVENANCE_MATRIX: ProvenanceRow[] = [
  {
    subsystem: 'Solid Indian Hardwoods',
    indianSource: 'Nagpur Teak, Jodhpur Sheesham & Malabar Rosewood',
    specification:
      'Properly kiln-dried for Indian summers and monsoons so the wood stays flat, finished in natural beeswax oil.',
  },
  {
    subsystem: 'Warp-Free Wood Core',
    indianSource: 'Waterproof Layered Hardwood Core',
    specification:
      'Strong multi-layer marine hardwood core prevents bending or cracking — never cheap particleboard.',
  },
  {
    subsystem: 'Fingerprint-Free Matte Finishes',
    indianSource: 'Soft-Touch Super-Matte (Rajasthan)',
    specification:
      'Low-glare matte black, charcoal, and warm ivory finishes that resist fingerprints and minor scuffs.',
  },
  {
    subsystem: 'Steel Frames & Brass Locks',
    indianSource: 'Indian Structural Steel & Solid Brass Hardware',
    specification:
      'Heavy-duty powder-coated steel frames paired with concealed solid brass connectors for rock-solid joints.',
  },
  {
    subsystem: 'Built-In Power & Desk Lighting',
    indianSource: 'Indian 3-Pin + Fast USB-C Hub & Adjustable Desk Light',
    specification:
      'Certified Indian wall socket and dual fast laptop USB-C ports hidden under a brass lid, plus warm-to-daylight desk lighting.',
  },
  {
    subsystem: 'Height-Adjustable & Sit-Stand Legs',
    indianSource: 'Quiet Dual-Motor Sit-Stand & 5-Step Height Legs',
    specification:
      'Smooth, quiet electric sit-stand lift (holds up to 140 kg) or sturdy 5-step manual height-adjustable legs.',
  },
  {
    subsystem: 'Ergonomic Chairs & Floor-Safe Wheels',
    indianSource: 'Flexible Spine-Support Backrests & Soft Marble-Safe Wheels',
    specification:
      'Cool breathable woven cane and mesh backs, deep reclining support, and quiet wheels that never scratch marble or wood.',
  },
  {
    subsystem: 'Leather, Natural Cane & Wool Mats',
    indianSource: 'Kanpur Full-Grain Leather, Kerala Cane & Bhadohi Wool',
    specification:
      'Soft vegetable-tanned leather desk mats and chair seats, breathable woven cane, and non-slip wool chair floor mats.',
  },
  {
    subsystem: 'Wireless Charging Stone Inlays',
    indianSource: 'Honed Makrana White & Udaipur Green Marble',
    specification:
      'Real Rajasthan marble with invisible 15W magnetic wireless phone charging built neatly underneath.',
  },
];

const PILLAR_FACETS: Record<
  PillarId,
  Pick<
    PillarSpec,
    'categoryGroup' | 'modularityType' | 'widthSpanLabel' | 'heightSystemLabel'
  >
> = {
  chatush: {
    categoryGroup: 'desks',
    modularityType: 'Modular Tile Desk',
    widthSpanLabel: '3.5 – 7 ft + L-Corner',
    heightSystemLabel: 'Fixed or Electric Sit-Stand',
  },
  sthapatya: {
    categoryGroup: 'desks',
    modularityType: 'Custom-Size Desk',
    widthSpanLabel: '3.5 – 7.2 ft (Any Size)',
    heightSystemLabel: 'Fixed or Electric Sit-Stand',
  },
  vistara: {
    categoryGroup: 'desks',
    modularityType: 'Expandable Desk',
    widthSpanLabel: '4 – 8 ft + L-Corner',
    heightSystemLabel: '5-Step Height or Electric Sit-Stand',
  },
  vyuh: {
    categoryGroup: 'desks',
    modularityType: 'Compact Desk + Wall Shelf',
    widthSpanLabel: '4 × 2 ft Compact',
    heightSystemLabel: 'Fixed Height + Lower Shelf',
  },
  upakarana: {
    categoryGroup: 'accessories',
    modularityType: 'Power, Lights & Mats',
    widthSpanLabel: 'Fits All Desks',
    heightSystemLabel: 'Drop-In & Add-On Accessories',
  },
  simhasana: {
    categoryGroup: 'chairs',
    modularityType: 'Executive & Visitor Chairs',
    widthSpanLabel: 'Fits 5\'1" – 6\'8" Heights',
    heightSystemLabel: 'Adjustable Height & Recline',
  },
};

const EXPANSION_ACCESSORY_IDS = new Set<AccessoryId>([
  'vistara-paksha',
  'vistara-kona',
  'prabha',
  'chashak',
  'vistar-tray',
  'bhadohi-mat',
]);

export function buildLiveCatalog(
  cms: ParsedCmsContent,
  overrides: Record<string, CatalogOverrideRecord> = {}
) {
  const pillarOrder: PillarId[] = [
    'chatush',
    'sthapatya',
    'vistara',
    'vyuh',
    'upakarana',
    'simhasana',
  ];

  const pillars: PillarSpec[] = pillarOrder.map((id, idx) => {
    const c = cms.pillars[id] || {};
    const ov = overrides[`pillar-${id}`];
    const facet = PILLAR_FACETS[id];
    return {
      id,
      route: `/product/${id}`,
      index: `0${idx + 1}`,
      name: ov?.name || c.Name || id.charAt(0).toUpperCase() + id.slice(1),
      sanskritMeaning: c.SanskritMeaning || '',
      tagline: ov?.subtitle || c.Tagline || '',
      summary: ov?.description || c.Summary || '',
      startingPriceInr: ov?.priceInr ?? parseCmsNumber(c.StartingPrice, 108000),
      hsn: id === 'simhasana' ? '940130' : '940330',
      leadTime: ov?.leadTime || c.LeadTime || '2–4 Weeks',
      highlights: splitPipeList(c.Highlights),
      ...facet,
    };
  });

  const chatushMeta: Record<
    ChatushSetId,
    { cols: number; rows: number; isLCorner?: boolean; fallbackPrice: number }
  > = {
    solo: { cols: 3, rows: 2, fallbackPrice: 118000 },
    ceo: { cols: 4, rows: 2, fallbackPrice: 148000 },
    counsel: { cols: 6, rows: 2, fallbackPrice: 208000 },
    'l-command': { cols: 4, rows: 4, isLCorner: true, fallbackPrice: 226000 },
  };

  const chatushSets: Record<ChatushSetId, ChatushSetSpec> = {} as Record<
    ChatushSetId,
    ChatushSetSpec
  >;
  for (const id of ['solo', 'ceo', 'counsel', 'l-command'] as ChatushSetId[]) {
    const c = cms.chatushSets[id] || {};
    const m = chatushMeta[id];
    const ov = overrides[`chatush-${id}`];
    chatushSets[id] = {
      id,
      name: ov?.name || c.Name || id,
      tilesCount: parseCmsNumber(c.Tiles, m.isLCorner ? 12 : m.cols * m.rows),
      gridCols: m.cols,
      gridRows: m.rows,
      isLCorner: m.isLCorner,
      dimensions: ov?.dimensions || c.Dimensions || '',
      priceInr: ov?.priceInr ?? parseCmsNumber(c.PriceInr, m.fallbackPrice),
      crateWeightKg: parseCmsNumber(c.CrateWeightKg, 56),
      description: ov?.description || c.Description || '',
    };
  }

  const moduleIds: ModuleId[] = [
    'sama',
    'sutram',
    'lekhani',
    'darpan',
    'chakra',
    'urja',
    'vidyut',
    'vakra',
  ];
  const modules: Record<ModuleId, ModuleSpec> = {} as Record<ModuleId, ModuleSpec>;
  for (const id of moduleIds) {
    const c = cms.modules[id] || {};
    const ov = overrides[`module-${id}`];
    const fullName = ov?.name || c.Name || id;
    modules[id] = {
      id,
      name: fullName,
      shortName: fullName.split('—')[0].trim(),
      subtitle: ov?.subtitle || c.Subtitle || '',
      dimensions: ov?.dimensions || c.Dimensions || '350 × 350 × 42 mm',
      priceDeltaInr: parseCmsNumber(c.PriceDeltaInr, 0),
      standalonePriceInr: ov?.priceInr ?? parseCmsNumber(c.StandalonePriceInr, 16000),
      materialNote: c.MaterialNote || '',
      description: ov?.description || c.Description || '',
    };
  }

  const accessoryIds: AccessoryId[] = [
    'aasana',
    'setu',
    'bahu',
    'gupti',
    'jhula',
    'kosh',
    'stambha',
    'kosha-cpu',
    'vistara-paksha',
    'vistara-kona',
    'prabha',
    'chashak',
    'vistar-tray',
    'bhadohi-mat',
  ];
  const accessories: Record<AccessoryId, AccessorySpec> = {} as Record<
    AccessoryId,
    AccessorySpec
  >;
  for (const id of accessoryIds) {
    const c = cms.accessories[id] || {};
    const ov = overrides[`accessory-${id}`];
    const fullName = ov?.name || c.Name || id;
    accessories[id] = {
      id,
      name: fullName,
      shortName: fullName.split(' ')[0].trim(),
      subtitle: ov?.subtitle || c.Subtitle || '',
      dimensions: ov?.dimensions || c.Dimensions || '',
      priceInr: ov?.priceInr ?? parseCmsNumber(c.PriceInr, 15000),
      crateWeightKg: parseCmsNumber(c.CrateWeightKg, 3),
      hsn: '940330',
      isExpansionOrPerimeter: EXPANSION_ACCESSORY_IDS.has(id),
      description: ov?.description || c.Description || '',
    };
  }

  const chairIds: ChairId[] = ['apex', 'meru', 'vayu', 'sabha'];
  const chairs: Record<ChairId, ChairSpec> = {} as Record<ChairId, ChairSpec>;
  for (const id of chairIds) {
    const c = cms.chairs[id] || {};
    const ov = overrides[`chair-${id}`];
    const fullName = ov?.name || c.Name || id;
    chairs[id] = {
      id,
      name: fullName,
      shortName: fullName.split('—')[0].trim(),
      subtitle: ov?.subtitle || c.Subtitle || '',
      dimensions: ov?.dimensions || c.Dimensions || '',
      priceInr: ov?.priceInr ?? parseCmsNumber(c.PriceInr, 92000),
      crateWeightKg: parseCmsNumber(c.CrateWeightKg, 26),
      hsn: '940130',
      ratingNote: c.RatingNote || '',
      description: ov?.description || c.Description || '',
      highlights: splitPipeList(c.Highlights),
    };
  }

  const materials: Record<MaterialId, MaterialSpec> = {} as Record<
    MaterialId,
    MaterialSpec
  >;
  for (const id of Object.keys(MATERIAL_SWATCH_META) as MaterialId[]) {
    const c = cms.materials[id] || {};
    const meta = MATERIAL_SWATCH_META[id];
    materials[id] = {
      id,
      name: c.Name || id,
      origin: c.Origin || 'India',
      category: meta.category,
      swatchHex: meta.swatchHex,
      priceDeltaInr: parseCmsNumber(c.PriceDeltaInr, 0),
      spec: c.Spec || '',
    };
  }

  const sthapatyaPricing = {
    storyEyebrow: cms.sthapatyaSpec.StoryEyebrow || '02 — STHAPATYA MONOLITH ARCHITECTURE',
    storyTitle:
      cms.sthapatyaSpec.StoryTitle ||
      'Continuous timber proportioned to your cabin down to the single centimeter.',
    storyBody: cms.sthapatyaSpec.StoryBody || '',
    basePriceInr:
      overrides['sthapatya-base']?.priceInr ??
      parseCmsNumber(cms.sthapatyaSpec.BasePriceInr, 145000),
    perCmWidthInr: parseCmsNumber(cms.sthapatyaSpec.PerCmWidthInr, 650),
    perCmDepthInr: parseCmsNumber(cms.sthapatyaSpec.PerCmDepthInr, 750),
    legTeakDeltaInr: parseCmsNumber(cms.sthapatyaSpec.LegTeakDeltaInr, 0),
    legSteelDeltaInr: parseCmsNumber(cms.sthapatyaSpec.LegSteelDeltaInr, 8000),
    legSitStandDeltaInr: parseCmsNumber(cms.sthapatyaSpec.LegSitStandDeltaInr, 46000),
    kinematicsNote: cms.sthapatyaSpec.KinematicsNote || '',
  };

  return {
    pillars,
    chatushSets,
    modules,
    accessories,
    chairs,
    materials,
    sthapatyaPricing,
  };
}
