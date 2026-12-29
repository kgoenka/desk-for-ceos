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
            <div className="text-xs font-medium text-[#9E7B42]">
              Free Setup in 8 Cities · 18% GST Invoice
            </div>
            <h2 className="font-display text-2xl">Your Cart</h2>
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
              <div className="text-xs font-medium text-[#9E7B42]">Order Placed Successfully</div>
              <h3 className="font-display text-3xl">Thank You! Your Order is Confirmed</h3>
              <div className="inline-block px-4 py-2 bg-[var(--bg-surface)] border hairline-border text-sm">
                Order Reference: <strong>{confirmedOrderRef}</strong>
                {confirmedInvoiceNo && (
                  <span className="ml-2 text-[#9E7B42]">· Invoice {confirmedInvoiceNo}</span>
                )}
              </div>
              <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto leading-relaxed">
                Our Jaipur team has received your custom design. You can view your GST Tax Invoice
                and track delivery anytime under My Orders.
              </p>
              <div className="pt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setCheckoutStep('bom');
                    navigate('/orders');
                  }}
                  className="px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-medium cursor-pointer"
                >
                  View Order &amp; GST Invoice →
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <FileSpreadsheet className="w-10 h-10 text-[var(--ink-tertiary)] mx-auto" />
              <div className="font-display text-2xl">Your cart is empty</div>
              <p className="text-xs text-[var(--ink-secondary)] max-w-sm mx-auto leading-relaxed">
                Pick any desk, executive chair, or accessory and customize it step-by-step in 3D to
                add it here.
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
                      <div className="text-xs text-[#9E7B42]">{item.dimensions}</div>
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
                          className="px-2 py-0.5 text-[11px] bg-[var(--bg-elevated)] border hairline-border"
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
                      <span className="px-3 text-xs">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.uid, 1)}
                        className="p-1.5 hover:bg-black/5 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold">
                        {formatInr(item.unitPriceInr * item.quantity)}
                      </div>
                      <div className="text-[11px] text-[var(--ink-tertiary)]">
                        + 18% GST ({formatInr(item.unitPriceInr * item.quantity * 0.18)})
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleDownloadJsonBom}
                className="w-full py-2 border hairline-border bg-[var(--bg-canvas)] hover:border-[#9E7B42] text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#9E7B42]" />
                Download Order Summary (JSON)
              </button>
            </div>
          ) : (
            <form id="dfc-checkout-form" onSubmit={handlePlaceCommission} className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#9E7B42]">
                  Step 2 · Delivery &amp; Billing Details
                </span>
                <button
                  type="button"
                  onClick={() => setCheckoutStep('bom')}
                  className="text-xs underline cursor-pointer"
                >
                  ← Edit Cart
                </button>
              </div>

              {errorMsg && (
                <div role="alert" className="p-3 bg-red-50 border border-red-300 text-xs text-red-800">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Full Name *</label>
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Aarav Singhania"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Phone / WhatsApp *</label>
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
                  <label className="block text-xs font-medium mb-1">Company Name (Optional)</label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="For company GST invoice"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Company GSTIN (Optional)</label>
                  <input
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    maxLength={15}
                    placeholder="27AAAAA0000A1Z5"
                    className="w-full px-3 py-2 text-sm uppercase bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Billing State *</label>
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
                  <label className="block text-xs font-medium mb-1">Delivery City *</label>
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
                <label className="block text-xs font-medium mb-1">Office / Home Delivery Address *</label>
                <textarea
                  required
                  rows={2}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Floor, Building, Street, PIN Code"
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                />
              </div>

              {/* Payment Mode Selector */}
              <div className="space-y-2 pt-1">
                <div className="text-xs font-medium">How would you like to pay?</div>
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
                      {formatInr(payableNowInr)} via UPI, Card, or Netbanking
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
                      <div className="text-xs font-semibold">Company Bank Transfer (NEFT/RTGS)</div>
                      <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
                        Get an instant GST Proforma Invoice for your accounts team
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
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[var(--ink-secondary)]">
                <span>Subtotal (Excl. GST)</span>
                <span>{formatInr(subtotalInr)}</span>
              </div>
              {isRajasthanSupply ? (
                <>
                  <div className="flex justify-between text-[var(--ink-tertiary)]">
                    <span>CGST (9%)</span>
                    <span>{formatInr(cgstInr)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--ink-tertiary)]">
                    <span>SGST (9%)</span>
                    <span>{formatInr(sgstInr)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-[var(--ink-tertiary)]">
                  <span>IGST (18% GST)</span>
                  <span>{formatInr(igstInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-semibold pt-2 border-t hairline-border text-[var(--ink-primary)]">
                <span>Total (Incl. 18% GST)</span>
                <span>{formatInr(totalInclGstInr)}</span>
              </div>
            </div>

            {checkoutStep === 'bom' ? (
              <button
                type="button"
                onClick={() => setCheckoutStep('billing')}
                className="w-full py-3 bg-[#181614] text-[#FAF8F3] text-sm font-medium hover:bg-[#2B2723] transition cursor-pointer"
              >
                Proceed to Checkout →
              </button>
            ) : (
              <button
                type="submit"
                form="dfc-checkout-form"
                disabled={submitting}
                className="w-full py-3 bg-[#9E7B42] text-white text-sm font-medium hover:bg-[#876735] transition inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {user ? '' : 'Sign In & '}
                {paymentChoice === 'gateway'
                  ? `Pay ${formatInr(payableNowInr)} (${advancePct}% Advance)`
                  : 'Generate Company Proforma Invoice'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
