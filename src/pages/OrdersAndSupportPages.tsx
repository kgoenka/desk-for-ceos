import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  CheckCircle2,
  FileText,
  LogIn,
  Printer,
  Send,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { db } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import { DELIVERY_CITIES, formatInr } from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';

export const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, authReady, signIn, brand } = useSite();
  const { loadSavedSetup } = useSetupStore();

  const [orders, setOrders] = useState<Array<Record<string, any>>>([]);
  const [builds, setBuilds] = useState<Array<Record<string, any>>>([]);
  const [printingOrder, setPrintingOrder] = useState<Record<string, any> | null>(null);

  const [b2bSubmitted, setB2bSubmitted] = useState<string | null>(null);
  const [b2bForm, setB2bForm] = useState({
    clientName: '',
    companyName: '',
    gstin: '',
    phone: '',
    deliveryCity: 'Mumbai',
    fleetQuantity: 10,
    notes: '',
  });

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setBuilds([]);
      return;
    }
    const u1 = onSnapshot(
      query(collection(db, 'orders'), where('ownerId', '==', user.uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setOrders(list);
      },
      () => {}
    );
    const u2 = onSnapshot(
      query(collection(db, 'workspace_builds'), where('ownerId', '==', user.uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setBuilds(list);
      },
      () => {}
    );
    return () => {
      u1();
      u2();
    };
  }, [user]);

  const handleSubmitBulkQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    let activeUser = user;
    if (!activeUser) {
      const res = await signIn();
      activeUser = res.user;
    }
    const ref = `VNT-B2B-${Math.floor(1000 + Math.random() * 9000)}`;
    await addDoc(collection(db, 'bespoke_briefs'), {
      ownerId: activeUser.uid,
      ownerEmail: activeUser.email || '',
      referenceCode: ref,
      scope: 'corporate-fleet',
      cabinWidthCm: 177,
      cabinDepthCm: 80,
      monitorCount: 2,
      powerSpec: 'Single-Cable Power Column (BIS 15A)',
      fleetQuantity: Math.max(1, Number(b2bForm.fleetQuantity) || 1),
      deliveryCity: b2bForm.deliveryCity,
      timeline: 'priority-2w',
      clientName: b2bForm.clientName || activeUser.displayName || 'Fleet Buyer',
      companyName: b2bForm.companyName,
      gstin: b2bForm.gstin.toUpperCase(),
      phone: b2bForm.phone,
      notes: b2bForm.notes,
      ergonomicAudit: 'Corporate bulk volume pricing requested.',
      status: 'new_brief',
      createdAt: new Date().toISOString(),
    });
    setB2bSubmitted(ref);
  };

  if (!authReady) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <SeoHead titleOverride="Orders, Saved Builds & Bulk Quotes | VANTAGE" />

      <div className="border-b border-white/10 pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono-spec text-rose-400 uppercase tracking-widest">
            Customer Portal
          </div>
          <h1 className="font-display text-4xl font-bold text-white mt-1">
            Orders, Saved Setups &amp; GST Invoices
          </h1>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => signIn().catch(() => {})}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Sign in with Google
          </button>
        )}
      </div>

      {/* Printable Invoice */}
      {printingOrder && (
        <div className="p-8 rounded-3xl bg-white text-black space-y-5 shadow-2xl">
          <div className="flex flex-wrap justify-between gap-4 border-b border-black/15 pb-4">
            <div>
              <div className="font-display text-2xl font-bold">{brand.brandName}</div>
              <div className="text-xs">{brand.legalEntity}</div>
              <div className="text-xs font-mono-spec">GSTIN: {brand.gstin}</div>
            </div>
            <div className="text-right text-xs font-mono-spec space-y-0.5">
              <div className="font-bold text-sm">TAX INVOICE (18% GST)</div>
              <div>Invoice: {printingOrder.zohoInvoiceNumber || printingOrder.orderRef}</div>
              <div>Order: {printingOrder.orderRef}</div>
              <div>Date: {new Date(printingOrder.createdAt).toLocaleDateString('en-IN')}</div>
            </div>
          </div>
          <div className="text-xs grid grid-cols-2 gap-4">
            <div>
              <div className="text-gray-500">Billed To</div>
              <div className="font-bold">{printingOrder.clientName}</div>
              {printingOrder.companyName && <div>{printingOrder.companyName}</div>}
              {printingOrder.gstin && <div className="font-mono-spec">GSTIN: {printingOrder.gstin}</div>}
            </div>
            <div>
              <div className="text-gray-500">Ship To</div>
              <div>{printingOrder.deliveryCity}</div>
              <div>{printingOrder.shippingAddress}</div>
            </div>
          </div>
          <div className="text-right text-sm font-bold border-t border-black/15 pt-3">
            Total Paid (Incl. 18% GST): {formatInr(printingOrder.totalInclGstInr)}
          </div>
          <div className="no-print flex gap-2">
            <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-full bg-black text-white text-xs font-bold cursor-pointer">
              <Printer className="w-3.5 h-3.5 inline mr-1" /> Print PDF
            </button>
            <button type="button" onClick={() => setPrintingOrder(null)} className="px-4 py-2 rounded-full border border-black/25 text-xs cursor-pointer">
              Close
            </button>
          </div>
        </div>
      )}

      {user ? (
        <>
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Your Orders ({orders.length})</h2>
            {orders.length === 0 ? (
              <div className="p-6 rounded-2xl surface-dark text-xs text-slate-400">
                No orders yet. Configure your VANTAGE setup to get started.
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div key={ord.id} className="p-5 rounded-2xl surface-dark flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-mono-spec text-rose-400">
                        {ord.orderRef} · {ord.deliveryCity} · {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                      </div>
                      <div className="font-display text-xl font-bold text-white">
                        {formatInr(ord.totalInclGstInr)} <span className="text-xs font-normal text-slate-400">(Incl. GST)</span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-[11px]">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200">Status: {ord.productionStatus}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">Payment: {ord.paymentStatus}</span>
                        {ord.zohoInvoiceNumber && (
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300">Invoice: {ord.zohoInvoiceNumber}</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrintingOrder(ord)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> GST Invoice
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Saved Desk Builds ({builds.length})</h2>
            {builds.length === 0 ? (
              <div className="p-6 rounded-2xl surface-dark text-xs text-slate-400">
                Click &ldquo;Save Setup&rdquo; in the Desk Configurator to store builds here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {builds.map((b) => (
                  <div key={b.id} className="p-5 rounded-2xl surface-dark flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="text-xs font-mono-spec text-rose-400">{formatInr(b.subtotalInr)} Excl. GST</div>
                      <div className="font-display text-base font-bold text-white">{b.title}</div>
                      <div className="text-xs text-slate-400">{b.summary}</div>
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            loadSavedSetup(JSON.parse(b.configJson));
                          } catch {}
                          navigate('/configure');
                        }}
                        className="mt-1 inline-block text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        Load into Configurator →
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteDoc(doc(db, 'workspace_builds', b.id))}
                      className="p-2 text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="p-8 rounded-3xl surface-dark text-center space-y-3">
          <div className="text-sm font-semibold text-white">Sign in to view your orders, invoices, and saved builds</div>
          <p className="text-xs text-slate-400">Use Google Sign-In above to access your private workspace history.</p>
        </div>
      )}

      {/* B2B / Corporate Fleet Bulk Quote Form */}
      <section className="p-6 sm:p-8 rounded-3xl bg-[#11151C] border border-white/10 space-y-5">
        <div>
          <div className="text-xs font-mono-spec text-rose-400 uppercase">Corporate &amp; Esports Arenas</div>
          <h2 className="font-display text-2xl font-bold text-white mt-1">Request a Bulk Fleet Quote (5–100 Desks)</h2>
        </div>

        {b2bSubmitted ? (
          <div className="p-6 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 flex items-center gap-3 text-sm text-emerald-300">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Fleet quote request received! Reference: <strong>{b2bSubmitted}</strong></span>
          </div>
        ) : (
          <form onSubmit={handleSubmitBulkQuote} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <input required placeholder="Contact Name *" value={b2bForm.clientName} onChange={(e) => setB2bForm({ ...b2bForm, clientName: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/12 text-white" />
            <input placeholder="Company / Studio" value={b2bForm.companyName} onChange={(e) => setB2bForm({ ...b2bForm, companyName: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/12 text-white" />
            <input required placeholder="Phone / WhatsApp *" value={b2bForm.phone} onChange={(e) => setB2bForm({ ...b2bForm, phone: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/12 text-white" />
            <input placeholder="Company GSTIN" value={b2bForm.gstin} onChange={(e) => setB2bForm({ ...b2bForm, gstin: e.target.value.toUpperCase() })} className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/12 text-white uppercase" />
            <input type="number" min={1} max={500} placeholder="Quantity" value={b2bForm.fleetQuantity} onChange={(e) => setB2bForm({ ...b2bForm, fleetQuantity: Number(e.target.value) })} className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/12 text-white" />
            <select value={b2bForm.deliveryCity} onChange={(e) => setB2bForm({ ...b2bForm, deliveryCity: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/12 text-white">
              {DELIVERY_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <textarea rows={2} placeholder="Desk models, sizes, custom FluxPad branding notes..." value={b2bForm.notes} onChange={(e) => setB2bForm({ ...b2bForm, notes: e.target.value })} className="md:col-span-2 px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/12 text-white" />
            <button type="submit" className="px-5 py-2.5 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer">
              <Send className="w-3.5 h-3.5" /> Submit Quote Request
            </button>
          </form>
        )}
      </section>
    </div>
  );
};

export const SupportPage: React.FC = () => {
  const { brand } = useSite();
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <SeoHead titleOverride="Assembly, Calibration & Warranty | VANTAGE" />
      <div className="space-y-3 border-b border-white/10 pb-8">
        <div className="text-xs font-mono-spec text-rose-400 uppercase tracking-widest">Support &amp; Resources</div>
        <h1 className="font-display text-4xl font-bold text-white">Assembly, Calibration &amp; 5-Year Warranty</h1>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="surface-dark rounded-3xl p-7 space-y-3">
          <Wrench className="w-5 h-5 text-rose-400" />
          <h2 className="font-display text-xl font-bold text-white">Dual-Box Assembly &amp; Reset Calibration</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            VANTAGE APEX Pro ships in 2 reinforced boxes (Desktop Deck + Motorized Leg Columns) designed for 2-person setup in ~25 minutes. After powering on via the left-leg standby switch, hold DOWN until the display shows &ldquo;RST&rdquo; to calibrate both motors before storing height presets.
          </p>
        </div>
        <div className="surface-dark rounded-3xl p-7 space-y-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <h2 className="font-display text-xl font-bold text-white">5-Year Structural &amp; Motor Warranty</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Covers dual brushless DC motors, control box, edge OLED controller, power column conduit, SPCC steel tabletop welds, rear hinged cable tray, and AERO X hydraulic piston. Contact {brand.conciergeEmail} or {brand.conciergePhone}.
          </p>
        </div>
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  const { brand } = useSite();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <SeoHead titleOverride="Privacy Policy | VANTAGE" />
      <h1 className="font-display text-4xl font-bold text-white">Privacy Policy</h1>
      <div className="surface-dark rounded-2xl p-6 text-xs sm:text-sm text-slate-300 space-y-3 leading-relaxed">
        <p>
          {brand.legalEntity} respects your privacy under India&apos;s Digital Personal Data Protection (DPDP) Act, 2023. Setup selections and cart contents stay locally inside your browser until you sign in to save a build, request a bulk quote, or place an order.
        </p>
        <p>
          For data deletion or privacy enquiries, email {brand.conciergeEmail}.
        </p>
      </div>
    </div>
  );
};
