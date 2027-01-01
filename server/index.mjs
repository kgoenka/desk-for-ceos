import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import express from 'express';
import { initializeApp as initializeAdminApp, getApps } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import {
  SEED_PRODUCTS,
  SEED_INVENTORY,
  SEED_CUSTOMIZATION_CONFIG,
  SEED_PROMOTIONS,
} from '../shared/vantageSeedData.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const firebaseConfigPath = path.join(ROOT_DIR, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));

const adminApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeAdminApp({
        projectId: firebaseConfig.projectId,
      });

const adminAuth = getAdminAuth(adminApp);
const adminDb = getAdminFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

const PRIMARY_OWNER_EMAIL = 'goenka.kshitij@gmail.com';
const SEEDED_DELEGATED_ADMINS = ['jitendrasuthar7873@gmail.com'];

async function isVerifiedAdminEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  if (normalized === PRIMARY_OWNER_EMAIL.toLowerCase()) return true;
  try {
    const snap = await adminDb.collection('admins').doc(normalized).get();
    if (!snap.exists) return false;
    const data = snap.data();
    return data?.active === true && data?.role === 'admin';
  } catch {
    return false;
  }
}
const DEFAULT_DRIVE_CMS_DOC_ID = '1X7c5Vo476pKXZeaXYBjhHWSPB-ZRA8zclClnXpSnvXE';
const DEFAULT_DRIVE_CMS_FOLDER_ID = '1_xcLlnBLdnULC0D3IGkvo9aUzt-dS6Ai';
const CANONICAL_CMS_SEED_SOURCE = 'vantage-v3-minimal-light';
const MEDIA_MIGRATION_VERSION = 'v3.2-modular-rail';

function loadCanonicalCmsFallback() {
  const backupPath = path.join(ROOT_DIR, 'backups', 'google-drive', 'desk-for-ceos-content.txt');
  if (fs.existsSync(backupPath)) {
    return fs.readFileSync(backupPath, 'utf8');
  }
  const tsMirrorPath = path.join(ROOT_DIR, 'src', 'cms', 'defaultCmsText.ts');
  if (fs.existsSync(tsMirrorPath)) {
    const src = fs.readFileSync(tsMirrorPath, 'utf8');
    const firstTick = src.indexOf('`');
    const lastTick = src.lastIndexOf('`');
    if (firstTick !== -1 && lastTick > firstTick) {
      return src.slice(firstTick + 1, lastTick);
    }
  }
  return '[BRAND]\nBrandName: VANTAGE\n';
}

const CANONICAL_CMS_TEXT = loadCanonicalCmsFallback();

