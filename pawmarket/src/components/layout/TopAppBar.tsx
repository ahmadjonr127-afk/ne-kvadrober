import { BadgeCheck, ChevronLeft, Moon, ShieldAlert, Sparkles, Sun } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useResolvedDarkTheme, useTelegram } from '../../hooks/useTelegram';
import { SUPER_ADMIN_TG_ID } from '../../services/accountStorage';
import Avatar from '../common/Avatar';

interface TopAppBarProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export default function TopAppBar({
  title,
  showBack = false,
  onBack,
  rightAction,
}: TopAppBarProps) {
  const themeMode = useAppStore((s) => s.themeMode);
  const cycleThemeMode = useAppStore((s) => s.cycleThemeMode);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const profile = useAppStore((s) => s.profile);
  const tgIdentity = useAppStore((s) => s.tgIdentity);
  const activeTgId = useAppStore((s) => s.activeTgId);
  const rtRoles = useAppStore((s) => s.rtRoles);
  const notifications = useAppStore((s) => s.notifications);
  const setAdminPanelOpen = useAppStore((s) => s.setAdminPanelOpen);
  const setAdminPanelTab = useAppStore((s) => s.setAdminPanelTab);
  const markAdminOrdersRead = useAppStore((s) => s.markAdminOrdersRead);
  const setModPanelOpen = useAppStore((s) => s.setModPanelOpen);
  const showToast = useAppStore((s) => s.showToast);
  const { isTelegramEnv, closeApp, haptic } = useTelegram();
  const isDarkActive = useResolvedDarkTheme();

  const displayAvatar = tgIdentity?.avatarUrl || profile.avatarUrl;
  const displayName = tgIdentity?.name || profile.name;

  const isAdmin = activeTgId === SUPER_ADMIN_TG_ID || rtRoles[activeTgId] === 'admin';
  const isMod = isAdmin || rtRoles[activeTgId] === 'moderator';
  const unreadAdminOrders = notifications.filter(
    (n) => n.type === 'admin_order' && !n.read,
  ).length;

  const handleLeftClick = () => {
    haptic.selection();
    if (showBack && onBack) {
      onBack();
      return;
    }
    if (isTelegramEnv) {
      closeApp();
    } else {
      showToast('Мини-приложение «Лапки» активно', 'info');
    }
  };

  return (
    <header className="sticky top-0 z-40 pt-safe glass-bar">
      <div className="h-14 max-w-[440px] mx-auto px-3.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleLeftClick}
          className="min-h-[44px] min-w-[62px] -ml-1 px-1 flex items-center gap-0.5 text-[14.5px] font-medium text-lapki-azure active:opacity-65 transition-opacity shrink-0"
        >
          {showBack ? (
            <>
              <ChevronLeft className="w-5 h-5 -ml-1" strokeWidth={2.2} />
              <span>Назад</span>
            </>
          ) : (
            <span>Закрыть</span>
          )}
        </button>

        <div className="flex items-center justify-center gap-1 min-w-0 flex-1">
          <span className="text-[15.5px] font-bold tracking-tight text-lapki-ink truncate">
            {title}
          </span>
          <BadgeCheck
            className="w-[16px] h-[16px] shrink-0 text-lapki-emerald"
            strokeWidth={2.2}
          />
        </div>

        <div className="flex items-center justify-end gap-1 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                haptic.impact('light');
                if (unreadAdminOrders > 0) {
                  setAdminPanelTab('orders');
                  markAdminOrdersRead();
                }
                setAdminPanelOpen(true);
              }}
              aria-label="Панель Админа"
              title="Панель Админа (ID 7746688563)"
              className="relative w-8 h-8 rounded-full bg-red-500/12 text-red-500 flex items-center justify-center active:scale-95 transition-transform"
            >
              <ShieldAlert className="w-4 h-4" strokeWidth={2.2} />
              {unreadAdminOrders > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[9.5px] font-bold flex items-center justify-center price-numeral shadow">
                  {unreadAdminOrders > 9 ? '9+' : unreadAdminOrders}
                </span>
              )}
            </button>
          )}

          {isMod && (
            <button
              type="button"
              onClick={() => {
                haptic.impact('light');
                setModPanelOpen(true);
              }}
              aria-label="Панель Модератора"
              title="Панель Модератора"
              className="w-8 h-8 rounded-full bg-lapki-accentSoft text-lapki-accent flex items-center justify-center active:scale-95 transition-transform"
            >
              <Sparkles className="w-4 h-4" strokeWidth={2.2} />
            </button>
          )}

          {rightAction ?? (
            <button
              type="button"
              onClick={() => {
                haptic.selection();
                cycleThemeMode();
              }}
              aria-label={`Сменить тему (сейчас: ${themeMode})`}
              title={`Тема: ${themeMode === 'dark' ? 'Тёмная' : themeMode === 'light' ? 'Светлая' : 'Авто'}`}
              className="w-8 h-8 rounded-full flex items-center justify-center text-lapki-ink hover:bg-lapki-elevated active:scale-95 transition-all"
            >
              {isDarkActive ? (
                <Sun className="w-[17px] h-[17px] text-amber-400" strokeWidth={2} />
              ) : (
                <Moon className="w-[17px] h-[17px] text-lapki-muted" strokeWidth={2} />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setActiveTab('profile');
            }}
            aria-label="Открыть профиль"
            className="rounded-full ring-2 ring-lapki-accent/30 shrink-0 active:scale-95 transition-transform"
          >
            <Avatar
              src={displayAvatar}
              name={displayName}
              className="w-8 h-8"
              textClassName="text-[13px]"
            />
          </button>
        </div>
      </div>
    </header>
  );
}
