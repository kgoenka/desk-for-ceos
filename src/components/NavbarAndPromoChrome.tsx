import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';

export const NavbarAndPromoChrome: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { brand, isAdmin } = useSite();
  const { cart, setCartOpen } = useSetupStore();
  const [mobileMenu, setMobileMenu] = useState(false);

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenu(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isConfigure = pathname.startsWith('/configure');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141413]">
      {/* Minimalist Light Architectural Header — Strictly 2 Pages */}
      <header className="no-print sticky top-0 z-40 bg-[#FAF9F6]/90 backdrop-blur-xl border-b border-[#E7E3DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-[#141413] text-[#FAF9F6] flex items-center justify-center font-display font-bold text-sm">
              V
            </span>
            <div className="leading-none">
              <div className="font-display text-base font-bold tracking-[0.12em] text-[#141413]">
                {brand.brandName}
              </div>
              <div className="text-[10px] tracking-[0.16em] text-[#78716C] uppercase mt-0.5">
                Architectural Desks
              </div>
            </div>
          </Link>

          {/* 2-Page Primary Navigation */}
          <nav className="hidden sm:flex items-center gap-1 bg-[#F2EFE9] p-1 rounded-full border border-[#E7E3DC]">
            <Link
              to="/"
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                pathname === '/'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#57534E] hover:text-[#141413]'
              }`}
            >
              The Desk
            </Link>
            <Link
              to="/configure"
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                isConfigure
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#57534E] hover:text-[#141413]'
              }`}
            >
              Customize &amp; Price
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open cart"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#141413] hover:bg-[#292524] text-[#FAF9F6] text-xs font-semibold transition cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Cart</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white/15 text-[11px] font-mono-spec">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              aria-label="Open menu"
              className="sm:hidden p-2 rounded-full border border-[#D4CEC4] text-[#141413] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs"
          onClick={() => setMobileMenu(false)}
        >
          <div
            className="w-full max-w-xs bg-[#FAF9F6] border-l border-[#E7E3DC] h-full p-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-base tracking-wider text-[#141413]">
                  {brand.brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenu(false)}
                  aria-label="Close menu"
                  className="p-2 rounded-full hover:bg-[#F2EFE9] text-[#57534E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenu(false);
                    navigate('/');
                  }}
                  className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-[#141413] hover:bg-[#F2EFE9] cursor-pointer"
                >
                  The Desk &amp; Add-Ons
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenu(false);
                    navigate('/configure');
                  }}
                  className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-[#141413] hover:bg-[#F2EFE9] cursor-pointer"
                >
                  Customize &amp; Price Calculator
                </button>
              </div>
            </div>

            <div className="border-t border-[#E7E3DC] pt-4 flex gap-4 text-xs text-[#78716C]">
              <Link to="/orders" onClick={() => setMobileMenu(false)} className="hover:text-[#141413]">
                Orders &amp; Invoices
              </Link>
              <Link to="/admin" onClick={() => setMobileMenu(false)} className="hover:text-[#141413]">
                Admin
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Ultra-Clean Minimalist Single-Bar Footer */}
      <footer className="no-print border-t border-[#E7E3DC] bg-[#F5F3EE] mt-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#78716C]">
          <div className="space-y-1">
            <div className="font-display font-bold tracking-wider text-[#141413]">
              {brand.brandName} · {brand.legalEntity}
            </div>
            <div>
              {brand.conciergeEmail} · {brand.conciergePhone} · 5-Year Comprehensive Warranty · GSTIN {brand.gstin}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[#57534E]">
            <Link to="/" className="hover:text-[#141413] transition">The Desk</Link>
            <Link to="/configure" className="hover:text-[#141413] transition">Customize &amp; Price</Link>
            <Link to="/orders" className="hover:text-[#141413] transition">Orders</Link>
            <Link to="/admin" className={`transition ${isAdmin ? 'text-[#8A5A36] font-semibold' : 'hover:text-[#141413]'}`}>
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
