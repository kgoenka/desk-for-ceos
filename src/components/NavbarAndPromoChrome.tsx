import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  Copy,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import { formatInr } from '../data/vantageTypes';

export const NavbarAndPromoChrome: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const {
    brand,
    promotions,
    user,
    isAdmin,
    signIn,
    signOut,
  } = useSite();

  const {
    cart,
    setCartOpen,
    includeGst,
    setIncludeGst,
    offersDrawerOpen,
    setOffersDrawerOpen,
    promoCode,
    setPromoCode,
  } = useSetupStore();

  const [mobileMenu, setMobileMenu] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [nlEmail, setNlEmail] = useState('');
  const [nlStatus, setNlStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [nlBusy, setNlBusy] = useState(false);

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenu(false);
        setOffersDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOffersDrawerOpen]);

  const handleCopyAndApply = (code: string) => {
    setPromoCode(code);
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nlEmail.trim()) return;
    setNlBusy(true);
    setNlStatus(null);
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: nlEmail.trim(), source: 'footer' }),
      });
      const data = await res.json();
      if (data.ok) {
        setNlStatus({ ok: true, text: data.message });
        setPromoCode(data.promoCode || 'WELCOME2000');
        setNlEmail('');
      } else {
        setNlStatus({ ok: false, text: data.error || 'Could not subscribe.' });
      }
    } catch {
      setNlStatus({ ok: false, text: 'Network error. Please try again.' });
    } finally {
      setNlBusy(false);
    }
  };

  const navLinks = [
    { label: 'APEX Pro', to: '/' },
    { label: 'Build Your Desk', to: '/configure' },
    { label: 'Add-Ons', to: '/accessories' },
    { label: 'AERO X Chair', to: '/chairs' },
    { label: 'Compare', to: '/compare' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Clean Single-Row Dark Glass Navigation */}
      <header className="no-print sticky top-0 z-40 bg-[#090B0E]/92 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-[#E11D48] text-white flex items-center justify-center font-display font-bold text-sm shadow-lg shadow-rose-900/40">
              V
            </span>
            <div className="leading-none">
              <div className="font-display text-lg font-bold tracking-wider text-white">
                {brand.brandName}
              </div>
              <div className="text-[10px] tracking-[0.2em] text-slate-400 uppercase mt-0.5">
                Metal Desks
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((lnk) => {
              const active =
                lnk.to === '/'
                  ? pathname === '/' || pathname === '/pages/vantage-apex-pro'
                  : pathname.startsWith(lnk.to);
              return (
                <Link
                  key={lnk.to}
                  to={lnk.to}
                  className={`px-3.5 py-2 rounded-full text-xs font-medium transition ${
                    active
                      ? 'bg-white/12 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/6'
                  }`}
                >
                  {lnk.label}
                </Link>
              );
            })}
            <Link
              to="/orders"
              className={`px-3.5 py-2 rounded-full text-xs font-medium transition ${
                pathname.startsWith('/orders')
                  ? 'bg-white/12 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-white/6'
              }`}
            >
              Orders
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                  pathname.startsWith('/admin')
                    ? 'bg-[#E11D48]/20 text-rose-300 border border-[#E11D48]/40'
                    : 'text-rose-300/80 hover:text-rose-200 hover:bg-rose-500/10'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Admin
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => signOut()}
                title={`Signed in as ${user.email} — click to sign out`}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/12 bg-white/5 text-xs text-slate-200 hover:bg-white/10 transition cursor-pointer"
              >
                <span className={`w-2 h-2 rounded-full ${isAdmin ? 'bg-rose-400' : 'bg-emerald-400'}`} />
                <span className="max-w-[96px] truncate">{user.displayName?.split(' ')[0] || 'Account'}</span>
                <LogOut className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signIn().catch(() => {})}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign in
              </button>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open setup cart"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold transition shadow-lg shadow-rose-950/50 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cart</span>
              <span className="px-1.5 py-0.5 rounded-full bg-black/25 text-[11px] font-mono-spec">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-full border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
          onClick={() => setMobileMenu(false)}
        >
          <div
            className="w-full max-w-xs bg-[#0E1218] border-l border-white/10 h-full p-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-lg text-white">{brand.brandName}</span>
                <button
                  type="button"
                  onClick={() => setMobileMenu(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-full hover:bg-white/10 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1">
                {navLinks.map((lnk) => (
                  <button
                    key={lnk.to}
                    type="button"
                    onClick={() => {
                      setMobileMenu(false);
                      navigate(lnk.to);
                    }}
                    className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/8 cursor-pointer"
                  >
                    {lnk.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenu(false);
                    navigate('/orders');
                  }}
                  className="w-full text-left px-4 py-3 rounded-xl text-sm text-slate-300 hover:bg-white/8 cursor-pointer"
                >
                  Orders &amp; Saved Builds
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenu(false);
                    navigate('/support');
                  }}
                  className="w-full text-left px-4 py-3 rounded-xl text-sm text-slate-300 hover:bg-white/8 cursor-pointer"
                >
                  Assembly &amp; Warranty
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenu(false);
                      navigate('/admin');
                    }}
                    className="w-full text-left px-4 py-3 rounded-xl text-sm text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                  >
                    Admin Panel
                  </button>
                )}
              </div>
            </div>
            <div className="space-y-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setIncludeGst(!includeGst)}
                className="w-full py-2 rounded-full border border-white/15 text-xs text-slate-200 cursor-pointer"
              >
                Pricing: {includeGst ? 'Including 18% GST' : 'Excluding GST'}
              </button>
              {user ? (
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="w-full py-2 rounded-full bg-white/10 text-xs text-slate-200 cursor-pointer"
                >
                  Sign out ({user.email})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => signIn().catch(() => {})}
                  className="w-full py-2.5 rounded-full bg-[#E11D48] text-white text-xs font-semibold cursor-pointer"
                >
                  Sign in with Google
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Offers & Bundle Tiers Drawer */}
      {offersDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
          onClick={() => setOffersDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#0E1218] border-l border-white/10 h-full p-6 overflow-y-auto flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#E11D48]" />
                <h2 className="font-display text-lg font-bold text-white">Bundle Savings &amp; Codes</h2>
              </div>
              <button
                type="button"
                onClick={() => setOffersDrawerOpen(false)}
                aria-label="Close offers drawer"
                className="p-2 rounded-full hover:bg-white/10 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#1A0D13] border border-[#E11D48]/30 space-y-1.5 text-xs">
              <div className="font-semibold text-rose-300">Direct-to-Desk Pricing</div>
              <p className="text-slate-300 leading-relaxed">
                Buying direct removes retail distributor markups. Setup spend-tier savings apply automatically inside the Desk Configurator and Cart.
              </p>
            </div>

            <div className="space-y-3">
              {promotions.filter((p) => p.active).map((p) => {
                const isApplied = promoCode === p.code;
                return (
                  <div
                    key={p.id}
                    className={`p-4 rounded-2xl border space-y-2.5 ${
                      isApplied
                        ? 'bg-[#E11D48]/10 border-[#E11D48]/60'
                        : 'bg-[#141923] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">
                          {p.discountType === 'percent'
                            ? `${p.discountValue}% OFF`
                            : `Save ${formatInr(p.discountValue)}`}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">{p.label}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-slate-200">
                        {p.autoApply ? 'AUTO' : 'CODE'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-mono-spec text-xs px-2.5 py-1 rounded bg-black/50 border border-white/10 text-rose-300">
                        {p.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyAndApply(p.code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#090B0E] text-xs font-semibold hover:bg-slate-200 transition cursor-pointer"
                      >
                        {copiedCode === p.code ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" /> Applied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> {isApplied ? 'Active' : 'Apply Code'}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setOffersDrawerOpen(false);
                navigate('/configure');
              }}
              className="mt-auto w-full py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold cursor-pointer"
            >
              Build Your Desk Setup →
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Refined Architectural Footer */}
      <footer className="no-print bg-[#06070A] border-t border-white/10 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
          {/* Quiet Newsletter Invitation */}
          <div className="rounded-3xl bg-gradient-to-r from-[#131720] via-[#171219] to-[#131720] border border-white/10 p-6 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
                <Sparkles className="w-3.5 h-3.5" /> Studio Dispatch
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                ₹2,000 off your first VANTAGE setup
              </h3>
              <p className="text-xs sm:text-sm text-slate-400">
                Receive code <strong className="text-white">WELCOME2000</strong> plus early access to limited FluxPad™ editions and new magnetic hardware drops.
              </p>
            </div>
            <form onSubmit={handleNewsletter} className="w-full lg:w-auto flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={nlEmail}
                onChange={(e) => setNlEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full sm:w-72 px-4 py-3 rounded-full bg-black/50 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E11D48]"
              />
              <button
                type="submit"
                disabled={nlBusy}
                className="px-6 py-3 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-60"
              >
                {nlBusy ? 'Sending...' : 'Unlock Code'}
              </button>
            </form>
          </div>
          {nlStatus && (
            <div
              className={`-mt-6 px-4 py-2.5 rounded-xl text-xs font-medium ${
                nlStatus.ok
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              }`}
            >
              {nlStatus.text}
            </div>
          )}

          {/* Footer Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-[#E11D48] text-white flex items-center justify-center font-display font-bold text-xs">
                  V
                </span>
                <span className="font-display text-lg font-bold text-white tracking-wider">
                  {brand.brandName}
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xs">{brand.tagline}</p>
              <div className="text-xs text-slate-500 pt-1">{brand.workingHours}</div>
            </div>

            <div className="lg:col-span-2 space-y-2 text-xs">
              <div className="font-semibold text-white mb-3">Desks</div>
              {[
                ['VANTAGE APEX Pro', '/configure/vantage-apex-pro'],
                ['VANTAGE CORE Evo', '/configure/vantage-core-evo'],
                ['VANTAGE MONO Metal', '/configure/vantage-mono-metal'],
                ['Compare All Desks', '/compare'],
              ].map(([label, to]) => (
                <div key={to}>
                  <Link to={to} className="text-slate-400 hover:text-white transition">
                    {label}
                  </Link>
                </div>
              ))}
            </div>

            <div className="lg:col-span-3 space-y-2 text-xs">
              <div className="font-semibold text-white mb-3">Modular Ecosystem</div>
              {[
                ['FluxPad™ Magnetic Desk Mats', '/accessories?cat=FluxPad'],
                ['OrbitArm™ Monitor Arms', '/accessories?cat=Monitor'],
                ['VaultMount™ & Risers', '/accessories?cat=Mounts'],
                ['MagLink™ Cable & RGB', '/accessories?cat=Cable'],
                ['VANTAGE AERO X Chair', '/chairs'],
              ].map(([label, to]) => (
                <div key={to}>
                  <Link to={to} className="text-slate-400 hover:text-white transition">
                    {label}
                  </Link>
                </div>
              ))}
            </div>

            <div className="lg:col-span-3 space-y-2 text-xs text-slate-400">
              <div className="font-semibold text-white mb-3">Studio &amp; Support</div>
              <div>{brand.studioAddress}</div>
              <div className="text-white font-medium pt-1">{brand.conciergePhone}</div>
              <div>{brand.conciergeEmail}</div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/support" className="hover:text-white">Assembly &amp; Warranty</Link>
                <Link to="/orders" className="hover:text-white">Orders &amp; Invoices</Link>
                <Link to="/privacy" className="hover:text-white">Privacy &amp; Terms</Link>
                <Link to="/admin" className="text-slate-500 hover:text-rose-300">Admin</Link>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-[11px] text-slate-500">
            <div>
              © {new Date().getFullYear()} {brand.legalEntity} · GSTIN: {brand.gstin}
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setIncludeGst(!includeGst)}
                className="text-slate-400 hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Display prices: {includeGst ? 'Incl. 18% GST' : 'Excl. GST'}
              </button>
              <span>{brand.taxSpec}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
