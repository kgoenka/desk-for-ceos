import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Bell,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Globe,
  Loader2,
  Lock,
  LogIn,
  Palette,
  RefreshCw,
  Save,
  Send,
  Shield,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  db,
  handleFirestoreError,
  OperationType,
  PRIMARY_OWNER_EMAIL,
} from '../firebase';
import {
  DEFAULT_PUBLIC_SITE_SETTINGS,
  useSite,
  type PublicSiteSettings,
} from '../context/SiteContext';
import {
  DRIVE_CMS_DOC_ID,
  DRIVE_CMS_DOC_URL,
  DRIVE_CMS_FOLDER_URL,
  formatInr,
} from '../config/brand';
import type { AccessoryId, ChairId, ChatushSetId, ModuleId } from '../data/catalog';
import { SeoHead } from '../components/SeoHead';

type AdminTabId =
  | 'drive-cms'
  | 'theme-brand'
  | 'catalog-pricing'
  | 'payments'
  | 'zoho-invoices'
  | 'notifications'
  | 'seo'
  | 'orders-access';

const DEFAULT_NOTIFICATION_TEMPLATES = {
  order_confirmed: {
    subject: 'Commission Confirmed — {{order_ref}} | Desk for CEOs Jaipur',
    emailBody:
      'Namaste {{client_name}},\n\nYour Desk for CEOs commission ({{order_ref}}) totaling ₹{{total_inr}} (Incl. 18% GST) for white-glove installation in {{delivery_city}} is registered with The Jaipur Karkhana.\n\nInvoice Reference: {{invoice_no}}\n\nWarm regards,\nDesk for CEOs Concierge',
    whatsappBody:
      'Namaste {{client_name}} — Your Desk for CEOs commission {{order_ref}} (₹{{total_inr}}) for {{delivery_city}} is confirmed at The Jaipur Karkhana. GST Invoice: {{invoice_no}}.',
    smsBody:
      'Desk for CEOs: Commission {{order_ref}} (INR {{total_inr}}) confirmed for {{delivery_city}}. Ref {{invoice_no}}.',
  },
  bespoke_brief_received: {
    subject: 'Sitapura Engineering Docket {{order_ref}} — 3D CAD Proof in 48 Hrs',
    emailBody:
      'Namaste {{client_name}},\n\nWe have logged your bespoke executive workspace brief ({{order_ref}}) for {{delivery_city}}. Our Sitapura 5-axis CNC architects will share your millimeter-dimensioned 3D CAD proof and 18% GST schedule within 48 hours.',
    whatsappBody:
      'Desk for CEOs Concierge: Bespoke brief {{order_ref}} received for {{delivery_city}}. Your 3D CAD proof & GST quote will arrive within 48 hours.',
    smsBody: 'Desk for CEOs: Bespoke brief {{order_ref}} registered. 3D CAD proof within 48 hrs.',
  },
  zoho_invoice_issued: {
    subject: 'B2B GST Tax Invoice {{invoice_no}} ({{order_ref}}) — HSN 940330 / 940130',
    emailBody:
      'Namaste {{client_name}},\n\nYour B2B GST Invoice {{invoice_no}} for Commission {{order_ref}} (Buyer GSTIN: {{gstin}}) has been generated and is available in your Commissions Portal.',
    whatsappBody:
      'Desk for CEOs: B2B GST Invoice {{invoice_no}} for {{order_ref}} (₹{{total_inr}}) is ready in your Commissions Portal.',
    smsBody: 'Desk for CEOs: GST Invoice {{invoice_no}} issued for {{order_ref}}.',
  },
  karkhana_production_update: {
    subject: 'Karkhana Floor Update — {{order_ref}} is now in {{production_stage}}',
    emailBody:
      'Namaste {{client_name}},\n\nYour commission {{order_ref}} has progressed to stage: {{production_stage}} at Plot E-114, Sitapura Industrial Precinct, Jaipur.',
    whatsappBody:
      'The Jaipur Karkhana Update: Your commission {{order_ref}} has entered stage "{{production_stage}}".',
    smsBody: 'Desk for CEOs: {{order_ref}} status updated to {{production_stage}}.',
  },
  dispatch_scheduled: {
    subject: 'White-Glove Crate Dispatched — {{order_ref}} to {{delivery_city}}',
    emailBody:
      'Namaste {{client_name}},\n\nYour Gurjan-framed flight crate for {{order_ref}} has departed Sitapura, Jaipur for white-glove cabin installation in {{delivery_city}}.',
    whatsappBody:
      'Desk for CEOs: Flight crate for {{order_ref}} dispatched to {{delivery_city}}. Our installation technicians will coordinate cabin entry.',
    smsBody: 'Desk for CEOs: {{order_ref}} crate dispatched for white-glove install in {{delivery_city}}.',
  },
};

