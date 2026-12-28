import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, deleteDoc, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  Download,
  FileText,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  Trash2,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { formatInr } from '../config/brand';
import type { AccessoryId, ChairId, ChatushSetId, ModuleId } from '../data/catalog';
import { SeoHead } from '../components/SeoHead';

/* ============================================================================
 * 1. /about — THE JAIPUR KARKHANA
 * ========================================================================== */
export const AboutPage: React.FC = () => {
  const { cms, brand } = useSite();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <SeoHead />
      <div className="space-y-4 border-b hairline-border pb-10 max-w-3xl">
        <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
          {cms.about.Eyebrow}
        </div>
        <h1 className="font-display text-4xl sm:text-6xl">{cms.about.Title}</h1>
        <p className="text-base sm:text-lg text-[var(--ink-secondary)] leading-relaxed">
          {cms.about.LeadParagraph}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { num: '01 · TIMBER & MARINE CORE', title: cms.about.TimberTitle, body: cms.about.TimberBody },
          { num: '02 · BRASS & BHARAT POWER', title: cms.about.BrassTitle, body: cms.about.BrassBody },
          { num: '03 · SADDLERY & KALA COTTON', title: cms.about.SaddleryTitle, body: cms.about.SaddleryBody },
        ].map((sec) => (
          <div key={sec.num} className="p-7 bg-[var(--bg-elevated)] border hairline-border space-y-3">
            <div className="text-[11px] font-mono-spec text-[#9E7B42]">{sec.num}</div>
            <h2 className="font-display text-3xl">{sec.title}</h2>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">{sec.body}</p>
          </div>
        ))}
      </div>

      <div className="p-8 bg-[#181614] text-[#FAF8F3] border border-[#9E7B42]/50 space-y-2">
        <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#C59B57]">
          {brand.workshopName} Charter · Sitapura, Jaipur
        </div>
        <p className="font-display text-2xl sm:text-3xl">{cms.about.KarkhanaPromise}</p>
      </div>

      {/* FAQs from Live Google Doc */}
      {cms.faqs.length > 0 && (
        <div className="space-y-6 pt-4">
          <h2 className="font-display text-3xl sm:text-4xl">
            Executive Procurement &amp; Engineering FAQs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cms.faqs.map((f, idx) => (
              <div key={idx} className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-2">
                <div className="font-display text-xl font-medium">{f.Q}</div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{f.A}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. /contact — STUDIO, KARKHANA & CONCIERGE
 * ========================================================================== */
export const ContactPage: React.FC = () => {
  const { cms, brand } = useSite();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <SeoHead />
      <div className="space-y-3 border-b hairline-border pb-8 max-w-3xl">
        <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
          {cms.contact.Eyebrow}
        </div>
        <h1 className="font-display text-4xl sm:text-6xl">{cms.contact.Title}</h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)]">{cms.contact.Subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-7 bg-[var(--bg-elevated)] border hairline-border space-y-3">
          <MapPin className="w-5 h-5 text-[#9E7B42]" />
          <div className="text-[11px] font-mono-spec uppercase text-[#9E7B42]">
            Jaipur Tasting Studio
          </div>
          <h2 className="font-display text-2xl">Tilak Nagar Atelier</h2>
          <p className="text-sm text-[var(--ink-secondary)]">{brand.studioAddress}</p>
          <div className="text-xs font-mono-spec text-[var(--ink-tertiary)]">
            {brand.workingHours}
          </div>
        </div>

        <div className="p-7 bg-[var(--bg-elevated)] border hairline-border space-y-3">
          <MapPin className="w-5 h-5 text-[#9E7B42]" />
          <div className="text-[11px] font-mono-spec uppercase text-[#9E7B42]">
            Manufacturing Floor
          </div>
          <h2 className="font-display text-2xl">{brand.workshopName}</h2>
          <p className="text-sm text-[var(--ink-secondary)]">{brand.workshopAddress}</p>
          <div className="text-xs font-mono-spec text-[var(--ink-tertiary)]">
            5-Axis CNC Timber, Brass, Stone &amp; Saddlery
          </div>
        </div>

        <div className="p-7 bg-[#181614] text-[#FAF8F3] border border-[#9E7B42]/50 space-y-4">
          <div className="text-[11px] font-mono-spec uppercase text-[#C59B57]">
            Direct Executive Concierge
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 font-mono-spec">
              <Phone className="w-4 h-4 text-[#C59B57]" /> {brand.conciergePhone}
            </div>
            <div className="flex items-center gap-2 font-mono-spec">
              <Mail className="w-4 h-4 text-[#C59B57]" /> {brand.conciergeEmail}
            </div>
            <div className="text-xs text-[#B6AEA2] pt-1">
              Leadership Fleets: {cms.contact.FleetDeskEmail || 'fleet@deskforceos.in'}
            </div>
          </div>
          <a
            href={`https://wa.me/${brand.whatsAppNumber.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#9E7B42] text-white text-xs font-mono-spec uppercase"
          >
            <MessageCircle className="w-4 h-4" /> Message on WhatsApp
          </a>
        </div>
      </div>

      <div className="p-6 bg-[var(--bg-surface)] border hairline-border text-xs font-mono-spec flex flex-wrap items-center justify-between gap-3">
        <span>{cms.contact.AppointmentNote}</span>
        <span>Pan-India White-Glove Metros: {brand.deliveryMetros.join(' · ')}</span>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. /price-list — MASTER INR PRICE & B2B 18% GST SCHEDULE
 * ========================================================================== */
export const PriceListPage: React.FC = () => {
  const { catalog, brand } = useSite();
  const { addToCart } = useWorkspaceStore();
  const [filter, setFilter] = useState<'all' | 'desks' | 'modules' | 'accessories' | 'chairs'>('all');

  interface ScheduleRow {
    category: 'desks' | 'modules' | 'accessories' | 'chairs';
    code: string;
    name: string;
    dimensions: string;
    hsn: '940330' | '940130';
    priceExcl: number;
    gst18: number;
    priceIncl: number;
    weightKg: number;
  }

  const rows: ScheduleRow[] = [
    ...(['solo', 'ceo', 'counsel', 'l-command'] as ChatushSetId[]).map((id) => {
      const s = catalog.chatushSets[id];
      const gst = Math.round(s.priceInr * 0.18);
      return {
        category: 'desks' as const,
        code: `CHT-${id.toUpperCase()}`,
        name: `Chatush ${s.name}`,
        dimensions: s.dimensions,
        hsn: '940330' as const,
        priceExcl: s.priceInr,
        gst18: gst,
        priceIncl: s.priceInr + gst,
        weightKg: s.crateWeightKg,
      };
    }),
    ...[
      {
        code: 'STH-140X70',
        name: 'Sthapatya Monolith (140 × 70 cm · Vriksha CP Teak)',
        dims: '140 × 70 × 75 cm',
        price: catalog.sthapatyaPricing.basePriceInr,
        wt: 54,
      },
      {
        code: 'STH-180X85-SS',
        name: 'Sthapatya Sit-Stand (180 × 85 cm · 2×800N Brushless)',
        dims: '180 × 85 × 65–125 cm',
        price:
          catalog.sthapatyaPricing.basePriceInr +
          40 * catalog.sthapatyaPricing.perCmWidthInr +
          15 * catalog.sthapatyaPricing.perCmDepthInr +
          catalog.sthapatyaPricing.legSitStandDeltaInr,
        wt: 86,
      },
      {
        code: 'VST-120-CORE',
        name: 'Vistara Telescopic Wing Desk Core (120 × 75 cm · 5-Pin Brass Detent)',
        dims: '120–240 × 75 × 70–90 cm',
        price: catalog.pillars.find((p) => p.id === 'vistara')?.startingPriceInr || 124000,
        wt: 52,
      },
      {
        code: 'VYH-120-JALI',
        name: 'Vyuh Compact Vertical Study (120 × 60 cm + Jali Bridge & 3-Slot UPS Bay)',
        dims: '120 × 60 × 132 cm',
        price: (catalog.pillars.find((p) => p.id === 'vyuh')?.startingPriceInr || 108000) + 18500,
        wt: 56,
      },
    ].map((s) => {
      const gst = Math.round(s.price * 0.18);
      return {
        category: 'desks' as const,
        code: s.code,
        name: s.name,
        dimensions: s.dims,
        hsn: '940330' as const,
        priceExcl: s.price,
        gst18: gst,
        priceIncl: s.price + gst,
        weightKg: s.wt,
      };
    }),
    ...(Object.keys(catalog.modules) as ModuleId[]).map((id) => {
      const m = catalog.modules[id];
      const gst = Math.round(m.standalonePriceInr * 0.18);
      return {
        category: 'modules' as const,
        code: `MOD-${id.toUpperCase()}`,
        name: m.name,
        dimensions: m.dimensions,
        hsn: '940330' as const,
        priceExcl: m.standalonePriceInr,
        gst18: gst,
        priceIncl: m.standalonePriceInr + gst,
        weightKg: 2.8,
      };
    }),
    ...(Object.keys(catalog.accessories) as AccessoryId[]).map((id) => {
      const a = catalog.accessories[id];
      const gst = Math.round(a.priceInr * 0.18);
      return {
        category: 'accessories' as const,
        code: `ACC-${id.toUpperCase()}`,
        name: a.name,
        dimensions: a.dimensions,
        hsn: '940330' as const,
        priceExcl: a.priceInr,
        gst18: gst,
        priceIncl: a.priceInr + gst,
        weightKg: a.crateWeightKg,
      };
    }),
    ...(Object.keys(catalog.chairs) as ChairId[]).map((id) => {
      const c = catalog.chairs[id];
      const gst = Math.round(c.priceInr * 0.18);
      return {
        category: 'chairs' as const,
        code: `SIM-${id.toUpperCase()}`,
        name: c.name,
        dimensions: c.dimensions,
        hsn: '940130' as const,
        priceExcl: c.priceInr,
        gst18: gst,
        priceIncl: c.priceInr + gst,
        weightKg: c.crateWeightKg,
      };
    }),
  ];

  const visibleRows = rows.filter((r) => filter === 'all' || r.category === filter);

  const handleDownloadCsv = () => {
    const header = 'SKU,Category,Product Name,Dimensions,HSN Code,Excl GST (INR),18% GST (INR),Incl GST (INR),Crate Weight (kg)\n';
    const csvBody = visibleRows
      .map(
        (r) =>
          `"${r.code}","${r.category}","${r.name}","${r.dimensions}","${r.hsn}",${r.priceExcl},${r.gst18},${r.priceIncl},${r.weightKg}`
      )
      .join('\n');
    const blob = new Blob([header + csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'desk-for-ceos-inr-gst-schedule.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <SeoHead />

      <div className="flex flex-wrap items-end justify-between gap-6 border-b hairline-border pb-8">
        <div className="space-y-2 max-w-2xl">
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            04 · B2B CORPORATE PROCUREMENT SCHEDULE · {brand.legalFooter.gstin}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl">
            Master INR Price &amp; 18% GST HSN Schedule
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
            Live synchronized from the Jaipur Karkhana catalog. Full B2B GST Input Tax Credit
            invoices issued under HSN 940330 and HSN 940130.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#C59B57]" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 border hairline-border bg-[var(--bg-elevated)] text-xs font-mono-spec uppercase cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#9E7B42]" /> Print Schedule
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="no-print flex flex-wrap gap-1.5 text-xs font-mono-spec">
        {(
          [
            ['all', 'Complete Schedule'],
            ['desks', 'Executive Desks'],
            ['modules', 'Chatush 350 mm Modules'],
            ['accessories', 'Upakarana Instruments'],
            ['chairs', 'Simhasana Chairs'],
          ] as const
        ).map(([fid, label]) => (
          <button
            key={fid}
            type="button"
            onClick={() => setFilter(fid)}
            className={`px-3.5 py-1.5 border cursor-pointer ${
              filter === fid
                ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                : 'bg-[var(--bg-elevated)] hairline-border'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-[var(--bg-elevated)] border hairline-border overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[var(--bg-surface)] border-b hairline-border font-mono-spec text-[11px] uppercase text-[var(--ink-tertiary)]">
              <th className="py-3.5 px-4">SKU</th>
              <th className="py-3.5 px-4">Instrument / System</th>
              <th className="py-3.5 px-4">Dimensions</th>
              <th className="py-3.5 px-4">HSN</th>
              <th className="py-3.5 px-4 text-right">Excl. GST</th>
              <th className="py-3.5 px-4 text-right">18% GST</th>
              <th className="py-3.5 px-4 text-right">Incl. GST</th>
              <th className="py-3.5 px-4 text-right no-print">Commission</th>
            </tr>
          </thead>
          <tbody className="divide-y hairline-border">
            {visibleRows.map((row) => (
              <tr key={row.code} className="hover:bg-[var(--bg-canvas)]/70">
                <td className="py-3 px-4 font-mono-spec text-[#9E7B42]">{row.code}</td>
                <td className="py-3 px-4 font-medium">{row.name}</td>
                <td className="py-3 px-4 font-mono-spec text-[var(--ink-secondary)]">
                  {row.dimensions}
                </td>
                <td className="py-3 px-4 font-mono-spec">{row.hsn}</td>
                <td className="py-3 px-4 font-mono-spec text-right">{formatInr(row.priceExcl)}</td>
                <td className="py-3 px-4 font-mono-spec text-right text-[var(--ink-tertiary)]">
                  {formatInr(row.gst18)}
                </td>
                <td className="py-3 px-4 font-mono-spec text-right font-semibold">
                  {formatInr(row.priceIncl)}
                </td>
                <td className="py-3 px-4 text-right no-print">
                  <button
                    type="button"
                    onClick={() =>
                      addToCart({
                        pillar:
                          row.category === 'chairs'
                            ? 'simhasana'
                            : row.category === 'desks'
                              ? 'chatush'
                              : 'upakarana',
                        skuCode: row.code,
                        name: row.name,
                        subtitle: `Master Schedule Item · ${row.dimensions}`,
                        dimensions: row.dimensions,
                        hsn: row.hsn,
                        unitPriceInr: row.priceExcl,
                        quantity: 1,
                        crateWeightKg: row.weightKg,
                        specsSummary: [`HSN ${row.hsn}`],
                        configPayload: { sku: row.code },
                      })
                    }
                    className="px-2.5 py-1 bg-[#181614] text-[#FAF8F3] font-mono-spec text-[10px] uppercase cursor-pointer"
                  >
                    + BOM
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. /privacy — ZERO-COOKIE & INDIA DPDP ACT 2023 POLICY
 * ========================================================================== */
export const PrivacyPage: React.FC = () => {
  const { cms } = useSite();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <SeoHead />
      <div className="space-y-2 border-b hairline-border pb-6">
        <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
          Effective {cms.privacy.EffectiveDate}
        </div>
        <h1 className="font-display text-4xl sm:text-5xl">{cms.privacy.Title}</h1>
      </div>

      <div className="space-y-6 text-sm text-[var(--ink-secondary)] leading-relaxed">
        <p className="text-base text-[var(--ink-primary)] font-medium">{cms.privacy.Summary}</p>
        <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-2">
          <h2 className="font-display text-2xl text-[var(--ink-primary)]">
            1. Zero Third-Party Tracking &amp; 30-Day Local Persistence
          </h2>
          <p>{cms.privacy.ZeroCookieClause}</p>
        </div>
        <div className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-2">
          <h2 className="font-display text-2xl text-[var(--ink-primary)]">
            2. Digital Personal Data Protection (DPDP) Act, 2023 Compliance
          </h2>
          <p>{cms.privacy.DpdpClause}</p>
        </div>
        <div className="p-6 bg-[var(--bg-surface)] border hairline-border text-xs font-mono-spec text-[var(--ink-primary)]">
          {cms.privacy.GrievanceOfficer}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. /orders — MY WORKSPACE COMMISSIONS, SAVED 3D BUILDS & GST INVOICES
 * ========================================================================== */
export const OrdersPortalPage: React.FC = () => {
  const { user, authReady, signIn, brand } = useSite();
  const [orders, setOrders] = useState<Array<Record<string, any>>>([]);
  const [builds, setBuilds] = useState<Array<Record<string, any>>>([]);
  const [briefs, setBriefs] = useState<Array<Record<string, any>>>([]);
  const [printingOrder, setPrintingOrder] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setBuilds([]);
      setBriefs([]);
      return;
    }

    const qOrders = query(collection(db, 'orders'), where('ownerId', '==', user.uid));
    const unsubOrders = onSnapshot(
      qOrders,
      (snap) => {
        const list: Array<Record<string, any>> = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setOrders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const qBuilds = query(collection(db, 'workspace_builds'), where('ownerId', '==', user.uid));
    const unsubBuilds = onSnapshot(
      qBuilds,
      (snap) => {
        const list: Array<Record<string, any>> = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setBuilds(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'workspace_builds')
    );

    const qBriefs = query(collection(db, 'bespoke_briefs'), where('ownerId', '==', user.uid));
    const unsubBriefs = onSnapshot(
      qBriefs,
      (snap) => {
        const list: Array<Record<string, any>> = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setBriefs(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bespoke_briefs')
    );

    return () => {
      unsubOrders();
      unsubBuilds();
      unsubBriefs();
    };
  }, [user]);

  const handleDeleteBuild = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'workspace_builds', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `workspace_builds/${id}`);
    }
  };

  if (!authReady) return null;

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <SeoHead titleOverride="Executive Commissions & GST Invoices | Desk for CEOs" />
        <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
          Client Dockets &amp; B2B GST Invoices
        </div>
        <h1 className="font-display text-4xl">Sign in to view your commissions &amp; saved 3D builds</h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Access your confirmed Karkhana production stages, Zoho GST Tax Invoices, bespoke cabin
          briefs, and saved 3D configurator specifications.
        </p>
        <button
          type="button"
          onClick={() => signIn().catch(() => {})}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider cursor-pointer"
        >
          <LogIn className="w-4 h-4 text-[#C59B57]" /> Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <SeoHead titleOverride="My Workspace Commissions & GST Invoices | Desk for CEOs" />

      <div className="border-b hairline-border pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
            Signed in as {user.email}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl">
            Workspace Commissions, Saved 3D Builds &amp; GST Invoices
          </h1>
        </div>
        <Link
          to="/#products"
          className="no-print px-4 py-2 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase"
        >
          + Configure New Instrument
        </Link>
      </div>

      {/* Printable GST Tax Invoice Modal */}
      {printingOrder && (
        <div className="p-8 bg-white text-black border-2 border-[#181614] space-y-6 shadow-xl">
          <div className="flex flex-wrap justify-between gap-4 border-b border-black/20 pb-4">
            <div>
              <div className="font-display text-3xl font-semibold">{brand.brandName}</div>
              <div className="text-xs font-mono-spec">{brand.legalFooter.entity}</div>
              <div className="text-xs">{brand.workshopAddress}</div>
              <div className="text-xs font-mono-spec mt-1">
                Supplier GSTIN: <strong>{brand.legalFooter.gstin}</strong>
              </div>
            </div>
            <div className="text-right font-mono-spec text-xs space-y-1">
              <div className="text-sm font-bold uppercase">
                {printingOrder.paymentStatus === 'pending_proforma'
                  ? 'B2B GST PROFORMA INVOICE'
                  : 'TAX INVOICE (GST ITC)'}
              </div>
              <div>Invoice No: {printingOrder.zohoInvoiceNumber || printingOrder.orderRef}</div>
              <div>Order Ref: {printingOrder.orderRef}</div>
              <div>Date: {new Date(printingOrder.createdAt).toLocaleDateString('en-IN')}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-mono-spec uppercase text-gray-500">Billed To</div>
              <div className="font-semibold">{printingOrder.clientName}</div>
              {printingOrder.companyName && <div>{printingOrder.companyName}</div>}
              {printingOrder.gstin && (
                <div className="font-mono-spec">Buyer GSTIN: {printingOrder.gstin}</div>
              )}
              <div>Place of Supply: {printingOrder.billingState}</div>
            </div>
            <div>
              <div className="font-mono-spec uppercase text-gray-500">White-Glove Ship To</div>
              <div>{printingOrder.deliveryCity}</div>
              <div>{printingOrder.shippingAddress}</div>
              <div>Phone: {printingOrder.phone}</div>
            </div>
          </div>

          <table className="w-full text-xs border-collapse border border-black/20">
            <thead>
              <tr className="bg-gray-100 font-mono-spec">
                <th className="p-2 border border-black/20 text-left">Description</th>
                <th className="p-2 border border-black/20">HSN</th>
                <th className="p-2 border border-black/20">Qty</th>
                <th className="p-2 border border-black/20 text-right">Taxable (₹)</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                let parsedItems: Array<any> = [];
                try {
                  parsedItems = JSON.parse(printingOrder.itemsJson || '[]');
                } catch {}
                return parsedItems.map((it, idx) => (
                  <tr key={idx}>
                    <td className="p-2 border border-black/20">
                      <strong>{it.name}</strong> — {it.subtitle}
                    </td>
                    <td className="p-2 border border-black/20 text-center font-mono-spec">
                      {it.hsn}
                    </td>
                    <td className="p-2 border border-black/20 text-center font-mono-spec">
                      {it.quantity}
                    </td>
                    <td className="p-2 border border-black/20 text-right font-mono-spec">
                      {formatInr(it.unitPriceInr * it.quantity)}
                    </td>
                  </tr>
                ));
              })()}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-72 text-xs font-mono-spec space-y-1">
              <div className="flex justify-between">
                <span>Taxable Subtotal:</span>
                <span>{formatInr(printingOrder.subtotalInr)}</span>
              </div>
              {printingOrder.cgstInr > 0 ? (
                <>
                  <div className="flex justify-between">
                    <span>CGST (9%):</span>
                    <span>{formatInr(printingOrder.cgstInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>SGST (9%):</span>
                    <span>{formatInr(printingOrder.sgstInr)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span>IGST (18%):</span>
                  <span>{formatInr(printingOrder.igstInr)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm border-t border-black pt-1">
                <span>Total (Incl. GST):</span>
                <span>{formatInr(printingOrder.totalInclGstInr)}</span>
              </div>
            </div>
          </div>

          <div className="no-print flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-[#181614] text-white text-xs font-mono-spec uppercase cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 inline mr-1.5" /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={() => setPrintingOrder(null)}
              className="px-4 py-2 border border-black/30 text-xs font-mono-spec uppercase cursor-pointer"
            >
              Close Invoice View
            </button>
          </div>
        </div>
      )}

      {/* 1. Confirmed Orders */}
      <section className="space-y-4">
        <h2 className="font-display text-3xl">1. Confirmed Commissions &amp; Proformas ({orders.length})</h2>
        {orders.length === 0 ? (
          <div className="p-6 bg-[var(--bg-elevated)] border hairline-border text-xs text-[var(--ink-secondary)]">
            No workspace orders placed yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="p-5 bg-[var(--bg-elevated)] border hairline-border flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs font-mono-spec text-[#9E7B42]">
                    {ord.orderRef} · {new Date(ord.createdAt).toLocaleDateString('en-IN')} ·{' '}
                    {ord.deliveryCity}
                  </div>
                  <div className="font-display text-2xl">
                    {formatInr(ord.totalInclGstInr)}{' '}
                    <span className="text-xs font-mono-spec text-[var(--ink-tertiary)]">
                      (Incl. 18% GST)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] font-mono-spec">
                    <span className="px-2 py-0.5 bg-[var(--bg-canvas)] border hairline-border">
                      Payment: {ord.paymentStatus}
                    </span>
                    <span className="px-2 py-0.5 bg-[#FFF8E1] border border-[#9E7B42]/40">
                      Karkhana Stage: {ord.productionStatus}
                    </span>
                    {ord.zohoInvoiceNumber && (
                      <span className="px-2 py-0.5 bg-[#e6f4ea] text-[#137333]">
                        Zoho Invoice: {ord.zohoInvoiceNumber}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPrintingOrder(ord)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#C59B57]" /> View GST Invoice
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Saved 3D Builds */}
      <section className="space-y-4">
        <h2 className="font-display text-3xl">2. Saved 3D Workspace Builds ({builds.length})</h2>
        {builds.length === 0 ? (
          <div className="p-6 bg-[var(--bg-elevated)] border hairline-border text-xs text-[var(--ink-secondary)]">
            Click &ldquo;Save Build&rdquo; inside any 3D configurator to store configurations to
            your account.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {builds.map((b) => (
              <div
                key={b.id}
                className="p-5 bg-[var(--bg-elevated)] border hairline-border flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-[10px] font-mono-spec uppercase text-[#9E7B42]">
                    {b.pillar} · {formatInr(b.subtotalInr)} Excl. GST
                  </div>
                  <div className="font-display text-xl">{b.title}</div>
                  <div className="text-xs text-[var(--ink-secondary)]">{b.summary}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteBuild(b.id)}
                  className="p-1.5 text-[var(--ink-tertiary)] hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Bespoke Cabin Briefs */}
      {briefs.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-3xl">3. Bespoke Cabin &amp; Fleet Briefs ({briefs.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {briefs.map((br) => (
              <div key={br.id} className="p-5 bg-[var(--bg-elevated)] border hairline-border space-y-1">
                <div className="text-xs font-mono-spec text-[#9E7B42]">
                  {br.referenceCode} · {br.status}
                </div>
                <div className="font-display text-xl">
                  {br.scope} · {br.cabinWidthCm} × {br.cabinDepthCm} cm ({br.deliveryCity})
                </div>
                <div className="text-xs text-[var(--ink-secondary)]">{br.powerSpec}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
