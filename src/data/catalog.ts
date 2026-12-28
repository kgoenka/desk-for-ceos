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
    subsystem: 'Primary Structural Hardwoods',
    indianSource: 'Seasoned Nagpur CP Teak & Jodhpur Kiln-Dried Sheesham',
    specification:
      'Kiln-seasoned to 8–10% EMC for Indian monsoon-to-summer dimensional stability; finished in zero-VOC Coorg beeswax oil.',
  },
  {
    subsystem: 'Multi-Ply Calibrated Core',
    indianSource: '21-Ply IS:710 Andaman/Assam Gurjan BWP Marine Core',
    specification:
      'Boiling-Water-Proof architectural hardwood laminations exposed cleanly along 45° chamfers, pen flutes, and tablet slots.',
  },
  {
    subsystem: 'Electron-Beam Super-Matte',
    indianSource: 'Greenlam AFX (Behror, Rajasthan) & Merino Luvih',
    specification:
      '< 2 GU gloss reflectivity & thermal micro-scratch recovery in Obsidian Basalt, Deccan Anthracite (#252629), and Ranakpur Chalk.',
  },
  {
    subsystem: 'Telescopic Wing & Box-Section Frame',
    indianSource: 'Tata Structura IS:513 CRCA Telescopic Steel & Jamnagar Brass Cam-Couplers',
    specification:
      '50×30×2.5 mm outer / 44×24×3 mm inner laser-slotted telescopic crossbeams pulling 30–60 cm side wings flush to < 0.1 mm tolerance.',
  },
  {
    subsystem: 'Rotary Desktop Power & Halo Lighting',
    indianSource: 'Vidyut BIS IS:1293 230V/100W GaN Puck & Prabha CRI 97+ Quartz Halo Bar',
    specification:
      'BIS-certified Indian 3-pin + dual 100W USB-C PD rotary brass puck and 2200K–5000K tilting frosted-quartz halo illumination.',
  },
  {
    subsystem: 'Joinery Couplers, Vessels & Slides',
    indianSource: 'Jamnagar C36000 Brass, Nilgiri Cork, Jindal SS316L & Godrej / Ebco Slides',
    specification:
      'CNC-turned brass M6 couplers, Chashak swivel brass/cork chai-vessel rings, 72 mm 16A full-plug grommets, and soft-close runners.',
  },
  {
    subsystem: 'Motorized & 5-Pin Elevation Columns',
    indianSource: 'Pune / Coimbatore Dual-Stage 2 × 800N Brushless & 5-Pin Detent Columns',
    specification:
      '650–1250 mm electric stroke (< 42 dB, 140 kg dynamic lift) or 5-position brass detent pin ergonomic height (700–900 mm).',
  },
  {
    subsystem: 'Spinal Exoskeleton & Multiblock Seating',
    indianSource: 'Meru-Danda 8-Rib Spring-Steel/Teak Spine & 60 mm MakhanGlide PU Casters',
    specification:
      'External 8-rib articulated lumbar exoskeleton with zero-foam VayuWeave cane-elastomer suspension, 90°–155° Frog multiblock, and marble-safe casters.',
  },
  {
    subsystem: 'Saddlery, Cane & Hand-Tufted Floor Mats',
    indianSource: 'Kanpur Vegetable-Tanned Leather, Kutch Kala Cotton & Bhadohi Wool/Rubber',
    specification:
      '3.5 mm full-grain leather blotters, Kala-cotton cable hammocks, and 120×150 cm Bhadohi worsted wool + Kerala plantation rubber chair mats.',
  },
  {
    subsystem: 'Honed Stone Qi2 Tech Inlays',
    indianSource: 'Kishangarh Honed Makrana White & Udaipur Green Marble',
    specification:
      '18 mm waterjet-honed Rajasthan stone under-milled to a 3.0 mm membrane over 15W magnetic Qi2 coils inside Tata steel carrier pans.',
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
    modularityType: '4-Way Tile Grid',
    widthSpanLabel: '105–210 cm',
    heightSystemLabel: 'Fixed 75 cm / Electric L-Wing',
  },
  sthapatya: {
    categoryGroup: 'desks',
    modularityType: 'Parametric Monolith',
    widthSpanLabel: '110–220 cm (1 cm step)',
    heightSystemLabel: 'Fixed 75 cm / Electric 65–125 cm',
  },
  vistara: {
    categoryGroup: 'desks',
    modularityType: 'Telescopic Wing Frame',
    widthSpanLabel: '120–240 cm + L-Corner',
    heightSystemLabel: '5-Pin 70–90 cm / Electric 65–125 cm',
  },
  vyuh: {
    categoryGroup: 'desks',
    modularityType: 'Vertical Jali Superstructure',
    widthSpanLabel: '120 × 60 cm Compact',
    heightSystemLabel: 'Fixed 75 cm + 3-Slot Lower Bay',
  },
  upakarana: {
    categoryGroup: 'accessories',
    modularityType: 'Modules, Wings & Instruments',
    widthSpanLabel: 'Universal / 30–120 cm',
    heightSystemLabel: 'Flush / Clamp / Under-Chassis',
  },
  simhasana: {
    categoryGroup: 'chairs',
    modularityType: '8-Rib Meru & Frog Multiblock',
    widthSpanLabel: '155–205 cm Stature Fit',
    heightSystemLabel: '44–54 cm Pneumatic + 155° Lock',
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