function parseSectionsSummary(rawText) {
  const counts = {};
  let current = '';
  for (const rawLine of (rawText || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    const m = line.match(/^\\?\[([A-Za-z0-9_:.-]+)\\?\]$/);
    if (m) {
      current = m[1];
      counts[current] = 0;
    } else if (current && line.includes(':')) {
      counts[current] = (counts[current] || 0) + 1;
    }
  }
  return counts;
}

let cmsMemoryCache = {
  rawText: CANONICAL_CMS_TEXT,
  syncedAt: new Date().toISOString(),
  syncSource: CANONICAL_CMS_SEED_SOURCE,
  lastCheckedMs: 0,
};

async function tryFetchGoogleDocTxtExport(docId) {
  const url = `https://docs.google.com/document/d/${encodeURIComponent(docId)}/export?format=txt`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'VantageWorkspace-CMS/1.0' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('text/html')) return null;
    const text = await res.text();
    if (text && text.includes('[BRAND]') && text.length > 150) {
      return text;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function seedVantageCatalogInFirestore(force = false) {
  const checkSnap = await adminDb.collection('products').doc('desk-standard').get();
  if (checkSnap.exists && !force) {
    return { seeded: false };
  }

  // Clean obsolete legacy docs from earlier catalog iterations before seeding the crisp 7-product catalog
  const validProdIds = new Set(SEED_PRODUCTS.map((p) => p.id));
  const validSkus = new Set(SEED_INVENTORY.map((i) => i.sku));
  const validPromoIds = new Set(SEED_PROMOTIONS.map((p) => p.id));

  const [oldProds, oldInv, oldPromos] = await Promise.all([
    adminDb.collection('products').get(),
    adminDb.collection('inventory').get(),
    adminDb.collection('promotions').get(),
  ]);
  const delBatch = adminDb.batch();
  let delCount = 0;
  for (const d of oldProds.docs) {
    if (!validProdIds.has(d.id)) {
      delBatch.delete(d.ref);
      delCount++;
    }
  }
  for (const d of oldInv.docs) {
    if (!validSkus.has(d.id)) {
      delBatch.delete(d.ref);
      delCount++;
    }
  }
  for (const d of oldPromos.docs) {
    if (!validPromoIds.has(d.id)) {
      delBatch.delete(d.ref);
      delCount++;
    }
  }
  if (delCount > 0) {
    await delBatch.commit();
  }

  const batch1 = adminDb.batch();
  for (const prod of SEED_PRODUCTS) {
    batch1.set(adminDb.collection('products').doc(prod.id), {
      ...prod,
      updatedAt: new Date().toISOString(),
    });
  }
  for (const promo of SEED_PROMOTIONS) {
    batch1.set(adminDb.collection('promotions').doc(promo.id), {
      ...promo,
      updatedAt: new Date().toISOString(),
    });
  }
  batch1.set(adminDb.collection('customization_config').doc(SEED_CUSTOMIZATION_CONFIG.id), {
    ...SEED_CUSTOMIZATION_CONFIG,
    updatedAt: new Date().toISOString(),
  });
  await batch1.commit();

  const chunkSize = 400;
  for (let i = 0; i < SEED_INVENTORY.length; i += chunkSize) {
    const batchInv = adminDb.batch();
    for (const inv of SEED_INVENTORY.slice(i, i + chunkSize)) {
      batchInv.set(adminDb.collection('inventory').doc(inv.sku), {
        ...inv,
        updatedAt: new Date().toISOString(),
      });
    }
    await batchInv.commit();
  }

  return { seeded: true, products: SEED_PRODUCTS.length, inventory: SEED_INVENTORY.length };
}

async function ensureInitialFirestoreSeed() {
  try {
    const cmsRef = adminDb.collection('site_settings').doc('cms_content');
    const cmsSnap = await cmsRef.get();
    const existingData = cmsSnap.exists ? cmsSnap.data() : null;
    const isStaleSeed =
      !cmsSnap.exists ||
      existingData?.syncSource === 'initial-drive-seed' ||
      existingData?.syncSource === 'initial-drive-seed-v2-simplified' ||
      existingData?.syncSource === 'vantage-v1-seed' ||
      existingData?.syncSource === 'vantage-v2-editorial';

    if (isStaleSeed) {
      const nowIso = new Date().toISOString();
      await cmsRef.set({
        docId: DEFAULT_DRIVE_CMS_DOC_ID,
        rawText: CANONICAL_CMS_TEXT,
        parsed: parseSectionsSummary(CANONICAL_CMS_TEXT),
        syncedAt: nowIso,
        syncSource: CANONICAL_CMS_SEED_SOURCE,
      });
      cmsMemoryCache = {
        rawText: CANONICAL_CMS_TEXT,
        syncedAt: nowIso,
        syncSource: CANONICAL_CMS_SEED_SOURCE,
        lastCheckedMs: Date.now(),
      };
    } else if (existingData?.rawText) {
      cmsMemoryCache = {
        rawText: existingData.rawText,
        syncedAt: existingData.syncedAt || new Date().toISOString(),
        syncSource: existingData.syncSource || 'firestore-cms',
        lastCheckedMs: Date.now(),
      };
    }

    const pubRef = adminDb.collection('site_settings').doc('public');
    const pubSnap = await pubRef.get();
    const pubData = pubSnap.exists ? pubSnap.data() : null;
    if (!pubSnap.exists || pubData?.mediaMigrationVersion !== MEDIA_MIGRATION_VERSION) {
      await pubRef.set(
        {
          cmsDocId: DEFAULT_DRIVE_CMS_DOC_ID,
          cmsFolderId: DEFAULT_DRIVE_CMS_FOLDER_ID,
          mediaMigrationVersion: MEDIA_MIGRATION_VERSION,
          theme: {
            ...(pubData?.theme || {}),
            bgCanvas: '#FAF9F6',
            bgSurface: '#FFFFFF',
            bgElevated: '#F2EFE9',
            inkPrimary: '#141413',
            inkSecondary: '#57534E',
            inkTertiary: '#78716C',
            accentBrass: '#8A5A36',
            showAnnouncementBar: false,
          },
          featureFlags: {
            ...(pubData?.featureFlags || {}),
            enableWhatsAppConcierge: false,
          },
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      await seedVantageCatalogInFirestore(true);
    } else {
      await seedVantageCatalogInFirestore(false);
    }
    // Ensure seeded delegated admins exist in the primary-owner-managed /admins/{email} roster
    for (const rawAdminEmail of SEEDED_DELEGATED_ADMINS) {
      const normalizedEmail = rawAdminEmail.trim().toLowerCase();
      const adminRef = adminDb.collection('admins').doc(normalizedEmail);
      const adminSnap = await adminRef.get();
      if (!adminSnap.exists) {
        await adminRef.set({
          email: normalizedEmail,
          role: 'admin',
          active: true,
          addedBy: PRIMARY_OWNER_EMAIL,
          updatedAt: new Date().toISOString(),
        });
      }
    }
  } catch (err) {
    console.warn('Initial seed check skipped:', err?.message || err);
  }
}

ensureInitialFirestoreSeed();

/* ---------------- AUTH HELPERS ---------------- */
async function verifyBearerUser(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    const err = new Error('Missing Authorization Bearer token');
    err.status = 401;
    throw err;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  return adminAuth.verifyIdToken(token);
}

async function verifyAdminUser(req) {
  const decoded = await verifyBearerUser(req);
  const authorized = Boolean(decoded.email_verified) && (await isVerifiedAdminEmail(decoded.email));
  if (!authorized) {
    const err = new Error('Forbidden: Verified admin privileges required');
    err.status = 403;
    throw err;
  }
  return { decoded };
}

/* ---------------- TEMPLATE INTERPOLATION & DISPATCH ---------------- */
function interpolateTemplate(str, vars) {
  return String(str || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ''
  );
}

async function logDispatch(channel, event, recipient, status, detail) {
  try {
    await adminDb.collection('notification_logs').add({
      channel,
      event,
      recipient: String(recipient || '').slice(0, 190),
      status,
      detail: String(detail || '').slice(0, 950),
      createdAt: new Date().toISOString(),
    });
  } catch {}
}

async function dispatchOmnichannelNotification(eventKey, vars, clientEmail, clientPhone) {
  let cfg = null;
  try {
    const snap = await adminDb.collection('admin_integrations').doc('notifications').get();
    if (snap.exists) cfg = snap.data()?.config || null;
  } catch {}

  const tpl = cfg?.templates?.[eventKey] || {
    subject: `VANTAGE — ${eventKey} (${vars.order_ref || ''})`,
    emailBody: `Order ${vars.order_ref || ''} for ${vars.client_name || ''} (${vars.delivery_city || ''}). Total: INR ${vars.total_inr || ''}.`,
    whatsappBody: `VANTAGE: ${eventKey} — Ref ${vars.order_ref || ''}.`,
    smsBody: `VANTAGE: Order ${vars.order_ref || ''} confirmed.`,
  };

  const results = [];
  const resendKey = cfg?.resendApiKey || process.env.RESEND_API_KEY || '';
  if (cfg?.emailEnabled !== false) {
    const recipients = [
      clientEmail,
      ...(String(cfg?.conciergeRecipients || PRIMARY_OWNER_EMAIL)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)),
    ].filter(Boolean);
    const uniqueRecipients = Array.from(new Set(recipients));

    if (resendKey && uniqueRecipients.length > 0) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: `${cfg?.senderName || 'VANTAGE Support'} <${cfg?.senderEmail || 'onboarding@resend.dev'}>`,
            to: uniqueRecipients,
            subject: interpolateTemplate(tpl.subject, vars),
            text: interpolateTemplate(tpl.emailBody, vars),
          }),
        });
        const rJson = await res.json().catch(() => ({}));
        const status = res.ok ? 'delivered' : `http_${res.status}`;
        await logDispatch('email_resend', eventKey, uniqueRecipients.join(', '), status, rJson.id || rJson.message || 'Resend API called');
        results.push(`Email: ${status}`);
      } catch (e) {
        await logDispatch('email_resend', eventKey, uniqueRecipients.join(', '), 'error', e.message);
        results.push('Email: error');
      }
    } else {
      await logDispatch('email_queued', eventKey, uniqueRecipients.join(', ') || PRIMARY_OWNER_EMAIL, 'logged_awaiting_resend_key', interpolateTemplate(tpl.subject, vars));
      results.push('Email: logged (add Resend key in Admin -> Notifications)');
    }
  }

  if (cfg?.whatsappEnabled && cfg?.whatsappPhoneNumberId && cfg?.whatsappAccessToken) {
    const targetWa = (clientPhone || cfg.whatsappAdminNumber || '').replace(/[^0-9]/g, '');
    if (targetWa) {
      try {
        const waRes = await fetch(`https://graph.facebook.com/v20.0/${encodeURIComponent(cfg.whatsappPhoneNumberId)}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfg.whatsappAccessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: targetWa,
            type: 'text',
            text: { body: interpolateTemplate(tpl.whatsappBody, vars) },
          }),
        });
        await logDispatch('whatsapp', eventKey, targetWa, waRes.ok ? 'delivered' : `http_${waRes.status}`, 'Meta Cloud API');
        results.push(`WhatsApp: ${waRes.ok ? 'delivered' : waRes.status}`);
      } catch (e) {
        await logDispatch('whatsapp', eventKey, targetWa, 'error', e.message);
      }
    }
  }

  if (cfg?.smsEnabled && cfg?.smsAuthKey && clientPhone) {
    const mobile = clientPhone.replace(/[^0-9]/g, '');
    try {
      const smsRes = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          authkey: cfg.smsAuthKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          template_id: cfg.smsDltTemplateId || '',
          sender: cfg.smsSenderId || 'VNTAGE',
          mobiles: mobile,
          message: interpolateTemplate(tpl.smsBody, vars),
        }),
      });
      await logDispatch('sms_msg91', eventKey, mobile, smsRes.ok ? 'delivered' : `http_${smsRes.status}`, 'MSG91 DLT API');
      results.push(`SMS: ${smsRes.ok ? 'delivered' : smsRes.status}`);
    } catch (e) {
      await logDispatch('sms_msg91', eventKey, mobile, 'error', e.message);
    }
  }

  return results;
}

/* ---------------- ZOHO BOOKS GST INVOICE SYNC ---------------- */
async function syncOrderToZohoInvoice(orderDocId, orderData) {
  let zohoCfg = null;
  try {
    const snap = await adminDb.collection('admin_integrations').doc('zoho_books').get();
    if (snap.exists) zohoCfg = snap.data()?.config || null;
  } catch {}

  const fallbackInvoiceNo =
    orderData.zohoInvoiceNumber || `VNT-GST-2627-${String(Math.floor(1000 + Math.random() * 9000))}`;

  if (zohoCfg?.enabled && zohoCfg?.organizationId && zohoCfg?.clientId && zohoCfg?.clientSecret && zohoCfg?.refreshToken) {
    const dc = zohoCfg.dataCenter || 'in';
    try {
      const tokenParams = new URLSearchParams({
        refresh_token: zohoCfg.refreshToken,
        client_id: zohoCfg.clientId,
        client_secret: zohoCfg.clientSecret,
        grant_type: 'refresh_token',
      });
      const tokRes = await fetch(`https://accounts.zoho.${dc}/oauth/v2/token?${tokenParams.toString()}`, { method: 'POST' });
      const tokJson = await tokRes.json();
      if (!tokJson.access_token) throw new Error(tokJson.error || 'Zoho OAuth token refresh failed');

      let items = [];
      try { items = JSON.parse(orderData.itemsJson || '[]'); } catch {}

      const zohoPayload = {
        customer_name: orderData.companyName || orderData.clientName,
        gst_no: orderData.gstin || undefined,
        place_of_supply: orderData.billingState === 'Rajasthan' ? 'RJ' : undefined,
        reference_number: orderData.orderRef,
        discount: orderData.discountInr || 0,
        line_items: items.map((it) => ({
          name: it.name,
          description: `${it.sku || ''} · ${it.variantLabel || ''}`,
          rate: it.unitPriceInr,
          quantity: it.quantity || 1,
          hsn_or_sac: it.hsn || '940330',
        })),
        notes: 'VANTAGE Workspace Engineering · 18% GST Input Tax Credit Schedule.',
      };

      const invRes = await fetch(`https://www.zohoapis.${dc}/books/v3/invoices?organization_id=${encodeURIComponent(zohoCfg.organizationId)}`, {
        method: 'POST',
        headers: {
          Authorization: `Zoho-oauthtoken ${tokJson.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(zohoPayload),
      });
      const invJson = await invRes.json();
      if (invRes.ok && invJson.invoice) {
        const zohoNumber = invJson.invoice.invoice_number || fallbackInvoiceNo;
        const zohoUrl = invJson.invoice.invoice_url || '';
        await adminDb.collection('orders').doc(orderDocId).update({
          zohoInvoiceNumber: zohoNumber,
          zohoInvoiceUrl: zohoUrl,
          updatedAt: new Date().toISOString(),
        });
        await logDispatch('zoho_books', 'invoice_created', orderData.clientName, 'synced', zohoNumber);
        return { ok: true, invoiceNumber: zohoNumber, source: 'zoho_live_api' };
      }
      throw new Error(invJson.message || `Zoho Books HTTP ${invRes.status}`);
    } catch (err) {
      await logDispatch('zoho_books', 'invoice_fallback', orderData.clientName, 'local_voucher', err.message);
    }
  }

  await adminDb.collection('orders').doc(orderDocId).update({
    zohoInvoiceNumber: fallbackInvoiceNo,
    updatedAt: new Date().toISOString(),
  });
  await logDispatch('zoho_books', 'gst_voucher_assigned', orderData.clientName, 'ready', fallbackInvoiceNo);
  return { ok: true, invoiceNumber: fallbackInvoiceNo, source: 'local_gst_ledger' };
}

/* ---------------- EXPRESS APP ---------------- */
const app = express();
app.use(compression());
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'vantage-workspace', timestamp: new Date().toISOString() });
});

app.get('/robots.txt', async (req, res) => {
  let baseUrl = `${req.protocol}://${req.get('host')}`;
  try {
    const snap = await adminDb.collection('site_settings').doc('public').get();
    if (snap.exists && snap.data()?.seo?.canonicalBaseUrl) {
      baseUrl = snap.data().seo.canonicalBaseUrl.replace(/\/$/, '');
    }
  } catch {}
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', async (req, res) => {
  let baseUrl = `${req.protocol}://${req.get('host')}`;
  try {
    const snap = await adminDb.collection('site_settings').doc('public').get();
    if (snap.exists && snap.data()?.seo?.canonicalBaseUrl) {
      baseUrl = snap.data().seo.canonicalBaseUrl.replace(/\/$/, '');
    }
  } catch {}
  const routes = ['/', '/configure', '/accessories', '/chairs', '/compare', '/support', '/privacy'];
  const nowIso = new Date().toISOString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
    .map((r) => `  <url><loc>${baseUrl}${r}</loc><lastmod>${nowIso}</lastmod><priority>${r === '/' ? '1.0' : '0.8'}</priority></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

async function refreshDriveCmsIfEligible(force = false) {
  const now = Date.now();
  if (!force && now - cmsMemoryCache.lastCheckedMs < 60_000) {
    return { refreshed: false, ...cmsMemoryCache };
  }
  cmsMemoryCache.lastCheckedMs = now;

  let docId = DEFAULT_DRIVE_CMS_DOC_ID;
  try {
    const pubSnap = await adminDb.collection('site_settings').doc('public').get();
    if (pubSnap.exists && pubSnap.data()?.cmsDocId) {
      docId = pubSnap.data().cmsDocId;
    }
  } catch {}

  const exportedText = await tryFetchGoogleDocTxtExport(docId);
  if (exportedText) {
    const syncedAt = new Date().toISOString();
    cmsMemoryCache = { rawText: exportedText, syncedAt, syncSource: 'google-doc-live-export', lastCheckedMs: now };
    try {
      await adminDb.collection('site_settings').doc('cms_content').set({
        docId,
        rawText: exportedText,
        parsed: parseSectionsSummary(exportedText),
        syncedAt,
        syncSource: 'google-doc-live-export',
      });
    } catch {}
    return { refreshed: true, ...cmsMemoryCache };
  }

  try {
    const cmsSnap = await adminDb.collection('site_settings').doc('cms_content').get();
    if (cmsSnap.exists && cmsSnap.data()?.rawText) {
      const d = cmsSnap.data();
      cmsMemoryCache = {
        rawText: d.rawText,
        syncedAt: d.syncedAt || cmsMemoryCache.syncedAt,
        syncSource: d.syncSource || 'firestore-cms',
        lastCheckedMs: now,
      };
    }
  } catch {}
  return { refreshed: false, ...cmsMemoryCache };
}

// Public Hydration Endpoint — serves live Firestore products, inventory, customization config, promotions, settings & CMS
app.get('/api/public-data', async (_req, res) => {
  const cmsState = await refreshDriveCmsIfEligible(false);
  let publicSettings = null;
  let products = SEED_PRODUCTS;
  let inventory = SEED_INVENTORY;
  let customizationConfig = SEED_CUSTOMIZATION_CONFIG;
  let promotions = SEED_PROMOTIONS;

  try {
    const [pubSnap, prodSnap, invSnap, cfgSnap, promoSnap] = await Promise.all([
      adminDb.collection('site_settings').doc('public').get(),
      adminDb.collection('products').limit(200).get(),
      adminDb.collection('inventory').limit(500).get(),
      adminDb.collection('customization_config').doc('desk_builder').get(),
      adminDb.collection('promotions').limit(50).get(),
    ]);

    if (pubSnap.exists) publicSettings = pubSnap.data();
    if (!prodSnap.empty) {
      products = prodSnap.docs
        .map((d) => ({ ...d.data(), id: d.id }))
        .sort((a, b) => (Number(a.sortOrder) || 99) - (Number(b.sortOrder) || 99));
    }
    if (!invSnap.empty) {
      inventory = invSnap.docs.map((d) => ({ ...d.data(), sku: d.id }));
    }
    if (cfgSnap.exists) {
      customizationConfig = { ...cfgSnap.data(), id: cfgSnap.id };
    }
    if (!promoSnap.empty) {
      promotions = promoSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
    }
  } catch (err) {
    console.warn('Firestore public-data fallback used:', err?.message || err);
  }

  res.json({
    products,
    inventory,
    customizationConfig,
    promotions,
    publicSettings,
    cmsRawText: cmsState.rawText,
    cmsSyncedAt: cmsState.syncedAt,
    cmsSyncSource: cmsState.syncSource,
  });
});

app.all('/api/content/refresh', async (_req, res) => {
  const state = await refreshDriveCmsIfEligible(true);
  res.json({
    ok: true,
    refreshedFromPublicExport: state.refreshed,
    cmsRawText: state.rawText,
    syncedAt: state.syncedAt,
    source: state.syncSource,
    message: state.refreshed
      ? 'Pulled live copy from Google Docs!'
      : 'Serving latest saved CMS snapshot.',
  });
});

app.post('/api/cms/push', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const { docId, rawText, syncSource } = req.body || {};
    if (typeof rawText !== 'string' || rawText.trim().length < 50) {
      return res.status(400).json({ error: 'Invalid CMS document text.' });
    }
    const syncedAt = new Date().toISOString();
    await adminDb.collection('site_settings').doc('cms_content').set({
      docId: docId || DEFAULT_DRIVE_CMS_DOC_ID,
      rawText,
      parsed: parseSectionsSummary(rawText),
      syncedAt,
      syncSource: syncSource || 'admin-oauth-push',
    });
    cmsMemoryCache = { rawText, syncedAt, syncSource: syncSource || 'admin-oauth-push', lastCheckedMs: Date.now() };
    res.json({ ok: true, syncedAt });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Newsletter lead capture — unlocks WELCOME2000 promo code
app.post('/api/newsletter/subscribe', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const source = String(req.body?.source || 'footer').slice(0, 60);
    if (!email || !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    await adminDb.collection('newsletter_leads').add({
      email,
      source,
      promoUnlocked: 'WELCOME2000',
      createdAt: new Date().toISOString(),
    });
    res.json({
      ok: true,
      promoCode: 'WELCOME2000',
      message: 'Unlocked! Use code WELCOME2000 at checkout for ₹2,000 OFF orders above ₹40,000.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Subscription failed.' });
  }
});

// Admin Inventory & Catalog Utilities
app.post('/api/admin/reseed-catalog', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const result = await seedVantageCatalogInFirestore(true);
    res.json({ ok: true, ...result, message: `Reseeded ${SEED_PRODUCTS.length} products and ${SEED_INVENTORY.length} inventory SKUs.` });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/admin/inventory/restock-low', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const addQty = Math.max(1, Math.min(500, Math.round(Number(req.body?.addQty) || 25)));
    const snap = await adminDb.collection('inventory').get();
    const batch = adminDb.batch();
    let count = 0;
    const nowIso = new Date().toISOString();
    snap.forEach((d) => {
      const data = d.data();
      if ((Number(data.stockOnHand) || 0) <= (Number(data.reorderPoint) || 5)) {
        const nextQty = (Number(data.stockOnHand) || 0) + addQty;
        batch.update(d.ref, {
          stockOnHand: nextQty,
          leadTimeLabel: 'In Stock · Ships in 24–48 hrs',
          updatedAt: nowIso,
        });
        count += 1;
      }
    });
    if (count > 0) await batch.commit();
    res.json({ ok: true, restockedSkus: count, message: count > 0 ? `Restocked ${count} low/zero-stock SKUs (+${addQty} units each).` : 'All SKUs are already above reorder threshold.' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.get('/api/admin/me', async (req, res) => {
  try {
    const decoded = await verifyBearerUser(req);
    const isAdmin = Boolean(decoded.email_verified) && (await isVerifiedAdminEmail(decoded.email));
    res.json({ email: decoded.email, isAdmin });
  } catch (err) {
    res.status(err.status || 401).json({ error: err.message });
  }
});

// Atomic Inventory Deduction + Promo Validation + GST Order Creation
app.post('/api/payments/create-order', async (req, res) => {
  try {
    const decoded = await verifyBearerUser(req);
    const body = req.body || {};
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }

    // Aggregate requested quantities per SKU
    const qtyBySku = new Map();
    for (const it of items) {
      const sku = String(it.sku || it.skuCode || '').trim();
      const qty = Math.max(1, Math.round(Number(it.quantity) || 1));
      if (sku) qtyBySku.set(sku, (qtyBySku.get(sku) || 0) + qty);
    }

    // Compute authoritative subtotal from Firestore /products (fallback SEED_PRODUCTS) rather than trusting client unitPriceInr
    const prodSnap = await adminDb.collection('products').get().catch(() => null);
    const catalogProducts = prodSnap && !prodSnap.empty ? prodSnap.docs.map((d) => ({ ...d.data(), id: d.id })) : SEED_PRODUCTS;
    const skuPriceMap = new Map();
    for (const prod of catalogProducts) {
      try {
        const vs = JSON.parse(prod.variantsJson || '[]');
        for (const v of vs) {
          skuPriceMap.set(v.sku, {
            priceInr: Number(v.priceInr) || Number(prod.basePriceInr) || 0,
            bundlePriceInr: Number(v.bundlePriceInr) || Number(v.priceInr) || 0,
            name: prod.name,
            hsn: prod.hsn,
          });
        }
      } catch {}
    }

    const sanitizedItems = [];
    const safeQtyBySku = new Map();
    for (const it of items) {
      const sku = String(it.sku || it.skuCode || '').trim();
      const authMeta = skuPriceMap.get(sku);
      if (!authMeta) {
        return res.status(400).json({ error: `Unknown product SKU: ${sku}` });
      }
      const qty = Math.max(1, Math.min(50, Math.round(Number(it.quantity) || 1)));
      const unitPriceInr = Math.min(
        authMeta.priceInr,
        Math.max(authMeta.bundlePriceInr, Math.round(Number(it.unitPriceInr) || authMeta.priceInr))
      );
      safeQtyBySku.set(sku, Math.min(50, (safeQtyBySku.get(sku) || 0) + qty));
      sanitizedItems.push({
        sku,
        name: authMeta.name,
        variantLabel: String(it.variantLabel || '').slice(0, 140),
        hsn: authMeta.hsn || '940330',
        unitPriceInr,
        quantity: qty,
      });
    }
    qtyBySku.clear();
    for (const [k, v] of safeQtyBySku.entries()) qtyBySku.set(k, v);

    const rawSubtotalInr = Math.max(
      0,
      Math.round(sanitizedItems.reduce((sum, it) => sum + it.unitPriceInr * it.quantity, 0))
    );

    let discountInr = 0;
    let appliedPromoCode = '';
    const manualCode = String(body.promoCode || '').trim().toUpperCase();
    try {
      const promoSnap = await adminDb.collection('promotions').get();
      const promos = promoSnap.empty ? SEED_PROMOTIONS : promoSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
      const nowMs = Date.now();
      const eligible = promos.filter((p) => p.active && (!p.endsAt || new Date(p.endsAt).getTime() > nowMs));
      const calcVal = (p) =>
        p.discountType === 'percent' ? Math.round((rawSubtotalInr * p.discountValue) / 100) : Math.round(p.discountValue);

      for (const p of eligible.filter((x) => x.autoApply)) {
        if (rawSubtotalInr >= p.minSpendInr) {
          const dVal = calcVal(p);
          if (dVal > discountInr) {
            discountInr = dVal;
            appliedPromoCode = p.code;
          }
        }
      }
      if (manualCode) {
        const m = eligible.find((x) => String(x.code || '').toUpperCase() === manualCode);
        if (m && rawSubtotalInr >= m.minSpendInr) {
          const mVal = calcVal(m);
          if (mVal >= discountInr) {
            discountInr = mVal;
            appliedPromoCode = m.code;
          }
        }
      }
    } catch {}

    const subtotalInr = Math.max(0, rawSubtotalInr - Math.min(rawSubtotalInr, discountInr));
    const totalGst = Math.round(subtotalInr * 0.18);
    const isRaj = body.billingState === 'Rajasthan';
    const cgstInr = isRaj ? Math.round(subtotalInr * 0.09) : 0;
    const sgstInr = isRaj ? totalGst - cgstInr : 0;
    const igstInr = isRaj ? 0 : totalGst;
    const totalInclGstInr = subtotalInr + totalGst;
    const payableNowInr = totalInclGstInr;
    const orderRef = `VNT-2027-${Math.floor(1000 + Math.random() * 9000)}`;

    // Atomic Firestore transaction to verify stock and decrement stockOnHand / increment reservedQty
    await adminDb.runTransaction(async (tx) => {
      const invEntries = Array.from(qtyBySku.entries());
      const snaps = [];
      for (const [sku] of invEntries) {
        const ref = adminDb.collection('inventory').doc(sku);
        snaps.push({ sku, ref, snap: await tx.get(ref) });
      }
      for (const { sku, ref, snap } of snaps) {
        if (!snap.exists) continue;
        const reqQty = qtyBySku.get(sku) || 1;
        const inv = snap.data();
        const onHand = Number(inv.stockOnHand) || 0;
        const allowBackorder = Boolean(inv.allowBackorder);
        if (onHand < reqQty && !allowBackorder) {
          const err = new Error(`Insufficient stock for SKU ${sku} (${inv.variantLabel || sku}). Available: ${onHand}.`);
          err.status = 409;
          throw err;
        }
        const nextStock = Math.max(0, onHand - reqQty);
        const nextReserved = (Number(inv.reservedQty) || 0) + reqQty;
        const nextLabel =
          nextStock <= 0
            ? allowBackorder
              ? 'Pre-Order · Wave 2 Ships in 18 Days'
              : 'Sold Out'
            : nextStock <= (Number(inv.reorderPoint) || 5)
              ? `Low Stock · Only ${nextStock} left`
              : inv.leadTimeLabel || 'In Stock · Ships in 24–48 hrs';

        tx.update(ref, {
          stockOnHand: nextStock,
          reservedQty: nextReserved,
          leadTimeLabel: nextLabel,
          updatedAt: new Date().toISOString(),
        });
      }
    });

    let paySecret = {};
    try {
      const snap = await adminDb.collection('admin_integrations').doc('payment_gateway').get();
      if (snap.exists) paySecret = snap.data()?.config || {};
    } catch {}

    const rzpKeyId = (paySecret.razorpayKeyId || process.env.RAZORPAY_KEY_ID || '').trim();
    const rzpKeySecret = (paySecret.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET || '').trim();

    let razorpayOrderId = '';
    let gatewayMode = 'proforma';

    if (body.paymentChoice === 'gateway' && rzpKeyId && rzpKeySecret) {
      const basicAuth = Buffer.from(`${rzpKeyId}:${rzpKeySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: payableNowInr * 100,
          currency: 'INR',
          receipt: orderRef,
          notes: {
            clientName: String(body.clientName || ''),
            gstin: String(body.gstin || ''),
            deliveryCity: String(body.deliveryCity || ''),
            promoCode: appliedPromoCode,
          },
        }),
      });
      const rzpJson = await rzpRes.json();
      if (!rzpRes.ok || !rzpJson.id) {
        throw new Error(rzpJson?.error?.description || 'Razorpay order creation failed.');
      }
      razorpayOrderId = rzpJson.id;
      gatewayMode = 'razorpay_live';
    } else if (body.paymentChoice === 'gateway') {
      gatewayMode = 'sandbox_instant';
    }

    const nowIso = new Date().toISOString();
    const orderRecord = {
      ownerId: decoded.uid,
      ...(decoded.email ? { ownerEmail: decoded.email } : {}),
      orderRef,
      clientName: String(body.clientName || decoded.name || 'VANTAGE Client').slice(0, 150),
      companyName: String(body.companyName || '').slice(0, 190),
      gstin: String(body.gstin || '').slice(0, 20),
      phone: String(body.phone || '').slice(0, 30),
      billingState: String(body.billingState || 'Maharashtra').slice(0, 60),
      deliveryCity: String(body.deliveryCity || 'Mumbai').slice(0, 60),
      shippingAddress: String(body.shippingAddress || '').slice(0, 580),
      itemsJson: JSON.stringify(sanitizedItems).slice(0, 39000),
      subtotalInr,
      discountInr,
      promoCode: appliedPromoCode,
      cgstInr,
      sgstInr,
      igstInr,
      totalInclGstInr,
      payableNowInr,
      paymentMethod: gatewayMode,
      paymentStatus:
        gatewayMode === 'razorpay_live'
          ? 'awaiting_gateway'
          : gatewayMode === 'sandbox_instant'
            ? 'paid_sandbox'
            : 'pending_proforma',
      productionStatus: 'order_confirmed',
      razorpayOrderId,
      zohoInvoiceNumber: '',
      zohoInvoiceUrl: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const docRef = await adminDb.collection('orders').add(orderRecord);
    let zohoInvoiceNumber = '';
    if (gatewayMode !== 'razorpay_live') {
      const zohoRes = await syncOrderToZohoInvoice(docRef.id, orderRecord);
      zohoInvoiceNumber = zohoRes.invoiceNumber;
      await dispatchOmnichannelNotification(
        'order_confirmed',
        {
          order_ref: orderRef,
          client_name: orderRecord.clientName,
          total_inr: totalInclGstInr.toLocaleString('en-IN'),
          delivery_city: orderRecord.deliveryCity,
          gstin: orderRecord.gstin || 'Unregistered',
          invoice_no: zohoInvoiceNumber,
          production_stage: 'order_confirmed',
        },
        decoded.email,
        orderRecord.phone
      );
    }

    res.json({
      ok: true,
      orderDocId: docRef.id,
      orderRef,
      gateway: gatewayMode,
      razorpayKeyId: gatewayMode === 'razorpay_live' ? rzpKeyId : '',
      razorpayOrderId,
      amountPaise: payableNowInr * 100,
      discountInr,
      promoCode: appliedPromoCode,
      zohoInvoiceNumber,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Order creation failed.' });
  }
});

app.post('/api/payments/verify', async (req, res) => {
  try {
    const decoded = await verifyBearerUser(req);
    const { orderDocId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    const orderRef = adminDb.collection('orders').doc(String(orderDocId));
    const orderSnap = await orderRef.get();
    if (!orderSnap.exists) return res.status(404).json({ error: 'Order not found.' });
    const ord = orderSnap.data();
    if (ord.ownerId !== decoded.uid) return res.status(403).json({ error: 'Order ownership mismatch.' });

    const paySnap = await adminDb.collection('admin_integrations').doc('payment_gateway').get();
    const rzpKeySecret = (paySnap.data()?.config?.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET || '').trim();
    const expectedSig = crypto
      .createHmac('sha256', rzpKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (!ord.razorpayOrderId || razorpay_order_id !== ord.razorpayOrderId) {
      return res.status(400).json({ error: 'Razorpay order ID mismatch.' });
    }
    const sigBuf = Buffer.from(String(razorpay_signature || ''), 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (!rzpKeySecret || sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(400).json({ error: 'Invalid Razorpay signature.' });
    }

    await orderRef.update({
      paymentStatus: 'paid_in_full',
      productionStatus: 'order_confirmed',
      razorpayPaymentId: razorpay_payment_id,
      updatedAt: new Date().toISOString(),
    });
    const zohoRes = await syncOrderToZohoInvoice(orderDocId, ord);
    await dispatchOmnichannelNotification(
      'order_confirmed',
      {
        order_ref: ord.orderRef,
        client_name: ord.clientName,
        total_inr: Number(ord.totalInclGstInr).toLocaleString('en-IN'),
        delivery_city: ord.deliveryCity,
        gstin: ord.gstin || 'Unregistered',
        invoice_no: zohoRes.invoiceNumber,
        production_stage: 'order_confirmed',
      },
      ord.ownerEmail,
      ord.phone
    );
    res.json({ ok: true, zohoInvoiceNumber: zohoRes.invoiceNumber });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/webhooks/razorpay', async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'] || '';
    const paySnap = await adminDb.collection('admin_integrations').doc('payment_gateway').get();
    const webhookSecret = (paySnap.data()?.config?.razorpayWebhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
    if (!webhookSecret) return res.status(400).json({ error: 'Webhook secret not configured.' });
    const expected = crypto.createHmac('sha256', webhookSecret).update(req.rawBody || Buffer.from('')).digest('hex');
    const sigBuf = Buffer.from(String(signature || ''), 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(401).json({ error: 'Webhook signature mismatch.' });
    }

    const event = req.body?.event || 'unknown';
    const rzpOrderId = req.body?.payload?.payment?.entity?.order_id || '';
    if (rzpOrderId && (event === 'payment.captured' || event === 'order.paid')) {
      const qSnap = await adminDb.collection('orders').where('razorpayOrderId', '==', rzpOrderId).limit(1).get();
      if (!qSnap.empty) {
        await qSnap.docs[0].ref.update({
          paymentStatus: 'paid_in_full',
          productionStatus: 'order_confirmed',
          updatedAt: new Date().toISOString(),
        });
      }
    }
    await logDispatch('razorpay_webhook', event, rzpOrderId, 'verified', 'HMAC SHA256 OK');
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/zoho/test-connection', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const snap = await adminDb.collection('admin_integrations').doc('zoho_books').get();
    const cfg = snap.exists ? snap.data()?.config || {} : {};
    if (!cfg.organizationId || !cfg.clientId || !cfg.clientSecret || !cfg.refreshToken) {
      return res.json({ ok: true, message: 'Local GST Ledger active (VNT-GST-2627-*). Add Zoho OAuth credentials above for live cloud sync.' });
    }
    const dc = cfg.dataCenter || 'in';
    const params = new URLSearchParams({
      refresh_token: cfg.refreshToken,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      grant_type: 'refresh_token',
    });
    const tokRes = await fetch(`https://accounts.zoho.${dc}/oauth/v2/token?${params.toString()}`, { method: 'POST' });
    const tokJson = await tokRes.json();
    if (!tokJson.access_token) return res.json({ ok: false, message: `Zoho OAuth rejected: ${tokJson.error || 'invalid token'}` });
    res.json({ ok: true, message: `Connected to Zoho Books (.zoho.${dc}) Org ${cfg.organizationId}!` });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, message: err.message });
  }
});

app.post('/api/zoho/sync-invoice', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const snap = await adminDb.collection('orders').doc(String(req.body?.orderDocId)).get();
    if (!snap.exists) return res.status(404).json({ ok: false, message: 'Order not found' });
    const result = await syncOrderToZohoInvoice(snap.id, snap.data());
    res.json({ ok: true, invoiceNumber: result.invoiceNumber, message: `GST Invoice ${result.invoiceNumber} synced (${result.source}).` });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, message: err.message });
  }
});

app.post('/api/notifications/test', async (req, res) => {
  try {
    const { decoded } = await verifyAdminUser(req);
    const summary = await dispatchOmnichannelNotification(
      req.body?.event || 'order_confirmed',
      {
        order_ref: 'VNT-2027-TEST',
        client_name: decoded.name || 'Admin',
        total_inr: '94,900',
        delivery_city: 'Mumbai',
        gstin: '08AAHCD4821K1Z5',
        invoice_no: 'VNT-GST-2627-1001',
        production_stage: 'order_confirmed',
      },
      decoded.email,
      ''
    );
    res.json({ ok: true, message: `Test notification executed (${summary.join(' · ') || 'logged'}).` });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, message: err.message });
  }
});

