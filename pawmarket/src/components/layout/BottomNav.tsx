import { Home, Search, ShoppingCart, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import type { TabId } from '../../types';

const tabs: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'catalog', label: 'Каталог', icon: Search },
  { id: 'checkout', label: 'Корзина', icon: ShoppingCart },
  { id: 'profile', label: 'Профиль', icon: User },
];

export default function BottomNav() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const cart = useAppStore((s) => s.cart);
  const { haptic } = useTelegram();

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none gpu-layer">
      <nav className="pointer-events-auto w-full max-w-[430px] mx-auto bg-white/95 dark:bg-[#141923]/95 backdrop-blur-sm border-t border-black/[0.06] dark:border-white/10 pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-around h-16">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  haptic.impact('light');
                  setActiveTab(tab.id);
                }}
                className="relative flex flex-col items-center justify-center gap-0.5 w-16 min-h-[44px] transition-colors active:scale-95"
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTabIndicator"
                    className="absolute -top-px left-3 right-3 h-0.5 bg-gradient-to-r from-brand to-brand-light rounded-full"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  />
                )}
                <motion.div
                  animate={{ y: isActive ? -1.5 : 0, scale: isActive ? 1.06 : 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  className="relative"
                >
                  <Icon
                    size={21}
                    className={cn(
                      'transition-colors',
                      isActive ? 'text-brand' : 'text-gray-400 dark:text-gray-500',
                    )}
                  />
                  {tab.id === 'checkout' && totalItems > 0 && (
                    <motion.span
                      key={totalItems}
                      initial={{ scale: 0.6 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className="absolute -top-1.5 -right-2 bg-brand text-white text-[10px] font-bold rounded-full min-w-[17px] h-[17px] flex items-center justify-center px-1 shadow-sm"
                    >
                      {totalItems}
                    </motion.span>
                  )}
                </motion.div>
                <span
                  className={cn(
                    'text-[10px] font-semibold transition-colors',
                    isActive ? 'text-brand' : 'text-gray-400 dark:text-gray-500',
                  )}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
