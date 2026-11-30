import { AnimatePresence, motion } from 'framer-motion';
import { useTelegramInit } from './hooks/useTelegram';
import { useAppStore } from './store/useAppStore';
import TopAppBar from './components/layout/TopAppBar';
import LiquidBottomDock from './components/layout/LiquidBottomDock';
import ToastContainer from './components/layout/ToastContainer';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import CartPage from './pages/CartPage';
import FavoritesPage from './pages/FavoritesPage';
import ProfilePage from './pages/ProfilePage';
import PetDetailSheet from './components/common/PetDetailSheet';
import CompareModal from './components/common/CompareModal';
import BreedParamsSheet from './components/catalog/BreedParamsSheet';
import BookingSheet from './components/booking/BookingSheet';
import BookingConfirmedModal from './components/booking/BookingConfirmedModal';
import EditProfileSheet from './components/profile/EditProfileSheet';
import BreederChatSheet from './components/chat/BreederChatSheet';
import AccountSwitcherSheet from './components/profile/AccountSwitcherSheet';
import AdminPanelSheet from './components/admin/AdminPanelSheet';
import ModeratorPanelSheet from './components/admin/ModeratorPanelSheet';
import BannedGateScreen from './components/common/BannedGateScreen';

const TAB_TITLES = {
  home: 'Главная Витрина',
  catalog: 'Поиск и фильтры',
  cart: 'Корзина',
  favorites: 'Избранное и сравнение',
  profile: 'Профиль',
} as const;

export default function App() {
  useTelegramInit();
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  return (
    <div className="min-h-screen w-full bg-lapki-bg text-lapki-ink flex justify-center relative">
      {/* Subtle Ambient Background Halo on Desktop Viewports */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-28 -left-24 w-80 h-80 rounded-full bg-lapki-accent/10 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-72 h-72 rounded-full bg-lapki-azure/10 blur-3xl" />
      </div>

      {/* Mobile-First Telegram Mini App Shell */}
      <div className="w-full max-w-[440px] min-h-screen flex flex-col relative bg-lapki-bg md:shadow-[0_0_60px_rgba(0,0,0,0.08)] md:dark:shadow-[0_0_80px_rgba(255,107,53,0.06)]">
        <TopAppBar
          title={TAB_TITLES[activeTab]}
          showBack={activeTab !== 'home'}
          onBack={() => setActiveTab('home')}
        />

        <main className="flex-1 flex flex-col w-full">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="flex-1 flex flex-col w-full"
            >
              {activeTab === 'home' && <HomePage />}
              {activeTab === 'catalog' && <CatalogPage />}
              {activeTab === 'cart' && <CartPage />}
              {activeTab === 'favorites' && <FavoritesPage />}
              {activeTab === 'profile' && <ProfilePage />}
            </motion.div>
          </AnimatePresence>
        </main>

        <LiquidBottomDock />
        <ToastContainer />

        {/* Interactive Stack Views & Modals */}
        <PetDetailSheet />
        <BreedParamsSheet />
        <CompareModal />
        <BookingSheet />
        <BookingConfirmedModal />
        <EditProfileSheet />
        <BreederChatSheet />
        <AccountSwitcherSheet />
        <AdminPanelSheet />
        <ModeratorPanelSheet />
        <BannedGateScreen />
      </div>
    </div>
  );
}
