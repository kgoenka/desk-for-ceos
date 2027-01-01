import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  auth,
  db,
  PRIMARY_OWNER_EMAIL,
  signInWithGooglePopup,
  signOutUser,
} from '../firebase';
import {
  DEFAULT_BRAND_CONFIG,
  DRIVE_CMS_DOC_ID,
  DRIVE_CMS_FOLDER_ID,
  type BrandConfig,
} from '../config/brand';
import { DEFAULT_CMS_DOC_TEXT } from '../cms/defaultCmsText';
import { parseCmsDocText, type ParsedCmsContent } from '../cms/cmsParser';
import {
  FALLBACK_CUSTOMIZATION_CONFIG,
  FALLBACK_INVENTORY,
  FALLBACK_PRODUCTS,
  FALLBACK_PROMOTIONS,
  type CustomizationConfig,
  type InventoryRecord,
  type PromotionRecord,
  type VantageProduct,
} from '../data/vantageTypes';

export interface ThemeSettings {
  bgCanvas: string;
  bgSurface: string;
  bgElevated: string;
  bgObsidian: string;
  inkPrimary: string;
  inkSecondary: string;
  inkTertiary: string;
  accentBrass: string;
  displayFont: 'Space Grotesk' | 'Plus Jakarta Sans' | 'Inter' | 'Cormorant Garamond' | 'Instrument Serif';
  defaultIncludeGst: boolean;
  showAnnouncementBar: boolean;
}

export interface SeoSettings {
  siteTitle: string;
  siteDescription: string;
  keywords: string;
  canonicalBaseUrl: string;
  ogImageUrl: string;
  robotsPolicy: string;
  googleSiteVerification: string;
  enableJsonLdSchema: boolean;
  routes: Record<string, { title: string; description: string }>;
}

export interface CheckoutPublicSettings {
  activeGateway: 'razorpay' | 'stripe' | 'manual_proforma';
  mode: 'test' | 'live';
  razorpayKeyId: string;
  stripePublishableKey: string;
  advancePercentage: number;
  enableUpi: boolean;
  enableNetbanking: boolean;
  enableCorporateCards: boolean;
  enableB2bProforma: boolean;
  bankBeneficiary: string;
  bankName: string;
  bankAccountNumber: string;
  bankIfsc: string;
}

export interface FeatureFlagSettings {
  enableDirectCheckout: boolean;
  enableAiErgonomicAudit: boolean;
  enableWhatsAppConcierge: boolean;
  enable3dSnapshotInBom: boolean;
  enableMarqueeAutoScroll: boolean;
}

export interface PublicSiteSettings {
  cmsDocId: string;
  cmsFolderId: string;
  theme: ThemeSettings;
  seo: SeoSettings;
  checkoutPublic: CheckoutPublicSettings;
  featureFlags: FeatureFlagSettings;
  updatedAt: string;
}

