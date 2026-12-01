import { useState } from 'react';
import {
  BadgeCheck,
  BellRing,
  Building2,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  History,
  Info,
  Lock,
  MapPin,
  MessageSquare,
  Navigation,
  Palette,
  PawPrint,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Store,
  Users,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useTelegram } from '../hooks/useTelegram';
import { SUPER_ADMIN_TG_ID } from '../services/accountStorage';
import BookingsHistoryModal from '../components/profile/BookingsHistoryModal';
import Avatar from '../components/common/Avatar';
import SmartImage from '../components/common/SmartImage';
import { formatPrice } from '../utils/format';
import { cn } from '../utils/cn';

export default function ProfilePage() {
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const tgIdentity = useAppStore((s) => s.tgIdentity);
  const activeTgId = useAppStore((s) => s.activeTgId);
  const rtRoles = useAppStore((s) => s.rtRoles);
  const themeMode = useAppStore((s) => s.themeMode);
  const cycleThemeMode = useAppStore((s) => s.cycleThemeMode);
  const catalogItems = useAppStore((s) => s.catalogItems);
  const cartItems = useAppStore((s) => s.cartItems);
  const favoriteNurseryIds = useAppStore((s) => s.favoriteNurseryIds);
  const bookings = useAppStore((s) => s.bookings);
  const notifications = useAppStore((s) => s.notifications);
  const rtOrders = useAppStore((s) => s.rtOrders);
  const setEditProfileOpen = useAppStore((s) => s.setEditProfileOpen);
  const setAccountSwitcherOpen = useAppStore((s) => s.setAccountSwitcherOpen);
  const setAdminPanelOpen = useAppStore((s) => s.setAdminPanelOpen);
  const setAdminPanelTab = useAppStore((s) => s.setAdminPanelTab);
  const markAdminOrdersRead = useAppStore((s) => s.markAdminOrdersRead);
  const setModPanelOpen = useAppStore((s) => s.setModPanelOpen);
  const openConfirmedBooking = useAppStore((s) => s.openConfirmedBooking);
  const openBreederChat = useAppStore((s) => s.openBreederChat);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const openBreeds = useAppStore((s) => s.setBreedParamsOpen);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic } = useTelegram();

  const displayName = tgIdentity?.name || profile.name;
  const displayUsername = tgIdentity?.username || profile.username;
  const displayAvatar = tgIdentity?.avatarUrl || profile.avatarUrl;

  const isAdmin = activeTgId === SUPER_ADMIN_TG_ID || rtRoles[activeTgId] === 'admin';
  const isMod = isAdmin || rtRoles[activeTgId] === 'moderator';
  const unreadAdminOrders = notifications.filter(
    (n) => n.type === 'admin_order' && !n.read,
  ).length;

  const [historyMode, setHistoryMode] = useState<'bookings' | 'docs' | null>(null);

  const activeBooking = bookings.find((b) => b.status === 'active') ?? bookings[0];
  const meetingsCount = bookings.filter((b) => b.status !== 'cancelled').length;
  const visibleIds = new Set(catalogItems.filter((p) => p.status !== 'hidden').map((p) => p.id));
  const cartCount = cartItems
    .filter((c) => visibleIds.has(c.petId))
    .reduce((sum, c) => sum + c.quantity, 0);

  const themeLabel =
    themeMode === 'dark' ? 'Тёмная' : themeMode === 'light' ? 'Светлая' : 'Авто (TG)';

  return (
    <div className="px-4 pt-3 pb-28 flex flex-col gap-5">
      {/* Identity Card */}
      <section className="rounded-[28px] bg-lapki-card p-4 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <Avatar
                src={displayAvatar}
                name={displayName}
                className="w-16 h-16 ring-2 ring-lapki-accent/20"
                textClassName="text-[22px]"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-lapki-emerald text-white border-2 border-lapki-card flex items-center justify-center">
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
            </div>

            <div className="min-w-0">
              <h1 className="text-[20px] font-bold text-lapki-ink leading-tight truncate">
                {displayName}
              </h1>
              <div className="text-[13px] font-medium text-lapki-muted truncate mt-0.5">
                {displayUsername} • ID {activeTgId}
              </div>
              <div className="text-[12.5px] text-lapki-muted flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-lapki-subtle shrink-0" />
                <span className="truncate">
                  {profile.storeName} • {profile.city}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              haptic.selection();
              openBreeds(true);
            }}
            aria-label="Параметры подбора"
            className="w-10 h-10 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-ink shrink-0 active:scale-95 transition-transform"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Verified Banner */}
        <div className="p-3 rounded-[18px] bg-lapki-emeraldSoft flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-lapki-emerald text-white shrink-0 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-bold text-lapki-emerald leading-tight">
              Персональный магазин изолирован
            </div>
            <div className="text-[11.5px] text-lapki-ink/75 dark:text-white/75 truncate mt-0.5">
              Корзина, избранное и заказы привязаны только к этому аккаунту
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setEditProfileOpen(true);
            }}
            className="h-11 rounded-full bg-lapki-elevated text-lapki-ink font-semibold text-[13.5px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
          >
            <Pencil className="w-4 h-4 text-lapki-muted" />
            <span>Редактировать</span>
          </button>

          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setAccountSwitcherOpen(true);
            }}
            className="h-11 rounded-full bg-lapki-azureSoft text-lapki-azure font-bold text-[13.5px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
          >
            <Users className="w-4 h-4" />
            <span>Аккаунты</span>
          </button>
        </div>
      </section>

      {/* EXCLUSIVE ADMIN & MODERATOR ACCESS SECTION (ONLY VISIBLE TO ID 7746688563 / MODERATORS) */}
      {(isAdmin || isMod) && (
        <section className="rounded-[26px] bg-gradient-to-br from-[#1b1c22] to-[#2c1916] text-white p-4 shadow-glass-card border border-lapki-accent/30 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-lapki-accent" />
              <span className="text-[15px] font-bold">Управление системой</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-lapki-accent/20 text-lapki-accent text-[11px] font-bold price-numeral">
              ID {activeTgId}
            </span>
          </div>
          <p className="text-[12px] text-white/75 leading-snug">
            Эксклюзивное меню управления в реальном времени внутри Mini App.
          </p>

          <div className={cn('grid gap-2.5', isAdmin && isMod ? 'grid-cols-2' : 'grid-cols-1')}>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  haptic.impact('medium');
                  if (unreadAdminOrders > 0) {
                    setAdminPanelTab('orders');
                    markAdminOrdersRead();
                  }
                  setAdminPanelOpen(true);
                }}
                className="p-3 rounded-[20px] bg-red-500/20 border border-red-400/35 text-left flex flex-col gap-1 active:scale-95 transition-transform"
              >
                <div className="flex items-center justify-between">
                  <ShieldAlert className="w-5 h-5 text-red-400" />
                  {unreadAdminOrders > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold price-numeral">
                      +{unreadAdminOrders} заказ
                    </span>
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </div>
                <div className="text-[14px] font-bold mt-1">Панель Админа</div>
                <div className="text-[11px] text-white/70">
                  Заказы ({rtOrders.length}), юзеры, баны
                </div>
              </button>
            )}

            {isMod && (
              <button
                type="button"
                onClick={() => {
                  haptic.impact('medium');
                  setModPanelOpen(true);
                }}
                className="p-3 rounded-[20px] bg-lapki-accent/20 border border-lapki-accent/40 text-left flex flex-col gap-1 active:scale-95 transition-transform"
              >
                <div className="flex items-center justify-between">
                  <Sparkles className="w-5 h-5 text-lapki-accent" />
                  <span className="px-1.5 py-0.5 rounded bg-lapki-accent text-[9.5px] font-bold uppercase">
                    Live
                  </span>
                </div>
                <div className="text-[14px] font-bold mt-1">Панель Модера</div>
                <div className="text-[11px] text-white/70">Цены и добавление товаров</div>
              </button>
            )}
          </div>
        </section>
      )}

      {/* 3 Quick Metrics */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setHistoryMode('bookings')}
          className="rounded-[22px] bg-lapki-card p-3 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col items-center text-center gap-1.5 active:scale-95 transition-transform"
        >
          <div className="w-9 h-9 rounded-full bg-lapki-accentSoft text-lapki-accent flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
          <span className="text-[20px] font-bold text-lapki-ink price-numeral leading-none">
            {meetingsCount}
          </span>
          <span className="text-[11.5px] text-lapki-muted">Встречи</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cart')}
          className="rounded-[22px] bg-lapki-card p-3 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col items-center text-center gap-1.5 active:scale-95 transition-transform"
        >
          <div className="w-9 h-9 rounded-full bg-lapki-emeraldSoft text-lapki-emerald flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <span className="text-[20px] font-bold text-lapki-ink price-numeral leading-none">
            {cartCount}
          </span>
          <span className="text-[11.5px] text-lapki-muted">Корзина</span>
        </button>

        <button
          type="button"
          onClick={() => setHistoryMode('docs')}
          className="rounded-[22px] bg-lapki-card p-3 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col items-center text-center gap-1.5 active:scale-95 transition-transform"
        >
          <div className="w-9 h-9 rounded-full bg-lapki-azureSoft text-lapki-azure flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
          <span className="text-[20px] font-bold text-lapki-ink price-numeral leading-none">
            {bookings.filter((b) => b.status !== 'cancelled').length}
          </span>
          <span className="text-[11.5px] text-lapki-muted">Договоры</span>
        </button>
      </div>

      {/* Active Booking Card */}
      {activeBooking && (
        <section className="rounded-[26px] bg-lapki-card p-4 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-lapki-emeraldSoft text-lapki-emerald text-[11.5px] font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-lapki-emerald" />
              {activeBooking.status === 'active' ? 'Активная бронь' : 'Последняя встреча'}
            </span>
            <span className="text-[12.5px] font-semibold text-lapki-muted price-numeral">
              #{activeBooking.id}
            </span>
          </div>

          <div
            onClick={() => openConfirmedBooking(activeBooking.id)}
            className="flex items-center gap-3 cursor-pointer"
          >
            <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 bg-lapki-elevated">
              <SmartImage
                src={activeBooking.petImage}
                alt={activeBooking.petName}
                className="w-full h-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[16.5px] font-bold text-lapki-ink truncate">
                  {activeBooking.petName}
                </h2>
                <span className="text-[16px] font-bold text-lapki-accent price-numeral shrink-0">
                  {formatPrice(activeBooking.depositAmount + activeBooking.remainderAmount)}
                </span>
              </div>
              <div className="text-[12.5px] text-lapki-muted truncate mt-0.5">
                {activeBooking.nurseryName}
              </div>
              <div className="text-[12px] font-semibold text-lapki-accent flex items-center gap-1 mt-1">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {activeBooking.dateLabel} • {activeBooking.timeSlot}
                </span>
              </div>
            </div>
          </div>

          <div className="px-3 py-2 rounded-2xl bg-lapki-elevated flex items-center justify-between gap-2 text-[12px]">
            <span className="text-lapki-ink font-medium flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-lapki-azure shrink-0" />
              Задаток {formatPrice(activeBooking.depositAmount)} на эскроу
            </span>
            <span className="text-lapki-emerald font-bold flex items-center gap-1 shrink-0">
              <BadgeCheck className="w-3.5 h-3.5" />
              Безопасно
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                haptic.selection();
                openConfirmedBooking(activeBooking.id);
              }}
              className="h-11 rounded-full bg-lapki-elevated text-lapki-ink font-semibold text-[13.5px] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <Navigation className="w-4 h-4 text-lapki-azure" />
              <span>Маршрут</span>
            </button>

            <button
              type="button"
              onClick={() => {
                haptic.selection();
                openBreederChat(activeBooking.nurseryId, activeBooking.petName);
              }}
              className="h-11 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-semibold text-[13.5px] shadow-cta-orange flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Заводчик</span>
            </button>
          </div>
        </section>
      )}

      {/* Group 1: My Pets & Bookings */}
      <div className="flex flex-col gap-2">
        <span className="px-2 text-[11.5px] font-bold uppercase tracking-wider text-lapki-muted">
          Мои питомцы и бронирования
        </span>
        <div className="rounded-[24px] bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] overflow-hidden divide-y divide-black/[0.05] dark:divide-white/[0.08]">
          <button
            type="button"
            onClick={() => setHistoryMode('bookings')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-lapki-elevated/60 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <History className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">
                  История бронирований
                </div>
                <div className="text-[12px] text-lapki-muted">
                  Всего записей: {bookings.length}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-lapki-subtle shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setHistoryMode('docs')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-lapki-elevated/60 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">
                  Договоры и ветпаспорта
                </div>
                <div className="text-[12px] text-lapki-muted">Цифровые оригиналы РКФ</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-lapki-subtle shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('favorites')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-lapki-elevated/60 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Building2 className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">
                  Сохранённые питомники
                </div>
                <div className="text-[12px] text-lapki-muted">
                  Подписок: {favoriteNurseryIds.length} сертифицированных клуба
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-lapki-subtle shrink-0" />
          </button>
        </div>
      </div>

      {/* Group 2: Security & Payments */}
      <div className="flex flex-col gap-2">
        <span className="px-2 text-[11.5px] font-bold uppercase tracking-wider text-lapki-muted">
          Безопасность и оплата
        </span>
        <div className="rounded-[24px] bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] overflow-hidden divide-y divide-black/[0.05] dark:divide-white/[0.08]">
          <button
            type="button"
            onClick={() =>
              showToast(`Активная карта: ${profile.verifiedCardMask} + Telegram Pay`, 'info')
            }
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-lapki-elevated/60 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CreditCard className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">
                  Telegram Pay и карты
                </div>
                <div className="text-[12px] text-lapki-muted price-numeral">
                  {profile.verifiedCardMask}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-lapki-subtle shrink-0" />
          </button>

          <button
            type="button"
            onClick={() =>
              showToast('Задаток заморожен на спецсчёте до осмотра малыша и чипа', 'success')
            }
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-lapki-elevated/60 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <ShieldCheck className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">
                  Эскроу-гарантия «Лапки»
                </div>
                <div className="text-[12px] text-lapki-muted">
                  100% возврат до передачи питомца
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-lapki-subtle shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setEditProfileOpen(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-lapki-elevated/60 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <BadgeCheck className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">Верификация ID</div>
                <div className="text-[12px] text-lapki-muted">Подтверждено Госуслугами</div>
              </div>
            </div>
            <BadgeCheck className="w-5 h-5 text-lapki-emerald shrink-0" />
          </button>
        </div>
      </div>

      {/* Group 3: Settings & Support */}
      <div className="flex flex-col gap-2">
        <span className="px-2 text-[11.5px] font-bold uppercase tracking-wider text-lapki-muted">
          Настройки и помощь
        </span>
        <div className="rounded-[24px] bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] overflow-hidden divide-y divide-black/[0.05] dark:divide-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              haptic.selection();
              cycleThemeMode();
            }}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-lapki-elevated/60 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Palette className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">Тема оформления</div>
                <div className="text-[12px] text-lapki-muted">Liquid Glass iOS & Telegram</div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-lapki-elevated text-[12px] font-semibold text-lapki-ink">
              {themeLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              haptic.selection();
              updateProfile({ botNotifications: !profile.botNotifications });
              showToast(
                !profile.botNotifications
                  ? 'Уведомления бота включены'
                  : 'Уведомления бота отключены',
                'info',
              );
            }}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <BellRing className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">Уведомления бота</div>
                <div className="text-[12px] text-lapki-muted">Статусы встреч в Telegram</div>
              </div>
            </div>
            <div
              className={cn(
                'w-12 h-7 rounded-full p-0.5 transition-colors flex items-center shrink-0',
                profile.botNotifications
                  ? 'bg-lapki-accent justify-end'
                  : 'bg-lapki-elevated justify-start',
              )}
            >
              <div className="w-6 h-6 rounded-full bg-white shadow" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => openBreederChat('nursery-solnechny', 'Консультация вет-эксперта')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-lapki-elevated/60 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Stethoscope className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">Вет-поддержка 24/7</div>
                <div className="text-[12px] text-lapki-muted">Дежурный ветеринар онлайн</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[12px] font-bold text-lapki-emerald flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-lapki-emerald" />
                Онлайн
              </span>
              <ChevronRight className="w-4 h-4 text-lapki-subtle" />
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              showToast('Лапки v3.0 • Realtime Multi-Account Telegram Mini App', 'info')
            }
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-lapki-elevated/60 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Info className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-[14.5px] font-semibold text-lapki-ink">О сервисе «Лапки»</div>
                <div className="text-[12px] text-lapki-muted">Версия 3.0 (Realtime & Cart)</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-lapki-subtle shrink-0" />
          </button>
        </div>
      </div>

      {/* Switch Account CTA */}
      <button
        type="button"
        onClick={() => {
          haptic.selection();
          setAccountSwitcherOpen(true);
        }}
        className="w-full h-12 rounded-[20px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] text-lapki-azure font-semibold text-[14.5px] flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
      >
        <Store className="w-4 h-4" />
        <span>Сменить аккаунт / магазин на устройстве</span>
      </button>

      {/* Footer */}
      <footer className="text-center py-2">
        <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-lapki-muted">
          <PawPrint className="w-3.5 h-3.5 text-lapki-accent" />
          <span>ЛАПКИ • TELEGRAM APP</span>
        </div>
        <p className="text-[11.5px] text-lapki-subtle mt-0.5">
          Безопасная экосистема питомцев с родословной
        </p>
      </footer>

      <BookingsHistoryModal mode={historyMode} onClose={() => setHistoryMode(null)} />
    </div>
  );
}
