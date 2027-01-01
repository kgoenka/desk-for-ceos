export interface DeskFinishMeta {
  id: 'walnut' | 'bamboo' | 'oak' | 'obsidian' | 'stone';
  name: string;
  shortName: string;
  category: string;
  origin: string;
  thickness: string;
  feel: string;
  care: string;
  swatchHex: string;
  priceDeltaInr: number;
  standardImage: string;
  lshapeImage: string;
}

export declare const DESK_FINISHES: DeskFinishMeta[];
export declare const SEED_PRODUCTS: Array<Record<string, any>>;
export declare const SEED_INVENTORY: Array<Record<string, any>>;
export declare const SEED_CUSTOMIZATION_CONFIG: Record<string, any>;
export declare const SEED_PROMOTIONS: Array<Record<string, any>>;
