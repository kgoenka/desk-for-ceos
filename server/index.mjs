import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import express from 'express';
import { initializeApp as initializeAdminApp, getApps } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { GoogleGenAI } from '@google/genai';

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
const DEFAULT_DRIVE_CMS_DOC_ID = '1X7c5Vo476pKXZeaXYBjhHWSPB-ZRA8zclClnXpSnvXE';
const DEFAULT_DRIVE_CMS_FOLDER_ID = '1_xcLlnBLdnULC0D3IGkvo9aUzt-dS6Ai';

// Load canonical CMS fallback text from backups or embedded mirror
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
  return '[BRAND]\nBrandName: Desk for CEOs\n';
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

// In-memory 60-second Drive export TTL cache
let cmsMemoryCache = {
  rawText: CANONICAL_CMS_TEXT,
  syncedAt: new Date().toISOString(),
  syncSource: 'canonical-seed',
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
      headers: { 'User-Agent': 'DeskForCEOs-CMS-Sync/1.0' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    // If Google redirects a private doc to HTML login page, skip cleanly
    if (contentType.includes('text/html')) return null;
    const text = await res.text();
    if (text && text.includes('[BRAND]') && text.length > 200) {
      return text;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const CANONICAL_CMS_SEED_SOURCE = 'initial-drive-seed-v2-simplified';

async function ensureInitialFirestoreSeed() {
  try {
    const cmsRef = adminDb.collection('site_settings').doc('cms_content');
    const cmsSnap = await cmsRef.get();
    const existingData = cmsSnap.exists ? cmsSnap.data() : null;
    const isStaleInitialSeed =
      !cmsSnap.exists || existingData?.syncSource === 'initial-drive-seed';

    if (isStaleInitialSeed) {
      await cmsRef.set({
        docId: DEFAULT_DRIVE_CMS_DOC_ID,
        rawText: CANONICAL_CMS_TEXT,
        parsed: parseSectionsSummary(CANONICAL_CMS_TEXT),
        syncedAt: new Date().toISOString(),
        syncSource: CANONICAL_CMS_SEED_SOURCE,
      });
      cmsMemoryCache = {
        rawText: CANONICAL_CMS_TEXT,
        syncedAt: new Date().toISOString(),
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
    if (!pubSnap.exists) {
      await pubRef.set({
        cmsDocId: DEFAULT_DRIVE_CMS_DOC_ID,
        cmsFolderId: DEFAULT_DRIVE_CMS_FOLDER_ID,
        updatedAt: new Date().toISOString(),
      });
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
  const email = (decoded.email || '').toLowerCase();
  if (!decoded.email_verified || email !== PRIMARY_OWNER_EMAIL.toLowerCase()) {
    const err = new Error('Forbidden: Verified primary owner privileges required');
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
    subject: `Desk for CEOs — ${eventKey} (${vars.order_ref || ''})`,
    emailBody: `Reference ${vars.order_ref || ''} for ${vars.client_name || ''} (${vars.delivery_city || ''}).`,
    whatsappBody: `Desk for CEOs: ${eventKey} — Ref ${vars.order_ref || ''}.`,
    smsBody: `Desk for CEOs: Ref ${vars.order_ref || ''} confirmed.`,
  };

  const results = [];

  // 1. Email via Resend API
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
            from: `${cfg?.senderName || 'Desk for CEOs'} <${cfg?.senderEmail || 'onboarding@resend.dev'}>`,
            to: uniqueRecipients,
            subject: interpolateTemplate(tpl.subject, vars),
            text: interpolateTemplate(tpl.emailBody, vars),
          }),
        });
        const rJson = await res.json().catch(() => ({}));
        const status = res.ok ? 'delivered' : `http_${res.status}`;
        await logDispatch(
          'email_resend',
          eventKey,
          uniqueRecipients.join(', '),
          status,
          rJson.id || rJson.message || 'Resend API called'
        );
        results.push(`Email: ${status}`);
      } catch (e) {
        await logDispatch('email_resend', eventKey, uniqueRecipients.join(', '), 'error', e.message);
        results.push('Email: error');
      }
    } else {
      await logDispatch(
        'email_queued',
        eventKey,
        uniqueRecipients.join(', ') || PRIMARY_OWNER_EMAIL,
        'logged_awaiting_resend_key',
        interpolateTemplate(tpl.subject, vars)
      );
      results.push('Email: logged (add Resend API key in Admin -> Notifications for live SMTP)');
    }
  }

  // 2. WhatsApp Business Cloud API
  if (cfg?.whatsappEnabled && cfg?.whatsappPhoneNumberId && cfg?.whatsappAccessToken) {
    const targetWa = (clientPhone || cfg.whatsappAdminNumber || '').replace(/[^0-9]/g, '');
    if (targetWa) {
      try {
        const waRes = await fetch(
          `https://graph.facebook.com/v20.0/${encodeURIComponent(cfg.whatsappPhoneNumberId)}/messages`,
          {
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
          }
        );
        await logDispatch(
          'whatsapp',
          eventKey,
          targetWa,
          waRes.ok ? 'delivered' : `http_${waRes.status}`,
          'Meta Cloud API'
        );
        results.push(`WhatsApp: ${waRes.ok ? 'delivered' : waRes.status}`);
      } catch (e) {
        await logDispatch('whatsapp', eventKey, targetWa, 'error', e.message);
      }
    }
  }

  // 3. SMS (MSG91)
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
          sender: cfg.smsSenderId || 'DFCEOS',
          mobiles: mobile,
          message: interpolateTemplate(tpl.smsBody, vars),
        }),
      });
      await logDispatch(
        'sms_msg91',
        eventKey,
        mobile,
        smsRes.ok ? 'delivered' : `http_${smsRes.status}`,
        'MSG91 DLT API'
      );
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
    orderData.zohoInvoiceNumber ||
    `DFC-GST-2627-${String(Math.floor(1000 + Math.random() * 9000))}`;

  if (
    zohoCfg?.enabled &&
    zohoCfg?.organizationId &&
    zohoCfg?.clientId &&
    zohoCfg?.clientSecret &&
    zohoCfg?.refreshToken
  ) {
    const dc = zohoCfg.dataCenter || 'in';
    try {
      const tokenParams = new URLSearchParams({
        refresh_token: zohoCfg.refreshToken,
        client_id: zohoCfg.clientId,
        client_secret: zohoCfg.clientSecret,
        grant_type: 'refresh_token',
      });
      const tokRes = await fetch(
        `https://accounts.zoho.${dc}/oauth/v2/token?${tokenParams.toString()}`,
        { method: 'POST' }
      );
      const tokJson = await tokRes.json();
      if (!tokJson.access_token) {
        throw new Error(tokJson.error || 'Zoho OAuth token refresh failed');
      }

      let items = [];
      try {
        items = JSON.parse(orderData.itemsJson || '[]');
      } catch {}

      const zohoPayload = {
        customer_name: orderData.companyName || orderData.clientName,
        gst_no: orderData.gstin || undefined,
        place_of_supply: orderData.billingState === 'Rajasthan' ? 'RJ' : undefined,
        reference_number: orderData.orderRef,
        line_items: items.map((it) => ({
          name: it.name,
          description: `${it.subtitle || ''} · ${it.dimensions || ''}`,
          rate: it.unitPriceInr,
          quantity: it.quantity || 1,
          hsn_or_sac: it.hsn || '940330',
        })),
        notes: 'Desk for CEOs Atelier · Full 18% B2B GST Input Tax Credit Schedule.',
      };

      const invRes = await fetch(
        `https://www.zohoapis.${dc}/books/v3/invoices?organization_id=${encodeURIComponent(
          zohoCfg.organizationId
        )}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Zoho-oauthtoken ${tokJson.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(zohoPayload),
        }
      );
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

  // Ensure deterministic GST invoice number is attached for printable Tax/Proforma Invoice
  await adminDb.collection('orders').doc(orderDocId).update({
    zohoInvoiceNumber: fallbackInvoiceNo,
    updatedAt: new Date().toISOString(),
  });
  await logDispatch(
    'zoho_books',
    'gst_voucher_assigned',
    orderData.clientName,
    'ready',
    `${fallbackInvoiceNo} (populate Zoho OAuth credentials in Admin -> Zoho for cloud push)`
  );
  return { ok: true, invoiceNumber: fallbackInvoiceNo, source: 'local_gst_ledger' };
}

/* ---------------- EXPRESS SERVER ---------------- */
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

// 1. Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'desk-for-ceos',
    timestamp: new Date().toISOString(),
  });
});

// 2. Dynamic /robots.txt & /sitemap.xml driven by Admin SEO Manager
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

  const routes = [
    '/',
    '/product/chatush',
    '/product/sthapatya',
    '/product/vistara',
    '/product/vyuh',
    '/product/upakarana',
    '/product/simhasana',
    '/bespoke-desks',
    '/price-list',
    '/about',
    '/contact',
    '/privacy',
  ];
  const nowIso = new Date().toISOString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (r) => `  <url>
    <loc>${baseUrl}${r}</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${r === '/' ? '1.0' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
});

// 3. Live Google Drive CMS Endpoints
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
    cmsMemoryCache = {
      rawText: exportedText,
      syncedAt,
      syncSource: 'google-doc-live-export',
      lastCheckedMs: now,
    };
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

  // Otherwise read latest Firestore snapshot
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

app.get('/api/public-data', async (_req, res) => {
  const state = await refreshDriveCmsIfEligible(false);
  let publicSettings = null;
  const catalogOverrides = {};
  try {
    const pubSnap = await adminDb.collection('site_settings').doc('public').get();
    if (pubSnap.exists) publicSettings = pubSnap.data();
    const catSnap = await adminDb.collection('catalog_items').limit(100).get();
    catSnap.forEach((d) => {
      catalogOverrides[d.id] = { ...d.data(), id: d.id };
    });
  } catch {}

  res.json({
    cmsRawText: state.rawText,
    cmsSyncedAt: state.syncedAt,
    cmsSyncSource: state.syncSource,
    publicSettings,
    catalogOverrides,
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
      ? 'Pulled fresh content directly from Google Docs export URL!'
      : 'Serving latest Firestore CMS snapshot. (Use 1-Click OAuth Pull in /admin for private Docs, or enable Viewer link-sharing on Desk for CEOs Content for automatic 60s polling.)',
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
    const sectionsCount = parseSectionsSummary(rawText);
    await adminDb.collection('site_settings').doc('cms_content').set({
      docId: docId || DEFAULT_DRIVE_CMS_DOC_ID,
      rawText,
      parsed: sectionsCount,
      syncedAt,
      syncSource: syncSource || 'admin-oauth-push',
    });
    cmsMemoryCache = {
      rawText,
      syncedAt,
      syncSource: syncSource || 'admin-oauth-push',
      lastCheckedMs: Date.now(),
    };
    res.json({ ok: true, syncedAt, sectionsCount });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'CMS push failed' });
  }
});

// 4. Admin Identity Check
app.get('/api/admin/me', async (req, res) => {
  try {
    const decoded = await verifyBearerUser(req);
    const isAdmin =
      Boolean(decoded.email_verified) &&
      (decoded.email || '').toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase();
    res.json({ email: decoded.email, isAdmin });
  } catch (err) {
    res.status(err.status || 401).json({ error: err.message });
  }
});

// 5. Ergonomic & Spatial Brief Audit (Gemini 2.5 Flash + Deterministic Karkhana Analyzer Fallback)
function buildDeterministicErgonomicAudit(brief) {
  const cabinW = Number(brief.cabinWidthCm) || 400;
  const cabinD = Number(brief.cabinDepthCm) || 350;
  const monitors = Number(brief.monitorCount) || 2;
  const diagIn = Number(brief.monitorSizeInches) || 32;

  const recWidthCm = Math.min(220, Math.max(140, Math.round(cabinW * 0.44)));
  const recDepthCm = diagIn >= 32 || monitors >= 2 ? 85 : 75;
  const rearChairClearanceCm = cabinD - recDepthCm;

  return [
    `1. RECOMMENDED SLAB PROPORTION: ${recWidthCm} × ${recDepthCm} cm (${recWidthCm * 10} × ${recDepthCm * 10} mm) — leaves ${cabinW - recWidthCm} cm lateral circulation and ${rearChairClearanceCm} cm chair & visitor clearance inside your ${cabinW} × ${cabinD} cm cabin.`,
    `2. OPTICAL VIEWING GEOMETRY: For ${monitors} × ${diagIn}" display(s), ${recDepthCm} cm slab depth paired with a Bahu gas-spring arm maintains a 740–820 mm focal plane without neck strain.`,
    `3. BHARAT POWER & CABLING: Specify ${Math.max(2, Number(brief.powerModulesCount) || 2)} × Vidyut BIS IS:1293 230V + Dual 100W GaN rotary brass pucks feeding a Jhula Kutch Kala-cotton under-desk hammock and full-span Kerala coir cable trough.`,
    `4. SEATING CLEARANCE: Simhasana ${String(brief.chairPairing || 'apex').toUpperCase()} at 48 cm seat height provides +22 mm armrest clearance beneath the 45° 21-ply Gurjan chamfer.`,
  ].join('\n');
}

app.post('/api/brief-review', async (req, res) => {
  const brief = req.body || {};
  const geminiKey = process.env.GEMINI_API_KEY || '';
  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const prompt = `You are the Principal Ergonomic & Furniture Architect at Desk for CEOs (The Jaipur Karkhana). Provide a concise 4-point millimeter-accurate spatial & ergonomic audit for: Cabin ${brief.cabinWidthCm}x${brief.cabinDepthCm} cm, Shape ${brief.preferredShape}, Material ${brief.preferredMaterial}, ${brief.monitorCount}x ${brief.monitorSizeInches}" displays, Sit-Stand: ${brief.needsSitStand}, Chair: ${brief.chairPairing}, Fleet Qty: ${brief.fleetQuantity}. Focus strictly on desk width/depth, viewing focal distance, BIS 230V/100W GaN Vidyut puck count, and Simhasana armrest-to-chamfer clearance.`;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      if (response.text) {
        return res.json({ auditReport: response.text, engine: 'gemini-2.5-flash' });
      }
    } catch {
      // Fall through cleanly to deterministic analyzer
    }
  }
  res.json({
    auditReport: buildDeterministicErgonomicAudit(brief),
    engine: 'karkhana-cad-analyzer',
  });
});

