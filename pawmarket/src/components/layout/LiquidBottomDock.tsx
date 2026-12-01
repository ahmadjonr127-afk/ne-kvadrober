import { motion } from 'framer-motion';
import { Heart, PawPrint, Search, ShoppingBag, UserCircle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import type { MainTab } from '../../types';
import { cn } from '../../utils/cn';

const NAV_ITEMS: { id: MainTab; label: string; icon: typeof PawPrint }[] = [
  { id: 'home', label: 'Главная', icon: PawPrint },
  { id: 'catalog', label: 'Каталог', icon: Search },
  { id: 'cart', label: 'Корзина', icon: ShoppingBag },
  { id: 'favorites', label: 'Избранное', icon: Heart },
  { id: 'profile', label: 'Профиль', icon: UserCircle },
];

export default function LiquidBottomDock() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const catalogItems = useAppStore((s) => s.catalogItems);
  const favoritePetIds = useAppStore((s) => s.favoritePetIds);
  const cartItems = useAppStore((s) => s.cartItems);
  const { haptic } = useTelegram();

  const visibleIds = new Set(
    catalogItems.filter((p) => p.status !== 'hidden').map((p) => p.id),
  );
  const favCount = favoritePetIds.filter((id) => visibleIds.has(id)).length;
  const cartCount = cartItems
    .filter((item) => visibleIds.has(item.petId))
    .reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none pb-safe">
      <div className="max-w-[440px] mx-auto px-3 pb-2 pt-1">
        <nav
          aria-label="Основная навигация"
          className="pointer-events-auto h-16 rounded-full glass-capsule px-1.5 flex items-center justify-between gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge =
              item.id === 'cart' ? cartCount : item.id === 'favorites' ? favCount : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  haptic.selection();
                  setActiveTab(item.id);
                }}
                className={cn(
                  'relative flex-1 min-w-0 h-12 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95',
                  isActive ? 'text-lapki-accent' : 'text-lapki-muted hover:text-lapki-ink',
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="dock-active-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-lapki-accent/14"
                  />
                )}
                <div className="relative z-10">
                  <Icon
                    className="w-[20px] h-[20px]"
                    strokeWidth={isActive ? 2.3 : 1.9}
                    fill={item.id === 'favorites' && isActive ? 'currentColor' : 'none'}
                  />
                  {badge > 0 && (
                    <span
                      className={cn(
                        'absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-white text-[9.5px] font-bold flex items-center justify-center price-numeral shadow-sm',
                        item.id === 'cart' ? 'bg-lapki-emerald' : 'bg-lapki-accent',
                      )}
                    >
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    'relative z-10 text-[10px] leading-tight tracking-tight truncate max-w-full px-0.5',
                    isActive ? 'font-bold' : 'font-medium',
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
