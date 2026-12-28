import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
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
import { parseCmsDocText, splitPipeList, type ParsedCmsContent } from '../cms/cmsParser';
import {
  buildLiveCatalog,
  type CatalogOverrideRecord,
} from '../data/catalog';

export interface ThemeSettings {
  bgCanvas: string;
  bgSurface: string;
  bgElevated: string;
  bgObsidian: string;
  inkPrimary: string;
  inkSecondary: string;
  inkTertiary: string;
  accentBrass: string;
  displayFont: 'Cormorant Garamond' | 'Instrument Serif';
  defaultIncludeGst: boolean;
  showAnnouncementBar: boolean;
}

export interface RouteSeoOverride {
  title: string;
  description: string;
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
  routes: Record<string, RouteSeoOverride>;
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
    bgCanvas: '#F5F1E8',
    bgSurface: '#ECE6D9',
    bgElevated: '#FAF8F3',
    bgObsidian: '#131210',
    inkPrimary: '#181614',
    inkSecondary: '#5C564E',
    inkTertiary: '#8A8277',
    accentBrass: '#9E7B42',
    displayFont: 'Cormorant Garamond',
    defaultIncludeGst: false,
    showAnnouncementBar: true,
  },
  seo: {
    siteTitle: 'Desk for CEOs — Executive Desk Systems, Desktop Instruments & Command Seating',
    siteDescription:
      'Ultra-luxury Indian executive desks, desktop power & stone Qi2 instruments, and climate-tuned command chairs crafted at The Jaipur Karkhana.',
    keywords:
      'executive desk India, modular teak desk, CEO desk Jaipur, sit stand desk India, ergonomic leather chair India, Moradabad brass desk accessories',
    canonicalBaseUrl: 'https://deskforceos.cloud.run',
    ogImageUrl: '',
    robotsPolicy: 'index, follow',
    googleSiteVerification: '',
    enableJsonLdSchema: true,
    routes: {
      '/': {
        title: 'Desk for CEOs — Executive Desk Systems, Desktop Instruments & Command Seating',
        description:
          'Explore Chatush modular desks, Sthapatya custom-proportioned monolith desks, Upakarana flush brass/marble instruments, and Simhasana executive seating.',
      },
      '/product/chatush': {
        title: 'Chatush Modular Executive Desk — 3D Configurator | Desk for CEOs',
        description:
          'Configure Chatush 350×350 mm interlocking solid CP Teak, Greenlam AFX, Kanpur Leather & Makrana Marble Qi2 tiles in real-time 3D.',
      },
      '/product/sthapatya': {
        title: 'Sthapatya Proportioned Monolith & Sit-Stand CEO Desk | Desk for CEOs',
        description:
          'Millimeter-proportioned 110–220 cm solid Indian hardwood & motorized sit-stand executive desk with Kerala coir cable channel.',
      },
      '/product/vistara': {
        title: 'Vistara Telescopic Expandable Wing & Corner CEO Desk | Desk for CEOs',
        description:
          'Expandable 120–240 cm Tata Structura telescopic steel & solid CP Teak executive desk with asymmetric 30–60 cm wings and Prabha quartz halo lighting.',
      },
      '/product/vyuh': {
        title: 'Vyuh 120×60 cm Compact Vertical Jali Executive Desk | Desk for CEOs',
        description:
          'Compact 120×60 cm urban founder study with removable Deccan steel & CP Teak Jali pegboard bridge and 3-height under-desk UPS shelf.',
      },
      '/product/upakarana': {
        title: 'Upakarana Desktop Instruments & 230V/100W GaN Modules | Desk for CEOs',
        description:
          'Flush rotary brass Indian 3-pin + 100W USB-C pucks, sub-surface Makrana marble Qi2 chargers, magnetic Kanpur saddle-leather blotters & monitor risers.',
      },
      '/product/simhasana': {
        title: 'Simhasana Executive & Malabar Cane Command Chairs | Desk for CEOs',
        description:
          'Twelve-hour ergonomic executive chairs in Kanpur saddle leather, Malabar rattan cane, and Nagpur CP Teak with marble-safe whisper casters.',
      },
      '/bespoke-desks': {
        title: 'Bespoke Cabin Desks & Leadership Fleet Commissions | Desk for CEOs',
        description:
          'Commission alcove-proportioned executive desks, custom L/U command wings, and 3–50 workstation leadership suites with B2B 18% GST Input Tax Credit.',
      },
      '/price-list': {
        title: 'Master INR Price & 18% GST HSN Schedule | Desk for CEOs',
        description:
          'Downloadable B2B INR pricing schedule with HSN 940330 and HSN 940130 classifications for corporate procurement.',
      },
      '/about': {
        title: 'The Jaipur Karkhana — Indian Timber, Brass & Saddlery | Desk for CEOs',
        description:
          'Inside our Sitapura 5-axis CNC timber, Jamnagar brass, Kishangarh marble, and Kanpur leather craft floor.',
      },
      '/contact': {
        title: 'Studio, Karkhana & Executive Concierge | Desk for CEOs Jaipur',
        description:
          'Book a private material consultation in Tilak Nagar or Sitapura, Jaipur, or connect with our executive workspace concierge.',
      },
    },
  },
  checkoutPublic: {
    activeGateway: 'razorpay',
    mode: 'test',
    razorpayKeyId: '',
    stripePublishableKey: '',
    advancePercentage: 50,
    enableUpi: true,
    enableNetbanking: true,
    enableCorporateCards: true,
    enableB2bProforma: true,
    bankBeneficiary: 'Desk for CEOs Atelier',
    bankName: 'HDFC Bank · C-Scheme Corporate Branch, Jaipur',
    bankAccountNumber: '50200094821044',
    bankIfsc: 'HDFC0000054',
  },
  featureFlags: {
    enableDirectCheckout: true,
    enableAiErgonomicAudit: true,
    enableWhatsAppConcierge: true,
    enable3dSnapshotInBom: true,
    enableMarqueeAutoScroll: true,
  },
  updatedAt: new Date().toISOString(),
};

