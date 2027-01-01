import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Activity,
  AlertTriangle,
  Bell,
  Boxes,
  CheckCircle2,
  Compass,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Lock,
  LogIn,
  PackagePlus,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  SlidersHorizontal,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { db, PRIMARY_OWNER_EMAIL } from '../firebase';
import { useSite, type PublicSiteSettings } from '../context/SiteContext';
import { DRIVE_CMS_DOC_URL } from '../config/brand';
import {
  formatInr,
  parseBundleDiscounts,
  parseCompatibilityRules,
  parseCustomizationSteps,
  type InventoryRecord,
  type PromotionRecord,
  type VantageProduct,
} from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';
import { ProductionBlueprintsTab } from '../components/ProductionBlueprintsTab';
import { RealWorldSchematicsSimulatorTab } from '../components/RealWorldSchematicsSimulatorTab';

type AdminTab =
  | 'inventory'
  | 'products'
  | 'blueprints'
  | 'simulator'
  | 'configurator'
  | 'promotions'
  | 'orders'
  | 'payments'
  | 'zoho'
  | 'notifications'
  | 'seo-cms';

const VALID_ADMIN_TABS: AdminTab[] = [
  'inventory',
  'products',
  'blueprints',
  'simulator',
  'configurator',
  'promotions',
  'orders',
  'payments',
  'zoho',
  'notifications',
  'seo-cms',
];

