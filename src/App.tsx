import { MotionConfig } from 'framer-motion';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { AmbientBackground } from './components/AmbientBackground';
import { LiquidNavbar } from './components/LiquidNavbar';
import { AnnouncementBanner } from './components/AnnouncementBanner';
import { Footer } from './components/Footer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ExchangeModal } from './components/ExchangeModal';
import { PostAdWizardModal } from './components/PostAdWizardModal';
import { ChatDrawer } from './components/ChatDrawer';
import { AuthModal } from './components/AuthModal';
import { ReportModal } from './components/ReportModal';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <MarketplaceProvider>
              <HashRouter>
                <div className="relative min-h-svh flex flex-col">
                  <AmbientBackground />
                  <LiquidNavbar />
                  <AnnouncementBanner />
                  <div className="flex-1">
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/listing/:id" element={<HomePage />} />
                      <Route path="/login" element={<AuthPage mode="login" />} />
                      <Route path="/register" element={<AuthPage mode="register" />} />
                      <Route path="/dashboard" element={<DashboardPage />} />
                      <Route path="/admin" element={<AdminDashboardPage />} />
                      <Route path="*" element={<HomePage />} />
                    </Routes>
                  </div>
                  <Footer />

                  {/* Global Morphing Modals & Drawers */}
                  <ProductDetailModal />
                  <ExchangeModal />
                  <PostAdWizardModal />
                  <ChatDrawer />
                  <AuthModal />
                  <ReportModal />
                  <ToastContainer />
                </div>
              </HashRouter>
            </MarketplaceProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