export const AdminPanelPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    signIn,
    siteSettings,
    cmsRawText,
    cmsSyncedAt,
    cmsSyncSource,
    cms,
    catalog,
    catalogOverrides,
    refreshCmsFromServer,
  } = useSite();

  const [tab, setTab] = useState<AdminTabId>('drive-cms');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  // Local editable states hydrated from Firestore
  const [draftPublic, setDraftPublic] = useState<PublicSiteSettings>(siteSettings);
  const [editableCmsText, setEditableCmsText] = useState<string>(cmsRawText);

  // Admin-only integration configs (/admin_integrations/*)
  const [paymentSecretCfg, setPaymentSecretCfg] = useState({
    razorpayKeyId: '',
    razorpayKeySecret: '',
    razorpayWebhookSecret: '',
    stripeSecretKey: '',
    autoCapture: true,
  });

  const [zohoCfg, setZohoCfg] = useState({
    enabled: true,
    dataCenter: 'in',
    organizationId: '',
    clientId: '',
    clientSecret: '',
    refreshToken: '',
    supplierStateCode: '08',
    autoCreateInvoiceOnPayment: true,
    autoCreateProformaOnOrder: true,
    salesAccountName: 'Executive Workspace Sales',
  });

  const [notifCfg, setNotifCfg] = useState({
    emailEnabled: true,
    resendApiKey: '',
    senderName: 'Desk for CEOs Concierge',
    senderEmail: 'concierge@deskforceos.in',
    conciergeRecipients: 'goenka.kshitij@gmail.com, concierge@deskforceos.in',
    karkhanaRecipients: 'karkhana@deskforceos.in',
    whatsappEnabled: false,
    whatsappPhoneNumberId: '',
    whatsappAccessToken: '',
    whatsappAdminNumber: '919527730502',
    smsEnabled: false,
    smsProvider: 'msg91',
    smsAuthKey: '',
    smsSenderId: 'DFCEOS',
    smsDltTemplateId: '',
    templates: DEFAULT_NOTIFICATION_TEMPLATES,
  });
  const [selectedTemplateEvent, setSelectedTemplateEvent] =
    useState<keyof typeof DEFAULT_NOTIFICATION_TEMPLATES>('order_confirmed');

  // Orders, Briefs, and Notification Logs
  const [allOrders, setAllOrders] = useState<Array<Record<string, any>>>([]);
  const [allBriefs, setAllBriefs] = useState<Array<Record<string, any>>>([]);
  const [notifLogs, setNotifLogs] = useState<Array<Record<string, any>>>([]);
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});

  useEffect(() => {
    setDraftPublic(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    setEditableCmsText(cmsRawText);
  }, [cmsRawText]);

  // Load admin-only Firestore collections ONLY when authenticated as Admin
  useEffect(() => {
    if (!user || !isAdmin) return;

    const loadSecrets = async () => {
      try {
        const paySnap = await getDoc(doc(db, 'admin_integrations', 'payment_gateway'));
        if (paySnap.exists() && paySnap.data().config) {
          setPaymentSecretCfg((prev) => ({ ...prev, ...paySnap.data().config }));
        }
        const zohoSnap = await getDoc(doc(db, 'admin_integrations', 'zoho_books'));
        if (zohoSnap.exists() && zohoSnap.data().config) {
          setZohoCfg((prev) => ({ ...prev, ...zohoSnap.data().config }));
        }
        const notifSnap = await getDoc(doc(db, 'admin_integrations', 'notifications'));
        if (notifSnap.exists() && notifSnap.data().config) {
          const cfg = notifSnap.data().config;
          setNotifCfg((prev) => ({
            ...prev,
            ...cfg,
            templates: { ...prev.templates, ...(cfg.templates || {}) },
          }));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'admin_integrations');
      }
    };
    loadSecrets();

    const unsubOrders = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const list: Array<Record<string, any>> = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setAllOrders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubBriefs = onSnapshot(
      collection(db, 'bespoke_briefs'),
      (snap) => {
        const list: Array<Record<string, any>> = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setAllBriefs(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bespoke_briefs')
    );

    const unsubLogs = onSnapshot(
      collection(db, 'notification_logs'),
      (snap) => {
        const list: Array<Record<string, any>> = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setNotifLogs(list.slice(0, 25));
      },
      () => {}
    );

    return () => {
      unsubOrders();
      unsubBriefs();
      unsubLogs();
    };
  }, [user, isAdmin]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setStatusBanner({ type, text });
    setTimeout(() => setStatusBanner(null), 6000);
  };

  /* ---------------- HANDLERS ---------------- */

  const handleSavePublicSettings = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const cleanPublic: PublicSiteSettings = {
        cmsDocId: draftPublic.cmsDocId,
        cmsFolderId: draftPublic.cmsFolderId,
        theme: draftPublic.theme,
        seo: draftPublic.seo,
        checkoutPublic: draftPublic.checkoutPublic,
        featureFlags: draftPublic.featureFlags,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'site_settings', 'public'), cleanPublic);
      showToast('ok', 'Public storefront theme, SEO, and feature settings published live.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to save public settings.');
    } finally {
      setBusy(false);
    }
  };

  // 1-Click Direct Private Google Drive OAuth Pull -> Firestore /site_settings/cms_content
  const handlePullPrivateDriveDocViaGoogleOAuth = async () => {
    setBusy(true);
    try {
      const { user: signedUser, googleAccessToken } = await signIn(true);
      if (!googleAccessToken) {
        throw new Error('Google Drive read permission was not returned by popup.');
      }
      const docId = draftPublic.cmsDocId || DRIVE_CMS_DOC_ID;
      const exportRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
          docId
        )}/export?mimeType=text/plain`,
        {
          headers: { Authorization: `Bearer ${googleAccessToken}` },
        }
      );
      if (!exportRes.ok) {
        throw new Error(
          `Google Drive API returned HTTP ${exportRes.status}. Verify Document ID ${docId}.`
        );
      }
      const rawText = await exportRes.text();
      const idToken = await signedUser.getIdToken();
      const pushRes = await fetch('/api/cms/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          docId,
          rawText,
          syncSource: 'google-drive-oauth-live',
        }),
      });
      const pushData = await pushRes.json();
      if (!pushRes.ok) throw new Error(pushData.error || 'Failed to publish CMS snapshot.');
      setEditableCmsText(rawText);
      showToast(
        'ok',
        `Synchronized ${Object.keys(pushData.sectionsCount || {}).length || 'all'} sections live from Workbench / Desk for CEOs / Desk for CEOs Content!`
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Google Drive OAuth sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublishEditedCmsText = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/cms/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          docId: draftPublic.cmsDocId || DRIVE_CMS_DOC_ID,
          rawText: editableCmsText,
          syncSource: 'admin-cms-editor',
        }),
      });
      if (!res.ok) throw new Error('Failed to publish CMS text');
      showToast('ok', 'Live CMS content snapshot updated immediately across all pages.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCatalogItemPrice = async (
    itemId: string,
    category: string,
    name: string,
    hsn: string,
    newPriceInr: number
  ) => {
    if (!user) return;
    setBusy(true);
    try {
      await setDoc(
        doc(db, 'catalog_items', itemId),
        {
          id: itemId,
          category,
          name,
          priceInr: newPriceInr,
          hsn,
          gstPercent: 18,
          active: true,
          featured: false,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      showToast('ok', `Updated live INR price for ${name} to ${formatInr(newPriceInr)}.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Catalog update failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePayments = async () => {
    if (!user) return;
    setBusy(true);
    try {
      // 1. Save public-safe payment flags & publishable Key ID to /site_settings/public
      const nextPublic: PublicSiteSettings = {
        cmsDocId: draftPublic.cmsDocId,
        cmsFolderId: draftPublic.cmsFolderId,
        theme: draftPublic.theme,
        seo: draftPublic.seo,
        checkoutPublic: {
          ...draftPublic.checkoutPublic,
          razorpayKeyId: paymentSecretCfg.razorpayKeyId.trim(),
        },
        featureFlags: draftPublic.featureFlags,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'site_settings', 'public'), nextPublic);

      // 2. Save private secrets ONLY to admin-locked /admin_integrations/payment_gateway
      await setDoc(doc(db, 'admin_integrations', 'payment_gateway'), {
        provider: nextPublic.checkoutPublic.activeGateway,
        enabled: true,
        mode: nextPublic.checkoutPublic.mode,
        config: paymentSecretCfg,
        updatedAt: new Date().toISOString(),
        updatedByUid: user.uid,
      });
      showToast(
        'ok',
        `Payment Gateway (${nextPublic.checkoutPublic.activeGateway.toUpperCase()} · ${nextPublic.checkoutPublic.mode.toUpperCase()}) saved securely.`
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to save payment gateway.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveZoho = async (testAfterSave = false) => {
    if (!user) return;
    setBusy(true);
    try {
      await setDoc(doc(db, 'admin_integrations', 'zoho_books'), {
        provider: 'zoho_books',
        enabled: zohoCfg.enabled,
        mode: zohoCfg.dataCenter,
        config: zohoCfg,
        updatedAt: new Date().toISOString(),
        updatedByUid: user.uid,
      });
      if (testAfterSave) {
        const token = await user.getIdToken();
        const res = await fetch('/api/zoho/test-connection', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        showToast(data.ok ? 'ok' : 'err', data.message || 'Zoho test finished.');
      } else {
        showToast('ok', 'Zoho Books / Zoho Invoice GST settings saved.');
      }
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to save Zoho config.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotifications = async (sendTest = false) => {
    if (!user) return;
    setBusy(true);
    try {
      await setDoc(doc(db, 'admin_integrations', 'notifications'), {
        provider: 'omnichannel',
        enabled: notifCfg.emailEnabled || notifCfg.whatsappEnabled || notifCfg.smsEnabled,
        mode: 'live',
        config: notifCfg,
        updatedAt: new Date().toISOString(),
        updatedByUid: user.uid,
      });
      if (sendTest) {
        const token = await user.getIdToken();
        const res = await fetch('/api/notifications/test', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ event: selectedTemplateEvent }),
        });
        const data = await res.json();
        showToast(data.ok ? 'ok' : 'err', data.message || 'Test notification dispatched.');
      } else {
        showToast('ok', 'Notifications Manager credentials and templates saved.');
      }
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to save notifications.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateOrderStage = async (
    orderDocId: string,
    productionStatus: string,
    notifyClient = false
  ) => {
    if (!user) return;
    setBusy(true);
    try {
      await updateDoc(doc(db, 'orders', orderDocId), {
        productionStatus,
        updatedAt: new Date().toISOString(),
      });
      if (notifyClient) {
        const token = await user.getIdToken();
        await fetch('/api/notifications/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderDocId,
            event:
              productionStatus === 'dispatched'
                ? 'dispatch_scheduled'
                : 'karkhana_production_update',
          }),
        });
      }
      showToast('ok', `Order updated to ${productionStatus}.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Order update failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncZohoInvoiceForOrder = async (orderDocId: string) => {
    if (!user) return;
    setBusy(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/zoho/sync-invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderDocId }),
      });
      const data = await res.json();
      showToast(data.ok ? 'ok' : 'err', data.message || 'Zoho invoice synchronized.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Zoho invoice sync failed');
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- AUTH GATE ---------------- */
  if (!authReady) return null;

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
        <SeoHead titleOverride="Website Admin OS | Desk for CEOs" />
        <Lock className="w-10 h-10 text-[#9E7B42] mx-auto" />
        <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
          Desk for CEOs · Control Plane
        </div>
        <h1 className="font-display text-4xl">Sign in with Google to open the Website Admin Panel</h1>
        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          Manage your live Google Drive CMS Doc, brand &amp; theme palette, catalog INR prices,
          Razorpay / Stripe gateways, Zoho GST Invoices, omnichannel notifications, SEO, and orders.
        </p>
        <button
          type="button"
          onClick={() => signIn().catch(() => {})}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider cursor-pointer"
        >
          <LogIn className="w-4 h-4 text-[#C59B57]" /> Sign in with Google ({PRIMARY_OWNER_EMAIL})
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <Shield className="w-10 h-10 text-red-700 mx-auto" />
        <h1 className="font-display text-3xl">Restricted Atelier Console</h1>
        <p className="text-xs text-[var(--ink-secondary)]">
          Signed in as <strong>{user.email}</strong>. Administrative privileges are restricted to{' '}
          <strong>{PRIMARY_OWNER_EMAIL}</strong> and authorized Karkhana administrators.
        </p>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTabId; label: string; icon: React.ReactNode }> = [
    { id: 'drive-cms', label: '01 · Drive CMS Doc', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'theme-brand', label: '02 · Theme & Brand', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'catalog-pricing', label: '03 · Catalog & INR', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'payments', label: '04 · Payment Gateway', icon: <CreditCard className="w-3.5 h-3.5" /> },
    { id: 'zoho-invoices', label: '05 · Zoho GST Invoices', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
    { id: 'notifications', label: '06 · Notifications', icon: <Bell className="w-3.5 h-3.5" /> },
    { id: 'seo', label: '07 · SEO & Sitemap', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'orders-access', label: `08 · Orders (${allOrders.length}) & Access`, icon: <Truck className="w-3.5 h-3.5" /> },
  ];

  const catalogRowsForAdmin = [
    ...(['solo', 'ceo', 'counsel', 'l-command'] as ChatushSetId[]).map((id) => ({
      key: `chatush-${id}`,
      category: 'Chatush Set',
      name: catalog.chatushSets[id].name,
      hsn: '940330',
      price: catalog.chatushSets[id].priceInr,
    })),
    {
      key: 'sthapatya-base',
      category: 'Sthapatya Base',
      name: 'Sthapatya Base Monolith (140×70 cm)',
      hsn: '940330',
      price: catalog.sthapatyaPricing.basePriceInr,
    },
    {
      key: 'pillar-vistara',
      category: 'Vistara Core',
      name: 'Vistara Telescopic Wing Desk Core (120×75 cm)',
      hsn: '940330',
      price: catalog.pillars.find((p) => p.id === 'vistara')?.startingPriceInr || 124000,
    },
    {
      key: 'pillar-vyuh',
      category: 'Vyuh Core',
      name: 'Vyuh Compact Vertical Study (120×60 cm)',
      hsn: '940330',
      price: catalog.pillars.find((p) => p.id === 'vyuh')?.startingPriceInr || 108000,
    },
    ...(Object.keys(catalog.modules) as ModuleId[]).map((id) => ({
      key: `module-${id}`,
      category: 'Chatush Module',
      name: catalog.modules[id].name,
      hsn: '940330',
      price: catalog.modules[id].standalonePriceInr,
    })),
    ...(Object.keys(catalog.accessories) as AccessoryId[]).map((id) => ({
      key: `accessory-${id}`,
      category: 'Upakarana Instrument',
      name: catalog.accessories[id].name,
      hsn: '940330',
      price: catalog.accessories[id].priceInr,
    })),
    ...(Object.keys(catalog.chairs) as ChairId[]).map((id) => ({
      key: `chair-${id}`,
      category: 'Simhasana Chair',
      name: catalog.chairs[id].name,
      hsn: '940130',
      price: catalog.chairs[id].priceInr,
    })),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SeoHead titleOverride="Website Admin Panel & Integrations OS | Desk for CEOs" />

      {/* Top Admin Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline-border pb-6">
        <div>
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            Desk for CEOs · Master Control Plane · Signed in as {user.email}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl">
            Website Admin Panel &amp; Enterprise Integrations
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={DRIVE_CMS_DOC_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase"
          >
            Open &ldquo;Desk for CEOs Content&rdquo; Doc <ExternalLink className="w-3.5 h-3.5 text-[#C59B57]" />
          </a>
        </div>
      </div>

      {/* Status Toast */}
      {statusBanner && (
        <div
          role="alert"
          className={`p-4 border text-xs font-mono-spec flex items-center gap-2.5 ${
            statusBanner.type === 'ok'
              ? 'bg-[#e6f4ea] border-[#137333]/40 text-[#137333]'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* 8-Tab Switcher */}
      <div className="flex flex-wrap gap-1.5 border-b hairline-border pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono-spec border transition cursor-pointer ${
              tab === t.id
                ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                : 'bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hairline-border hover:border-[#9E7B42]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* =====================================================================
       * TAB 01: GOOGLE DRIVE LIVE CMS DOC MANAGER
       * =================================================================== */}
      {tab === 'drive-cms' && (
        <div className="space-y-6">
          <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
                  Connected Google Drive Source · Workbench / Desk for CEOs / Desk for CEOs Content
                </div>
                <h2 className="font-display text-3xl">Live Google Doc Content Synchronization</h2>
                <p className="text-xs text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
                  Edit any headline, product story, material specification, FAQ, or ₹ price inside{' '}
                  <strong>Desk for CEOs Content</strong> in your Google Drive. Use 1-Click OAuth
                  Pull below while your Doc is private — or set the Doc&apos;s link sharing to{' '}
                  <em>Anyone with the link: Viewer</em> for zero-click 60-second automatic background
                  refresh.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={DRIVE_CMS_DOC_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border hairline-border bg-[var(--bg-canvas)] text-xs font-mono-spec hover:border-[#9E7B42]"
                >
                  Edit Google Doc <ExternalLink className="w-3.5 h-3.5 text-[#9E7B42]" />
                </a>
                <a
                  href={DRIVE_CMS_FOLDER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border hairline-border bg-[var(--bg-canvas)] text-xs font-mono-spec hover:border-[#9E7B42]"
                >
                  Workbench / Desk for CEOs Folder <ExternalLink className="w-3.5 h-3.5 text-[#9E7B42]" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs font-mono-spec">
              <div className="p-3.5 bg-[var(--bg-canvas)] border hairline-border">
                <div className="text-[var(--ink-tertiary)]">GOOGLE DOC ID</div>
                <input
                  value={draftPublic.cmsDocId}
                  onChange={(e) =>
                    setDraftPublic({ ...draftPublic, cmsDocId: e.target.value.trim() })
                  }
                  className="w-full mt-1 px-2 py-1 bg-white border hairline-border text-xs"
                />
              </div>
              <div className="p-3.5 bg-[var(--bg-canvas)] border hairline-border">
                <div className="text-[var(--ink-tertiary)]">PARSED SECTIONS ACTIVE</div>
                <div className="text-base font-semibold mt-1">
                  {Object.keys(cms.sections).length} Live [SECTION] Blocks
                </div>
              </div>
              <div className="p-3.5 bg-[var(--bg-canvas)] border hairline-border">
                <div className="text-[var(--ink-tertiary)]">LAST SYNC SOURCE &amp; TIME</div>
                <div className="mt-1 truncate">
                  {cmsSyncSource} ·{' '}
                  {cmsSyncedAt ? new Date(cmsSyncedAt).toLocaleString('en-IN') : 'Initial Seed'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={handlePullPrivateDriveDocViaGoogleOAuth}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#9E7B42] text-white text-xs font-mono-spec uppercase tracking-wider cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                1-Click Pull Live from Private Google Doc (OAuth)
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const res = await refreshCmsFromServer();
                  setBusy(false);
                  showToast(res.ok ? 'ok' : 'err', res.message);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-[#C59B57]" />
                Trigger Server Auto-Refresh (/api/content/refresh)
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleSavePublicSettings}
                className="inline-flex items-center gap-2 px-4 py-2.5 border hairline-border bg-[var(--bg-canvas)] text-xs font-mono-spec uppercase cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#9E7B42]" /> Save Linked Doc ID
              </button>
            </div>
          </div>

          {/* Direct Live [SECTION] Content Inspector & Instant Override Editor */}
          <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-2xl">
                  Live Synchronized [SECTION] Snapshot &amp; Direct Editor
                </h3>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Inspect or quick-edit any <code>[SECTION]</code> / <code>Key: Value</code> pair
                  directly and publish instantaneously.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handlePublishEditedCmsText}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-[#C59B57]" /> Publish Snapshot Now
              </button>
            </div>
            <textarea
              rows={18}
              value={editableCmsText}
              onChange={(e) => setEditableCmsText(e.target.value)}
              className="w-full p-4 font-mono-spec text-xs bg-[var(--bg-canvas)] border hairline-border leading-relaxed"
            />
          </div>
        </div>
      )}

      {/* =====================================================================
       * TAB 02: BRAND, THEME PALETTE, TYPOGRAPHY & FEATURE FLAGS
       * =================================================================== */}
      {tab === 'theme-brand' && (
        <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b hairline-border pb-4">
            <div>
              <h2 className="font-display text-3xl">
                Architectural Color Palette, Typography &amp; Storefront Flags
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Changes update live CSS custom properties and interactive features across all
                visitors immediately.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleSavePublicSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#C59B57]" /> Publish Theme &amp; Flags
            </button>
          </div>

          {/* Preset Palettes */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setDraftPublic({
                  ...draftPublic,
                  theme: { ...DEFAULT_PUBLIC_SITE_SETTINGS.theme },
                })
              }
              className="px-3 py-1.5 text-xs font-mono-spec border hairline-border bg-[#F5F1E8] cursor-pointer"
            >
              Preset 1 · Jaipur Khadi &amp; Moradabad Brass (Default)
            </button>
            <button
              type="button"
              onClick={() =>
                setDraftPublic({
                  ...draftPublic,
                  theme: {
                    ...draftPublic.theme,
                    bgCanvas: '#FAF8F5',
                    bgSurface: '#F0ECE4',
                    bgElevated: '#FFFFFF',
                    accentBrass: '#8C5A32',
                  },
                })
              }
              className="px-3 py-1.5 text-xs font-mono-spec border hairline-border bg-[#FAF8F5] cursor-pointer"
            >
              Preset 2 · Makrana Alabaster &amp; Malabar Copper
            </button>
            <button
              type="button"
              onClick={() =>
                setDraftPublic({
                  ...draftPublic,
                  theme: {
                    ...draftPublic.theme,
                    bgCanvas: '#EFE9DC',
                    bgSurface: '#E3DAC8',
                    bgElevated: '#F8F4EC',
                    accentBrass: '#7D6333',
                  },
                })
              }
              className="px-3 py-1.5 text-xs font-mono-spec border hairline-border bg-[#EFE9DC] cursor-pointer"
            >
              Preset 3 · Jodhpur Warm Sandstone
            </button>
          </div>

          {/* Color Pickers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {(
              [
                ['bgCanvas', 'Canvas Background'],
                ['bgSurface', 'Secondary Surface'],
                ['bgElevated', 'Elevated Card'],
                ['bgObsidian', 'Obsidian Dark Studio'],
                ['inkPrimary', 'Primary Ink'],
                ['inkSecondary', 'Secondary Copy'],
                ['inkTertiary', 'Spec Metadata Ink'],
                ['accentBrass', 'Moradabad Brass Accent'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="p-3 bg-[var(--bg-canvas)] border hairline-border space-y-1.5">
                <label className="block text-[11px] font-mono-spec uppercase">{label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draftPublic.theme[key]}
                    onChange={(e) =>
                      setDraftPublic({
                        ...draftPublic,
                        theme: { ...draftPublic.theme, [key]: e.target.value },
                      })
                    }
                    className="w-8 h-8 border-0 p-0 cursor-pointer"
                  />
                  <input
                    value={draftPublic.theme[key]}
                    onChange={(e) =>
                      setDraftPublic({
                        ...draftPublic,
                        theme: { ...draftPublic.theme, [key]: e.target.value },
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-mono-spec bg-white border hairline-border"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Display Font & Feature Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1.5">
                Editorial Display Serif Typography
              </label>
              <select
                value={draftPublic.theme.displayFont}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    theme: {
                      ...draftPublic.theme,
                      displayFont: e.target.value as 'Cormorant Garamond' | 'Instrument Serif',
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
              >
                <option value="Cormorant Garamond">Cormorant Garamond (Architectural Classical)</option>
                <option value="Instrument Serif">Instrument Serif (Modern Editorial)</option>
              </select>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="font-mono-spec uppercase text-[#9E7B42]">
                Interactive Storefront Feature Flags
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftPublic.theme.showAnnouncementBar}
                  onChange={(e) =>
                    setDraftPublic({
                      ...draftPublic,
                      theme: { ...draftPublic.theme, showAnnouncementBar: e.target.checked },
                    })
                  }
                />
                <span>Show Top Karkhana &amp; GST Announcement Ribbon</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftPublic.featureFlags.enableDirectCheckout}
                  onChange={(e) =>
                    setDraftPublic({
                      ...draftPublic,
                      featureFlags: {
                        ...draftPublic.featureFlags,
                        enableDirectCheckout: e.target.checked,
                      },
                    })
                  }
                />
                <span>Enable Online Gateway &amp; B2B Proforma Checkout</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftPublic.featureFlags.enableAiErgonomicAudit}
                  onChange={(e) =>
                    setDraftPublic({
                      ...draftPublic,
                      featureFlags: {
                        ...draftPublic.featureFlags,
                        enableAiErgonomicAudit: e.target.checked,
                      },
                    })
                  }
                />
                <span>Enable AI Spatial &amp; Ergonomic Cabin Audit in Bespoke Wizard</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftPublic.featureFlags.enableWhatsAppConcierge}
                  onChange={(e) =>
                    setDraftPublic({
                      ...draftPublic,
                      featureFlags: {
                        ...draftPublic.featureFlags,
                        enableWhatsAppConcierge: e.target.checked,
                      },
                    })
                  }
                />
                <span>Show Floating WhatsApp Executive Concierge Deep-Link</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
       * TAB 03: PRODUCT CATALOG & LIVE INR PRICING OVERRIDES
       * =================================================================== */}
      {tab === 'catalog-pricing' && (
        <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-4">
          <div>
            <h2 className="font-display text-3xl">
              Live Product, Module, Accessory &amp; Chair INR Pricing Manager
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Base prices come from your <strong>Desk for CEOs Content</strong> Google Doc and can
              also be overridden instantly per SKU below across all 3D configurators and{' '}
              <code>/price-list</code>.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-surface)] border-b hairline-border font-mono-spec uppercase text-[11px]">
                  <th className="py-3 px-4">Item Key</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">HSN</th>
                  <th className="py-3 px-4">Active Excl. GST (₹)</th>
                  <th className="py-3 px-4">Override INR</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y hairline-border">
                {catalogRowsForAdmin.map((r) => {
                  const val = priceEdits[r.key] ?? String(r.price);
                  const hasOverride = Boolean(catalogOverrides[r.key]);
                  return (
                    <tr key={r.key}>
                      <td className="py-2.5 px-4 font-mono-spec text-[#9E7B42]">{r.key}</td>
                      <td className="py-2.5 px-4">{r.category}</td>
                      <td className="py-2.5 px-4 font-medium">
                        {r.name}{' '}
                        {hasOverride && (
                          <span className="ml-1 px-1.5 py-0.5 text-[10px] bg-[#FFF8E1] border border-[#9E7B42]/40 font-mono-spec">
                            OVERRIDDEN
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono-spec">{r.hsn}</td>
                      <td className="py-2.5 px-4 font-mono-spec font-semibold">
                        {formatInr(r.price)}
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="number"
                          value={val}
                          onChange={(e) =>
                            setPriceEdits({ ...priceEdits, [r.key]: e.target.value })
                          }
                          className="w-28 px-2 py-1 font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleSaveCatalogItemPrice(
                              r.key,
                              r.category,
                              r.name,
                              r.hsn,
                              Number(val) || r.price
                            )
                          }
                          className="px-3 py-1 bg-[#181614] text-[#FAF8F3] font-mono-spec text-[10px] uppercase cursor-pointer"
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
       * TAB 04: PAYMENT GATEWAY INTEGRATION (RAZORPAY / STRIPE / B2B PROFORMA)
       * =================================================================== */}
      {tab === 'payments' && (
        <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b hairline-border pb-4">
            <div>
              <h2 className="font-display text-3xl">
                Payment Gateway &amp; B2B Settlement Configuration
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Secret keys are vaulted in admin-isolated storage and verified server-side via
                HMAC-SHA256 signature checks. Strict Test vs Live isolation enforced.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleSavePayments}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#C59B57]" /> Save Gateway Configuration
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">Active Gateway</label>
              <select
                value={draftPublic.checkoutPublic.activeGateway}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    checkoutPublic: {
                      ...draftPublic.checkoutPublic,
                      activeGateway: e.target.value as 'razorpay' | 'stripe' | 'manual_proforma',
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
              >
                <option value="razorpay">Razorpay India (UPI, Netbanking, Cards)</option>
                <option value="stripe">Stripe Corporate Checkout</option>
                <option value="manual_proforma">B2B NEFT / RTGS Proforma Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Environment Mode
              </label>
              <select
                value={draftPublic.checkoutPublic.mode}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    checkoutPublic: {
                      ...draftPublic.checkoutPublic,
                      mode: e.target.value as 'test' | 'live',
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              >
                <option value="test">TEST / SANDBOX MODE (rzp_test_*)</option>
                <option value="live">LIVE PRODUCTION MODE (rzp_live_*)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Online Advance Deposit (%)
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={draftPublic.checkoutPublic.advancePercentage}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    checkoutPublic: {
                      ...draftPublic.checkoutPublic,
                      advancePercentage: Number(e.target.value),
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Razorpay Key ID
              </label>
              <input
                value={paymentSecretCfg.razorpayKeyId}
                onChange={(e) =>
                  setPaymentSecretCfg({ ...paymentSecretCfg, razorpayKeyId: e.target.value })
                }
                placeholder="rzp_test_... or rzp_live_..."
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Razorpay Key Secret (Server-Only)
              </label>
              <input
                type="password"
                value={paymentSecretCfg.razorpayKeySecret}
                onChange={(e) =>
                  setPaymentSecretCfg({ ...paymentSecretCfg, razorpayKeySecret: e.target.value })
                }
                placeholder="••••••••••••••••"
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Razorpay Webhook Secret
              </label>
              <input
                type="password"
                value={paymentSecretCfg.razorpayWebhookSecret}
                onChange={(e) =>
                  setPaymentSecretCfg({
                    ...paymentSecretCfg,
                    razorpayWebhookSecret: e.target.value,
                  })
                }
                placeholder="whsec_..."
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
          </div>

          <div className="p-3.5 bg-[var(--bg-canvas)] border hairline-border text-xs font-mono-spec">
            Webhook Endpoint URL:{' '}
            <strong>
              {(draftPublic.seo.canonicalBaseUrl || window.location.origin).replace(/\/$/, '')}
              /api/webhooks/razorpay
            </strong>
          </div>

          {/* Corporate NEFT / RTGS Beneficiary for Proforma Invoices */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t hairline-border">
            <div>
              <label className="block text-[11px] font-mono-spec uppercase mb-1">
                NEFT Beneficiary
              </label>
              <input
                value={draftPublic.checkoutPublic.bankBeneficiary}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    checkoutPublic: {
                      ...draftPublic.checkoutPublic,
                      bankBeneficiary: e.target.value,
                    },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-spec uppercase mb-1">Bank Branch</label>
              <input
                value={draftPublic.checkoutPublic.bankName}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    checkoutPublic: { ...draftPublic.checkoutPublic, bankName: e.target.value },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-spec uppercase mb-1">Account No.</label>
              <input
                value={draftPublic.checkoutPublic.bankAccountNumber}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    checkoutPublic: {
                      ...draftPublic.checkoutPublic,
                      bankAccountNumber: e.target.value,
                    },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-spec uppercase mb-1">IFSC Code</label>
              <input
                value={draftPublic.checkoutPublic.bankIfsc}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    checkoutPublic: { ...draftPublic.checkoutPublic, bankIfsc: e.target.value },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
       * TAB 05: ZOHO BOOKS / ZOHO INVOICE B2B GST INTEGRATION
       * =================================================================== */}
      {tab === 'zoho-invoices' && (
        <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b hairline-border pb-4">
            <div>
              <h2 className="font-display text-3xl">
                Zoho Books &amp; Zoho Invoice GST Automation
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Automatically issues GST-compliant B2B Tax Invoices &amp; Estimates with HSN 940330
                (Desks &amp; Instruments) and HSN 940130 (Chairs) + Rajasthan CGST/SGST vs
                Inter-State IGST split.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSaveZoho(true)}
                className="px-4 py-2.5 border border-[#9E7B42] bg-[var(--bg-canvas)] text-xs font-mono-spec uppercase cursor-pointer"
              >
                Save &amp; Test OAuth
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSaveZoho(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#C59B57]" /> Save Zoho Config
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Zoho Data Center
              </label>
              <select
                value={zohoCfg.dataCenter}
                onChange={(e) => setZohoCfg({ ...zohoCfg, dataCenter: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              >
                <option value="in">India (.zoho.in / zohoapis.in)</option>
                <option value="com">Global (.zoho.com)</option>
                <option value="eu">Europe (.zoho.eu)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Zoho Organization ID
              </label>
              <input
                value={zohoCfg.organizationId}
                onChange={(e) => setZohoCfg({ ...zohoCfg, organizationId: e.target.value })}
                placeholder="6002XXXXXXX"
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Origin GST State Code
              </label>
              <input
                value={zohoCfg.supplierStateCode}
                onChange={(e) => setZohoCfg({ ...zohoCfg, supplierStateCode: e.target.value })}
                placeholder="08 (Rajasthan)"
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">OAuth Client ID</label>
              <input
                value={zohoCfg.clientId}
                onChange={(e) => setZohoCfg({ ...zohoCfg, clientId: e.target.value })}
                placeholder="1000.XXXXXXXXXXXX"
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                OAuth Client Secret
              </label>
              <input
                type="password"
                value={zohoCfg.clientSecret}
                onChange={(e) => setZohoCfg({ ...zohoCfg, clientSecret: e.target.value })}
                placeholder="••••••••••••••••"
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                OAuth Refresh Token
              </label>
              <input
                type="password"
                value={zohoCfg.refreshToken}
                onChange={(e) => setZohoCfg({ ...zohoCfg, refreshToken: e.target.value })}
                placeholder="1000.xxxx.yyyy"
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={zohoCfg.autoCreateInvoiceOnPayment}
                onChange={(e) =>
                  setZohoCfg({ ...zohoCfg, autoCreateInvoiceOnPayment: e.target.checked })
                }
              />
              <span>Auto-generate GST Tax Invoice upon Payment Verification</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={zohoCfg.autoCreateProformaOnOrder}
                onChange={(e) =>
                  setZohoCfg({ ...zohoCfg, autoCreateProformaOnOrder: e.target.checked })
                }
              />
              <span>Auto-generate Zoho Estimate / Proforma on Corporate NEFT Checkout</span>
            </label>
          </div>
        </div>
      )}

      {/* =====================================================================
       * TAB 06: OMNICHANNEL NOTIFICATIONS MANAGER (EMAIL, WHATSAPP, SMS)
       * =================================================================== */}
      {tab === 'notifications' && (
        <div className="space-y-6">
          <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b hairline-border pb-4">
              <div>
                <h2 className="font-display text-3xl">
                  Omnichannel Notifications Manager (Resend Email · WhatsApp · SMS)
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Configure API credentials, staff routing recipients, and dynamic templates across
                  all five commission lifecycle events.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveNotifications(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#9E7B42] bg-[var(--bg-canvas)] text-xs font-mono-spec uppercase cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-[#9E7B42]" /> Send Test Alert
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveNotifications(false)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#C59B57]" /> Save Channels &amp; Templates
                </button>
              </div>
            </div>

            {/* 3 Channel Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Email (Resend) */}
              <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2.5">
                <label className="flex items-center justify-between text-xs font-mono-spec uppercase">
                  <span>1. Email (Resend API)</span>
                  <input
                    type="checkbox"
                    checked={notifCfg.emailEnabled}
                    onChange={(e) => setNotifCfg({ ...notifCfg, emailEnabled: e.target.checked })}
                  />
                </label>
                <input
                  type="password"
                  value={notifCfg.resendApiKey}
                  onChange={(e) => setNotifCfg({ ...notifCfg, resendApiKey: e.target.value })}
                  placeholder="Resend API Key (re_...)"
                  className="w-full px-2.5 py-1.5 text-xs font-mono-spec bg-white border hairline-border"
                />
                <input
                  value={notifCfg.senderEmail}
                  onChange={(e) => setNotifCfg({ ...notifCfg, senderEmail: e.target.value })}
                  placeholder="Sender Email"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border hairline-border"
                />
                <input
                  value={notifCfg.conciergeRecipients}
                  onChange={(e) =>
                    setNotifCfg({ ...notifCfg, conciergeRecipients: e.target.value })
                  }
                  placeholder="Concierge Alert Emails"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border hairline-border"
                />
              </div>

              {/* WhatsApp Cloud API */}
              <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2.5">
                <label className="flex items-center justify-between text-xs font-mono-spec uppercase">
                  <span>2. WhatsApp Cloud API</span>
                  <input
                    type="checkbox"
                    checked={notifCfg.whatsappEnabled}
                    onChange={(e) =>
                      setNotifCfg({ ...notifCfg, whatsappEnabled: e.target.checked })
                    }
                  />
                </label>
                <input
                  value={notifCfg.whatsappPhoneNumberId}
                  onChange={(e) =>
                    setNotifCfg({ ...notifCfg, whatsappPhoneNumberId: e.target.value })
                  }
                  placeholder="Meta Phone Number ID"
                  className="w-full px-2.5 py-1.5 text-xs font-mono-spec bg-white border hairline-border"
                />
                <input
                  type="password"
                  value={notifCfg.whatsappAccessToken}
                  onChange={(e) =>
                    setNotifCfg({ ...notifCfg, whatsappAccessToken: e.target.value })
                  }
                  placeholder="Permanent System User Token"
                  className="w-full px-2.5 py-1.5 text-xs font-mono-spec bg-white border hairline-border"
                />
                <input
                  value={notifCfg.whatsappAdminNumber}
                  onChange={(e) =>
                    setNotifCfg({ ...notifCfg, whatsappAdminNumber: e.target.value })
                  }
                  placeholder="Owner Alert WhatsApp (91...)"
                  className="w-full px-2.5 py-1.5 text-xs font-mono-spec bg-white border hairline-border"
                />
              </div>

              {/* SMS (MSG91 / Twilio) */}
              <div className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2.5">
                <label className="flex items-center justify-between text-xs font-mono-spec uppercase">
                  <span>3. SMS (MSG91 / DLT)</span>
                  <input
                    type="checkbox"
                    checked={notifCfg.smsEnabled}
                    onChange={(e) => setNotifCfg({ ...notifCfg, smsEnabled: e.target.checked })}
                  />
                </label>
                <input
                  type="password"
                  value={notifCfg.smsAuthKey}
                  onChange={(e) => setNotifCfg({ ...notifCfg, smsAuthKey: e.target.value })}
                  placeholder="MSG91 Auth Key"
                  className="w-full px-2.5 py-1.5 text-xs font-mono-spec bg-white border hairline-border"
                />
                <input
                  value={notifCfg.smsSenderId}
                  onChange={(e) => setNotifCfg({ ...notifCfg, smsSenderId: e.target.value })}
                  placeholder="6-Char Header (DFCEOS)"
                  className="w-full px-2.5 py-1.5 text-xs font-mono-spec bg-white border hairline-border"
                />
                <input
                  value={notifCfg.smsDltTemplateId}
                  onChange={(e) => setNotifCfg({ ...notifCfg, smsDltTemplateId: e.target.value })}
                  placeholder="TRAI DLT Template ID"
                  className="w-full px-2.5 py-1.5 text-xs font-mono-spec bg-white border hairline-border"
                />
              </div>
            </div>

            {/* Template Editor */}
            <div className="space-y-3 pt-2 border-t hairline-border">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono-spec uppercase text-[#9E7B42]">
                  Lifecycle Event Template Editor (Variables: {'{{order_ref}}'} {'{{client_name}}'}{' '}
                  {'{{total_inr}}'} {'{{delivery_city}}'} {'{{invoice_no}}'} {'{{production_stage}}'})
                </span>
                <select
                  value={selectedTemplateEvent}
                  onChange={(e) =>
                    setSelectedTemplateEvent(
                      e.target.value as keyof typeof DEFAULT_NOTIFICATION_TEMPLATES
                    )
                  }
                  className="px-3 py-1.5 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
                >
                  <option value="order_confirmed">01 · Order / Advance Confirmed</option>
                  <option value="bespoke_brief_received">02 · Bespoke Brief Received</option>
                  <option value="zoho_invoice_issued">03 · Zoho B2B GST Invoice Issued</option>
                  <option value="karkhana_production_update">04 · Karkhana Floor Stage Update</option>
                  <option value="dispatch_scheduled">05 · Flight Crate Dispatched</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-[11px] font-mono-spec uppercase">Email Subject</label>
                  <input
                    value={notifCfg.templates[selectedTemplateEvent].subject}
                    onChange={(e) =>
                      setNotifCfg({
                        ...notifCfg,
                        templates: {
                          ...notifCfg.templates,
                          [selectedTemplateEvent]: {
                            ...notifCfg.templates[selectedTemplateEvent],
                            subject: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-[var(--bg-canvas)] border hairline-border"
                  />
                  <label className="block text-[11px] font-mono-spec uppercase">Email Body</label>
                  <textarea
                    rows={5}
                    value={notifCfg.templates[selectedTemplateEvent].emailBody}
                    onChange={(e) =>
                      setNotifCfg({
                        ...notifCfg,
                        templates: {
                          ...notifCfg.templates,
                          [selectedTemplateEvent]: {
                            ...notifCfg.templates[selectedTemplateEvent],
                            emailBody: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-mono-spec uppercase">WhatsApp Copy</label>
                  <textarea
                    rows={3}
                    value={notifCfg.templates[selectedTemplateEvent].whatsappBody}
                    onChange={(e) =>
                      setNotifCfg({
                        ...notifCfg,
                        templates: {
                          ...notifCfg.templates,
                          [selectedTemplateEvent]: {
                            ...notifCfg.templates[selectedTemplateEvent],
                            whatsappBody: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-[var(--bg-canvas)] border hairline-border"
                  />
                  <label className="block text-[11px] font-mono-spec uppercase">SMS DLT Copy</label>
                  <textarea
                    rows={2}
                    value={notifCfg.templates[selectedTemplateEvent].smsBody}
                    onChange={(e) =>
                      setNotifCfg({
                        ...notifCfg,
                        templates: {
                          ...notifCfg.templates,
                          [selectedTemplateEvent]: {
                            ...notifCfg.templates[selectedTemplateEvent],
                            smsBody: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Outbound Dispatch Audit Log */}
          <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-3">
            <h3 className="font-display text-2xl">Recent Notification &amp; Integration Audit Trail</h3>
            {notifLogs.length === 0 ? (
              <div className="text-xs text-[var(--ink-tertiary)]">
                No dispatches logged yet. Click &ldquo;Send Test Alert&rdquo; above or place a test
                commission.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs font-mono-spec">
                {notifLogs.map((l) => (
                  <div
                    key={l.id}
                    className="p-2.5 bg-[var(--bg-canvas)] border hairline-border flex flex-wrap justify-between gap-2"
                  >
                    <span>
                      [{l.channel}] {l.event} → {l.recipient || 'system'}
                    </span>
                    <span className="text-[#9E7B42]">
                      {l.status} · {l.detail}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
       * TAB 07: SEO, OPENGRAPH, JSON-LD & SITEMAP MANAGER
       * =================================================================== */}
      {tab === 'seo' && (
        <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b hairline-border pb-4">
            <div>
              <h2 className="font-display text-3xl">
                SEO, Structured JSON-LD Schema &amp; Live Sitemap Manager
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Controls global meta tags, per-route titles/descriptions, FurnitureStore JSON-LD
                schema, and live dynamic <code>/sitemap.xml</code> &amp; <code>/robots.txt</code>.
              </p>
            </div>
            <div className="flex gap-2">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 border hairline-border bg-[var(--bg-canvas)] text-xs font-mono-spec"
              >
                /sitemap.xml ↗
              </a>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 border hairline-border bg-[var(--bg-canvas)] text-xs font-mono-spec"
              >
                /robots.txt ↗
              </a>
              <button
                type="button"
                disabled={busy}
                onClick={handleSavePublicSettings}
                className="inline-flex items-center gap-2 px-5 py-2 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#C59B57]" /> Publish SEO Settings
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Default Global Title
              </label>
              <input
                value={draftPublic.seo.siteTitle}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    seo: { ...draftPublic.seo, siteTitle: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Canonical Base Domain URL
              </label>
              <input
                value={draftPublic.seo.canonicalBaseUrl}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    seo: { ...draftPublic.seo, canonicalBaseUrl: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Global Meta Description
              </label>
              <textarea
                rows={2}
                value={draftPublic.seo.siteDescription}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    seo: { ...draftPublic.seo, siteDescription: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Keywords (Comma-Separated)
              </label>
              <input
                value={draftPublic.seo.keywords}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    seo: { ...draftPublic.seo, keywords: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-spec uppercase mb-1">
                Robots Indexing Directive
              </label>
              <input
                value={draftPublic.seo.robotsPolicy}
                onChange={(e) =>
                  setDraftPublic({
                    ...draftPublic,
                    seo: { ...draftPublic.seo, robotsPolicy: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
              />
            </div>
          </div>

          {/* Per-Route SEO Overrides */}
          <div className="space-y-3 pt-3 border-t hairline-border">
            <div className="text-xs font-mono-spec uppercase text-[#9E7B42]">
              Per-Route Meta Title &amp; Description Overrides
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.entries(draftPublic.seo.routes).map(([routePath, meta]) => (
                <div
                  key={routePath}
                  className="p-3.5 bg-[var(--bg-canvas)] border hairline-border space-y-1.5"
                >
                  <div className="font-mono-spec text-xs font-semibold text-[#9E7B42]">
                    {routePath}
                  </div>
                  <input
                    value={meta.title}
                    onChange={(e) =>
                      setDraftPublic({
                        ...draftPublic,
                        seo: {
                          ...draftPublic.seo,
                          routes: {
                            ...draftPublic.seo.routes,
                            [routePath]: { ...meta, title: e.target.value },
                          },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1 text-xs bg-white border hairline-border"
                  />
                  <textarea
                    rows={2}
                    value={meta.description}
                    onChange={(e) =>
                      setDraftPublic({
                        ...draftPublic,
                        seo: {
                          ...draftPublic.seo,
                          routes: {
                            ...draftPublic.seo.routes,
                            [routePath]: { ...meta, description: e.target.value },
                          },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1 text-xs bg-white border hairline-border"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
       * TAB 08: ORDERS CRM, KARKHANA PIPELINE, BRIEFS & ADMIN ACCESS
       * =================================================================== */}
      {tab === 'orders-access' && (
        <div className="space-y-6">
          {/* Orders Pipeline */}
          <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-4">
            <h2 className="font-display text-3xl">
              Executive Orders &amp; Karkhana Production Pipeline ({allOrders.length})
            </h2>
            {allOrders.length === 0 ? (
              <div className="text-xs text-[var(--ink-secondary)]">
                No commissions placed yet. Test end-to-end checkout from any 3D configurator!
              </div>
            ) : (
              <div className="space-y-3">
                {allOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 bg-[var(--bg-canvas)] border hairline-border flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-mono-spec text-[#9E7B42]">
                        {ord.orderRef} · {ord.clientName}{' '}
                        {ord.companyName ? `(${ord.companyName})` : ''} · {ord.deliveryCity}
                      </div>
                      <div className="text-sm font-semibold font-mono-spec">
                        Total: {formatInr(ord.totalInclGstInr)} · Payment: {ord.paymentStatus}{' '}
                        {ord.gstin ? `· GSTIN: ${ord.gstin}` : ''}
                      </div>
                      <div className="text-xs font-mono-spec text-[var(--ink-tertiary)]">
                        Zoho Invoice: {ord.zohoInvoiceNumber || 'Not issued yet'} · Phone:{' '}
                        {ord.phone}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={ord.productionStatus}
                        onChange={(e) => handleUpdateOrderStage(ord.id, e.target.value, true)}
                        className="px-2.5 py-1.5 text-xs font-mono-spec bg-white border hairline-border"
                      >
                        <option value="quote_issued">01 · Quote / Proforma Issued</option>
                        <option value="advance_confirmed">02 · Advance Confirmed</option>
                        <option value="timber_seasoning_cnc">03 · Sitapura 5-Axis CNC</option>
                        <option value="hand_finishing_brass">04 · Coorg Beeswax &amp; Brass Fit</option>
                        <option value="qc_crating">05 · Load Test &amp; Flight Crating</option>
                        <option value="dispatched">06 · Dispatched to Metro</option>
                        <option value="white_glove_installed">07 · White-Glove Installed</option>
                      </select>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSyncZohoInvoiceForOrder(ord.id)}
                        className="px-3 py-1.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
                      >
                        Sync Zoho GST Invoice
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bespoke Briefs */}
          <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-4">
            <h2 className="font-display text-3xl">
              Bespoke Cabin &amp; Fleet Commission Briefs ({allBriefs.length})
            </h2>
            {allBriefs.length === 0 ? (
              <div className="text-xs text-[var(--ink-secondary)]">No bespoke briefs logged yet.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {allBriefs.map((b) => (
                  <div key={b.id} className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-1 text-xs">
                    <div className="font-mono-spec text-[#9E7B42]">
                      {b.referenceCode} · {b.clientName} · {b.phone}
                    </div>
                    <div className="font-semibold">
                      {b.scope} × {b.fleetQuantity} · Cabin {b.cabinWidthCm}×{b.cabinDepthCm} cm (
                      {b.deliveryCity})
                    </div>
                    <div className="text-[var(--ink-secondary)]">{b.powerSpec}</div>
                    {b.notes && <div className="italic text-[var(--ink-tertiary)]">{b.notes}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Verified Owner Security Card */}
          <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-2">
            <h2 className="font-display text-3xl">Verified Atelier Owner Identity</h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Administrative mutations and integration credentials are strictly locked to verified
              Google Sign-In owner <strong>{PRIMARY_OWNER_EMAIL}</strong> across both Firestore
              security rules and backend token verification.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
