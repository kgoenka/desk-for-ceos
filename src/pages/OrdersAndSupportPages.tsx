import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  LogIn,
  MapPin,
  Package,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Truck,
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

  const parsedInvoiceItems: Array<Record<string, any>> = (() => {
    if (!printingOrder?.itemsJson) return [];
    try {
      const arr = JSON.parse(printingOrder.itemsJson);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  })();

  if (!authReady) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <SeoHead titleOverride="Orders, Saved Builds & Bulk Quotes | VANTAGE" />

      <div className="border-b border-white/10 pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono-spec text-rose-400 uppercase tracking-[0.22em]">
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

      {/* Printable Full Itemized GST Tax Invoice */}
      {printingOrder && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white text-black space-y-6 shadow-2xl">
          <div className="flex flex-wrap justify-between gap-4 border-b border-black/15 pb-4">
            <div>
              <div className="font-display text-2xl font-bold">{brand.brandName}</div>
              <div className="text-xs font-medium">{brand.legalEntity}</div>
              <div className="text-xs text-gray-600">{brand.workshopAddress}</div>
              <div className="text-xs font-mono-spec mt-1">GSTIN: {brand.gstin}</div>
            </div>
            <div className="text-right text-xs font-mono-spec space-y-0.5">
              <div className="font-bold text-sm">TAX INVOICE (18% GST)</div>
              <div>Invoice: {printingOrder.zohoInvoiceNumber || printingOrder.orderRef}</div>
              <div>Order Ref: {printingOrder.orderRef}</div>
              <div>Date: {new Date(printingOrder.createdAt).toLocaleDateString('en-IN')}</div>
            </div>
          </div>

          <div className="text-xs grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-0.5">
              <div className="text-gray-500 uppercase text-[10px] font-bold">Billed To</div>
              <div className="font-bold">{printingOrder.clientName}</div>
              {printingOrder.companyName && <div>{printingOrder.companyName}</div>}
              {printingOrder.gstin && <div className="font-mono-spec">GSTIN: {printingOrder.gstin}</div>}
              {printingOrder.phone && <div>{printingOrder.phone}</div>}
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-0.5">
              <div className="text-gray-500 uppercase text-[10px] font-bold">Ship To</div>
              <div className="font-semibold">
                {printingOrder.deliveryCity}
                {printingOrder.billingState ? `, ${printingOrder.billingState}` : ''}
              </div>
              <div>{printingOrder.shippingAddress}</div>
            </div>
          </div>

          {parsedInvoiceItems.length > 0 && (
            <div className="overflow-x-auto border border-gray-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-200 text-gray-600">
                    <th className="py-2.5 px-3">Item &amp; SKU</th>
                    <th className="py-2.5 px-3 font-mono-spec">HSN</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Rate (Excl. GST)</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {parsedInvoiceItems.map((it, idx) => (
                    <tr key={`${it.sku || idx}`}>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold">{it.name}</div>
                        <div className="text-[11px] text-gray-500 font-mono-spec">
                          {it.sku} {it.variantLabel ? `· ${it.variantLabel}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono-spec">{it.hsn || '940330'}</td>
                      <td className="py-2.5 px-3 text-right">{it.quantity || 1}</td>
                      <td className="py-2.5 px-3 text-right">{formatInr(it.unitPriceInr || 0)}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        {formatInr((it.unitPriceInr || 0) * (it.quantity || 1))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="ml-auto max-w-xs space-y-1.5 text-xs">
            <div className="flex justify-between text-gray-600">
              <span>Taxable Subtotal</span>
              <span>{formatInr(printingOrder.subtotalExclGstInr || 0)}</span>
            </div>
            {Number(printingOrder.discountInr) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Promo Discount ({printingOrder.promoCode || 'PROMO'})</span>
                <span>−{formatInr(printingOrder.discountInr)}</span>
              </div>
            )}
            {printingOrder.billingState === 'Rajasthan' ? (
              <>
                <div className="flex justify-between text-gray-600">
                  <span>CGST @ 9%</span>
                  <span>{formatInr(Math.round((printingOrder.gstAmountInr || 0) / 2))}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>SGST @ 9%</span>
                  <span>{formatInr(Math.round((printingOrder.gstAmountInr || 0) / 2))}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-gray-600">
                <span>IGST @ 18%</span>
                <span>{formatInr(printingOrder.gstAmountInr || 0)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold border-t border-black/15 pt-2">
              <span>Grand Total (Incl. GST)</span>
              <span>{formatInr(printingOrder.totalInclGstInr || 0)}</span>
            </div>
          </div>

          <div className="no-print flex gap-2 pt-2 border-t border-black/10">
            <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-full bg-black text-white text-xs font-bold cursor-pointer">
              <Printer className="w-3.5 h-3.5 inline mr-1" /> Print / Save PDF
            </button>
            <button type="button" onClick={() => setPrintingOrder(null)} className="px-4 py-2 rounded-full border border-black/25 text-xs cursor-pointer">
              Close Invoice
            </button>
          </div>
        </div>
      )}

      {user ? (
        <>
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Your Orders ({orders.length})</h2>
            {orders.length === 0 ? (
              <div className="p-6 rounded-2xl surface-dark flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
                <span>No orders placed yet. Start with the bare VANTAGE APEX Pro table and customize your build.</span>
                <Link to="/configure" className="px-4 py-2 rounded-full bg-[#E11D48] text-white font-semibold">
                  Build Your Desk →
                </Link>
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
                Click &ldquo;Save Setup&rdquo; inside the Desk Configurator to store configurations here for later.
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
                      aria-label="Delete saved build"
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
          <div className="text-sm font-semibold text-white">Sign in to view your orders, GST invoices, and saved builds</div>
          <p className="text-xs text-slate-400">Use Google Sign-In above to access your private workspace history.</p>
        </div>
      )}

      {/* B2B / Corporate Fleet Bulk Quote Form */}
      <section className="p-6 sm:p-8 rounded-3xl bg-[#11151C] border border-white/10 space-y-5">
        <div>
          <div className="text-xs font-mono-spec text-rose-400 uppercase tracking-wider">Corporate &amp; Studio Fleets</div>
          <h2 className="font-display text-2xl font-bold text-white mt-1">Request a Bulk Fleet Quote (5–100 Desks)</h2>
          <p className="text-xs text-slate-400 mt-1">
            Volume tier pricing, custom FluxPad™ team branding, and consolidated 18% GST corporate invoicing.
          </p>
        </div>

        {b2bSubmitted ? (
          <div className="p-6 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 flex items-center gap-3 text-sm text-emerald-300">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Fleet quote request received. Reference: <strong>{b2bSubmitted}</strong> — our studio team will respond within 1 business day.</span>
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <SeoHead titleOverride="Assembly, Delivery & 5-Year Warranty | VANTAGE" />

      <div className="space-y-3 border-b border-white/10 pb-8">
        <div className="text-xs font-mono-spec text-rose-400 uppercase tracking-[0.22em]">
          Owner Support &amp; Documentation
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white">
          Assembly, Calibration &amp; 5-Year Warranty
        </h1>
        <p className="text-sm text-slate-400 max-w-2xl">
          Everything you need from dual-box unboxing to motor calibration, pan-India insured delivery timelines, and direct studio warranty service.
        </p>
      </div>

      {/* Step-by-Step Assembly & Calibration */}
      <section className="space-y-5">
        <div className="flex items-center gap-2.5">
          <Wrench className="w-5 h-5 text-rose-400" />
          <h2 className="font-display text-2xl font-bold text-white">
            25-Minute Dual-Box Assembly &amp; First-Boot Calibration
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            {
              n: '01',
              title: 'Unbox Flat on Foam',
              body: 'VANTAGE APEX Pro arrives in 2 reinforced boxes (Box 1: SPCC Steel Desktop; Box 2: Motorized Leg Columns & Rear Tray). Lay the tabletop face-down on the included protective foam.',
            },
            {
              n: '02',
              title: 'Bolt Both Leg Columns',
              body: 'Fasten the left power column and right motor column with the included M8 hex bolts and magnetic torque key, then snap the motor cables cleanly into the recessed control module.',
            },
            {
              n: '03',
              title: 'Flip & Connect 1 Cord',
              body: 'With two people, flip the desk upright, attach the hinged rear tray cover, and plug a single BIS IS:1293 wall cord into the base of the left leg column.',
            },
            {
              n: '04',
              title: 'Run RST Calibration',
              body: 'Flip the recessed standby switch ON. Press and hold DOWN until the edge OLED flashes "RST", lowers to 650 mm, and beeps once. Tap S + 1/2/3 to save your three presets.',
            },
          ].map((s) => (
            <div key={s.n} className="surface-dark rounded-2xl p-6 space-y-2.5">
              <div className="text-xs font-mono-spec text-rose-400 font-bold">STEP {s.n}</div>
              <h3 className="font-display text-base font-bold text-white">{s.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Delivery, Warranty & 30-Day Trial */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="surface-dark rounded-3xl p-7 space-y-3">
          <Truck className="w-5 h-5 text-rose-400" />
          <h2 className="font-display text-xl font-bold text-white">Insured Pan-India Delivery</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            In-stock desks dispatch within 24–48 hours from our Jaipur and Bhiwandi hubs with 100% transit insurance. Metro delivery takes 3–5 business days (Mumbai, Delhi NCR, Bengaluru, Hyderabad, Pune, Chennai, Kolkata, Jaipur).
          </p>
          <div className="text-[11px] font-mono-spec text-slate-300 pt-1">
            Free Insured Shipping on All Desk Orders
          </div>
        </div>

        <div className="surface-dark rounded-3xl p-7 space-y-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <h2 className="font-display text-xl font-bold text-white">5-Year Structural &amp; Motor Warranty</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Covers dual brushless DC lift motors, control box, flush edge OLED controller, Single-Cable Power Column conduit, SPCC steel tabletop welds, rear tray hinges, and AERO X Class-4 hydraulic piston.
          </p>
          <div className="text-[11px] font-mono-spec text-emerald-300 pt-1">
            Direct Replacement · Zero Third-Party Handoffs
          </div>
        </div>

        <div className="surface-dark rounded-3xl p-7 space-y-3">
          <RotateCcw className="w-5 h-5 text-rose-400" />
          <h2 className="font-display text-xl font-bold text-white">30-Day Home Studio Trial</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            If your desk or accessory does not transform your space, request a return within 30 days of delivery in original packaging. Transit-damaged parts are replaced free of charge within 48 hours of photo verification.
          </p>
          <div className="text-[11px] font-mono-spec text-slate-300 pt-1">
            Claims: {brand.conciergeEmail}
          </div>
        </div>
      </section>

      {/* Quick Troubleshooting Reference */}
      <section className="surface-dark rounded-3xl p-7 space-y-5">
        <div className="flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-400" />
          <h2 className="font-display text-xl font-bold text-white">Quick Troubleshooting &amp; Display Codes</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            ['Display blank / no response', 'Verify the physical standby rocker switch under the front-right lip is toggled ON and the wall cord at the base of the left leg is seated firmly.'],
            ['"RST" flashing on OLED', 'Motor sync reset required (normal after initial setup or power cut). Hold DOWN continuously until the desk reaches 650 mm and rebounds slightly.'],
            ['"E01 / E02" Anti-Collision', 'The gyroscopic sensor detected an obstruction (chair arm or cabinet). Clear the obstacle and press UP or DOWN to resume normal motion.'],
          ].map(([title, body]) => (
            <div key={title} className="p-4 rounded-2xl bg-black/35 border border-white/8 space-y-1.5">
              <div className="font-semibold text-white">{title}</div>
              <p className="text-slate-400 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Experience Studios & Direct Contact */}
      <section className="rounded-3xl bg-[#11151C] border border-white/10 p-7 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono-spec text-rose-400 uppercase">
            <MapPin className="w-4 h-4" /> Experience Studios &amp; Hardware Support
          </div>
          <h2 className="font-display text-2xl font-bold text-white">{brand.studioAddress}</h2>
          <div className="text-xs text-slate-400">
            {brand.workingHours} · {brand.conciergePhone} · {brand.conciergeEmail}
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/orders" className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold">
            Track Order / Invoice
          </Link>
          <Link to="/configure" className="px-5 py-2.5 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold">
            Build Your Setup →
          </Link>
        </div>
      </section>
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  const { brand } = useSite();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <SeoHead titleOverride="Privacy Policy & Terms of Sale | VANTAGE" />

      <div className="space-y-2 border-b border-white/10 pb-6">
        <div className="text-xs font-mono-spec text-rose-400 uppercase tracking-[0.22em]">
          Legal &amp; Compliance
        </div>
        <h1 className="font-display text-4xl font-bold text-white">Privacy Policy &amp; Terms of Sale</h1>
        <p className="text-xs text-slate-500">
          Effective Date: January 1, 2027 · {brand.legalEntity} (GSTIN: {brand.gstin})
        </p>
      </div>

      <div className="space-y-5 text-xs sm:text-sm text-slate-300 leading-relaxed">
        {[
          {
            title: '1. Data Protection & DPDP Act 2023 Compliance',
            body: `${brand.legalEntity} processes personal data strictly in compliance with India's Digital Personal Data Protection (DPDP) Act, 2023. Browsing our catalog and experimenting inside the Desk Configurator stores your configuration locally in your browser without creating a server profile until you voluntarily sign in, save a setup, subscribe to updates, or place an order.`,
          },
          {
            title: '2. Information We Collect',
            body: 'When you place an order, save a build, or submit a corporate fleet request, we collect your name, email address, phone number, delivery address, billing state, and optional company GSTIN solely to reserve inventory, dispatch shipments, generate GST-compliant tax invoices, and honor your 5-year warranty.',
          },
          {
            title: '3. Payment Security & Tax Invoicing',
            body: 'Online payments are processed over encrypted gateways (Razorpay UPI, Cards, and Netbanking). We never store full credit/debit card numbers or UPI PINs on our servers. Every confirmed order issues an 18% GST Tax Invoice (CGST 9% + SGST 9% for Rajasthan deliveries, or IGST 18% for inter-state deliveries) under HSN 940330 / 940130.',
          },
          {
            title: '4. Pricing, Stock Reservations & Shipping Terms',
            body: 'All prices are shown in Indian Rupees (INR) with a toggle between Excl. GST and Incl. 18% GST. Stock is atomically reserved upon checkout confirmation. Pre-order items display estimated dispatch windows prior to checkout and may ship separately from in-stock items at no extra shipping cost.',
          },
          {
            title: '5. Your Rights & Grievance Officer',
            body: `You may request access, correction, or permanent deletion of your saved builds, newsletter subscription, or account records at any time by writing to our Grievance Officer at ${brand.conciergeEmail} or calling ${brand.conciergePhone} (${brand.workingHours}).`,
          },
        ].map((sec) => (
          <div key={sec.title} className="surface-dark rounded-2xl p-6 space-y-2">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-rose-400 shrink-0" /> {sec.title}
            </h2>
            <p className="text-slate-400">{sec.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
