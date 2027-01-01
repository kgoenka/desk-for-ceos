import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import { NavbarAndPromoChrome } from './components/NavbarAndPromoChrome';
import { AddonDetailDrawer } from './components/AddonDetailDrawer';
import { CartAndCheckoutDrawer } from './components/CartAndCheckoutDrawer';
import { HomePage } from './pages/HomePage';
import { ConfigureDeskPage } from './pages/ConfigureDeskPage';
import { OrdersPage } from './pages/OrdersAndSupportPages';
import { AdminPanelPage } from './pages/AdminPanelPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <SiteProvider>
        <NavbarAndPromoChrome>
          <Routes>
            {/* Page 1: Base Desk, Materials, Engineering & Modular Add-Ons */}
            <Route path="/" element={<HomePage />} />
            {/* Page 2: Realistic Visual Customizer & Pricing Calculator */}
            <Route path="/configure" element={<ConfigureDeskPage />} />
            <Route path="/configure/:deskId" element={<ConfigureDeskPage />} />
            {/* Utility / Owner routes (kept quiet in footer) */}
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/admin" element={<AdminPanelPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <AddonDetailDrawer />
          <CartAndCheckoutDrawer />
        </NavbarAndPromoChrome>
      </SiteProvider>
    </BrowserRouter>
  );
};

export default App;