interface SiteContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authErrorHint: string | null;
  signIn: (withDriveReadScope?: boolean) => Promise<{ user: User; googleAccessToken: string | null }>;
  signOut: () => Promise<void>;

  cmsRawText: string;
  cmsSyncedAt: string | null;
  cmsSyncSource: string;
  cms: ParsedCmsContent;
  brand: BrandConfig;
  siteSettings: PublicSiteSettings;
  catalog: ReturnType<typeof buildLiveCatalog>;
  catalogOverrides: Record<string, CatalogOverrideRecord>;
  refreshCmsFromServer: () => Promise<{ ok: boolean; message: string }>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export const SiteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authErrorHint, setAuthErrorHint] = useState<string | null>(null);

  const [cmsRawText, setCmsRawText] = useState<string>(DEFAULT_CMS_DOC_TEXT);
  const [cmsSyncedAt, setCmsSyncedAt] = useState<string | null>(null);
  const [cmsSyncSource, setCmsSyncSource] = useState<string>('canonical-mirror');
  const [siteSettings, setSiteSettings] = useState<PublicSiteSettings>(DEFAULT_PUBLIC_SITE_SETTINGS);
  const [catalogOverrides, setCatalogOverrides] = useState<Record<string, CatalogOverrideRecord>>(
    {}
  );

  // 1. Auth state listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // 2A. Hydrate public storefront settings, Drive CMS, and catalog overrides from /api/public-data for all visitors
  useEffect(() => {
    fetch('/api/public-data')
      .then((r) => (r.ok ? r.json() : null))
      .then((payload) => {
        if (!payload) return;
        if (payload.cmsRawText && payload.cmsRawText.length > 50) {
          setCmsRawText(payload.cmsRawText);
          setCmsSyncedAt(payload.cmsSyncedAt || null);
          setCmsSyncSource(payload.cmsSyncSource || 'drive-cms');
        }
        if (payload.publicSettings && typeof payload.publicSettings === 'object') {
          const d = payload.publicSettings as Partial<PublicSiteSettings>;
          setSiteSettings((prev) => ({
            ...prev,
            ...d,
            theme: { ...prev.theme, ...(d.theme || {}) },
            seo: {
              ...prev.seo,
              ...(d.seo || {}),
              routes: { ...prev.seo.routes, ...(d.seo?.routes || {}) },
            },
            checkoutPublic: { ...prev.checkoutPublic, ...(d.checkoutPublic || {}) },
            featureFlags: { ...prev.featureFlags, ...(d.featureFlags || {}) },
          }));
        }
        if (payload.catalogOverrides && typeof payload.catalogOverrides === 'object') {
          setCatalogOverrides(payload.catalogOverrides);
        }
      })
      .catch(() => {});
  }, []);

  // 2B. Real-time Firestore listeners gated strictly on authenticated user
  useEffect(() => {
    if (!user) return;

    const unsubPublic = onSnapshot(
      doc(db, 'site_settings', 'public'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Partial<PublicSiteSettings>;
          setSiteSettings((prev) => ({
            ...prev,
            ...d,
            theme: { ...prev.theme, ...(d.theme || {}) },
            seo: {
              ...prev.seo,
              ...(d.seo || {}),
              routes: { ...prev.seo.routes, ...(d.seo?.routes || {}) },
            },
            checkoutPublic: { ...prev.checkoutPublic, ...(d.checkoutPublic || {}) },
            featureFlags: { ...prev.featureFlags, ...(d.featureFlags || {}) },
          }));
        }
      },
      () => {}
    );

    const unsubCms = onSnapshot(
      doc(db, 'site_settings', 'cms_content'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          if (typeof d.rawText === 'string' && d.rawText.trim().length > 50) {
            setCmsRawText(d.rawText);
            setCmsSyncedAt(d.syncedAt || null);
            setCmsSyncSource(d.syncSource || 'drive-cms');
          }
        }
      },
      () => {}
    );

    const unsubCatalog = onSnapshot(
      collection(db, 'catalog_items'),
      (snap) => {
        const map: Record<string, CatalogOverrideRecord> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data() as CatalogOverrideRecord;
          map[docSnap.id] = { ...d, id: docSnap.id };
        });
        setCatalogOverrides(map);
      },
      () => {}
    );

    return () => {
      unsubPublic();
      unsubCms();
      unsubCatalog();
    };
  }, [user]);

  // 3. Apply live CSS variables from Admin Theme Customizer
  useEffect(() => {
    const root = document.documentElement;
    const t = siteSettings.theme;
    root.style.setProperty('--bg-canvas', t.bgCanvas);
    root.style.setProperty('--bg-surface', t.bgSurface);
    root.style.setProperty('--bg-elevated', t.bgElevated);
    root.style.setProperty('--bg-obsidian', t.bgObsidian);
    root.style.setProperty('--ink-primary', t.inkPrimary);
    root.style.setProperty('--ink-secondary', t.inkSecondary);
    root.style.setProperty('--ink-tertiary', t.inkTertiary);
    root.style.setProperty('--accent-brass', t.accentBrass);
    root.style.setProperty('--font-display', `'${t.displayFont}', Georgia, serif`);
  }, [siteSettings.theme]);

  const cms = useMemo(() => parseCmsDocText(cmsRawText), [cmsRawText]);

  const brand: BrandConfig = useMemo(() => {
    const b = cms.brand;
    return {
      brandName: b.BrandName || DEFAULT_BRAND_CONFIG.brandName,
      workshopName: b.WorkshopName || DEFAULT_BRAND_CONFIG.workshopName,
      tagline: b.Tagline || DEFAULT_BRAND_CONFIG.tagline,
      announcementBar: b.AnnouncementBar || DEFAULT_BRAND_CONFIG.announcementBar,
      studioAddress: b.StudioAddress || DEFAULT_BRAND_CONFIG.studioAddress,
      workshopAddress: b.WorkshopAddress || DEFAULT_BRAND_CONFIG.workshopAddress,
      conciergeEmail: b.ConciergeEmail || DEFAULT_BRAND_CONFIG.conciergeEmail,
      conciergePhone: b.ConciergePhone || DEFAULT_BRAND_CONFIG.conciergePhone,
      whatsAppNumber: b.WhatsAppNumber || DEFAULT_BRAND_CONFIG.whatsAppNumber,
      workingHours: b.WorkingHours || DEFAULT_BRAND_CONFIG.workingHours,
      currency: 'INR',
      gstRate: 0.18,
      hsnDesksAndAccessories: '940330',
      hsnChairs: '940130',
      taxSpec: b.TaxSpec || DEFAULT_BRAND_CONFIG.taxSpec,
      legalFooter: {
        entity: b.EntityName || DEFAULT_BRAND_CONFIG.legalFooter.entity,
        gstin: b.GSTIN || DEFAULT_BRAND_CONFIG.legalFooter.gstin,
        udyam: b.Udyam || DEFAULT_BRAND_CONFIG.legalFooter.udyam,
      },
      deliveryMetros: splitPipeList(b.DeliveryMetros, DEFAULT_BRAND_CONFIG.deliveryMetros),
      privacyNotice: b.PrivacyNotice || DEFAULT_BRAND_CONFIG.privacyNotice,
    };
  }, [cms]);

  const catalog = useMemo(
    () => buildLiveCatalog(cms, catalogOverrides),
    [cms, catalogOverrides]
  );

  const isAdmin = useMemo(() => {
    if (!user?.email || !user.emailVerified) return false;
    return user.email.toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase();
  }, [user]);

  const signIn = async (withDriveReadScope = false) => {
    setAuthErrorHint(null);
    try {
      return await signInWithGooglePopup(withDriveReadScope);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('auth/popup-blocked') ||
        msg.includes('auth/popup-closed-by-user') ||
        msg.includes('auth/cancelled-popup-request') ||
        msg.includes('auth/unauthorized-domain') ||
        (typeof window !== 'undefined' && window.self !== window.top)
      ) {
        setAuthErrorHint('popup-fallback');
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
        setCmsSyncedAt(data.syncedAt || new Date().toISOString());
        setCmsSyncSource(data.source || 'drive-export');
      }
      return { ok: Boolean(data.ok), message: data.message || 'Synchronized.' };
    } catch (err: unknown) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to reach CMS refresh endpoint.',
      };
    }
  };

  return (
    <SiteContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        authErrorHint,
        signIn,
        signOut,
        cmsRawText,
        cmsSyncedAt,
        cmsSyncSource,
        cms,
        brand,
        siteSettings,
        catalog,
        catalogOverrides,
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