const FULFILLMENT_STAGES = [
  'order_confirmed',
  'picking_qc',
  'packed_dual_box',
  'dispatched',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export const AdminPanelPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    signIn,
    products,
    inventory,
    customizationConfig,
    promotions,
    siteSettings,
    cmsRawText,
    cmsSyncedAt,
    cmsSyncSource,
    refreshCmsFromServer,
    refreshPublicData,
  } = useSite();

  const [tab, setTab] = useState<AdminTab>(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('tab') as AdminTab | null;
      if (q && VALID_ADMIN_TABS.includes(q)) return q;
    }
    return 'inventory';
  });
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const notify = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 4500);
  };

  // Inventory search/filter
  const [invQuery, setInvQuery] = useState('');
  const [invFilter, setInvFilter] = useState<'all' | 'low' | 'preorder'>('all');

  // Product editor modal/drawer state
  const [editingProduct, setEditingProduct] = useState<VantageProduct | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);

  // Configurator editor
  const [cfgStepsJson, setCfgStepsJson] = useState(customizationConfig.stepsJson);
  const [cfgCompatJson, setCfgCompatJson] = useState(customizationConfig.compatibilityRulesJson);
  const [cfgBundleJson, setCfgBundleJson] = useState(customizationConfig.bundleDiscountsJson);
  useEffect(() => {
    setCfgStepsJson(customizationConfig.stepsJson);
    setCfgCompatJson(customizationConfig.compatibilityRulesJson);
    setCfgBundleJson(customizationConfig.bundleDiscountsJson);
  }, [customizationConfig]);

  // Promo editor
  const [newPromo, setNewPromo] = useState<Omit<PromotionRecord, 'updatedAt'>>({
    id: '',
    code: '',
    label: '',
    minSpendInr: 50000,
    discountType: 'flat_inr',
    discountValue: 5000,
    autoApply: false,
    active: true,
    endsAt: new Date(Date.now() + 14 * 86400_000).toISOString(),
  });

  // Admin-only collections
  const [allOrders, setAllOrders] = useState<Array<Record<string, any>>>([]);
  const [allBriefs, setAllBriefs] = useState<Array<Record<string, any>>>([]);
  const [notifLogs, setNotifLogs] = useState<Array<Record<string, any>>>([]);
  const [draftPublic, setDraftPublic] = useState<PublicSiteSettings>(siteSettings);
  const [editableCmsText, setEditableCmsText] = useState(cmsRawText);

  const [payCfg, setPayCfg] = useState({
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
    salesAccountName: 'VANTAGE Hardware Sales',
  });
  const [notifCfg, setNotifCfg] = useState({
    emailEnabled: true,
    resendApiKey: '',
    senderName: 'VANTAGE Support',
    senderEmail: 'support@vantageworks.in',
    conciergeRecipients: PRIMARY_OWNER_EMAIL,
    karkhanaRecipients: PRIMARY_OWNER_EMAIL,
    whatsappEnabled: false,
    whatsappPhoneNumberId: '',
    whatsappAccessToken: '',
    whatsappAdminNumber: '919527730502',
    smsEnabled: false,
    smsProvider: 'msg91',
    smsAuthKey: '',
    smsSenderId: 'VNTAGE',
    smsDltTemplateId: '',
    templates: {},
  });

  useEffect(() => {
    setDraftPublic(siteSettings);
  }, [siteSettings]);
  useEffect(() => {
    setEditableCmsText(cmsRawText);
  }, [cmsRawText]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    const loadSecrets = async () => {
      try {
        const [p, z, n] = await Promise.all([
          getDoc(doc(db, 'admin_integrations', 'payment_gateway')),
          getDoc(doc(db, 'admin_integrations', 'zoho_books')),
          getDoc(doc(db, 'admin_integrations', 'notifications')),
        ]);
        if (p.exists() && p.data().config) setPayCfg((prev) => ({ ...prev, ...p.data().config }));
        if (z.exists() && z.data().config) setZohoCfg((prev) => ({ ...prev, ...z.data().config }));
        if (n.exists() && n.data().config) setNotifCfg((prev) => ({ ...prev, ...n.data().config }));
      } catch {}
    };
    loadSecrets();

    const uOrders = onSnapshot(collection(db, 'orders'), (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
      setAllOrders(list);
    }, () => {});
    const uBriefs = onSnapshot(collection(db, 'bespoke_briefs'), (s) => {
      setAllBriefs(s.docs.map((d) => ({ id: d.id, ...d.data() })));
    }, () => {});
    const uLogs = onSnapshot(collection(db, 'notification_logs'), (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
      setNotifLogs(list.slice(0, 30));
    }, () => {});
    return () => {
      uOrders();
      uBriefs();
      uLogs();
    };
  }, [user, isAdmin]);

  if (!authReady) return null;

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
        <SeoHead titleOverride="Admin Console | VANTAGE" />
        <div className="p-8 rounded-3xl bg-white border border-[#E7E3DC] shadow-sm space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#F2EFE9] border border-[#E7E3DC] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[#141413]" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141413]">VANTAGE Admin Console</h1>
          <p className="text-xs sm:text-sm text-[#57534E]">
            {user
              ? `Signed in as ${user.email}. Verified admin privileges are required to edit inventory, products, pricing, and integrations.`
              : 'Sign in with Google using an authorized admin account to manage inventory, products, pricing, orders, payments, blueprints, and the schematics simulator.'}
          </p>
          <button
            type="button"
            onClick={() => signIn(true).catch(() => {})}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- HANDLERS ---------------- */
  const handleUpdateStock = async (inv: InventoryRecord, patch: Partial<InventoryRecord>) => {
    try {
      const nextStock = Math.max(0, Math.round(Number(patch.stockOnHand ?? inv.stockOnHand)));
      const nextReorder = Math.max(0, Math.round(Number(patch.reorderPoint ?? inv.reorderPoint)));
      const nextBackorder = patch.allowBackorder ?? inv.allowBackorder;
      const autoLead =
        patch.leadTimeLabel ??
        (nextStock <= 0
          ? nextBackorder
            ? 'Pre-Order · Wave 2 Ships in 18 Days'
            : 'Sold Out'
          : nextStock <= nextReorder
            ? `Low Stock · Only ${nextStock} left`
            : 'In Stock · Ships in 24–48 hrs');

      await setDoc(doc(db, 'inventory', inv.sku), {
        sku: inv.sku,
        productId: inv.productId,
        variantLabel: inv.variantLabel,
        stockOnHand: nextStock,
        reservedQty: inv.reservedQty || 0,
        reorderPoint: nextReorder,
        allowBackorder: nextBackorder,
        leadTimeLabel: autoLead,
        warehouseBin: patch.warehouseBin ?? inv.warehouseBin,
        updatedAt: new Date().toISOString(),
      });
      notify(true, `Updated ${inv.sku} → ${nextStock} units`);
    } catch (err: any) {
      notify(false, err?.message || 'Stock update failed');
    }
  };

  const handleRestockAllLow = async () => {
    setBusy(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/inventory/restock-low', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ addQty: 25 }),
      });
      const data = await res.json();
      notify(Boolean(data.ok), data.message || data.error);
      refreshPublicData();
    } catch (err: any) {
      notify(false, err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReseedCatalog = async () => {
    setBusy(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/reseed-catalog', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      notify(Boolean(data.ok), data.message || data.error);
      refreshPublicData();
    } catch (err: any) {
      notify(false, err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExportInventoryCsv = () => {
    const header = 'SKU,ProductId,Variant,StockOnHand,ReservedQty,ReorderPoint,AllowBackorder,Bin,LeadTime\n';
    const body = inventory
      .map(
        (i) =>
          `"${i.sku}","${i.productId}","${i.variantLabel}",${i.stockOnHand},${i.reservedQty},${i.reorderPoint},${i.allowBackorder},"${i.warehouseBin}","${i.leadTimeLabel}"`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vantage-inventory.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const cleanId = editingProduct.id.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    if (!cleanId) return notify(false, 'Valid slug ID required.');
    setBusy(true);
    try {
      await setDoc(doc(db, 'products', cleanId), {
        ...editingProduct,
        id: cleanId,
        basePriceInr: Number(editingProduct.basePriceInr) || 0,
        compareAtPriceInr: Number(editingProduct.compareAtPriceInr) || 0,
        bundlePriceInr: Number(editingProduct.bundlePriceInr) || 0,
        gstPercent: Number(editingProduct.gstPercent) || 18,
        sortOrder: Number(editingProduct.sortOrder) || 50,
        updatedAt: new Date().toISOString(),
      });
      notify(true, `Saved product "${editingProduct.name}".`);
      setEditingProduct(null);
      setIsNewProduct(false);
    } catch (err: any) {
      notify(false, err?.message || 'Could not save product.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveConfigurator = async () => {
    setBusy(true);
    try {
      JSON.parse(cfgStepsJson);
      JSON.parse(cfgCompatJson);
      JSON.parse(cfgBundleJson);
      await setDoc(doc(db, 'customization_config', 'desk_builder'), {
        id: 'desk_builder',
        stepsJson: cfgStepsJson,
        compatibilityRulesJson: cfgCompatJson,
        bundleDiscountsJson: cfgBundleJson,
        updatedAt: new Date().toISOString(),
      });
      notify(true, 'Configurator steps, rules & bundle discounts published live!');
    } catch (err: any) {
      notify(false, `Invalid JSON or write error: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = (newPromo.id || newPromo.code).trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    if (!id || !newPromo.code) return notify(false, 'Code is required.');
    setBusy(true);
    try {
      await setDoc(doc(db, 'promotions', id), {
        ...newPromo,
        id,
        code: newPromo.code.trim().toUpperCase(),
        minSpendInr: Number(newPromo.minSpendInr) || 0,
        discountValue: Number(newPromo.discountValue) || 0,
        updatedAt: new Date().toISOString(),
      });
      notify(true, `Promotion "${newPromo.code.toUpperCase()}" saved.`);
      setNewPromo({ ...newPromo, id: '', code: '', label: '' });
    } catch (err: any) {
      notify(false, err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveIntegration = async (id: 'payment_gateway' | 'zoho_books' | 'notifications', provider: string, config: any) => {
    setBusy(true);
    try {
      await setDoc(doc(db, 'admin_integrations', id), {
        provider,
        enabled: true,
        mode: id === 'payment_gateway' ? draftPublic.checkoutPublic.mode : 'live',
        config,
        updatedAt: new Date().toISOString(),
        updatedByUid: user.uid,
      });
      notify(true, `${provider} settings saved securely.`);
    } catch (err: any) {
      notify(false, err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSavePublicSettings = async () => {
    setBusy(true);
    try {
      await setDoc(doc(db, 'site_settings', 'public'), {
        ...draftPublic,
        updatedAt: new Date().toISOString(),
      });
      notify(true, 'Public theme, SEO & checkout flags updated live!');
    } catch (err: any) {
      notify(false, err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePushCms = async () => {
    setBusy(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/cms/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ docId: draftPublic.cmsDocId, rawText: editableCmsText, syncSource: 'admin-direct-edit' }),
      });
      const data = await res.json();
      notify(Boolean(data.ok), data.ok ? 'CMS Snapshot published live!' : data.error);
    } catch (err: any) {
      notify(false, err.message);
    } finally {
      setBusy(false);
    }
  };

  // Inventory KPIs
  const totalSkus = inventory.length;
  const totalUnits = inventory.reduce((s, i) => s + (Number(i.stockOnHand) || 0), 0);
  const lowStockCount = inventory.filter((i) => i.stockOnHand > 0 && i.stockOnHand <= i.reorderPoint).length;
  const preorderOrZeroCount = inventory.filter((i) => i.stockOnHand <= 0).length;

  const filteredInventory = inventory
    .filter((i) => {
      if (invFilter === 'low' && !(i.stockOnHand > 0 && i.stockOnHand <= i.reorderPoint)) return false;
      if (invFilter === 'preorder' && i.stockOnHand > 0) return false;
      if (invQuery.trim()) {
        const q = invQuery.trim().toLowerCase();
        return i.sku.toLowerCase().includes(q) || i.variantLabel.toLowerCase().includes(q) || i.warehouseBin.toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => a.sku.localeCompare(b.sku));

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'inventory', label: 'Inventory', icon: <Boxes className="w-3.5 h-3.5" /> },
    { id: 'products', label: 'Products & Pricing', icon: <PackagePlus className="w-3.5 h-3.5" /> },
    { id: 'blueprints', label: 'Blueprints & BOQ', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'simulator', label: 'Schematics Simulator', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'configurator', label: 'Configurator', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
    { id: 'promotions', label: 'Promotions', icon: <Tag className="w-3.5 h-3.5" /> },
    { id: 'orders', label: 'Orders', icon: <Truck className="w-3.5 h-3.5" /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard className="w-3.5 h-3.5" /> },
    { id: 'zoho', label: 'Zoho GST', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-3.5 h-3.5" /> },
    { id: 'seo-cms', label: 'SEO & CMS', icon: <Globe className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="admin-console bg-[#0B0E14] text-[#F3F4F6] min-h-[82vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <SeoHead titleOverride="Admin OS | VANTAGE" />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="text-xs font-mono-spec text-rose-400 uppercase tracking-widest">
            Verified Owner · {user.email}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            VANTAGE Admin Operations Center
          </h1>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleReseedCatalog}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Reseed Default Catalog
        </button>
      </div>

      {toast && (
        <div
          role="alert"
          className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2 ${
            toast.ok
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
          }`}
        >
          {toast.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          {toast.text}
        </div>
      )}

      {/* 9-Tab Bar */}
      <div className="flex flex-wrap gap-1.5 pb-2 border-b border-white/10">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
              tab === t.id
                ? 'bg-[#E11D48] text-white'
                : 'bg-[#11151C] border border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: INVENTORY & STOCK CONTROL */}
      {tab === 'inventory' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Total SKUs', totalSkus, 'text-white'],
              ['Units On Hand', totalUnits, 'text-emerald-400'],
              ['Low Stock Alerts', lowStockCount, 'text-amber-400'],
              ['Zero / Pre-Order', preorderOrZeroCount, 'text-rose-400'],
            ].map(([lbl, val, cls]) => (
              <div key={String(lbl)} className="surface-dark rounded-2xl p-5">
                <div className="text-xs text-slate-400">{lbl}</div>
                <div className={`font-display text-3xl font-bold mt-1 ${cls}`}>{val}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={invQuery}
                  onChange={(e) => setInvQuery(e.target.value)}
                  placeholder="Search SKU or bin..."
                  className="pl-9 pr-3 py-2 rounded-full bg-[#11151C] border border-white/12 text-xs text-white"
                />
              </div>
              {(['all', 'low', 'preorder'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setInvFilter(f)}
                  className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${
                    invFilter === f ? 'bg-white text-black border-white font-bold' : 'border-white/15 text-slate-300'
                  }`}
                >
                  {f === 'all' ? 'All SKUs' : f === 'low' ? 'Low Stock' : 'Pre-Order / Zero'}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleRestockAllLow} disabled={busy} className="px-4 py-2 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer">
                Restock All Low (+25)
              </button>
              <button type="button" onClick={handleExportInventoryCsv} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 text-xs text-slate-200 cursor-pointer">
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#11151C] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0D1117] border-b border-white/10 text-slate-400">
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Variant</th>
                    <th className="py-3 px-4">Bin</th>
                    <th className="py-3 px-4">Stock On Hand</th>
                    <th className="py-3 px-4">Reserved</th>
                    <th className="py-3 px-4">Pre-Order</th>
                    <th className="py-3 px-4">Quick Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {filteredInventory.map((inv) => {
                    const isLow = inv.stockOnHand <= inv.reorderPoint;
                    return (
                      <tr key={inv.sku} className="hover:bg-white/3">
                        <td className="py-3 px-4 font-mono-spec text-white font-semibold">{inv.sku}</td>
                        <td className="py-3 px-4 text-slate-300 max-w-xs truncate">{inv.variantLabel}</td>
                        <td className="py-3 px-4 font-mono-spec text-slate-400">{inv.warehouseBin}</td>
                        <td className="py-3 px-4">
                          <span className={`font-mono-spec font-bold ${inv.stockOnHand <= 0 ? 'text-rose-400' : isLow ? 'text-amber-400' : 'text-emerald-400'}`}>
                            {inv.stockOnHand}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono-spec text-slate-400">{inv.reservedQty}</td>
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={inv.allowBackorder}
                            onChange={(e) => handleUpdateStock(inv, { allowBackorder: e.target.checked })}
                            className="accent-[#E11D48] w-4 h-4 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="inline-flex items-center gap-1">
                            {[-1, 5, 20].map((delta) => (
                              <button
                                key={delta}
                                type="button"
                                onClick={() => handleUpdateStock(inv, { stockOnHand: Math.max(0, inv.stockOnHand + delta) })}
                                className="px-2 py-1 rounded bg-white/10 hover:bg-[#E11D48] text-white font-mono-spec text-[10px] cursor-pointer"
                              >
                                {delta > 0 ? `+${delta}` : delta}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS, VARIANTS & PRICING CRUD */}
      {tab === 'products' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold text-white">Products &amp; Pricing ({products.length})</h2>
            <button
              type="button"
              onClick={() => {
                setIsNewProduct(true);
                setEditingProduct({
                  id: '',
                  type: 'accessory',
                  category: 'Cable, Power & Lighting',
                  name: '',
                  tagline: '',
                  description: '',
                  badge: 'NEW',
                  image: '/images/vantage/accessories-ecosystem.jpg',
                  basePriceInr: 4990,
                  compareAtPriceInr: 5990,
                  bundlePriceInr: 3990,
                  gstPercent: 18,
                  hsn: '830250',
                  compatibleDesks: ['desk-standard', 'desk-lshape'],
                  variantsJson: '[{"sku":"NEW-BLK","label":"Obsidian Stealth Black","sizeId":"universal","colorId":"black","priceInr":4990,"bundlePriceInr":3990,"dimensionsMetric":"Universal","dimensionsImperial":"Universal","weightKg":1,"swatchHex":"#181B22","patternId":"black"}]',
                  specsJson: '{"Material":"SPCC Steel"}',
                  sortOrder: 90,
                  active: true,
                  featured: false,
                  updatedAt: new Date().toISOString(),
                });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Product
            </button>
          </div>

          {editingProduct && (
            <form onSubmit={handleSaveProduct} className="p-6 rounded-3xl surface-dark space-y-4 border-[#E11D48]/50">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white">
                  {isNewProduct ? 'Create New Product' : `Edit ${editingProduct.name}`}
                </h3>
                <button type="button" onClick={() => setEditingProduct(null)} className="text-xs text-slate-400 hover:text-white cursor-pointer">
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input required disabled={!isNewProduct} placeholder="Slug ID (e.g. cupholder-mag)" value={editingProduct.id} onChange={(e) => setEditingProduct({ ...editingProduct, id: e.target.value })} className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white disabled:opacity-50" />
                <input required placeholder="Product Name" value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white" />
                <select value={editingProduct.type} onChange={(e) => setEditingProduct({ ...editingProduct, type: e.target.value as any })} className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white">
                  <option value="desk">Desk</option>
                  <option value="mat">FluxPad Mat</option>
                  <option value="accessory">Accessory</option>
                  <option value="chair">Chair</option>
                </select>
                <input type="number" placeholder="Base Price INR" value={editingProduct.basePriceInr} onChange={(e) => setEditingProduct({ ...editingProduct, basePriceInr: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white" />
                <input type="number" placeholder="Bundle Price INR" value={editingProduct.bundlePriceInr} onChange={(e) => setEditingProduct({ ...editingProduct, bundlePriceInr: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white" />
                <input placeholder="Badge (NEW, BESTSELLER)" value={editingProduct.badge} onChange={(e) => setEditingProduct({ ...editingProduct, badge: e.target.value })} className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white" />
              </div>
              <input placeholder="Tagline" value={editingProduct.tagline} onChange={(e) => setEditingProduct({ ...editingProduct, tagline: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white" />
              <textarea rows={2} placeholder="Description" value={editingProduct.description} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400">Variants JSON (SKUs &amp; Prices)</label>
                  <textarea rows={5} value={editingProduct.variantsJson} onChange={(e) => setEditingProduct({ ...editingProduct, variantsJson: e.target.value })} className="w-full mt-1 p-2.5 rounded-xl bg-black/60 border border-white/15 font-mono-spec text-[11px] text-slate-200" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Specs JSON</label>
                  <textarea rows={5} value={editingProduct.specsJson} onChange={(e) => setEditingProduct({ ...editingProduct, specsJson: e.target.value })} className="w-full mt-1 p-2.5 rounded-xl bg-black/60 border border-white/15 font-mono-spec text-[11px] text-slate-200" />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-slate-200">
                  <input type="checkbox" checked={editingProduct.active} onChange={(e) => setEditingProduct({ ...editingProduct, active: e.target.checked })} className="accent-[#E11D48]" />
                  Active on storefront
                </label>
                <button type="submit" disabled={busy} className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer">
                  <Save className="w-4 h-4" /> Save Product
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((p) => (
              <div key={p.id} className="surface-dark rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono-spec text-rose-400 uppercase">{p.type} · {p.hsn}</span>
                    <span className={`w-2 h-2 rounded-full ${p.active ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                  </div>
                  <div className="font-display text-sm font-bold text-white">{p.name}</div>
                  <div className="text-xs text-slate-400">
                    Standalone: {formatInr(p.basePriceInr)} · Bundle: {formatInr(p.bundlePriceInr)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setIsNewProduct(false); setEditingProduct(p); }} className="flex-1 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer">
                    Edit SKU &amp; Price
                  </button>
                  <button type="button" onClick={() => deleteDoc(doc(db, 'products', p.id)).then(() => notify(true, `Deleted ${p.id}`))} className="p-1.5 rounded-full text-slate-500 hover:text-rose-400 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CONFIGURATOR & COMPATIBILITY RULES */}
      {tab === 'configurator' && (
        <div className="surface-dark rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Configurator Rules &amp; Bundle Engine</h2>
              <p className="text-xs text-slate-400">
                Active steps: {parseCustomizationSteps(customizationConfig).length} · Configurator bundle pricing: {parseBundleDiscounts(customizationConfig).useBundlePriceInConfigurator ? 'Enabled' : 'Disabled'} · Max monitor arms (XL): {parseCompatibilityRules(customizationConfig).maxMonitorArmsBySize?.xl ?? 3}
              </p>
            </div>
            <button type="button" disabled={busy} onClick={handleSaveConfigurator} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer">
              <Save className="w-4 h-4" /> Publish Rules
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Steps JSON</label>
              <textarea rows={14} value={cfgStepsJson} onChange={(e) => setCfgStepsJson(e.target.value)} className="w-full p-3 rounded-xl bg-black/50 border border-white/15 font-mono-spec text-[11px] text-slate-200" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Compatibility Rules JSON</label>
              <textarea rows={14} value={cfgCompatJson} onChange={(e) => setCfgCompatJson(e.target.value)} className="w-full p-3 rounded-xl bg-black/50 border border-white/15 font-mono-spec text-[11px] text-slate-200" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Bundle Discounts JSON</label>
              <textarea rows={14} value={cfgBundleJson} onChange={(e) => setCfgBundleJson(e.target.value)} className="w-full p-3 rounded-xl bg-black/50 border border-white/15 font-mono-spec text-[11px] text-slate-200" />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PROMOTIONS & SALE COUNTDOWN */}
      {tab === 'promotions' && (
        <div className="space-y-5">
          <form onSubmit={handleCreatePromo} className="surface-dark rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Create Promotion Tier or Coupon Code</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <input required placeholder="Code (SAVE5000)" value={newPromo.code} onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })} className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white uppercase" />
              <input required placeholder="Label" value={newPromo.label} onChange={(e) => setNewPromo({ ...newPromo, label: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white" />
              <input type="number" placeholder="Min Spend ₹" value={newPromo.minSpendInr} onChange={(e) => setNewPromo({ ...newPromo, minSpendInr: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white" />
              <input type="number" placeholder="Discount ₹ or %" value={newPromo.discountValue} onChange={(e) => setNewPromo({ ...newPromo, discountValue: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <label className="inline-flex items-center gap-2 text-slate-300">
                <input type="checkbox" checked={newPromo.autoApply} onChange={(e) => setNewPromo({ ...newPromo, autoApply: e.target.checked })} className="accent-[#E11D48]" />
                Auto-apply spend tier
              </label>
              <button type="submit" disabled={busy} className="px-5 py-2 rounded-full bg-[#E11D48] text-white font-bold cursor-pointer">
                Save Promotion
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {promotions.map((p) => (
              <div key={p.id} className="surface-dark rounded-2xl p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="font-mono-spec text-sm font-bold text-rose-400">{p.code}</div>
                  <div className="text-xs text-white mt-0.5">{p.label}</div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Min: {formatInr(p.minSpendInr)} · {p.autoApply ? 'Auto-Tier' : 'Manual Code'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateDoc(doc(db, 'promotions', p.id), { active: !p.active, updatedAt: new Date().toISOString() })}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${p.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-400'}`}
                  >
                    {p.active ? 'Active' : 'Paused'}
                  </button>
                  <button type="button" onClick={() => deleteDoc(doc(db, 'promotions', p.id))} className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: ORDERS & FULFILLMENT */}
      {tab === 'orders' && (
        <div className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-white">Orders Queue ({allOrders.length})</h2>
          {allOrders.length === 0 ? (
            <div className="p-6 rounded-2xl surface-dark text-xs text-slate-400">No orders placed yet.</div>
          ) : (
            <div className="space-y-3">
              {allOrders.map((ord) => (
                <div key={ord.id} className="p-5 rounded-2xl surface-dark flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="font-mono-spec text-rose-400 font-bold">{ord.orderRef} · {ord.deliveryCity}</div>
                    <div className="text-sm font-bold text-white">{ord.clientName} — {formatInr(ord.totalInclGstInr)}</div>
                    <div className="text-slate-400">Payment: {ord.paymentStatus} · Invoice: {ord.zohoInvoiceNumber || 'Pending'}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={ord.productionStatus}
                      onChange={async (e) => {
                        await updateDoc(doc(db, 'orders', ord.id), {
                          productionStatus: e.target.value,
                          updatedAt: new Date().toISOString(),
                        });
                        notify(true, `Updated ${ord.orderRef} status.`);
                      }}
                      className="px-3 py-2 rounded-full bg-black/50 border border-white/15 text-white"
                    >
                      {FULFILLMENT_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        const t = await user.getIdToken();
                        const r = await fetch('/api/zoho/sync-invoice', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
                          body: JSON.stringify({ orderDocId: ord.id }),
                        });
                        const d = await r.json();
                        notify(Boolean(d.ok), d.message || d.error);
                      }}
                      className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
                    >
                      Sync GST Invoice
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {allBriefs.length > 0 && (
            <div className="pt-4 space-y-2">
              <h3 className="font-display text-lg font-bold text-white">Corporate Fleet Quote Requests ({allBriefs.length})</h3>
              {allBriefs.map((br) => (
                <div key={br.id} className="p-4 rounded-2xl surface-dark text-xs flex justify-between">
                  <div><strong className="text-rose-400">{br.referenceCode}</strong> · {br.clientName} ({br.fleetQuantity} desks, {br.deliveryCity})</div>
                  <div className="text-slate-400">{br.phone}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: PAYMENTS */}
      {tab === 'payments' && (
        <div className="surface-dark rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-white">Payment Gateways (Razorpay / Stripe / Proforma)</h2>
            <button type="button" disabled={busy} onClick={() => handleSaveIntegration('payment_gateway', 'razorpay', payCfg)} className="px-5 py-2 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer">
              Save Credentials
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <input placeholder="Razorpay Key ID" value={payCfg.razorpayKeyId} onChange={(e) => setPayCfg({ ...payCfg, razorpayKeyId: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
            <input type="password" placeholder="Razorpay Key Secret" value={payCfg.razorpayKeySecret} onChange={(e) => setPayCfg({ ...payCfg, razorpayKeySecret: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
            <input type="password" placeholder="Razorpay Webhook Secret" value={payCfg.razorpayWebhookSecret} onChange={(e) => setPayCfg({ ...payCfg, razorpayWebhookSecret: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
            <select value={draftPublic.checkoutPublic.mode} onChange={(e) => setDraftPublic({ ...draftPublic, checkoutPublic: { ...draftPublic.checkoutPublic, mode: e.target.value as any } })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white">
              <option value="test">Test / Sandbox Mode</option>
              <option value="live">Live Production Mode</option>
            </select>
          </div>
        </div>
      )}

      {/* TAB 7: ZOHO GST BOOKS */}
      {tab === 'zoho' && (
        <div className="surface-dark rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-white">Zoho Books GST Invoicing</h2>
            <div className="flex gap-2">
              <button type="button" onClick={async () => {
                const t = await user.getIdToken();
                const r = await fetch('/api/zoho/test-connection', { method: 'POST', headers: { Authorization: `Bearer ${t}` } });
                const d = await r.json();
                notify(Boolean(d.ok), d.message);
              }} className="px-4 py-2 rounded-full border border-white/15 text-xs text-white cursor-pointer">Test Connection</button>
              <button type="button" disabled={busy} onClick={() => handleSaveIntegration('zoho_books', 'zoho_books', zohoCfg)} className="px-5 py-2 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer">Save Zoho</button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <input placeholder="Organization ID" value={zohoCfg.organizationId} onChange={(e) => setZohoCfg({ ...zohoCfg, organizationId: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
            <input placeholder="Client ID" value={zohoCfg.clientId} onChange={(e) => setZohoCfg({ ...zohoCfg, clientId: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
            <input type="password" placeholder="Client Secret" value={zohoCfg.clientSecret} onChange={(e) => setZohoCfg({ ...zohoCfg, clientSecret: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
            <input type="password" placeholder="OAuth Refresh Token" value={zohoCfg.refreshToken} onChange={(e) => setZohoCfg({ ...zohoCfg, refreshToken: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
          </div>
        </div>
      )}

      {/* TAB 8: NOTIFICATIONS */}
      {tab === 'notifications' && (
        <div className="space-y-5">
          <div className="surface-dark rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-white">Omnichannel Notifications</h2>
              <div className="flex gap-2">
                <button type="button" onClick={async () => {
                  const t = await user.getIdToken();
                  const r = await fetch('/api/notifications/test', { method: 'POST', headers: { Authorization: `Bearer ${t}` } });
                  const d = await r.json();
                  notify(Boolean(d.ok), d.message);
                }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 text-xs text-white cursor-pointer">
                  <Send className="w-3.5 h-3.5" /> Test Alert
                </button>
                <button type="button" disabled={busy} onClick={() => handleSaveIntegration('notifications', 'omnichannel', notifCfg)} className="px-5 py-2 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer">Save Settings</button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <input type="password" placeholder="Resend API Key" value={notifCfg.resendApiKey} onChange={(e) => setNotifCfg({ ...notifCfg, resendApiKey: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
              <input placeholder="Sender Email" value={notifCfg.senderEmail} onChange={(e) => setNotifCfg({ ...notifCfg, senderEmail: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
              <input placeholder="WhatsApp Phone Number ID" value={notifCfg.whatsappPhoneNumberId} onChange={(e) => setNotifCfg({ ...notifCfg, whatsappPhoneNumberId: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
              <input type="password" placeholder="WhatsApp Access Token" value={notifCfg.whatsappAccessToken} onChange={(e) => setNotifCfg({ ...notifCfg, whatsappAccessToken: e.target.value })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
            </div>
          </div>

          <div className="surface-dark rounded-3xl p-6 space-y-2">
            <h3 className="font-display text-lg font-bold text-white">Recent Dispatch Logs ({notifLogs.length})</h3>
            {notifLogs.slice(0, 12).map((l) => (
              <div key={l.id} className="text-xs flex justify-between border-b border-white/8 py-2">
                <span><strong className="text-rose-400">{l.channel}</strong> · {l.event} → {l.recipient}</span>
                <span className="text-slate-400 font-mono-spec">{l.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 9: SEO & LIVE GOOGLE DRIVE CMS */}
      {tab === 'seo-cms' && (
        <div className="space-y-5">
          <div className="surface-dark rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-white">Theme, SEO &amp; Storefront Controls</h2>
              <button type="button" disabled={busy} onClick={handleSavePublicSettings} className="px-5 py-2 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer">
                Publish Settings
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <input placeholder="Site Title" value={draftPublic.seo.siteTitle} onChange={(e) => setDraftPublic({ ...draftPublic, seo: { ...draftPublic.seo, siteTitle: e.target.value } })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white" />
              <select value={draftPublic.theme.displayFont} onChange={(e) => setDraftPublic({ ...draftPublic, theme: { ...draftPublic.theme, displayFont: e.target.value as any } })} className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white">
                <option value="Space Grotesk">Space Grotesk (Industrial Default)</option>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Inter">Inter</option>
                <option value="Cormorant Garamond">Cormorant Garamond</option>
                <option value="Instrument Serif">Instrument Serif</option>
              </select>
              <label className="inline-flex items-center gap-2 text-slate-300">
                <input type="checkbox" checked={draftPublic.theme.showAnnouncementBar} onChange={(e) => setDraftPublic({ ...draftPublic, theme: { ...draftPublic.theme, showAnnouncementBar: e.target.checked } })} className="accent-[#E11D48]" />
                Show Sale Countdown Banner
              </label>
            </div>
          </div>

          <div className="surface-dark rounded-3xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-bold text-white">Google Drive CMS Copy Sync</h3>
                <div className="text-[11px] text-slate-400">
                  Source: {cmsSyncSource} · {cmsSyncedAt ? new Date(cmsSyncedAt).toLocaleString('en-IN') : 'Seed'}
                </div>
              </div>
              <div className="flex gap-2">
                <a href={DRIVE_CMS_DOC_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-white/15 text-xs text-white">
                  Open Doc <ExternalLink className="w-3 h-3" />
                </a>
                <button type="button" onClick={() => refreshCmsFromServer().then((r) => notify(r.ok, r.message))} className="px-3 py-2 rounded-full bg-white/10 text-xs text-white cursor-pointer">
                  Refresh
                </button>
                <button type="button" disabled={busy} onClick={handlePushCms} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E11D48] text-xs font-bold text-white cursor-pointer">
                  {busy && <Loader2 className="w-3 h-3 animate-spin" />} Publish Snapshot
                </button>
              </div>
            </div>
            <textarea rows={14} value={editableCmsText} onChange={(e) => setEditableCmsText(e.target.value)} className="w-full p-3 rounded-xl bg-black/60 border border-white/15 font-mono-spec text-[11px] text-slate-200" />
          </div>
        </div>
      )}

      {/* ===================== PRODUCTION BLUEPRINTS & BOQ TAB ===================== */}
      {tab === 'blueprints' && (
        <ProductionBlueprintsTab onNotify={notify} onOpenSimulator={() => setTab('simulator')} />
      )}

      {/* ===================== REAL-WORLD SCHEMATICS SIMULATOR TAB ===================== */}
      {tab === 'simulator' && (
        <RealWorldSchematicsSimulatorTab onNotify={notify} onJumpToBlueprints={() => setTab('blueprints')} />
      )}
      </div>
    </div>
  );
};
