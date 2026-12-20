import { MotionConfig } from 'framer-motion';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { AmbientBackground } from './components/AmbientBackground';
import { LiquidNavbar } from './components/LiquidNavbar';
import { Footer } from './components/Footer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ExchangeModal } from './components/ExchangeModal';
import { PostAdWizardModal } from './components/PostAdWizardModal';
import { ChatDrawer } from './components/ChatDrawer';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { DashboardPage } from './pages/DashboardPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <LanguageProvider>
          <MarketplaceProvider>
            <HashRouter>
              <div className="relative min-h-svh flex flex-col">
                <AmbientBackground />
                <LiquidNavbar />
                <div className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/listing/:id" element={<HomePage />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="*" element={<HomePage />} />
                  </Routes>
                </div>
                <Footer />

                {/* Global Morphing Modals & Drawers */}
                <ProductDetailModal />
                <ExchangeModal />
                <PostAdWizardModal />
                <ChatDrawer />
                <ToastContainer />
              </div>
            </HashRouter>
          </MarketplaceProvider>
        </LanguageProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
