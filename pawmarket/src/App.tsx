import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import BottomNav from './components/layout/BottomNav';
import FloatingCartBar from './components/layout/FloatingCartBar';
import AppSkeleton from './components/layout/AppSkeleton';
import ToastContainer from './components/layout/ToastContainer';
import PetDetailSheet from './components/common/PetDetailSheet';
import PetMatchmakerModal from './components/home/PetMatchmakerModal';
import StoryModal from './components/home/StoryModal';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import CheckoutPage from './pages/CheckoutPage';
import ProfilePage from './pages/ProfilePage';
import { useAppStore } from './store/useAppStore';
import { useTelegramInit } from './hooks/useTelegram';

export default function App() {
  const [loading, setLoading] = useState(true);
  const activeTab = useAppStore((s) => s.activeTab);

  // Initialize Telegram integration once at root
  useTelegramInit();

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 260);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="theme-shell min-h-[100dvh] w-full bg-[#E9EDF5] dark:bg-[#05070C] text-gray-900 dark:text-white">
      {/* Vertical Mobile-First Telegram Mini App Shell */}
      <div className="theme-shell w-full max-w-[430px] mx-auto min-h-[100dvh] relative overflow-x-clip bg-surface-light dark:bg-surface-dark sm:border-x sm:border-black/[0.06] sm:dark:border-white/[0.08]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(255,142,83,0.14),rgba(255,214,153,0.08)_45%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.14),rgba(255,107,53,0.11)_42%,transparent_72%)]"
        />

        <AnimatePresence mode="wait">
          {loading ? (
            <AppSkeleton key="skeleton" />
          ) : (
            <motion.main
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
              className="relative z-10 w-full min-w-0"
            >
              {activeTab === 'home' && <HomePage />}
              {activeTab === 'catalog' && <CatalogPage />}
              {activeTab === 'checkout' && <CheckoutPage />}
              {activeTab === 'profile' && <ProfilePage />}
            </motion.main>
          )}
        </AnimatePresence>

        {!loading && (
          <>
            <FloatingCartBar />
            <BottomNav />
            <PetDetailSheet />
            <PetMatchmakerModal />
            <StoryModal />
            <ToastContainer />
          </>
        )}
      </div>
    </div>
  );
}
