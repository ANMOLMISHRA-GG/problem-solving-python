import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import {
  AmbientCanvasBackground,
  CursorAnimation,
  ScrollProgressAnimation,
} from './components/ui/Animations';
import { ToastContainer } from './components/ui/ToastContainer';
import { SkillSwapProvider, useSkillSwap } from './context/SkillSwapContext';
import { LandingPage } from './pages/LandingPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { MentorDeskPage } from './pages/MentorDeskPage';
import { SessionsPage } from './pages/SessionsPage';
import { WalletPage } from './pages/WalletPage';

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex-1"
      >
        <Routes location={location}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/wallet" element={<WalletPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/mentor" element={<MentorDeskPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  );
};

const AppShell: React.FC = () => {
  const { theme } = useSkillSwap();

  return (
    <BrowserRouter>
      <div className="relative flex min-h-screen flex-col bg-[#f6f5f2] text-[#141519] transition-colors dark:bg-[#0b0b0e] dark:text-zinc-100">
        <AmbientCanvasBackground theme={theme} />
        <ScrollProgressAnimation />
        <CursorAnimation />
        <Navbar />
        <AnimatedRoutes />
        <Footer />
        <ToastContainer />
      </div>
    </BrowserRouter>
  );
};

export const App: React.FC = () => {
  return (
    <SkillSwapProvider>
      <AppShell />
    </SkillSwapProvider>
  );
};

export default App;