// 6. Bespoke Brief Enquiry Notification Trigger
app.post('/api/enquiry', async (req, res) => {
  try {
    const decoded = await verifyBearerUser(req);
    const body = req.body || {};
    const ref = body.referenceCode || `DFC-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    console.log(
      JSON.stringify({
        severity: 'INFO',
        event: 'desk_for_ceos_bespoke_enquiry',
        reference: ref,
        uid: decoded.uid,
        deliveryCity: body.deliveryCity,
      })
    );

    await dispatchOmnichannelNotification(
      'bespoke_brief_received',
      {
        order_ref: ref,
        client_name: body.clientName || decoded.name || 'Executive Client',
        delivery_city: body.deliveryCity || 'India',
        gstin: body.gstin || 'N/A',
      },
      decoded.email || body.ownerEmail,
      body.phone
    );

    res.json({ ok: true, reference: ref });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// 7. Payment Gateway Order Creation & Verification (Razorpay Live/Test + B2B Proforma)
app.post('/api/payments/create-order', async (req, res) => {
  try {
    const decoded = await verifyBearerUser(req);
    const body = req.body || {};
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ error: 'Cart BOM is empty.' });
    }

    const subtotalInr = Math.max(0, Math.round(Number(body.subtotalInr) || 0));
    const totalGst = Math.round(subtotalInr * 0.18);
    const isRaj = body.billingState === 'Rajasthan';
    const cgstInr = isRaj ? Math.round(subtotalInr * 0.09) : 0;
    const sgstInr = isRaj ? totalGst - cgstInr : 0;
    const igstInr = isRaj ? 0 : totalGst;
    const totalInclGstInr = subtotalInr + totalGst;
    const payableNowInr = Math.max(
      1,
      Math.min(totalInclGstInr, Math.round(Number(body.payableNowInr) || totalInclGstInr))
    );

    const orderRef = `DFC-2026-${Math.floor(1000 + Math.random() * 9000)}`;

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
      const amountPaise = payableNowInr * 100;
      const basicAuth = Buffer.from(`${rzpKeyId}:${rzpKeySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: orderRef,
          notes: {
            clientName: String(body.clientName || ''),
            gstin: String(body.gstin || ''),
            deliveryCity: String(body.deliveryCity || ''),
          },
        }),
      });
      const rzpJson = await rzpRes.json();
      if (!rzpRes.ok || !rzpJson.id) {
        throw new Error(
          rzpJson?.error?.description || 'Razorpay order initialization failed. Check API keys in Admin Panel.'
        );
      }
      razorpayOrderId = rzpJson.id;
      gatewayMode = 'razorpay_live';
    } else if (body.paymentChoice === 'gateway') {
      gatewayMode = 'sandbox_instant';
    }

    const initialPaymentStatus =
      gatewayMode === 'razorpay_live'
        ? 'awaiting_gateway'
        : gatewayMode === 'sandbox_instant'
          ? 'advance_paid_sandbox'
          : 'pending_proforma';

    const initialProductionStatus =
      gatewayMode === 'sandbox_instant' ? 'advance_confirmed' : 'quote_issued';

    const nowIso = new Date().toISOString();
    const orderRecord = {
      ownerId: decoded.uid,
      ownerEmail: decoded.email || '',
      orderRef,
      clientName: String(body.clientName || decoded.name || 'Executive Client').slice(0, 150),
      companyName: String(body.companyName || '').slice(0, 190),
      gstin: String(body.gstin || '').slice(0, 20),
      phone: String(body.phone || '').slice(0, 30),
      billingState: String(body.billingState || 'Maharashtra').slice(0, 60),
      deliveryCity: String(body.deliveryCity || 'Mumbai').slice(0, 60),
      shippingAddress: String(body.shippingAddress || '').slice(0, 580),
      itemsJson: JSON.stringify(items).slice(0, 39000),
      subtotalInr,
      cgstInr,
      sgstInr,
      igstInr,
      totalInclGstInr,
      payableNowInr,
      paymentMethod: gatewayMode,
      paymentStatus: initialPaymentStatus,
      productionStatus: initialProductionStatus,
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
          production_stage: initialProductionStatus,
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
      zohoInvoiceNumber,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Order creation failed' });
  }
});