app.post('/api/notifications/send', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const snap = await adminDb.collection('orders').doc(String(req.body?.orderDocId)).get();
    if (!snap.exists) return res.status(404).json({ ok: false, message: 'Order not found' });
    const ord = snap.data();
    const summary = await dispatchOmnichannelNotification(
      req.body?.event || 'order_confirmed',
      {
        order_ref: ord.orderRef,
        client_name: ord.clientName,
        total_inr: Number(ord.totalInclGstInr || 0).toLocaleString('en-IN'),
        delivery_city: ord.deliveryCity,
        gstin: ord.gstin || 'N/A',
        invoice_no: ord.zohoInvoiceNumber || ord.orderRef,
        production_stage: ord.productionStatus,
      },
      ord.ownerEmail,
      ord.phone
    );
    res.json({ ok: true, summary });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, message: err.message });
  }
});

/* ---------------- PRODUCTION BLUEPRINTS & BOQ (ADMIN ONLY) ---------------- */
const BLUEPRINTS_DIR = path.join(ROOT_DIR, 'production_blueprints');
const BLUEPRINTS_MANIFEST_PATH = path.join(BLUEPRINTS_DIR, 'manifest.json');

function readBlueprintsManifest() {
  if (!fs.existsSync(BLUEPRINTS_MANIFEST_PATH)) return null;
  return JSON.parse(fs.readFileSync(BLUEPRINTS_MANIFEST_PATH, 'utf8'));
}

