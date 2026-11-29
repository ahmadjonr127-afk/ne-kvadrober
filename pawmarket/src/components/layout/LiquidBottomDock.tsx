import { Heart, LayoutGrid, PawPrint, Search, UserCircle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import type { MainTab } from '../../types';
import { cn } from '../../utils/cn';

const NAV_ITEMS: { id: MainTab; label: string; icon: typeof PawPrint }[] = [
  { id: 'home', label: 'Главная', icon: PawPrint },
  { id: 'catalog', label: 'Каталог', icon: LayoutGrid },
  { id: 'favorites', label: 'Избранное', icon: Heart },
  { id: 'profile', label: 'Профиль', icon: UserCircle },
];

export default function LiquidBottomDock() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const favCount = useAppStore((s) => s.favoritePetIds.length);
  const { haptic } = useTelegram();

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none pb-safe">
      <div className="max-w-[440px] mx-auto px-4 pb-2 pt-1 flex items-center justify-between gap-2.5">
        <nav
          aria-label="Основная навигация"
          className="pointer-events-auto flex-1 min-w-0 h-16 rounded-full glass-capsule px-1.5 flex items-center justify-around"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  haptic.selection();
                  setActiveTab(item.id);
                }}
                className={cn(
                  'relative flex-1 min-w-0 h-12 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95',
                  isActive
                    ? 'bg-lapki-accent/12 text-lapki-accent'
                    : 'text-lapki-muted hover:text-lapki-ink',
                )}
              >
                <div className="relative">
                  <Icon
                    className="w-[21px] h-[21px]"
                    strokeWidth={isActive ? 2.25 : 1.9}
                    fill={item.id === 'favorites' && isActive ? 'currentColor' : 'none'}
                  />
                  {item.id === 'favorites' && favCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-lapki-accent text-white text-[10px] font-bold flex items-center justify-center price-numeral shadow-sm">
                      {favCount}
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    'text-[10.5px] leading-tight tracking-tight truncate max-w-full px-0.5',
                    isActive ? 'font-bold' : 'font-medium',
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            haptic.impact('light');
            setActiveTab('catalog');
          }}
          aria-label="Умный поиск и фильтры"
          className={cn(
            'pointer-events-auto w-16 h-16 rounded-full glass-capsule shrink-0 flex items-center justify-center active:scale-95 transition-transform',
            activeTab === 'catalog'
              ? 'text-white !bg-lapki-accent !border-lapki-accent shadow-cta-orange'
              : 'text-lapki-accent',
          )}
        >
          <Search className="w-[24px] h-[24px]" strokeWidth={2.3} />
        </button>
      </div>
    </div>
  );
}