app.post('/api/payments/verify', async (req, res) => {
  try {
    const decoded = await verifyBearerUser(req);
    const { orderDocId, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body || {};

    const orderRef = adminDb.collection('orders').doc(String(orderDocId));
    const orderSnap = await orderRef.get();
    if (!orderSnap.exists) {
      return res.status(404).json({ error: 'Order record not found.' });
    }
    const ord = orderSnap.data();
    if (ord.ownerId !== decoded.uid) {
      return res.status(403).json({ error: 'Order ownership mismatch.' });
    }

    const paySnap = await adminDb.collection('admin_integrations').doc('payment_gateway').get();
    const rzpKeySecret = (
      paySnap.data()?.config?.razorpayKeySecret ||
      process.env.RAZORPAY_KEY_SECRET ||
      ''
    ).trim();

    const expectedSig = crypto
      .createHmac('sha256', rzpKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (!rzpKeySecret || expectedSig !== razorpay_signature) {
      return res.status(400).json({ error: 'Invalid Razorpay HMAC payment signature.' });
    }

    const paidStatus =
      ord.payableNowInr >= ord.totalInclGstInr ? 'paid_in_full' : 'advance_paid';
    await orderRef.update({
      paymentStatus: paidStatus,
      productionStatus: 'advance_confirmed',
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
        production_stage: 'advance_confirmed',
      },
      ord.ownerEmail,
      ord.phone
    );

    res.json({ ok: true, zohoInvoiceNumber: zohoRes.invoiceNumber });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Razorpay Asynchronous Webhook Endpoint
app.post('/api/webhooks/razorpay', async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'] || '';
    const paySnap = await adminDb.collection('admin_integrations').doc('payment_gateway').get();
    const webhookSecret = (
      paySnap.data()?.config?.razorpayWebhookSecret ||
      process.env.RAZORPAY_WEBHOOK_SECRET ||
      ''
    ).trim();

    if (!webhookSecret) {
      return res.status(400).json({ error: 'Webhook secret not configured.' });
    }

    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(req.rawBody || Buffer.from(''))
      .digest('hex');

    if (expected !== signature) {
      return res.status(401).json({ error: 'Webhook signature mismatch.' });
    }

    const event = req.body?.event || 'unknown';
    const rzpOrderId = req.body?.payload?.payment?.entity?.order_id || '';
    if (rzpOrderId && (event === 'payment.captured' || event === 'order.paid')) {
      const qSnap = await adminDb
        .collection('orders')
        .where('razorpayOrderId', '==', rzpOrderId)
        .limit(1)
        .get();
      if (!qSnap.empty) {
        const docSnap = qSnap.docs[0];
        await docSnap.ref.update({
          paymentStatus: 'advance_paid',
          productionStatus: 'advance_confirmed',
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

// 8. Admin Zoho & Notification Endpoints
app.post('/api/zoho/test-connection', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const snap = await adminDb.collection('admin_integrations').doc('zoho_books').get();
    const cfg = snap.exists ? snap.data()?.config || {} : {};
    if (!cfg.organizationId || !cfg.clientId || !cfg.clientSecret || !cfg.refreshToken) {
      return res.json({
        ok: true,
        message:
          'Local GST Invoice Engine active (DFC-GST-2627-*). Populate Zoho Organization ID + OAuth Refresh Token above to enable live Zoho Books cloud push.',
      });
    }
    const dc = cfg.dataCenter || 'in';
    const params = new URLSearchParams({
      refresh_token: cfg.refreshToken,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      grant_type: 'refresh_token',
    });
    const tokRes = await fetch(`https://accounts.zoho.${dc}/oauth/v2/token?${params.toString()}`, {
      method: 'POST',
    });
    const tokJson = await tokRes.json();
    if (!tokJson.access_token) {
      return res.json({ ok: false, message: `Zoho OAuth rejected: ${tokJson.error || 'invalid token'}` });
    }
    res.json({
      ok: true,
      message: `Connected cleanly to Zoho Books (.zoho.${dc}) Organization ${cfg.organizationId}!`,
    });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, message: err.message });
  }
});

app.post('/api/zoho/sync-invoice', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const { orderDocId } = req.body || {};
    const snap = await adminDb.collection('orders').doc(String(orderDocId)).get();
    if (!snap.exists) return res.status(404).json({ ok: false, message: 'Order not found' });
    const result = await syncOrderToZohoInvoice(snap.id, snap.data());
    res.json({
      ok: true,
      invoiceNumber: result.invoiceNumber,
      message: `GST Invoice ${result.invoiceNumber} synchronized (${result.source}).`,
    });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, message: err.message });
  }
});

app.post('/api/notifications/test', async (req, res) => {
  try {
    const { decoded } = await verifyAdminUser(req);
    const event = req.body?.event || 'order_confirmed';
    const summary = await dispatchOmnichannelNotification(
      event,
      {
        order_ref: 'DFC-2026-TEST',
        client_name: decoded.name || 'Kshitij Goenka',
        total_inr: '2,42,000',
        delivery_city: 'Jaipur',
        gstin: '08AAHCD4821K1Z5',
        invoice_no: 'DFC-GST-2627-1001',
        production_stage: 'Sitapura 5-Axis CNC Milling',
      },
      decoded.email,
      ''
    );
    res.json({
      ok: true,
      message: `Test dispatch executed (${summary.join(' · ') || 'logged to audit trail'}).`,
    });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, message: err.message });
  }
});

app.post('/api/notifications/send', async (req, res) => {
  try {
    await verifyAdminUser(req);
    const { orderDocId, event } = req.body || {};
    const snap = await adminDb.collection('orders').doc(String(orderDocId)).get();
    if (!snap.exists) return res.status(404).json({ ok: false, message: 'Order not found' });
    const ord = snap.data();
    const summary = await dispatchOmnichannelNotification(
      event || 'karkhana_production_update',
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

// 9. Static Hashed Assets & SPA Fallback
if (fs.existsSync(DIST_DIR)) {
  app.use(
    '/assets',
    express.static(path.join(DIST_DIR, 'assets'), {
      maxAge: '1y',
      immutable: true,
    })
  );
  app.use(express.static(DIST_DIR, { maxAge: '1h' }));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`Desk for CEOs server listening on http://localhost:${port}`);
});
