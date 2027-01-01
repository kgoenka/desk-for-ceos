import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import {
  DELIVERY_CITIES,
  evaluateBestPromo,
  formatInr,
  INDIAN_STATES,
} from '../data/vantageTypes';

export const CartAndCheckoutDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { promotions, siteSettings, user, signIn, refreshPublicData } = useSite();
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeCartItem,
    clearCart,
    promoCode,
    setPromoCode,
  } = useSetupStore();

  const [step, setStep] = useState<'cart' | 'checkout' | 'done'>('cart');
  const [codeInput, setCodeInput] = useState(promoCode);
  const [codeFeedback, setCodeFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [orderSummary, setOrderSummary] = useState<{
    orderRef: string;
    zohoInvoiceNumber: string;
    totalInclGstInr: number;
  } | null>(null);

  const [form, setForm] = useState({
    clientName: '',
    companyName: '',
    gstin: '',
    phone: '',
    billingState: 'Maharashtra',
    deliveryCity: 'Mumbai',
    shippingAddress: '',
    paymentChoice: 'gateway' as 'gateway' | 'proforma',
  });

  useEffect(() => {
    setCodeInput(promoCode);
  }, [promoCode]);

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCartOpen(false);
        if (step === 'done') setStep('cart');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartOpen, setCartOpen, step]);

  if (!cartOpen) return null;

  const rawSubtotal = cart.reduce((acc, i) => acc + i.unitPriceInr * i.quantity, 0);
  const promoEval = evaluateBestPromo(rawSubtotal, promotions, promoCode);
  const taxableSubtotal = Math.max(0, rawSubtotal - promoEval.discountInr);
  const gstAmount = Math.round(taxableSubtotal * 0.18);
  const grandTotal = taxableSubtotal + gstAmount;

  const handleApplyCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    setPromoCode(cleaned);
    if (!cleaned) {
      setCodeFeedback(null);
      return;
    }
    const found = promotions.find((p) => p.active && p.code.toUpperCase() === cleaned);
    if (!found) {
      setCodeFeedback({ ok: false, text: `Code "${cleaned}" was not recognized.` });
    } else if (rawSubtotal < found.minSpendInr) {
      setCodeFeedback({
        ok: false,
        text: `${found.code} unlocks at ${formatInr(found.minSpendInr)} subtotal.`,
      });
    } else {
      setCodeFeedback({ ok: true, text: `Code ${found.code} applied.` });
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrMsg(null);
    try {
      let activeUser = user;
      if (!activeUser) {
        const res = await signIn();
        activeUser = res.user;
      }
      const idToken = await activeUser.getIdToken();
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          ...form,
          clientName: form.clientName || activeUser.displayName || 'VANTAGE Client',
          promoCode: promoEval.appliedPromo?.code || promoCode,
          items: cart.map((c) => ({
            sku: c.sku,
            skuCode: c.sku,
            productId: c.productId,
            name: c.name,
            variantLabel: c.variantLabel,
            hsn: c.hsn,
            unitPriceInr: c.unitPriceInr,
            quantity: c.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not complete order.');
      }

      if (data.gateway === 'razorpay_live' && (window as any).Razorpay) {
        const rzp = new (window as any).Razorpay({
          key: data.razorpayKeyId,
          amount: data.amountPaise,
          currency: 'INR',
          name: 'VANTAGE Desks',
          description: `Order ${data.orderRef}`,
          order_id: data.razorpayOrderId,
          handler: async (resp: any) => {
            await fetch('/api/payments/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({ orderDocId: data.orderDocId, ...resp }),
            });
            setOrderSummary({
              orderRef: data.orderRef,
              zohoInvoiceNumber: data.zohoInvoiceNumber || '',
              totalInclGstInr: grandTotal,
            });
            clearCart();
            setStep('done');
            refreshPublicData();
          },
        });
        rzp.open();
      } else {
        setOrderSummary({
          orderRef: data.orderRef,
          zohoInvoiceNumber: data.zohoInvoiceNumber || '',
          totalInclGstInr: grandTotal,
        });
        clearCart();
        setStep('done');
        refreshPublicData();
      }
    } catch (err: any) {
      setErrMsg(err?.message || 'Order failed. Please retry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs"
      onClick={() => {
        setCartOpen(false);
        if (step === 'done') setStep('cart');
      }}
    >
      <div
        className="w-full max-w-lg bg-[#FAF9F6] border-l border-[#E7E3DC] h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-[#E7E3DC] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#8A5A36]" />
            <h2 className="font-display text-base font-bold text-[#141413]">
              {step === 'cart'
                ? `Your Cart (${cart.reduce((a, b) => a + b.quantity, 0)})`
                : step === 'checkout'
                  ? 'Checkout & GST Invoice'
                  : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setCartOpen(false);
              if (step === 'done') setStep('cart');
            }}
            aria-label="Close cart"
            className="p-2 rounded-full hover:bg-[#F2EFE9] text-[#57534E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 'done' && orderSummary && (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
              <h3 className="font-display text-2xl font-bold text-[#141413]">Order Confirmed</h3>
              <p className="text-xs text-[#57534E] max-w-sm mx-auto">
                Your build has been reserved in inventory and your GST Tax Invoice is ready inside your Orders page.
              </p>
              <div className="p-4 rounded-2xl bg-white border border-[#E7E3DC] text-xs font-mono-spec space-y-1.5 inline-block text-left text-[#141413]">
                <div>Order Ref: <strong>{orderSummary.orderRef}</strong></div>
                {orderSummary.zohoInvoiceNumber && (
                  <div>GST Invoice: <strong className="text-emerald-800">{orderSummary.zohoInvoiceNumber}</strong></div>
                )}
                <div>Total (Incl. 18% GST): <strong>{formatInr(orderSummary.totalInclGstInr)}</strong></div>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setStep('cart');
                    navigate('/orders');
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold cursor-pointer"
                >
                  View Order &amp; Invoice
                </button>
              </div>
            </div>
          )}

          {step === 'cart' && (
            <>
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <ShoppingBag className="w-10 h-10 text-[#A8A29E] mx-auto" />
                  <div className="text-sm font-semibold text-[#141413]">Your cart is empty</div>
                  <p className="text-xs text-[#78716C]">
                    Choose your desktop finish, shape, and modular add-ons in the customizer.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/configure');
                    }}
                    className="px-6 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold cursor-pointer"
                  >
                    Customize Your Desk →
                  </button>
                </div>
              ) : (
                <>
                  {promoEval.appliedPromo && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
                      Bundle savings applied ({promoEval.appliedPromo.code}): −{formatInr(promoEval.discountInr)}
                    </div>
                  )}

                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.uid}
                        className="p-3.5 rounded-2xl bg-white border border-[#E7E3DC] flex gap-3"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#F2EFE9]"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#141413] truncate">{item.name}</div>
                              <div className="text-[11px] text-[#78716C] truncate">{item.variantLabel}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCartItem(item.uid)}
                              aria-label="Remove item"
                              className="text-[#A8A29E] hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <div className="inline-flex items-center gap-1 rounded-full bg-[#F2EFE9] border border-[#E7E3DC] p-0.5">
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.uid, -1)}
                                className="p-1 text-[#57534E] hover:text-[#141413] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-mono-spec px-1.5 text-[#141413]">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.uid, 1)}
                                className="p-1 text-[#57534E] hover:text-[#141413] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="text-xs font-bold text-[#141413]">
                              {formatInr(item.unitPriceInr * item.quantity)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Promo Code Box */}
                  <div className="space-y-1.5 pt-1">
                    <form onSubmit={handleApplyCode} className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                          placeholder="Promo code (e.g. WELCOME2000)"
                          className="w-full pl-9 pr-3 py-2.5 rounded-full bg-white border border-[#D4CEC4] text-xs text-[#141413] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#141413]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-full bg-[#F2EFE9] hover:bg-[#E7E3DC] text-[#141413] text-xs font-semibold cursor-pointer"
                      >
                        Apply
                      </button>
                    </form>
                    {codeFeedback && (
                      <div className={`text-[11px] px-2 ${codeFeedback.ok ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {codeFeedback.text}
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="vantage-checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
              {errMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {errMsg}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-1">Full Name *</label>
                  <input
                    required
                    value={form.clientName}
                    onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                    placeholder={user?.displayName || 'Your Name'}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#D4CEC4] text-xs text-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-1">Phone *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#D4CEC4] text-xs text-[#141413]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-1">Company (Optional)</label>
                  <input
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#D4CEC4] text-xs text-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-1">GSTIN (Optional)</label>
                  <input
                    value={form.gstin}
                    maxLength={15}
                    onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                    placeholder="27AABCU9603R1ZM"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#D4CEC4] text-xs text-[#141413] uppercase font-mono-spec"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-1">Delivery City</label>
                  <select
                    value={form.deliveryCity}
                    onChange={(e) => setForm({ ...form, deliveryCity: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#D4CEC4] text-xs text-[#141413]"
                  >
                    {DELIVERY_CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-1">Billing State</label>
                  <select
                    value={form.billingState}
                    onChange={(e) => setForm({ ...form, billingState: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#D4CEC4] text-xs text-[#141413]"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-[#57534E] mb-1">Delivery Address *</label>
                <textarea
                  required
                  rows={2}
                  value={form.shippingAddress}
                  onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                  placeholder="Floor, building, street, landmark, PIN code"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#D4CEC4] text-xs text-[#141413]"
                />
              </div>

              <div className="space-y-2">
                <div className="text-[11px] text-[#57534E] font-medium">Payment Method</div>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, paymentChoice: 'gateway' })}
                    className={`p-3 rounded-xl border text-left space-y-0.5 text-xs cursor-pointer ${
                      form.paymentChoice === 'gateway'
                        ? 'bg-[#141413] border-[#141413] text-white'
                        : 'bg-white border-[#D4CEC4] text-[#141413]'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <CreditCard className="w-4 h-4" /> UPI / Cards / Netbanking
                    </span>
                    <div className={`text-[11px] pl-6 ${form.paymentChoice === 'gateway' ? 'text-white/75' : 'text-[#78716C]'}`}>
                      {siteSettings.checkoutPublic.mode === 'live'
                        ? 'Instant secured checkout with automated GST invoice'
                        : 'Instant reservation checkout (gateway in test mode)'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, paymentChoice: 'proforma' })}
                    className={`p-3 rounded-xl border text-left text-xs cursor-pointer ${
                      form.paymentChoice === 'proforma'
                        ? 'bg-[#141413] border-[#141413] text-white'
                        : 'bg-white border-[#D4CEC4] text-[#141413]'
                    }`}
                  >
                    <div className="font-semibold">B2B Proforma Invoice / Bank Transfer (NEFT/RTGS)</div>
                    <div className={`text-[11px] ${form.paymentChoice === 'proforma' ? 'text-white/75' : 'text-[#78716C]'}`}>
                      Generates GST Proforma immediately &amp; reserves stock
                    </div>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {step !== 'done' && cart.length > 0 && (
          <div className="p-5 bg-white border-t border-[#E7E3DC] space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal (Excl. GST)</span>
                <span className="text-[#141413] font-medium">{formatInr(rawSubtotal)}</span>
              </div>
              {promoEval.discountInr > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount ({promoEval.appliedPromo?.code})</span>
                  <span>−{formatInr(promoEval.discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#57534E]">
                <span>{form.billingState === 'Rajasthan' ? 'CGST 9% + SGST 9%' : 'IGST 18%'}</span>
                <span className="text-[#141413] font-medium">{formatInr(gstAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#141413] pt-2 border-t border-[#E7E3DC]">
                <span>Total (Incl. 18% GST)</span>
                <span>{formatInr(grandTotal)}</span>
              </div>
            </div>

            <div className="text-[11px] text-[#78716C] text-center">
              Free insured pan-India delivery · 5-year warranty · 18% GST invoice included
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold cursor-pointer"
              >
                Proceed to Checkout →
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 rounded-full border border-[#D4CEC4] text-xs text-[#141413] cursor-pointer"
                >
                  ← Cart
                </button>
                <button
                  type="submit"
                  form="vantage-checkout-form"
                  disabled={busy}
                  className="flex-1 py-3 rounded-full bg-[#141413] hover:bg-[#292524] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  {user ? `Confirm Order · ${formatInr(grandTotal)}` : `Sign In & Confirm · ${formatInr(grandTotal)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