export const DEFAULT_PUBLIC_SITE_SETTINGS: PublicSiteSettings = {
  cmsDocId: DRIVE_CMS_DOC_ID,
  cmsFolderId: DRIVE_CMS_FOLDER_ID,
  theme: {
    bgCanvas: '#090B0E',
    bgSurface: '#11151C',
    bgElevated: '#171C26',
    bgObsidian: '#06070A',
    inkPrimary: '#F3F4F6',
    inkSecondary: '#9CA3AF',
    inkTertiary: '#6B7280',
    accentBrass: '#E11D48',
    displayFont: 'Space Grotesk',
    defaultIncludeGst: false,
    showAnnouncementBar: false,
  },
  seo: {
    siteTitle: 'VANTAGE — APEX Pro Sit-to-Stand Metal Desk & Magnetic Ecosystem',
    siteDescription:
      'Sculpted from solid SPCC steel with a concealed single-cable power column, whisper-quiet dual lift, and a modular magnetic ecosystem built to evolve with you.',
    keywords:
      'standing desk India, metal desk, magnetic desk mat, monitor arm, sit stand desk, cable management desk, ergonomic chair India',
    canonicalBaseUrl: 'https://deskforceos.cloud.run',
    ogImageUrl: '/images/vantage/bare-apex-hero.jpg',
    robotsPolicy: 'index, follow',
    googleSiteVerification: '',
    enableJsonLdSchema: true,
    routes: {
      '/': {
        title: 'VANTAGE APEX Pro | Sit-to-Stand Metal Desk & Magnetic Ecosystem',
        description:
          'One slab of solid steel. Zero visible wires. Start with the pure VANTAGE APEX Pro standing desk, then evolve it with snap-on magnetic accessories.',
      },
      '/configure': {
        title: 'Build Your Desk Setup | VANTAGE Configurator',
        description:
          'Start with your pure VANTAGE metal desk, then customize size, finish, FluxPad magnetic mat, monitor arms, PC mount, and ergonomic chair.',
      },
      '/accessories': {
        title: 'Magnetic Add-Ons & FluxPad™ Desk Mats | VANTAGE Store',
        description:
          'Shop OrbitArm monitor arms, VaultMount PC mounts, ElevateDeck risers, LumaArc light bars, ChromaStrip RGB, and MagLink cable management.',
      },
      '/chairs': {
        title: 'VANTAGE AERO X Ergonomic Chair | Size Finder & Configurator',
        description:
          'Cold-cure foam ergonomic chair with sculpted shoulder wings, pebble seat base, 4-way lumbar, and magnetic cooling head pillow.',
      },
      '/compare': {
        title: 'Compare VANTAGE Desks — APEX Pro vs CORE Evo vs MONO Metal',
        description:
          'Side-by-side comparison of height range, magnetic coverage, sizes, colors, cable trays, and accessory compatibility.',
      },
    },
  },
  checkoutPublic: {
    activeGateway: 'razorpay',
    mode: 'test',
    razorpayKeyId: '',
    stripePublishableKey: '',
    advancePercentage: 100,
    enableUpi: true,
    enableNetbanking: true,
    enableCorporateCards: true,
    enableB2bProforma: true,
    bankBeneficiary: 'VANTAGE Workspace Engineering Pvt. Ltd.',
    bankName: 'HDFC Bank Ltd.',
    bankAccountNumber: '50200048192044',
    bankIfsc: 'HDFC0001248',
  },
  featureFlags: {
    enableDirectCheckout: true,
    enableAiErgonomicAudit: true,
    enableWhatsAppConcierge: false,
    enable3dSnapshotInBom: false,
    enableMarqueeAutoScroll: true,
  },
  updatedAt: '2027-01-01T00:00:00.000Z',
};

