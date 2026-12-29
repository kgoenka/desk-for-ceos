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
      title: 'Desks & Chairs',
      sub: '4 desk styles, matching accessories & ergonomic chairs',
      to: '/#products',
    },
    {
      num: '02',
      title: 'Custom Sizes & Team Orders',
      sub: 'Need a special size, corner desk, or 3+ desks for your office?',
      to: '/bespoke-desks',
    },
    {
      num: '03',
      title: 'Our Jaipur Workshop',
      sub: 'Real Indian wood, solid brass & how we build your desk',
      to: '/about',
    },
    {
      num: '04',
      title: 'Price List (with GST)',
      sub: 'Simple INR price list with 18% GST breakdown & CSV download',
      to: '/price-list',
    },
    {
      num: '05',
      title: 'Contact & Jaipur Studio',
      sub: 'Book a video call, request wood samples, or visit us',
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
      {/* Top Announcement Bar */}
      {siteSettings.theme.showAnnouncementBar && brand.announcementBar && (
        <div className="no-print bg-[#131210] text-[#ECE6D9] px-4 py-2 text-xs text-center border-b border-white/10">
          <div className="max-w-7xl mx-auto">{brand.announcementBar}</div>
        </div>
      )}

      {/* Embedded Preview Sign-in Helper Banner when triggered */}
      {authErrorHint === 'popup-fallback' && (
        <div
          role="alert"
          className="no-print bg-[#FFF8E1] border-b border-[#9E7B42] px-4 py-2.5 text-xs text-[#181614] flex flex-wrap items-center justify-between gap-3"
        >
          <span>
            Google Sign-In popups may be restricted inside embedded preview frames. Open in a new
            browser tab to sign in:
          </span>
          <a
            href={standaloneUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#181614] text-[#FAF8F3] text-xs font-medium"
          >
            Open in Browser <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Clean Sticky Header */}
      <header className="no-print sticky top-0 z-40 backdrop-blur-md bg-[var(--bg-canvas)]/95 border-b hairline-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Wordmark */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-8 h-8 bg-[#181614] text-[#FAF8F3] flex items-center justify-center font-mono-spec text-xs tracking-tighter border border-[#9E7B42]/60">
              DFC
            </div>
            <div>
              <div className="font-display text-xl sm:text-2xl font-medium leading-none tracking-tight">
                {brand.brandName}
              </div>
              <div className="text-[11px] text-[var(--ink-tertiary)] hidden sm:block">
                {brand.workshopName}
              </div>
            </div>
          </Link>

          {/* Simple Everyday Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[var(--ink-secondary)]">
            <button
              type="button"
              onClick={() => handleNavClick('/#products')}
              className="hover:text-[var(--ink-primary)] transition cursor-pointer"
            >
              Desks
            </button>
            <Link to="/product/simhasana" className="hover:text-[var(--ink-primary)] transition">
              Chairs
            </Link>
            <Link to="/product/upakarana" className="hover:text-[var(--ink-primary)] transition">
              Accessories
            </Link>
            <Link to="/bespoke-desks" className="hover:text-[var(--ink-primary)] transition">
              Custom Orders
            </Link>
            <Link to="/price-list" className="hover:text-[var(--ink-primary)] transition">
              Prices
            </Link>
          </nav>

          {/* Clean Right Action Controls */}
          <div className="flex items-center gap-2">
            {/* Simple GST Price Display Toggle */}
            <button
              type="button"
              onClick={() => setIncludeGst(!includeGst)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] transition cursor-pointer"
              title="Switch between prices with GST or without GST"
            >
              <span className="text-[#9E7B42] font-semibold">₹</span>
              <span>{includeGst ? 'Incl. GST' : 'Excl. GST'}</span>
            </button>

            {/* Show Admin shortcut directly only when logged in as Admin (also accessible in Menu & Footer) */}
            {isAdmin && (
              <Link
                to="/admin"
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-[#9E7B42] text-white border border-[#9E7B42]"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}

            {/* Account / Orders */}
            {user ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  to="/orders"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42]"
                  title="Your saved designs, orders & GST invoices"
                >
                  <Package className="w-3.5 h-3.5 text-[#9E7B42]" />
                  <span>My Orders</span>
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
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-[#9E7B42]" />
                <span>Sign In</span>
              </button>
            )}

            {/* Cart Button */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#181614] text-[#FAF8F3] text-xs font-medium hover:bg-[#2E2A25] transition cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#C59B57]" />
              <span>Cart ({cartCount})</span>
              {cartCount > 0 && (
                <span className="hidden xl:inline text-[#C59B57]">
                  · {formatInr(cartSubtotal, includeGst)}
                </span>
              )}
            </button>

            {/* Menu Drawer Trigger */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
              <span className="text-xs hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Clean Full-Screen Menu Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-[#131210] text-[#F5F1E8] overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-col min-h-screen justify-between">
            <div className="flex items-center justify-between border-b border-white/15 pb-5">
              <div>
                <div className="font-display text-2xl text-[#FAF8F3]">{brand.brandName}</div>
                <div className="text-xs text-[#C59B57]">{brand.workshopName}</div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-2 px-3 py-1.5 border border-white/20 text-xs hover:border-[#9E7B42] cursor-pointer"
              >
                Close <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-10">
              <div className="lg:col-span-7 divide-y divide-white/10 border-y border-white/10">
                {navItems.map((item) => (
                  <button
                    key={item.num}
                    type="button"
                    onClick={() => handleNavClick(item.to)}
                    className="w-full text-left py-5 flex items-start justify-between gap-4 group hover:pl-2 transition-all cursor-pointer"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono-spec text-xs text-[#9E7B42]">{item.num}</span>
                      <div>
                        <div className="font-display text-2xl sm:text-3xl text-[#FAF8F3] group-hover:text-[#C59B57] transition">
                          {item.title}
                        </div>
                        <div className="text-xs text-[#A9A195] mt-1">{item.sub}</div>
                      </div>
                    </div>
                    <ArrowUpRight className="w-5 h-5 text-[#9E7B42] shrink-0 mt-1.5" />
                  </button>
                ))}
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between bg-[#1B1916] border border-white/10 p-6">
                <div className="space-y-4">
                  <div className="text-xs font-medium uppercase tracking-wider text-[#C59B57]">
                    Start Customizing in 3D
                  </div>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/chatush')}
                      className="text-left px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      Chatush — Modular Tile Desk →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/sthapatya')}
                      className="text-left px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      Sthapatya — Custom-Size Desk →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/vistara')}
                      className="text-left px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      Vistara — Expandable &amp; L-Corner Desk →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/vyuh')}
                      className="text-left px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      Vyuh — Compact Wall-Shelf Desk →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/upakarana')}
                      className="text-left px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      Desk Accessories &amp; Power Hubs →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavClick('/product/simhasana')}
                      className="text-left px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                    >
                      Executive &amp; Visitor Chairs →
                    </button>
                    <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => handleNavClick('/orders')}
                        className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                      >
                        My Orders &amp; Invoices →
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNavClick('/admin')}
                        className="text-left px-3 py-2 bg-[#9E7B42]/20 hover:bg-[#9E7B42]/30 border border-[#9E7B42]/60 text-[#F5E6C8] cursor-pointer"
                      >
                        Admin Panel →
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-5 border-t border-white/10 text-xs text-[#A9A195] space-y-1.5">
                  <div className="text-[#FAF8F3] font-medium">{brand.conciergePhone}</div>
                  <div>{brand.conciergeEmail}</div>
                  <div>{brand.studioAddress}</div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/15 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8A8277]">
              <span>{brand.taxSpec}</span>
              <span>Free Setup in: {brand.deliveryMetros.join(' · ')}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Route Viewport */}
      <main className="flex-1">{children}</main>

      {/* Clean Footer */}
      <footer className="no-print bg-[#131210] text-[#ECE6D9] border-t border-white/10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="lg:col-span-4 space-y-3">
              <div className="font-display text-3xl text-[#FAF8F3]">{brand.brandName}</div>
              <p className="text-sm text-[#B5ADA2] leading-relaxed">{brand.tagline}</p>
              <div className="text-xs text-[#C59B57]">
                Executive Desks · Desk Accessories · Ergonomic Chairs
              </div>
            </div>

            <div className="lg:col-span-3 space-y-2.5 text-sm">
              <div className="text-xs uppercase tracking-wider text-[#C59B57] mb-3">
                Shop &amp; Customize
              </div>
              <div>
                <Link to="/product/chatush" className="text-[#D5CEC3] hover:text-white">
                  Chatush — Modular Tile Desk
                </Link>
              </div>
              <div>
                <Link to="/product/sthapatya" className="text-[#D5CEC3] hover:text-white">
                  Sthapatya — Custom-Size Desk
                </Link>
              </div>
              <div>
                <Link to="/product/vistara" className="text-[#D5CEC3] hover:text-white">
                  Vistara — Expandable Desk
                </Link>
              </div>
              <div>
                <Link to="/product/vyuh" className="text-[#D5CEC3] hover:text-white">
                  Vyuh — Compact Wall-Shelf Desk
                </Link>
              </div>
              <div>
                <Link to="/product/upakarana" className="text-[#D5CEC3] hover:text-white">
                  Desk Accessories
                </Link>
              </div>
              <div>
                <Link to="/product/simhasana" className="text-[#D5CEC3] hover:text-white">
                  Executive Chairs
                </Link>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-2.5 text-sm">
              <div className="text-xs uppercase tracking-wider text-[#C59B57] mb-3">
                Company &amp; Help
              </div>
              <div>
                <Link to="/bespoke-desks" className="text-[#D5CEC3] hover:text-white">
                  Custom &amp; Team Orders
                </Link>
              </div>
              <div>
                <Link to="/about" className="text-[#D5CEC3] hover:text-white">
                  Our Jaipur Workshop
                </Link>
              </div>
              <div>
                <Link to="/price-list" className="text-[#D5CEC3] hover:text-white">
                  Price List (GST)
                </Link>
              </div>
              <div>
                <Link to="/orders" className="text-[#D5CEC3] hover:text-white">
                  My Orders &amp; Invoices
                </Link>
              </div>
              <div>
                <Link to="/contact" className="text-[#D5CEC3] hover:text-white">
                  Contact &amp; Studio
                </Link>
              </div>
              <div>
                <Link to="/privacy" className="text-[#D5CEC3] hover:text-white">
                  Privacy Policy
                </Link>
              </div>
              <div>
                <Link to="/admin" className="text-[#C59B57] hover:text-white">
                  Website Admin Panel
                </Link>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-3 text-xs text-[#B5ADA2]">
              <div className="text-xs uppercase tracking-wider text-[#C59B57]">
                Jaipur Studio &amp; Support
              </div>
              <div>
                <strong className="text-[#FAF8F3]">Showroom:</strong> {brand.studioAddress}
              </div>
              <div>
                <strong className="text-[#FAF8F3]">Workshop:</strong> {brand.workshopAddress}
              </div>
              <div className="text-[#FAF8F3]">
                {brand.conciergePhone} · {brand.conciergeEmail}
              </div>
              <div>{brand.workingHours}</div>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#8A8277]">
            <div>
              © {new Date().getFullYear()} {brand.legalFooter.entity} · GSTIN:{' '}
              {brand.legalFooter.gstin}
            </div>
            <div>{brand.taxSpec}</div>
          </div>
        </div>
      </footer>

      {/* Friendly Minimal Privacy Toast */}
      {!privacyToastDismissed && (
        <div className="no-print fixed bottom-4 left-4 z-30 max-w-xs bg-[#FAF8F3] text-[#181614] border border-black/15 shadow-lg p-3.5">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#9E7B42] shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              {brand.privacyNotice}
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={dismissPrivacyToast}
                  className="px-2.5 py-1 bg-[#181614] text-[#FAF8F3] text-xs font-medium cursor-pointer"
                >
                  Got it
                </button>
                <Link to="/privacy" className="text-xs underline text-[var(--ink-primary)]">
                  Privacy
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Help Button */}
      {siteSettings.featureFlags.enableWhatsAppConcierge && brand.whatsAppNumber && (
        <a
          href={`https://wa.me/${brand.whatsAppNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
            `Hi ${brand.brandName} team — I'd like help choosing an executive desk or chair.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="no-print fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-4 py-2.5 bg-[#181614] text-[#FAF8F3] border border-[#9E7B42] shadow-lg text-xs font-medium hover:bg-[#2A2622] transition"
        >
          <MessageCircle className="w-4 h-4 text-[#C59B57]" />
          <span className="hidden sm:inline">Chat on WhatsApp</span>
        </a>
      )}
    </div>
  );
};
