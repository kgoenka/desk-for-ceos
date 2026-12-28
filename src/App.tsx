import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import { LayoutChrome } from './components/LayoutChrome';
import { WorkspaceCartDrawer } from './components/WorkspaceCartDrawer';
import { HomePage } from './pages/HomePage';
import { ChatushPage } from './pages/ChatushPage';
import { SthapatyaPage } from './pages/SthapatyaPage';
import { ProductVistara } from './pages/ProductVistara';
import { ProductVyuh } from './pages/ProductVyuh';
import { UpakaranaPage } from './pages/UpakaranaPage';
import { SimhasanaPage } from './pages/SimhasanaPage';
import { BespokePage } from './pages/BespokePage';
import {
  AboutPage,
  ContactPage,
  OrdersPortalPage,
  PriceListPage,
  PrivacyPage,
} from './pages/SecondaryPages';
import { AdminPanelPage } from './pages/AdminPanelPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <SiteProvider>
        <LayoutChrome>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/product/chatush" element={<ChatushPage />} />
            <Route path="/product/sthapatya" element={<SthapatyaPage />} />
            <Route path="/product/vistara" element={<ProductVistara />} />
            <Route path="/product/vyuh" element={<ProductVyuh />} />
            <Route path="/product/upakarana" element={<UpakaranaPage />} />
            <Route path="/product/simhasana" element={<SimhasanaPage />} />
            <Route path="/bespoke-desks" element={<BespokePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/price-list" element={<PriceListPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/orders" element={<OrdersPortalPage />} />
            <Route path="/admin" element={<AdminPanelPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <WorkspaceCartDrawer />
        </LayoutChrome>
      </SiteProvider>
    </BrowserRouter>
  );
};

export default App;
