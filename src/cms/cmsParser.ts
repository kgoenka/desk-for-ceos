export interface ParsedCmsContent {
  sections: Record<string, Record<string, string>>;
  brand: Record<string, string>;
  campaign: Record<string, string>;
  hero: Record<string, string>;
  highlights: Record<string, string>;
  testing: Record<string, string>;
  faqs: Array<{ q: string; a: string }>;
}

export function parseCmsDocText(rawText: string): ParsedCmsContent {
  const sections: Record<string, Record<string, string>> = {};
  let current = '';

  for (const rawLine of (rawText || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const headerMatch = line.match(/^\\?\[([A-Za-z0-9_:.-]+)\\?\]$/);
    if (headerMatch) {
      current = headerMatch[1].toUpperCase();
      if (!sections[current]) sections[current] = {};
      continue;
    }
    if (current && line.includes(':')) {
      const sepIdx = line.indexOf(':');
      const key = line.slice(0, sepIdx).trim();
      const val = line.slice(sepIdx + 1).trim();
      if (key) {
        sections[current][key] = val;
      }
    }
  }

  const faqSec = sections.FAQ || {};
  const faqs: Array<{ q: string; a: string }> = [];
  for (let i = 1; i <= 20; i++) {
    const q = faqSec[`Q${i}`];
    const a = faqSec[`A${i}`];
    if (q && a) faqs.push({ q, a });
  }

  return {
    sections,
    brand: sections.BRAND || {},
    campaign: sections.CAMPAIGN || {},
    hero: sections.HERO || {},
    highlights: sections.HIGHLIGHTS || {},
    testing: sections.TESTING || {},
    faqs,
  };
}
