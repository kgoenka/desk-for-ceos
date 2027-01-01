import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import { NavbarAndPromoChrome } from './components/NavbarAndPromoChrome';
import { AddonDetailDrawer } from './components/AddonDetailDrawer';
import { CartAndCheckoutDrawer } from './components/CartAndCheckoutDrawer';
import { HomePage } from './pages/HomePage';
import { ConfigureDeskPage } from './pages/ConfigureDeskPage';
import { AccessoriesStorePage } from './pages/AccessoriesStorePage';
import { ChairsPage } from './pages/ChairsPage';
import { CompareDesksPage } from './pages/CompareDesksPage';
import { OrdersPage, PrivacyPage, SupportPage } from './pages/OrdersAndSupportPages';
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
            <Route path="/" element={<HomePage />} />
            <Route path="/pages/vantage-apex-pro" element={<HomePage />} />
            <Route path="/configure" element={<ConfigureDeskPage />} />
            <Route path="/configure/:deskId" element={<ConfigureDeskPage />} />
            <Route path="/accessories" element={<AccessoriesStorePage />} />
            <Route path="/chairs" element={<ChairsPage />} />
            <Route path="/compare" element={<CompareDesksPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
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
