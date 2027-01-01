import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';

export const NavbarAndPromoChrome: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const { brand, isAdmin } = useSite();
  const { cart, setCartOpen } = useSetupStore();

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);
  const isConfigure = pathname.startsWith('/configure');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141413]">
      {/* Ultra-Clean Single-Row Header — Always Visible 2-Page Switcher on Mobile & Desktop */}
      <header className="no-print sticky top-0 z-40 bg-[#FAF9F6]/94 backdrop-blur-xl border-b border-[#E7E3DC]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Mark */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#141413] text-[#FAF9F6] flex items-center justify-center font-display font-bold text-xs sm:text-sm">
              V
            </span>
            <div className="leading-none hidden md:block">
              <div className="font-display text-base font-bold tracking-[0.12em] text-[#141413]">
                {brand.brandName}
              </div>
              <div className="text-[10px] tracking-[0.16em] text-[#78716C] uppercase mt-0.5">
                Architectural Desks
              </div>
            </div>
          </Link>

          {/* Always-Visible 2-Page Pill Switcher (No Hidden Hamburger Menu on Mobile) */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-0.5 sm:gap-1 bg-[#F2EFE9] p-1 rounded-full border border-[#E7E3DC]"
          >
            <Link
              to="/"
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                pathname === '/'
                  ? 'bg-white text-[#141413] shadow-xs font-semibold'
                  : 'text-[#57534E] hover:text-[#141413]'
              }`}
            >
              The Desk
            </Link>
            <Link
              to="/configure"
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                isConfigure
                  ? 'bg-white text-[#141413] shadow-xs font-semibold'
                  : 'text-[#57534E] hover:text-[#141413]'
              }`}
            >
              Customize
            </Link>
          </nav>

          {/* Compact Cart Trigger */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open cart"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#141413] hover:bg-[#292524] text-[#FAF9F6] text-xs font-semibold transition cursor-pointer shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cart</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white/15 text-[11px] font-mono-spec leading-none">
              {cartCount}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Quiet Single-Bar Footer */}
      <footer className={`no-print border-t border-[#E7E3DC] bg-[#F5F3EE] ${isConfigure ? 'pb-24 lg:pb-0' : ''} mt-14 sm:mt-20`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#78716C]">
          <div className="space-y-1">
            <div className="font-display font-bold tracking-wider text-[#141413]">
              {brand.brandName} · {brand.legalEntity}
            </div>
            <div>
              {brand.conciergeEmail} · {brand.conciergePhone} · 5-Year Warranty
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[#57534E]">
            <Link to="/" className="hover:text-[#141413] transition">The Desk</Link>
            <Link to="/configure" className="hover:text-[#141413] transition">Customize</Link>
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
