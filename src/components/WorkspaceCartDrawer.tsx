import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  Loader2,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { useSite } from '../context/SiteContext';
import { formatInr } from '../config/brand';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const INDIAN_STATES = [
  'Rajasthan',
  'Maharashtra',
  'Delhi',
  'Karnataka',
  'Telangana',
  'Tamil Nadu',
  'Gujarat',
  'Haryana',
  'Uttar Pradesh',
  'West Bengal',
  'Other Indian State',
];

export const WorkspaceCartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { cartOpen, setCartOpen, cart, updateCartQty, removeFromCart, clearCart } =
    useWorkspaceStore();
  const { brand, siteSettings, user, signIn } = useSite();

  const [checkoutStep, setCheckoutStep] = useState<'bom' | 'billing' | 'success'>('bom');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrderRef, setConfirmedOrderRef] = useState<string>('');
  const [confirmedInvoiceNo, setConfirmedInvoiceNo] = useState<string>('');

  const [clientName, setClientName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [gstin, setGstin] = useState('');
  const [phone, setPhone] = useState('');
  const [billingState, setBillingState] = useState('Maharashtra');
  const [deliveryCity, setDeliveryCity] = useState('Mumbai');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentChoice, setPaymentChoice] = useState<'gateway' | 'proforma'>('gateway');

  if (!cartOpen) return null;

  const subtotalInr = cart.reduce((acc, item) => acc + item.unitPriceInr * item.quantity, 0);
  const totalGstInr = Math.round(subtotalInr * 0.18);
  const isRajasthanSupply = billingState === 'Rajasthan';
  const cgstInr = isRajasthanSupply ? Math.round(subtotalInr * 0.09) : 0;
  const sgstInr = isRajasthanSupply ? totalGstInr - cgstInr : 0;
  const igstInr = isRajasthanSupply ? 0 : totalGstInr;
  const totalInclGstInr = subtotalInr + totalGstInr;

  const advancePct = Math.min(
    100,
    Math.max(10, siteSettings.checkoutPublic.advancePercentage || 50)
  );
  const payableNowInr = Math.round((totalInclGstInr * advancePct) / 100);
  const totalCrateKg = cart.reduce((acc, item) => acc + item.crateWeightKg * item.quantity, 0);

  const handleDownloadJsonBom = () => {
    const bom = {
      generatedAt: new Date().toISOString(),
      atelier: brand.brandName,
      karkhana: brand.workshopName,
      currency: 'INR',
      subtotalExclGstInr: subtotalInr,
      gst18Inr: totalGstInr,
      totalInclGstInr,
      totalCrateWeightKg: Number(totalCrateKg.toFixed(1)),
      lineItems: cart,
    };
    const blob = new Blob([JSON.stringify(bom, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `desk-for-ceos-bom-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePlaceCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      let activeUser = user;
      if (!activeUser) {
        const res = await signIn();
        activeUser = res.user;
      }
      const idToken = await activeUser.getIdToken();

      const createRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          clientName: clientName.trim() || activeUser.displayName || 'Executive Client',
          companyName: companyName.trim(),
          gstin: gstin.trim().toUpperCase(),
          phone: phone.trim(),
          billingState,
          deliveryCity,
          shippingAddress: shippingAddress.trim(),
          paymentChoice,
          items: cart,
          subtotalInr,
          cgstInr,
          sgstInr,
          igstInr,
          totalInclGstInr,
          payableNowInr,
        }),
      });

      const orderData = await createRes.json();
      if (!createRes.ok) {
        throw new Error(orderData.error || 'Unable to initialize workspace commission.');
      }

      // Live Razorpay modal when gateway key is active and Razorpay SDK loaded
      if (
        paymentChoice === 'gateway' &&
        orderData.gateway === 'razorpay_live' &&
        orderData.razorpayOrderId &&
        orderData.razorpayKeyId &&
        window.Razorpay
      ) {
        await new Promise<void>((resolve, reject) => {
          const rzp = new window.Razorpay!({
            key: orderData.razorpayKeyId,
            amount: orderData.amountPaise,
            currency: 'INR',
            name: brand.brandName,
            description: `Commission ${orderData.orderRef} (${advancePct}% Advance)`,
            order_id: orderData.razorpayOrderId,
            prefill: {
              name: clientName || activeUser?.displayName || '',
              email: activeUser?.email || '',
              contact: phone,
            },
            theme: { color: '#9E7B42' },
            handler: async (response: Record<string, string>) => {
              try {
                const verifyRes = await fetch('/api/payments/verify', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                  },
                  body: JSON.stringify({
                    orderDocId: orderData.orderDocId,
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                  }),
                });
                const verifyJson = await verifyRes.json();
                if (!verifyRes.ok) throw new Error(verifyJson.error || 'Payment verification failed');
                setConfirmedOrderRef(orderData.orderRef);
                setConfirmedInvoiceNo(verifyJson.zohoInvoiceNumber || orderData.zohoInvoiceNumber || '');
                clearCart();
                setCheckoutStep('success');
                resolve();
              } catch (err) {
                reject(err);
              }
            },
            modal: {
              ondismiss: () => reject(new Error('Payment window closed before completion.')),
            },
          });
          rzp.open();
        });
      } else {
        // Verified Sandbox Gateway OR Corporate B2B Proforma completion
        setConfirmedOrderRef(orderData.orderRef);
        setConfirmedInvoiceNo(orderData.zohoInvoiceNumber || '');
        clearCart();
        setCheckoutStep('success');
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-[var(--bg-elevated)] text-[var(--ink-primary)] h-full flex flex-col border-l hairline-border shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b hairline-border flex items-center justify-between bg-[var(--bg-canvas)]">
          <div>
            <div className="text-[10px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
              Unified B2B Specification &amp; GST Schedule
            </div>
            <h2 className="font-display text-2xl">Workspace Commission BOM</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setCartOpen(false);
              if (checkoutStep === 'success') setCheckoutStep('bom');
            }}
            className="p-2 border hairline-border hover:border-[#9E7B42] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {checkoutStep === 'success' ? (
            <div className="py-10 text-center space-y-5">
              <CheckCircle2 className="w-12 h-12 text-[#137333] mx-auto" />
              <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
                Sitapura Karkhana Production Docket Registered
              </div>
              <h3 className="font-display text-3xl">Commission Confirmed</h3>
              <div className="inline-block px-4 py-2 bg-[var(--bg-surface)] border hairline-border font-mono-spec text-sm">
                Reference: <strong>{confirmedOrderRef}</strong>
                {confirmedInvoiceNo && (
                  <span className="ml-2 text-[#9E7B42]">· Invoice {confirmedInvoiceNo}</span>
                )}
              </div>
              <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto leading-relaxed">
                Your 3D BOM specification, HSN 940330 / 940130 GST Tax Invoice record, and white-glove
                delivery docket are now active in your Commissions Portal.
              </p>
              <div className="pt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setCheckoutStep('bom');
                    navigate('/orders');
                  }}
                  className="px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider cursor-pointer"
                >
                  View Order &amp; Print GST Invoice →
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <FileSpreadsheet className="w-10 h-10 text-[var(--ink-tertiary)] mx-auto" />
              <div className="font-display text-2xl">Your specification ledger is empty</div>
              <p className="text-xs text-[var(--ink-secondary)] max-w-sm mx-auto leading-relaxed">
                Configure any Chatush modular desk, Sthapatya proportioned monolith, Upakarana
                instrument kit, or Simhasana executive chair in 3D to build a unified B2B commission.
              </p>
            </div>
          ) : checkoutStep === 'bom' ? (
            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={item.uid}
                  className="p-4 bg-[var(--bg-canvas)] border hairline-border space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
                        HSN {item.hsn} · {item.dimensions} · {item.crateWeightKg} kg crate
                      </div>
                      <div className="font-display text-xl font-medium">{item.name}</div>
                      <div className="text-xs text-[var(--ink-secondary)]">{item.subtitle}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.uid)}
                      className="text-[var(--ink-tertiary)] hover:text-red-700 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.specsSummary.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.specsSummary.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 text-[10px] font-mono-spec bg-[var(--bg-elevated)] border hairline-border"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t hairline-border flex items-center justify-between">
                    <div className="inline-flex items-center border hairline-border bg-[var(--bg-elevated)]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.uid, -1)}
                        className="p-1.5 hover:bg-black/5 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 text-xs font-mono-spec">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.uid, 1)}
                        className="p-1.5 hover:bg-black/5 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-spec text-sm font-semibold">
                        {formatInr(item.unitPriceInr * item.quantity)}
                      </div>
                      <div className="text-[10px] font-mono-spec text-[var(--ink-tertiary)]">
                        + 18% GST ({formatInr(item.unitPriceInr * item.quantity * 0.18)})
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleDownloadJsonBom}
                className="w-full py-2 border hairline-border bg-[var(--bg-canvas)] hover:border-[#9E7B42] text-xs font-mono-spec inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#9E7B42]" />
                Download Itemised 3D JSON Bill of Materials
              </button>
            </div>
          ) : (
            <form id="dfc-checkout-form" onSubmit={handlePlaceCommission} className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono-spec uppercase tracking-wider text-[#9E7B42]">
                  Step 2 · Corporate GST &amp; White-Glove Delivery Docket
                </span>
                <button
                  type="button"
                  onClick={() => setCheckoutStep('bom')}
                  className="text-xs font-mono-spec underline cursor-pointer"
                >
                  ← Edit BOM
                </button>
              </div>

              {errorMsg && (
                <div role="alert" className="p-3 bg-red-50 border border-red-300 text-xs text-red-800">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono-spec uppercase mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Aarav Singhania"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono-spec uppercase mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono-spec uppercase mb-1">
                    Company / Chambers (B2B)
                  </label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Optional for ITC Invoice"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono-spec uppercase mb-1">
                    Buyer GSTIN (18% ITC)
                  </label>
                  <input
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    maxLength={15}
                    placeholder="27AAAAA0000A1Z5"
                    className="w-full px-3 py-2 text-sm font-mono-spec uppercase bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono-spec uppercase mb-1">
                    Place of Supply (GST State) *
                  </label>
                  <select
                    value={billingState}
                    onChange={(e) => setBillingState(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-mono-spec uppercase mb-1">
                    White-Glove Metro *
                  </label>
                  <select
                    value={deliveryCity}
                    onChange={(e) => setDeliveryCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  >
                    {brand.deliveryMetros.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono-spec uppercase mb-1">
                  Cabin / Tower Delivery Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Floor, Tower, Street, PIN Code (lift dimensions noted on callback)"
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                />
              </div>

              {/* Payment Mode Selector */}
              <div className="space-y-2 pt-1">
                <div className="text-[11px] font-mono-spec uppercase">Settlement Mode</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentChoice('gateway')}
                    className={`p-3 text-left border cursor-pointer ${
                      paymentChoice === 'gateway'
                        ? 'border-[#9E7B42] bg-[#FAF8F3]'
                        : 'hairline-border bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-[#9E7B42]" />
                      Pay {advancePct}% Advance Online
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
                      {formatInr(payableNowInr)} via UPI / Corporate Card / Netbanking
                    </div>
                  </button>

                  {siteSettings.checkoutPublic.enableB2bProforma && (
                    <button
                      type="button"
                      onClick={() => setPaymentChoice('proforma')}
                      className={`p-3 text-left border cursor-pointer ${
                        paymentChoice === 'proforma'
                          ? 'border-[#9E7B42] bg-[#FAF8F3]'
                          : 'hairline-border bg-[var(--bg-canvas)]'
                      }`}
                    >
                      <div className="text-xs font-semibold">B2B NEFT / RTGS Proforma</div>
                      <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
                        Instant Zoho GST Proforma &amp; Karkhana slot lock
                      </div>
                    </button>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Sticky GST Tax Summary & Action Footer */}
        {cart.length > 0 && checkoutStep !== 'success' && (
          <div className="p-6 border-t hairline-border bg-[var(--bg-canvas)] space-y-3">
            <div className="space-y-1 text-xs font-mono-spec">
              <div className="flex justify-between text-[var(--ink-secondary)]">
                <span>Taxable Value (Excl. GST) · {totalCrateKg.toFixed(1)} kg</span>
                <span>{formatInr(subtotalInr)}</span>
              </div>
              {isRajasthanSupply ? (
                <>
                  <div className="flex justify-between text-[var(--ink-tertiary)]">
                    <span>Rajasthan CGST (9%)</span>
                    <span>{formatInr(cgstInr)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--ink-tertiary)]">
                    <span>Rajasthan SGST (9%)</span>
                    <span>{formatInr(sgstInr)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-[var(--ink-tertiary)]">
                  <span>Inter-State IGST (18% Input Tax Credit)</span>
                  <span>{formatInr(igstInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-semibold pt-2 border-t hairline-border text-[var(--ink-primary)]">
                <span>Total Commission (Incl. 18% GST)</span>
                <span>{formatInr(totalInclGstInr)}</span>
              </div>
            </div>

            {checkoutStep === 'bom' ? (
              <button
                type="button"
                onClick={() => setCheckoutStep('billing')}
                className="w-full py-3 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase tracking-wider hover:bg-[#2B2723] transition cursor-pointer"
              >
                Proceed to B2B GST Checkout &amp; Slot Lock →
              </button>
            ) : (
              <button
                type="submit"
                form="dfc-checkout-form"
                disabled={submitting}
                className="w-full py-3 bg-[#9E7B42] text-white text-xs font-mono-spec uppercase tracking-wider hover:bg-[#876735] transition inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {user ? '' : 'Sign In with Google & '}
                {paymentChoice === 'gateway'
                  ? `Confirm & Pay ${formatInr(payableNowInr)} (${advancePct}% Advance)`
                  : 'Generate Zoho B2B GST Proforma & Lock Slot'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
