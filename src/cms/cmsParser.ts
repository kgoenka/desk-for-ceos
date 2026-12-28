export interface CmsKeyMap {
  [key: string]: string;
}

export interface ParsedCmsContent {
  sections: Record<string, CmsKeyMap>;
  brand: CmsKeyMap;
  hero: CmsKeyMap;
  collectionOverview: CmsKeyMap;
  benchmarks: CmsKeyMap;
  pillars: Record<string, CmsKeyMap>;
  archetypes: CmsKeyMap[];
  macroDetails: CmsKeyMap[];
  chatushSets: Record<string, CmsKeyMap>;
  modules: Record<string, CmsKeyMap>;
  accessories: Record<string, CmsKeyMap>;
  sthapatyaSpec: CmsKeyMap;
  chairs: Record<string, CmsKeyMap>;
  materials: Record<string, CmsKeyMap>;
  bespoke: CmsKeyMap;
  about: CmsKeyMap;
  contact: CmsKeyMap;
  privacy: CmsKeyMap;
  batchStatus: CmsKeyMap;
  faqs: CmsKeyMap[];
}

export function splitPipeList(val: string | undefined, fallback: string[] = []): string[] {
  if (!val || !val.trim()) return fallback;
  return val
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseCmsNumber(val: string | undefined, fallback: number): number {
  if (!val) return fallback;
  const cleaned = val.replace(/[^0-9.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

export function parseCmsDocText(rawText: string): ParsedCmsContent {
  const sections: Record<string, CmsKeyMap> = {};
  let currentSection = '';

  const lines = (rawText || '').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.replace(/^\uFEFF/, '').trim();
    if (!line || line.startsWith('#') || /^=+$/.test(line)) continue;

    // Match [SECTION] or escaped \[SECTION\] from Google Docs markdown export
    const secMatch = line.match(/^\\?\[([A-Za-z0-9_:.-]+)\\?\]$/);
    if (secMatch) {
      currentSection = secMatch[1].trim();
      if (!sections[currentSection]) {
        sections[currentSection] = {};
      }
      continue;
    }

    if (!currentSection) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const key = line
        .slice(0, colonIdx)
        .replace(/^\*+|\*+$/g, '')
        .trim();
      const value = line.slice(colonIdx + 1).trim();
      if (key && /^[A-Za-z0-9_]+$/.test(key)) {
        sections[currentSection][key] = value;
      }
    }
  }

  const pillars: Record<string, CmsKeyMap> = {};
  const archetypesMap: Array<{ idx: number; data: CmsKeyMap }> = [];
  const macroMap: Array<{ idx: number; data: CmsKeyMap }> = [];
  const chatushSets: Record<string, CmsKeyMap> = {};
  const modules: Record<string, CmsKeyMap> = {};
  const accessories: Record<string, CmsKeyMap> = {};
  const chairs: Record<string, CmsKeyMap> = {};
  const materials: Record<string, CmsKeyMap> = {};
  const faqsMap: Array<{ idx: number; data: CmsKeyMap }> = [];

  for (const [secName, data] of Object.entries(sections)) {
    if (secName.startsWith('PILLAR:')) {
      pillars[secName.slice('PILLAR:'.length).toLowerCase()] = data;
    } else if (secName.startsWith('ARCHETYPE:')) {
      archetypesMap.push({ idx: Number(secName.slice('ARCHETYPE:'.length)) || 99, data });
    } else if (secName.startsWith('MACRO_DETAIL:')) {
      macroMap.push({ idx: Number(secName.slice('MACRO_DETAIL:'.length)) || 99, data });
    } else if (secName.startsWith('CHATUSH_SET:')) {
      chatushSets[secName.slice('CHATUSH_SET:'.length).toLowerCase()] = data;
    } else if (secName.startsWith('MODULE:')) {
      modules[secName.slice('MODULE:'.length).toLowerCase()] = data;
    } else if (secName.startsWith('ACCESSORY:')) {
      accessories[secName.slice('ACCESSORY:'.length).toLowerCase()] = data;
    } else if (secName.startsWith('CHAIR:')) {
      chairs[secName.slice('CHAIR:'.length).toLowerCase()] = data;
    } else if (secName.startsWith('MATERIAL:')) {
      materials[secName.slice('MATERIAL:'.length).toLowerCase()] = data;
    } else if (secName.startsWith('FAQ:')) {
      faqsMap.push({ idx: Number(secName.slice('FAQ:'.length)) || 99, data });
    }
  }

  archetypesMap.sort((a, b) => a.idx - b.idx);
  macroMap.sort((a, b) => a.idx - b.idx);
  faqsMap.sort((a, b) => a.idx - b.idx);

  return {
    sections,
    brand: sections.BRAND || {},
    hero: sections.HERO || {},
    collectionOverview: sections.COLLECTION_OVERVIEW || {},
    benchmarks: sections.BENCHMARKS || {},
    pillars,
    archetypes: archetypesMap.map((x) => x.data),
    macroDetails: macroMap.map((x) => x.data),
    chatushSets,
    modules,
    accessories,
    sthapatyaSpec: sections.STHAPATYA_SPEC || {},
    chairs,
    materials,
    bespoke: sections.BESPOKE || {},
    about: sections.ABOUT || {},
    contact: sections.CONTACT || {},
    privacy: sections.PRIVACY || {},
    batchStatus: sections.BATCH_STATUS || {},
    faqs: faqsMap.map((x) => x.data),
  };
}
