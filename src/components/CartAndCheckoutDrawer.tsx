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
  parseProductVariants,
} from '../data/vantageTypes';

export const CartAndCheckoutDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { productsById, promotions, siteSettings, user, signIn, refreshPublicData } = useSite();
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeCartItem,
    addCartItem,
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

  const upsellIds = ['maglink-bundle-xl', 'maghook-headphone', 'chromastrip-rgb'].filter(
    (id) => !cart.some((c) => c.productId === id) && productsById[id]
  );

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
        text: `${found.code} unlocks at ${formatInr(found.minSpendInr)} subtotal (add ${formatInr(found.minSpendInr - rawSubtotal)} more).`,
      });
    } else {
      setCodeFeedback({
        ok: true,
        text: `Code ${found.code} applied — best eligible savings active.`,
      });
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
          name: 'VANTAGE Metal Desks',
          description: `Order ${data.orderRef}`,
          order_id: data.razorpayOrderId,
          handler: async (resp: any) => {
            await fetch('/api/payments/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                orderDocId: data.orderDocId,
                ...resp,
              }),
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
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
      onClick={() => {
        setCartOpen(false);
        if (step === 'done') setStep('cart');
      }}
    >
      <div
        className="w-full max-w-lg bg-[#0E1218] border-l border-white/10 h-full flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#E11D48]" />
            <h2 className="font-display text-lg font-bold text-white">
              {step === 'cart'
                ? `Your Setup Cart (${cart.reduce((a, b) => a + b.quantity, 0)})`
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
            className="p-2 rounded-full hover:bg-white/10 text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 'done' && orderSummary && (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
              <h3 className="font-display text-2xl font-bold text-white">Setup Order Locked In</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Inventory has been reserved immediately. View your dispatch progress and GST Tax Invoice anytime in your Orders portal.
              </p>
              <div className="p-4 rounded-2xl bg-[#141923] border border-white/10 text-xs font-mono-spec space-y-1.5 inline-block text-left">
                <div>Order Ref: <strong className="text-white">{orderSummary.orderRef}</strong></div>
                {orderSummary.zohoInvoiceNumber && (
                  <div>GST Invoice: <strong className="text-emerald-300">{orderSummary.zohoInvoiceNumber}</strong></div>
                )}
                <div>Total (Incl. 18% GST): <strong className="text-white">{formatInr(orderSummary.totalInclGstInr)}</strong></div>
              </div>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setStep('cart');
                    navigate('/orders');
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#E11D48] text-white text-xs font-semibold cursor-pointer"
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
                  <ShoppingBag className="w-10 h-10 text-slate-600 mx-auto" />
                  <div className="text-sm font-medium text-slate-300">Your cart is empty</div>
                  <p className="text-xs text-slate-500">
                    Build your custom VANTAGE APEX Pro setup or browse modular magnetic add-ons.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/configure');
                    }}
                    className="px-6 py-2.5 rounded-full bg-[#E11D48] text-white text-xs font-semibold cursor-pointer"
                  >
                    Build Your Desk →
                  </button>
                </div>
              ) : (
                <>
                  {/* Spend Tier Progress */}
                  {promoEval.nextTier ? (
                    <div className="p-3.5 rounded-2xl bg-[#1A0D13] border border-[#E11D48]/30 text-xs space-y-2">
                      <div className="flex justify-between text-slate-200">
                        <span>
                          Add <strong className="text-white">{formatInr(promoEval.amountToNextTier)}</strong> more to unlock{' '}
                          <strong className="text-rose-300">{formatInr(promoEval.nextTier.discountValue)} OFF</strong>
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[#E11D48] transition-all"
                          style={{
                            width: `${Math.min(100, Math.round((rawSubtotal / promoEval.nextTier.minSpendInr) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : promoEval.appliedPromo ? (
                    <div className="p-3.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 text-xs text-emerald-300 font-medium">
                      Unlocked {promoEval.appliedPromo.code}: Saving {formatInr(promoEval.discountInr)}!
                    </div>
                  ) : null}

                  {/* Line Items */}
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.uid}
                        className="p-3.5 rounded-2xl bg-[#141923] border border-white/10 flex gap-3"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 bg-black/40"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">{item.name}</div>
                              <div className="text-[11px] text-slate-400 truncate">{item.variantLabel}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCartItem(item.uid)}
                              className="text-slate-500 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <div className="inline-flex items-center gap-1 rounded-full bg-black/40 border border-white/10 p-0.5">
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.uid, -1)}
                                className="p-1 text-slate-300 hover:text-white cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-mono-spec px-1.5 text-white">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.uid, 1)}
                                className="p-1 text-slate-300 hover:text-white cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="text-right">
                              <div className="text-xs font-bold text-white">
                                {formatInr(item.unitPriceInr * item.quantity)}
                              </div>
                              {item.compareAtPriceInr && item.compareAtPriceInr > item.unitPriceInr && (
                                <div className="text-[10px] text-slate-500 line-through">
                                  {formatInr(item.compareAtPriceInr * item.quantity)}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Cable-routing upsells */}
                  {upsellIds.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <div className="text-xs font-semibold text-slate-300">Complete Your Cable Routing</div>
                      <div className="space-y-2">
                        {upsellIds.map((pid) => {
                          const p = productsById[pid];
                          const v = parseProductVariants(p)[0];
                          if (!v) return null;
                          return (
                            <div
                              key={pid}
                              className="p-3 rounded-xl bg-[#11151C] border border-white/8 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-white truncate">{p.name}</div>
                                <div className="text-[11px] text-rose-300">
                                  Bundle {formatInr(v.bundlePriceInr)}
                                  <span className="text-slate-500 line-through ml-1.5">
                                    {formatInr(v.priceInr)}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  addCartItem({
                                    productId: p.id,
                                    sku: v.sku,
                                    name: p.name,
                                    variantLabel: v.label,
                                    category: p.category,
                                    image: p.image,
                                    hsn: p.hsn,
                                    unitPriceInr: v.bundlePriceInr,
                                    compareAtPriceInr: v.priceInr,
                                    quantity: 1,
                                    weightKg: v.weightKg,
                                    bundleSource: 'cart-upsell',
                                  })
                                }
                                className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                              >
                                + Add
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Promo Code Box */}
                  <div className="space-y-1.5 pt-2">
                    <form onSubmit={handleApplyCode} className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                          placeholder="Promo code (e.g. WELCOME2000)"
                          className="w-full pl-9 pr-3 py-2.5 rounded-full bg-black/40 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E11D48]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                      >
                        Apply
                      </button>
                    </form>
                    {codeFeedback && (
                      <div
                        className={`text-[11px] px-2 ${
                          codeFeedback.ok ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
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
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                  {errMsg}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.clientName}
                    onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                    placeholder={user?.displayName || 'Your Name'}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#141923] border border-white/12 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Phone / WhatsApp *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#141923] border border-white/12 text-xs text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Company Name (Optional)</label>
                  <input
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#141923] border border-white/12 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">GSTIN for ITC (Optional)</label>
                  <input
                    value={form.gstin}
                    maxLength={15}
                    onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                    placeholder="27AABCU9603R1ZM"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#141923] border border-white/12 text-xs text-white uppercase font-mono-spec"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Delivery City</label>
                  <select
                    value={form.deliveryCity}
                    onChange={(e) => setForm({ ...form, deliveryCity: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#141923] border border-white/12 text-xs text-white"
                  >
                    {DELIVERY_CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Billing State (GST)</label>
                  <select
                    value={form.billingState}
                    onChange={(e) => setForm({ ...form, billingState: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#141923] border border-white/12 text-xs text-white"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Delivery Address *</label>
                <textarea
                  required
                  rows={2}
                  value={form.shippingAddress}
                  onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                  placeholder="Floor, building, street, landmark, PIN code"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#141923] border border-white/12 text-xs text-white"
                />
              </div>

              <div className="space-y-2 pt-1">
                <div className="text-[11px] text-slate-400 font-medium">Payment Method</div>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, paymentChoice: 'gateway' })}
                    className={`p-3 rounded-xl border text-left space-y-0.5 text-xs cursor-pointer ${
                      form.paymentChoice === 'gateway'
                        ? 'bg-[#E11D48]/12 border-[#E11D48] text-white'
                        : 'bg-[#141923] border-white/10 text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <CreditCard className="w-4 h-4 text-rose-400" />
                      UPI / Cards / Netbanking
                    </span>
                    <div className="text-[11px] text-slate-400 pl-6">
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
                        ? 'bg-[#E11D48]/12 border-[#E11D48] text-white'
                        : 'bg-[#141923] border-white/10 text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">B2B Proforma Invoice / Bank Transfer (NEFT/RTGS)</div>
                    <div className="text-[11px] text-slate-400">Generates GST Proforma immediately &amp; reserves stock</div>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals */}
        {step !== 'done' && cart.length > 0 && (
          <div className="p-5 bg-[#0A0D12] border-t border-white/10 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal (Excl. GST)</span>
                <span className="text-slate-200">{formatInr(rawSubtotal)}</span>
              </div>
              {promoEval.discountInr > 0 && (
                <div className="flex justify-between text-emerald-400 font-medium">
                  <span>Promo Discount ({promoEval.appliedPromo?.code})</span>
                  <span>−{formatInr(promoEval.discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>
                  {form.billingState === 'Rajasthan' ? 'CGST 9% + SGST 9%' : 'IGST 18%'}
                </span>
                <span className="text-slate-200">{formatInr(gstAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-white/10">
                <span>Total (Incl. 18% GST)</span>
                <span>{formatInr(grandTotal)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold cursor-pointer"
              >
                Proceed to Checkout →
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 rounded-full border border-white/15 text-xs text-slate-200 cursor-pointer"
                >
                  ← Cart
                </button>
                <button
                  type="submit"
                  form="vantage-checkout-form"
                  disabled={busy}
                  className="flex-1 py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
