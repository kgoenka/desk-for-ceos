import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  ExternalLink,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { formatInr } from '../config/brand';

export const LayoutChrome: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const {
    brand,
    siteSettings,
    user,
    isAdmin,
    authErrorHint,
    signIn,
    signOut,
  } = useSite();

  const {
    includeGst,
    setIncludeGst,
    cart,
    setCartOpen,
    privacyToastDismissed,
    dismissPrivacyToast,
  } = useWorkspaceStore();

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);
  const cartSubtotal = cart.reduce((acc, i) => acc + i.unitPriceInr * i.quantity, 0);

  const navItems = [
    {
      num: '01',
      title: 'The Collection — Desks, Instruments & Chairs',
      sub: 'Chatush · Sthapatya · Upakarana · Simhasana',
      to: '/#products',
    },
    {
      num: '02',
      title: 'Bespoke Desk & Leadership Fleet Commissions',
      sub: 'Custom cabin proportions & 3–50 workstation leadership floors',
      to: '/bespoke-desks',
    },
    {
      num: '03',
      title: 'Indian Timber, Brass & Karkhana Craft',
      sub: 'Sitapura 5-axis CNC, Jamnagar C36000 brass & Kanpur saddlery',
      to: '/about',
    },
    {
      num: '04',
      title: 'Master INR Price & 18% GST Schedule',
      sub: 'HSN 940330 & 940130 B2B Input Tax Credit schedule + CSV',
      to: '/price-list',
    },
    {
      num: '05',
      title: 'Studio, Karkhana & Executive Concierge',
      sub: 'Tilak Nagar & Sitapura, Jaipur · Nationwide white-glove delivery',
      to: '/contact',
    },
  ];

  const handleNavClick = (to: string) => {
    setDrawerOpen(false);
    if (to === '/#products') {
      if (pathname === '/') {
        document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate('/#products');
      }
    } else {
      navigate(to);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const standaloneUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Top Announcement Ribbon */}
      {siteSettings.theme.showAnnouncementBar && brand.announcementBar && (
        <div className="no-print bg-[#131210] text-[#ECE6D9] px-4 py-2 text-[11px] font-mono-spec tracking-wider uppercase border-b border-white/10">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>{brand.announcementBar}</span>
            <span className="text-[#C59B57] hidden sm:inline">
              HSN {brand.hsnDesksAndAccessories} &amp; {brand.hsnChairs} · B2B GST ITC
            </span>
          </div>
        </div>
      )}

      {/* Embedded Preview Sign-in Helper Banner when triggered */}
      {authErrorHint === 'popup-fallback' && (
        <div
          role="alert"
          className="no-print bg-[#FFF8E1] border-b border-[#9E7B42] px-4 py-2.5 text-xs text-[#181614] flex flex-wrap items-center justify-between gap-3"
        >
          <span>
            Google Sign-In popups may be restricted inside embedded preview frames. Open the live
            standalone tab to sign in cleanly:
          </span>
          <a
            href={standaloneUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#181614] text-[#FAF8F3] font-mono-spec text-[11px] uppercase tracking-wider"
          >
            Open in Browser to Sign In <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Sticky Minimalist Architectural Header */}
      <header className="no-print sticky top-0 z-40 backdrop-blur-md bg-[var(--bg-canvas)]/92 border-b hairline-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand Wordmark */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 bg-[#181614] text-[#FAF8F3] flex items-center justify-center font-mono-spec text-xs tracking-tighter border border-[#9E7B42]/60">
              DFC
            </div>
            <div>
              <div className="font-display text-xl sm:text-2xl font-medium leading-none tracking-tight">
                {brand.brandName}
              </div>
              <div className="text-[10px] font-mono-spec uppercase tracking-widest text-[var(--ink-tertiary)] hidden sm:block">
                {brand.workshopName} · Jaipur
              </div>
            </div>
          </Link>

          {/* Center Desktop Pillar Shortcuts */}
          <nav className="hidden xl:flex items-center gap-5 text-xs font-medium text-[var(--ink-secondary)]">
            <Link to="/product/chatush" className="hover:text-[var(--ink-primary)] transition">
              01 Chatush
            </Link>
            <Link to="/product/sthapatya" className="hover:text-[var(--ink-primary)] transition">
              02 Sthapatya
            </Link>
            <Link to="/product/vistara" className="hover:text-[var(--ink-primary)] transition">
              03 Vistara
            </Link>
            <Link to="/product/vyuh" className="hover:text-[var(--ink-primary)] transition">
              04 Vyuh
            </Link>
            <Link to="/product/upakarana" className="hover:text-[var(--ink-primary)] transition">
              05 Upakarana
            </Link>
            <Link to="/product/simhasana" className="hover:text-[var(--ink-primary)] transition">
              06 Simhasana
            </Link>
          </nav>

          {/* Right Action Controls: Live GST Toggle, Orders, Admin OS, Cart BOM, 01-05 Drawer */}
          <div className="flex items-center gap-2">
            {/* Live INR Excl. / Incl. 18% GST Corporate Toggle */}
            <button
              type="button"
              onClick={() => setIncludeGst(!includeGst)}
              className="px-2.5 py-1.5 text-[11px] font-mono-spec border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] transition cursor-pointer"
              title="Toggle B2B Excl. GST vs Incl. 18% GST pricing across all configurators"
            >
              <span className="text-[#9E7B42] font-semibold">₹</span>{' '}
              {includeGst ? 'INCL. 18% GST' : 'EXCL. GST'}
            </button>

            {/* Admin Panel Pill */}
            <Link
              to="/admin"
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono-spec border transition ${
                isAdmin
                  ? 'bg-[#9E7B42] text-white border-[#9E7B42]'
                  : 'bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hairline-border hover:border-[#9E7B42]'
              }`}
              title="Website Admin Panel & Integrations OS"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>

            {/* My Commissions / Sign In */}
            {user ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  to="/orders"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono-spec border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42]"
                  title="Saved 3D Builds, Orders & GST Invoices"
                >
                  <Package className="w-3.5 h-3.5 text-[#9E7B42]" />
                  <span>Orders</span>
                </Link>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="p-1.5 border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] cursor-pointer"
                  title={`Signed in as ${user.email} · Sign out`}
                >
                  <LogOut className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => signIn().catch(() => {})}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono-spec border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-[#9E7B42]" />
                <span>Sign In</span>
              </button>
            )}

            {/* Unified Workspace Commission Cart Button */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec hover:bg-[#2E2A25] transition cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#C59B57]" />
              <span>{cartCount}</span>
              {cartCount > 0 && (
                <span className="hidden lg:inline text-[#C59B57]">
                  · {formatInr(cartSubtotal, includeGst)}
                </span>
              )}
            </button>

            {/* Full-Viewport Numbered Drawer Trigger */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open numbered navigation drawer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
              <span className="text-[11px] font-mono-spec hidden sm:inline">INDEX</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Viewport Numbered Navigation Drawer (01–05) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-[#131210] text-[#F5F1E8] overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 flex flex-col min-h-screen justify-between">
            <div className="flex items-center justify-between border-b border-white/15 pb-5">
              <div>
                <div className="font-display text-2xl text-[#FAF8F3]">{brand.brandName}</div>
                <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
                  {brand.workshopName} · Architectural Index 01–05
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-2 px-3 py-1.5 border border-white/20 text-xs font-mono-spec hover:border-[#9E7B42] cursor-pointer"
              >
                CLOSE <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-10">
              <div className="lg:col-span-8 divide-y divide-white/10 border-y border-white/10">
                {navItems.map((item) => (
                  <button
                    key={item.num}
                    type="button"
                    onClick={() => handleNavClick(item.to)}
                    className="w-full text-left py-6 flex items-start justify-between gap-4 group hover:pl-3 transition-all cursor-pointer"
                  >
                    <div className="flex items-baseline gap-5">
                      <span className="font-mono-spec text-sm text-[#9E7B42]">{item.num}</span>
                      <div>
                        <div className="font-display text-2xl sm:text-4xl text-[#FAF8F3] group-hover:text-[#C59B57] transition">
                          {item.title}
                        </div>
                        <div className="text-xs text-[#A9A195] mt-1">{item.sub}</div>
                      </div>
                    </div>
                    <ArrowUpRight className="w-5 h-5 text-[#9E7B42] shrink-0 mt-2" />
                  </button>
                ))}
              </div>

              <div className="lg:col-span-4 flex flex-col justify-between bg-[#1B1916] border border-white/10 p-6">
                <div className="space-y-4">
                  <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
                    Direct Configurators &amp; Portals
                  </div>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/chatush')}
                      className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      01 · Chatush Modular Desk 3D Builder →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/sthapatya')}
                      className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      02 · Sthapatya Parametric Monolith 3D →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/vistara')}
                      className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      03 · Vistara Telescopic Wing Desk 3D →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/vyuh')}
                      className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      04 · Vyuh Compact Vertical Jali 3D →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/upakarana')}
                      className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      05 · Upakarana Desktop Instruments 3D →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/simhasana')}
                      className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      06 · Simhasana Executive Chairs 3D →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/orders')}
                      className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      Saved 3D Builds, Orders &amp; GST Invoices →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/admin')}
                      className="text-left px-3 py-2 bg-[#9E7B42]/20 hover:bg-[#9E7B42]/30 border border-[#9E7B42]/60 text-[#F5E6C8] cursor-pointer"
                    >
                      Website Admin Panel &amp; Integrations OS →
                    </button>
                  </div>
                </div>

                <div className="mt-8 pt-5 border-t border-white/10 text-xs text-[#A9A195] space-y-1.5">
                  <div className="font-mono-spec text-[#FAF8F3]">{brand.conciergePhone}</div>
                  <div>{brand.conciergeEmail}</div>
                  <div>{brand.studioAddress}</div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/15 pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-spec text-[#8A8277]">
              <span>{brand.taxSpec}</span>
              <span>White-Glove Delivery: {brand.deliveryMetros.join(' · ')}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Route Viewport */}
      <main className="flex-1">{children}</main>

      {/* Deep Deccan Basalt Architectural Footer */}
      <footer className="no-print bg-[#131210] text-[#ECE6D9] border-t border-white/10 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
            <div className="lg:col-span-4 space-y-4">
              <div className="font-display text-3xl text-[#FAF8F3]">{brand.brandName}</div>
              <p className="text-sm text-[#B5ADA2] leading-relaxed">{brand.tagline}</p>
              <div className="text-[11px] font-mono-spec text-[#9E7B42] uppercase tracking-wider">
                100% Executive Desks · Desktop Instruments · Command Seating
              </div>
            </div>

            <div className="lg:col-span-3 space-y-2.5 text-sm">
              <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42] mb-3">
                The 4-Pillar Collection
              </div>
              <div>
                <Link to="/product/chatush" className="text-[#D5CEC3] hover:text-white">
                  01 · Chatush Modular Desk System
                </Link>
              </div>
              <div>
                <Link to="/product/sthapatya" className="text-[#D5CEC3] hover:text-white">
                  02 · Sthapatya Proportioned Monolith
                </Link>
              </div>
              <div>
                <Link to="/product/upakarana" className="text-[#D5CEC3] hover:text-white">
                  03 · Upakarana Desktop Instruments
                </Link>
              </div>
              <div>
                <Link to="/product/simhasana" className="text-[#D5CEC3] hover:text-white">
                  04 · Simhasana Command Seating
                </Link>
              </div>
              <div>
                <Link to="/bespoke-desks" className="text-[#D5CEC3] hover:text-white">
                  Bespoke Cabin &amp; Fleet Commissions
                </Link>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-2.5 text-sm">
              <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42] mb-3">
                Atelier &amp; Governance
              </div>
              <div>
                <Link to="/about" className="text-[#D5CEC3] hover:text-white">
                  The Jaipur Karkhana
                </Link>
              </div>
              <div>
                <Link to="/price-list" className="text-[#D5CEC3] hover:text-white">
                  Master INR &amp; GST Schedule
                </Link>
              </div>
              <div>
                <Link to="/orders" className="text-[#D5CEC3] hover:text-white">
                  My Commissions &amp; Invoices
                </Link>
              </div>
              <div>
                <Link to="/contact" className="text-[#D5CEC3] hover:text-white">
                  Studio &amp; Concierge
                </Link>
              </div>
              <div>
                <Link to="/privacy" className="text-[#D5CEC3] hover:text-white">
                  Zero-Cookie &amp; DPDP Policy
                </Link>
              </div>
              <div>
                <Link to="/admin" className="text-[#C59B57] hover:text-white">
                  Website Admin OS
                </Link>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-3 text-xs text-[#B5ADA2]">
              <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
                Jaipur Studio &amp; Karkhana
              </div>
              <div>
                <strong className="text-[#FAF8F3]">Tasting Studio:</strong> {brand.studioAddress}
              </div>
              <div>
                <strong className="text-[#FAF8F3]">5-Axis Karkhana:</strong> {brand.workshopAddress}
              </div>
              <div className="font-mono-spec text-[#FAF8F3]">
                {brand.conciergePhone} · {brand.conciergeEmail}
              </div>
              <div>{brand.workingHours}</div>
            </div>
          </div>

          <div className="pt-8 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono-spec text-[#8A8277]">
            <div>
              © {new Date().getFullYear()} {brand.legalFooter.entity} · GSTIN:{' '}
              {brand.legalFooter.gstin} · Udyam: {brand.legalFooter.udyam}
            </div>
            <div>{brand.taxSpec}</div>
          </div>
        </div>
      </footer>

      {/* Bottom-Left Zero-Cookie First-Party Privacy Toast */}
      {!privacyToastDismissed && (
        <div className="no-print fixed bottom-4 left-4 z-30 max-w-sm bg-[#FAF8F3] text-[#181614] border border-black/15 shadow-xl p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#9E7B42] shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              <div className="font-mono-spec text-[10px] uppercase tracking-wider text-[var(--ink-primary)] font-semibold mb-1">
                Zero-Cookie First-Party Architecture
              </div>
              {brand.privacyNotice}
              <div className="mt-2.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={dismissPrivacyToast}
                  className="px-2.5 py-1 bg-[#181614] text-[#FAF8F3] font-mono-spec text-[10px] uppercase tracking-wider cursor-pointer"
                >
                  Acknowledge
                </button>
                <Link
                  to="/privacy"
                  className="text-[11px] font-mono-spec underline text-[var(--ink-primary)]"
                >
                  DPDP Policy
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Right WhatsApp Executive Concierge Deep-Link */}
      {siteSettings.featureFlags.enableWhatsAppConcierge && brand.whatsAppNumber && (
        <a
          href={`https://wa.me/${brand.whatsAppNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
            `Namaste ${brand.brandName} Concierge — I would like to discuss an executive desk / seating commission.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="no-print fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#181614] text-[#FAF8F3] border border-[#9E7B42] shadow-lg text-xs font-mono-spec hover:bg-[#2A2622] transition"
        >
          <MessageCircle className="w-4 h-4 text-[#C59B57]" />
          <span className="hidden sm:inline">WhatsApp Concierge</span>
        </a>
      )}
    </div>
  );
};