interface SiteContextValue {
  brand: BrandConfig;
  cms: ParsedCmsContent;
  cmsRawText: string;
  cmsSyncedAt: string;
  cmsSyncSource: string;
  siteSettings: PublicSiteSettings;
  products: VantageProduct[];
  inventory: InventoryRecord[];
  inventoryBySku: Record<string, InventoryRecord>;
  productsById: Record<string, VantageProduct>;
  customizationConfig: CustomizationConfig;
  promotions: PromotionRecord[];
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authErrorHint: string | null;
  signIn: (includeDriveReadScope?: boolean) => Promise<{ user: User; googleAccessToken: string | null }>;
  signOut: () => Promise<void>;
  refreshPublicData: () => Promise<void>;
  refreshCmsFromServer: () => Promise<{ ok: boolean; message: string }>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export const SiteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authErrorHint, setAuthErrorHint] = useState<string | null>(null);

  const [siteSettings, setSiteSettings] = useState<PublicSiteSettings>(DEFAULT_PUBLIC_SITE_SETTINGS);
  const [cmsRawText, setCmsRawText] = useState(DEFAULT_CMS_DOC_TEXT);
  const [cmsSyncedAt, setCmsSyncedAt] = useState('');
  const [cmsSyncSource, setCmsSyncSource] = useState('seed');

  const [products, setProducts] = useState<VantageProduct[]>(FALLBACK_PRODUCTS);
  const [inventory, setInventory] = useState<InventoryRecord[]>(FALLBACK_INVENTORY);
  const [customizationConfig, setCustomizationConfig] = useState<CustomizationConfig>(FALLBACK_CUSTOMIZATION_CONFIG);
  const [promotions, setPromotions] = useState<PromotionRecord[]>(FALLBACK_PROMOTIONS);

  const hydrateFromServer = useCallback(async () => {
    try {
      const res = await fetch('/api/public-data');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.products) && data.products.length > 0) {
        setProducts(data.products);
      }
      if (Array.isArray(data.inventory) && data.inventory.length > 0) {
        setInventory(data.inventory);
      }
      if (data.customizationConfig?.stepsJson) {
        setCustomizationConfig(data.customizationConfig);
      }
      if (Array.isArray(data.promotions) && data.promotions.length > 0) {
        setPromotions(data.promotions);
      }
      if (data.publicSettings) {
        setSiteSettings((prev) => ({
          ...prev,
          ...data.publicSettings,
          theme: { ...prev.theme, ...(data.publicSettings.theme || {}) },
          seo: { ...prev.seo, ...(data.publicSettings.seo || {}), routes: { ...prev.seo.routes, ...(data.publicSettings.seo?.routes || {}) } },
          checkoutPublic: { ...prev.checkoutPublic, ...(data.publicSettings.checkoutPublic || {}) },
          featureFlags: { ...prev.featureFlags, ...(data.publicSettings.featureFlags || {}) },
        }));
      }
      if (typeof data.cmsRawText === 'string' && data.cmsRawText.includes('[BRAND]')) {
        setCmsRawText(data.cmsRawText);
        setCmsSyncedAt(data.cmsSyncedAt || '');
        setCmsSyncSource(data.cmsSyncSource || 'server');
      }
    } catch {
      // Keep canonical fallback cleanly
    }
  }, []);

  useEffect(() => {
    hydrateFromServer();
  }, [hydrateFromServer]);

  // Attach real-time Firestore listeners strictly AFTER auth resolves & user is signed in
  useEffect(() => {
    let unsubs: Array<() => void> = [];

    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      unsubs.forEach((fn) => fn());
      unsubs = [];

      if (!nextUser) return;

      const adminUser =
        Boolean(nextUser.emailVerified) &&
        (nextUser.email || '').toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase();

      unsubs.push(
        onSnapshot(
          adminUser
            ? collection(db, 'products')
            : query(collection(db, 'products'), where('active', '==', true)),
          (snap) => {
            if (!snap.empty) {
              const list = snap.docs
                .map((d) => ({ ...d.data(), id: d.id }) as VantageProduct)
                .sort((a, b) => (Number(a.sortOrder) || 99) - (Number(b.sortOrder) || 99));
              setProducts(list);
            }
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'inventory'),
          (snap) => {
            if (!snap.empty) {
              setInventory(snap.docs.map((d) => ({ ...d.data(), sku: d.id }) as InventoryRecord));
            }
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(
          doc(db, 'customization_config', 'desk_builder'),
          (snap) => {
            if (snap.exists()) {
              setCustomizationConfig({ ...snap.data(), id: snap.id } as CustomizationConfig);
            }
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(
          adminUser
            ? collection(db, 'promotions')
            : query(collection(db, 'promotions'), where('active', '==', true)),
          (snap) => {
            if (!snap.empty) {
              setPromotions(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as PromotionRecord));
            }
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(
          doc(db, 'site_settings', 'public'),
          (snap) => {
            if (snap.exists()) {
              const incoming = snap.data();
              setSiteSettings((prev) => ({
                ...prev,
                ...incoming,
                theme: { ...prev.theme, ...(incoming.theme || {}) },
                seo: { ...prev.seo, ...(incoming.seo || {}), routes: { ...prev.seo.routes, ...(incoming.seo?.routes || {}) } },
                checkoutPublic: { ...prev.checkoutPublic, ...(incoming.checkoutPublic || {}) },
                featureFlags: { ...prev.featureFlags, ...(incoming.featureFlags || {}) },
              }));
            }
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(
          doc(db, 'site_settings', 'cms_content'),
          (snap) => {
            if (snap.exists() && typeof snap.data()?.rawText === 'string') {
              setCmsRawText(snap.data().rawText);
              setCmsSyncedAt(snap.data().syncedAt || '');
              setCmsSyncSource(snap.data().syncSource || 'live-sync');
            }
          },
          () => {}
        )
      );
    });

    return () => {
      unsubAuth();
      unsubs.forEach((fn) => fn());
    };
  }, []);

  // Apply live theme CSS variables
  useEffect(() => {
    const root = document.documentElement;
    const t = siteSettings.theme;
    if (t.bgCanvas) root.style.setProperty('--bg-canvas', t.bgCanvas);
    if (t.bgSurface) root.style.setProperty('--bg-surface', t.bgSurface);
    if (t.bgElevated) root.style.setProperty('--bg-elevated', t.bgElevated);
    if (t.bgObsidian) root.style.setProperty('--bg-obsidian', t.bgObsidian);
    if (t.inkPrimary) root.style.setProperty('--ink-primary', t.inkPrimary);
    if (t.inkSecondary) root.style.setProperty('--ink-secondary', t.inkSecondary);
    if (t.inkTertiary) root.style.setProperty('--ink-tertiary', t.inkTertiary);
    if (t.accentBrass) root.style.setProperty('--accent-primary', t.accentBrass);
    if (t.displayFont) {
      root.style.setProperty(
        '--font-display',
        `'${t.displayFont}', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif`
      );
    }
  }, [siteSettings.theme]);

  const cms = useMemo(() => parseCmsDocText(cmsRawText), [cmsRawText]);

  const brand = useMemo<BrandConfig>(() => {
    const b = cms.brand;
    return {
      brandName: b.BrandName || DEFAULT_BRAND_CONFIG.brandName,
      tagline: b.Tagline || DEFAULT_BRAND_CONFIG.tagline,
      domain: b.Domain || DEFAULT_BRAND_CONFIG.domain,
      conciergeEmail: b.ConciergeEmail || DEFAULT_BRAND_CONFIG.conciergeEmail,
      conciergePhone: b.ConciergePhone || DEFAULT_BRAND_CONFIG.conciergePhone,
      whatsAppNumber: b.WhatsAppNumber || DEFAULT_BRAND_CONFIG.whatsAppNumber,
      studioAddress: b.StudioAddress || DEFAULT_BRAND_CONFIG.studioAddress,
      workshopAddress: b.WorkshopAddress || DEFAULT_BRAND_CONFIG.workshopAddress,
      workingHours: b.WorkingHours || DEFAULT_BRAND_CONFIG.workingHours,
      taxSpec: b.TaxSpec || DEFAULT_BRAND_CONFIG.taxSpec,
      gstin: b.Gstin || DEFAULT_BRAND_CONFIG.gstin,
      legalEntity: b.LegalEntity || DEFAULT_BRAND_CONFIG.legalEntity,
    };
  }, [cms.brand]);

  const inventoryBySku = useMemo(() => {
    const map: Record<string, InventoryRecord> = {};
    for (const inv of inventory) map[inv.sku] = inv;
    return map;
  }, [inventory]);

  const productsById = useMemo(() => {
    const map: Record<string, VantageProduct> = {};
    for (const p of products) map[p.id] = p;
    return map;
  }, [products]);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (user.email || '').toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase()
  );

  const signIn = async (includeDriveReadScope = false) => {
    setAuthErrorHint(null);
    try {
      return await signInWithGooglePopup(includeDriveReadScope);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-blocked') {
        setAuthErrorHint('Popup blocked by browser — allow popups for this site and retry.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthErrorHint('Sign-in domain is not authorized yet.');
      } else {
        setAuthErrorHint(err?.message || 'Sign-in cancelled or failed.');
      }
      throw err;
    }
  };

  const signOut = async () => {
    await signOutUser();
  };

  const refreshCmsFromServer = async () => {
    try {
      const res = await fetch('/api/content/refresh', { method: 'POST' });
      const data = await res.json();
      if (data.cmsRawText) {
        setCmsRawText(data.cmsRawText);
        setCmsSyncedAt(data.syncedAt || '');
        setCmsSyncSource(data.source || 'server');
      }
      return { ok: true, message: data.message || 'Refreshed CMS copy.' };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'Failed to refresh CMS.' };
    }
  };

  return (
    <SiteContext.Provider
      value={{
        brand,
        cms,
        cmsRawText,
        cmsSyncedAt,
        cmsSyncSource,
        siteSettings,
        products,
        inventory,
        inventoryBySku,
        productsById,
        customizationConfig,
        promotions,
        user,
        authReady,
        isAdmin,
        authErrorHint,
        signIn,
        signOut,
        refreshPublicData: hydrateFromServer,
        refreshCmsFromServer,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
};

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