app.get('/api/admin/blueprints/manifest', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const manifest = readBlueprintsManifest();
    if (!manifest) {
      return res.status(404).json({ ok: false, message: 'Production blueprints manifest not found' });
    }
    const { fileRegistry: _omit, ...publicManifest } = manifest;
    res.json({ ok: true, manifest: publicManifest });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, message: err.message });
  }
});

app.get('/api/admin/blueprints/file/:filename', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const manifest = readBlueprintsManifest();
    const fname = path.basename(String(req.params.filename || ''));
    const entry = manifest?.fileRegistry?.[fname];
    if (!entry) {
      return res.status(404).json({ ok: false, message: 'Requested blueprint file not found' });
    }
    const absPath = path.resolve(BLUEPRINTS_DIR, entry.rel);
    if (!absPath.startsWith(BLUEPRINTS_DIR + path.sep) || !fs.existsSync(absPath)) {
      return res.status(404).json({ ok: false, message: 'Blueprint artifact missing on disk' });
    }
    res.setHeader('Content-Type', entry.mime || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(absPath);
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, message: err.message });
  }
});

// Static hashed assets & SPA fallback
if (fs.existsSync(DIST_DIR)) {
  app.use('/assets', express.static(path.join(DIST_DIR, 'assets'), { maxAge: '1y', immutable: true }));
  app.use(express.static(DIST_DIR, { maxAge: '1h' }));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(port, host, () => {
  console.log(`VANTAGE server listening on http://localhost:${port}`);
});
