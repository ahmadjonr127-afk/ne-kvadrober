import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Ban,
  BarChart3,
  CheckCircle2,
  Clock,
  Copy,
  Megaphone,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import { SUPER_ADMIN_TG_ID } from '../../services/accountStorage';
import { testAdminBotNotification } from '../../services/realtimeService';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import Avatar from '../common/Avatar';
import SmartImage from '../common/SmartImage';
import AdminAnalyticsChart from './AdminAnalyticsChart';
import CatalogModerationView from './CatalogModerationView';
import { formatDateTime, formatPrice, formatRelativeTime } from '../../utils/format';
import type { ActivityLogEntry, RealtimeOrderStatus, SystemAnnouncement } from '../../types';
import { cn } from '../../utils/cn';

const BAN_PRESETS = ['Нарушение правил', 'Фейковые брони', 'Спам в чате'];

const ANNOUNCEMENT_TEMPLATES = [
  '🔥 Новинка! Сатору Годзё, Сукуна, Нанами и Огурчик Рик уже на витрине!',
  '⚡ Обновлённая «Семёрка Пацанов» — скидки до 20% сегодня',
  '🚚 Бесплатная бережная зоо-доставка по Москве при броне от 50 000 ₽',
];

const ANNOUNCEMENT_TONES: {
  id: NonNullable<SystemAnnouncement['tone']>;
  label: string;
  previewClass: string;
}[] = [
  {
    id: 'accent',
    label: 'Оранжевый',
    previewClass: 'bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white',
  },
  {
    id: 'emerald',
    label: 'Изумруд',
    previewClass: 'bg-gradient-to-r from-[#08B146] to-[#006E28] text-white',
  },
  {
    id: 'dark',
    label: 'Тёмный',
    previewClass: 'bg-gradient-to-r from-[#1f1c2c] to-[#3a1c1a] text-white',
  },
  {
    id: 'danger',
    label: 'Срочный',
    previewClass: 'bg-gradient-to-r from-red-600 to-rose-700 text-white',
  },
];

export default function AdminPanelSheet() {
  const open = useAppStore((s) => s.isAdminPanelOpen);
  const setOpen = useAppStore((s) => s.setAdminPanelOpen);
  const activeTgId = useAppStore((s) => s.activeTgId);
  const rtRoles = useAppStore((s) => s.rtRoles);

  useBackButton(open, () => setOpen(false));

  const isAllowed = activeTgId === SUPER_ADMIN_TG_ID || rtRoles[activeTgId] === 'admin';
  if (!open || !isAllowed) return null;

  return <AdminPanelInner />;
}

function AdminPanelInner() {
  const setOpen = useAppStore((s) => s.setAdminPanelOpen);
  const tab = useAppStore((s) => s.adminPanelTab);
  const setTab = useAppStore((s) => s.setAdminPanelTab);
  const markAdminOrdersRead = useAppStore((s) => s.markAdminOrdersRead);
  const notifications = useAppStore((s) => s.notifications);
  const activeTgId = useAppStore((s) => s.activeTgId);
  const catalogItems = useAppStore((s) => s.catalogItems);
  const rtUsers = useAppStore((s) => s.rtUsers);
  const rtBans = useAppStore((s) => s.rtBans);
  const rtRoles = useAppStore((s) => s.rtRoles);
  const rtLogs = useAppStore((s) => s.rtLogs);
  const rtOrders = useAppStore((s) => s.rtOrders);
  const rtAnnouncement = useAppStore((s) => s.rtAnnouncement);
  const adminBanUser = useAppStore((s) => s.adminBanUser);
  const adminUnbanUser = useAppStore((s) => s.adminUnbanUser);
  const adminSetRole = useAppStore((s) => s.adminSetRole);
  const adminSetAnnouncement = useAppStore((s) => s.adminSetAnnouncement);
  const adminUpdateOrderStatus = useAppStore((s) => s.adminUpdateOrderStatus);
  const adminClearLogs = useAppStore((s) => s.adminClearLogs);
  const heartbeatPresence = useAppStore((s) => s.heartbeatPresence);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic, isTelegramEnv } = useTelegram();

  const [userFilter, setUserFilter] = useState<'all' | 'online' | 'mods' | 'banned'>('all');
  const [search, setSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | RealtimeOrderStatus>('all');
  const [banTargetId, setBanTargetId] = useState<number | null>(null);
  const [banReason, setBanReason] = useState('Нарушение правил площадки');
  const [manualId, setManualId] = useState('');
  const [manualActionMode, setManualActionMode] = useState<'ban' | 'mod'>('ban');
  const [logToneFilter, setLogToneFilter] = useState<'all' | ActivityLogEntry['tone']>('all');
  const [logSearch, setLogSearch] = useState('');
  const [announcementTextDraft, setAnnouncementTextDraft] = useState<string | null>(null);
  const [announcementToneDraft, setAnnouncementToneDraft] = useState<
    NonNullable<SystemAnnouncement['tone']> | null
  >(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isTestingBot, setIsTestingBot] = useState(false);
  const [botStatusNote, setBotStatusNote] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const announcementText = announcementTextDraft ?? (rtAnnouncement.text || '');
  const announcementTone = announcementToneDraft ?? (rtAnnouncement.tone || 'accent');

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  // Combine tracked rtUsers AND any manually banned / roled IDs so none ever disappear from management
  const mergedUsers = useMemo(() => {
    const map = new Map<number, (typeof rtUsers)[number]>();
    for (const u of Object.values(rtUsers)) {
      map.set(u.tgId, u);
    }
    for (const b of Object.values(rtBans)) {
      if (b.active && !map.has(b.tgId)) {
        map.set(b.tgId, {
          tgId: b.tgId,
          accountId: `tg_${b.tgId}`,
          name: `Пользователь #${b.tgId}`,
          username: `id:${b.tgId}`,
          avatarUrl: '',
          city: 'Не в сети',
          platform: 'Telegram',
          cartCount: 0,
          favoritesCount: 0,
          bookingsCount: 0,
          totalSpent: 0,
          online: false,
          lastSeenAt: 0,
        });
      }
    }
    for (const [idStr, role] of Object.entries(rtRoles)) {
      const id = Number(idStr);
      if (id && role !== 'user' && !map.has(id)) {
        map.set(id, {
          tgId: id,
          accountId: `tg_${id}`,
          name: id === SUPER_ADMIN_TG_ID ? 'Владелец Лапок' : `Модератор #${id}`,
          username: `id:${id}`,
          avatarUrl: '',
          city: 'Москва',
          platform: 'Telegram',
          cartCount: 0,
          favoritesCount: 0,
          bookingsCount: 0,
          totalSpent: 0,
          online: false,
          lastSeenAt: 0,
        });
      }
    }
    return Array.from(map.values());
  }, [rtUsers, rtBans, rtRoles]);

  const usersCounts = useMemo(() => {
    let online = 0;
    let mods = 0;
    let banned = 0;
    for (const u of mergedUsers) {
      if (u.lastSeenAt > 0 && now - u.lastSeenAt < 65000) online += 1;
      const role = u.tgId === SUPER_ADMIN_TG_ID ? 'admin' : (rtRoles[u.tgId] ?? 'user');
      if (role === 'moderator' || role === 'admin') mods += 1;
      if (rtBans[u.tgId]?.active) banned += 1;
    }
    return { all: mergedUsers.length, online, mods, banned };
  }, [mergedUsers, now, rtRoles, rtBans]);

  const usersList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedUsers
      .filter((u) => {
        const isOnline = u.lastSeenAt > 0 && now - u.lastSeenAt < 65000;
        const isBanned = Boolean(rtBans[u.tgId]?.active);
        const role = u.tgId === SUPER_ADMIN_TG_ID ? 'admin' : (rtRoles[u.tgId] ?? 'user');

        if (userFilter === 'online' && !isOnline) return false;
        if (userFilter === 'mods' && role !== 'moderator' && role !== 'admin') return false;
        if (userFilter === 'banned' && !isBanned) return false;

        if (!q) return true;
        return (
          String(u.tgId).includes(q) ||
          u.name.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt);
  }, [mergedUsers, search, userFilter, now, rtBans, rtRoles]);

  const orderStatusCounts = useMemo(() => {
    let newCount = 0;
    let confirmedCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;
    for (const o of rtOrders) {
      const st = o.status || 'new';
      if (st === 'new') newCount += 1;
      else if (st === 'confirmed') confirmedCount += 1;
      else if (st === 'completed') completedCount += 1;
      else if (st === 'cancelled') cancelledCount += 1;
    }
    return {
      all: rtOrders.length,
      new: newCount,
      confirmed: confirmedCount,
      completed: completedCount,
      cancelled: cancelledCount,
    };
  }, [rtOrders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return rtOrders.filter((o) => {
      const st = o.status || 'new';
      if (orderStatusFilter !== 'all' && st !== orderStatusFilter) return false;
      if (!q) return true;
      const itemsText = o.items.map((i) => `${i.petName} ${i.petBreed}`).join(' ');
      return (
        o.id.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerUsername.toLowerCase().includes(q) ||
        o.buyerPhone.toLowerCase().includes(q) ||
        (o.address || '').toLowerCase().includes(q) ||
        o.comment.toLowerCase().includes(q) ||
        itemsText.toLowerCase().includes(q) ||
        String(o.buyerTgId).includes(q)
      );
    });
  }, [rtOrders, orderSearch, orderStatusFilter]);

  const unreadOrdersCount = notifications.filter(
    (n) => n.type === 'admin_order' && !n.read,
  ).length;

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return rtLogs.filter((l) => {
      if (logToneFilter !== 'all' && l.tone !== logToneFilter) return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.detail.toLowerCase().includes(q) ||
        l.userName.toLowerCase().includes(q) ||
        String(l.tgId).includes(q)
      );
    });
  }, [rtLogs, logToneFilter, logSearch]);

  const catalogAnalytics = useMemo(() => {
    const visible = catalogItems.filter((i) => i.status !== 'hidden').length;
    const reserved = catalogItems.filter((i) => i.status === 'reserved').length;
    const hidden = catalogItems.filter((i) => i.status === 'hidden').length;
    const theBoys = catalogItems.filter((i) => i.collection === 'the_boys').length;
    const jjk = catalogItems.filter((i) => i.collection === 'jjk').length;
    const rick = catalogItems.filter((i) => i.collection === 'rick_morty').length;
    const fnaf = catalogItems.filter((i) => i.collection === 'fnaf').length;
    const breakingBad = catalogItems.filter((i) => i.collection === 'breaking_bad').length;
    const totalGmv = Object.values(rtUsers).reduce((sum, u) => sum + (u.totalSpent || 0), 0);
    const totalBookings = Object.values(rtUsers).reduce(
      (sum, u) => sum + (u.bookingsCount || 0),
      0,
    );
    return {
      visible,
      reserved,
      hidden,
      theBoys,
      jjk,
      rick,
      fnaf,
      breakingBad,
      totalGmv,
      totalBookings,
    };
  }, [catalogItems, rtUsers]);

  const allSessionUsers = Object.values(rtUsers);
  const onlineCount = allSessionUsers.filter((u) => now - u.lastSeenAt < 65000).length;
  const bannedCount = Object.values(rtBans).filter((b) => b.active).length;

  const isLiveCloud = isSupabaseConfigured && isTelegramEnv;

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard?.writeText(value);
      showToast(`${label} скопирован`, 'info');
    } catch {
      showToast(`${label}: ${value}`, 'info');
    }
  };

  const copyId = async (tgId: number) => {
    await copyText(String(tgId), `ID ${tgId}`);
  };

  const handleManualAction = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(manualId.trim());
    if (!targetNum || !Number.isInteger(targetNum) || targetNum <= 0) {
      showToast('Введите корректный числовой Telegram ID', 'warning');
      return;
    }
    if (targetNum === SUPER_ADMIN_TG_ID) {
      showToast('Нельзя изменить статус супер-админа', 'warning');
      return;
    }
    if (manualActionMode === 'ban') {
      haptic.notification('warning');
      await adminBanUser(targetNum, banReason.trim() || 'Нарушение правил площадки');
    } else {
      haptic.selection();
      await adminSetRole(targetNum, 'moderator');
    }
    setManualId('');
  };

  const selectedToneStyle =
    ANNOUNCEMENT_TONES.find((t) => t.id === announcementTone) ?? ANNOUNCEMENT_TONES[0]!;

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      {/* Header */}
      <header className="h-14 px-4 glass-bar flex items-center justify-between gap-2 shrink-0 pt-safe">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex items-center gap-0.5 text-[15px] font-medium text-lapki-azure -ml-1"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Назад</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
          <span className="text-[15.5px] font-bold text-lapki-ink truncate">Панель Админа</span>
        </div>

        <button
          type="button"
          onClick={async () => {
            setIsSyncing(true);
            haptic.selection();
            await heartbeatPresence();
            setNow(Date.now());
            setIsSyncing(false);
            showToast('Данные обновлены', 'info');
          }}
          aria-label="Обновить данные"
          className="w-9 h-9 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-ink active:scale-95 transition-transform shrink-0"
        >
          <RefreshCw className={cn('w-4 h-4', isSyncing && 'animate-spin')} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-10 flex flex-col gap-3.5 no-scrollbar">
        {/* Live Connection Pill */}
        <div className="px-3.5 py-2.5 rounded-[18px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Radio
              className={cn(
                'w-4 h-4 shrink-0 animate-pulse',
                isLiveCloud ? 'text-lapki-emerald' : 'text-amber-500',
              )}
            />
            <div className="min-w-0">
              <div className="text-[12px] font-bold text-lapki-ink truncate">
                {isLiveCloud
                  ? 'Supabase WebSocket Live'
                  : isSupabaseConfigured
                    ? 'Web Preview (Local Broadcast)'
                    : 'Local Realtime (BroadcastChannel)'}
              </div>
              <div className="text-[10.5px] text-lapki-muted truncate">
                {isLiveCloud
                  ? 'Изменения синхронизируются для всех пользователей'
                  : 'Синхронизация между вкладками и профилями устройства'}
              </div>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-lapki-elevated text-[10.5px] font-bold text-lapki-ink price-numeral shrink-0">
            ID {activeTgId}
          </span>
        </div>

        {/* 4 KPI Metrics */}
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('users');
              setUserFilter('online');
            }}
            className="rounded-[18px] bg-lapki-card p-2.5 text-center border border-black/[0.04] dark:border-white/[0.08] active:scale-95 transition-transform"
          >
            <div className="text-[17px] font-extrabold text-lapki-emerald price-numeral">
              {onlineCount}
            </div>
            <div className="text-[10.5px] text-lapki-muted font-medium">Онлайн</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('users');
              setUserFilter('all');
            }}
            className="rounded-[18px] bg-lapki-card p-2.5 text-center border border-black/[0.04] dark:border-white/[0.08] active:scale-95 transition-transform"
          >
            <div className="text-[17px] font-extrabold text-lapki-ink price-numeral">
              {mergedUsers.length}
            </div>
            <div className="text-[10.5px] text-lapki-muted font-medium">Юзеров</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('orders');
              markAdminOrdersRead();
            }}
            className="rounded-[18px] bg-lapki-card p-2.5 text-center border border-black/[0.04] dark:border-white/[0.08] active:scale-95 transition-transform"
          >
            <div className="text-[17px] font-extrabold text-lapki-accent price-numeral">
              {rtOrders.length}
            </div>
            <div className="text-[10.5px] text-lapki-muted font-medium">Заказов</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('users');
              setUserFilter('banned');
            }}
            className="rounded-[18px] bg-lapki-card p-2.5 text-center border border-black/[0.04] dark:border-white/[0.08] active:scale-95 transition-transform"
          >
            <div className="text-[17px] font-extrabold text-red-500 price-numeral">
              {bannedCount}
            </div>
            <div className="text-[10.5px] text-lapki-muted font-medium">В бане</div>
          </button>
        </div>

        {/* 6 Section Tabs */}
        <div className="p-1 rounded-full bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] flex gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'orders', label: 'Заказы', icon: ShoppingBag, badge: unreadOrdersCount },
              { id: 'analytics', label: 'График', icon: TrendingUp, badge: 0 },
              { id: 'users', label: 'Юзеры', icon: Users, badge: 0 },
              { id: 'catalog', label: 'Товары', icon: Package, badge: 0 },
              { id: 'logs', label: 'Логи', icon: Activity, badge: 0 },
              { id: 'settings', label: 'Витрина', icon: Megaphone, badge: 0 },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  haptic.selection();
                  setTab(t.id);
                  if (t.id === 'orders') markAdminOrdersRead();
                }}
                className={cn(
                  'relative shrink-0 min-w-[76px] py-2 px-2.5 rounded-full text-[11.5px] font-bold flex items-center justify-center gap-1 transition-all',
                  active ? 'bg-lapki-accent text-white shadow-sm' : 'text-lapki-muted',
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
                {t.badge > 0 && (
                  <span
                    className={cn(
                      'px-1.5 py-0.2 rounded-full text-[9.5px] font-extrabold price-numeral',
                      active ? 'bg-white text-lapki-accent' : 'bg-red-500 text-white',
                    )}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {tab === 'orders' && (
          <div className="flex flex-col gap-3">
            {/* Telegram Bot Admin Notification Check Bar */}
            <div className="px-3.5 py-2.5 rounded-[20px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[12px] font-bold text-lapki-ink flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-lapki-azure shrink-0" />
                  <span className="truncate">Уведомления в Telegram-бот (ID {SUPER_ADMIN_TG_ID})</span>
                </div>
                <div className="text-[10.5px] text-lapki-muted truncate mt-0.5">
                  {botStatusNote || 'Заказы приходят только на аккаунт админа'}
                </div>
              </div>
              <button
                type="button"
                disabled={isTestingBot}
                onClick={async () => {
                  setIsTestingBot(true);
                  haptic.selection();
                  const res = await testAdminBotNotification();
                  setIsTestingBot(false);
                  if (res.ok && res.telegramSent > 0) {
                    setBotStatusNote('✓ Тест доставлен в Telegram админа');
                    showToast('Сообщение отправлено в Telegram-бот админа!', 'success');
                  } else {
                    const err = res.telegramError || 'Проверьте TELEGRAM_BOT_TOKEN в Netlify и /start у бота';
                    setBotStatusNote(`⚠ ${err}`);
                    showToast(err, 'warning');
                  }
                }}
                className="px-3 py-1.5 rounded-full bg-lapki-azureSoft text-lapki-azure text-[11px] font-bold shrink-0 active:scale-95 transition-transform disabled:opacity-60"
              >
                {isTestingBot ? 'Проверка…' : 'Тест бота'}
              </button>
            </div>

            <div className="rounded-[20px] bg-lapki-card px-3.5 py-2.5 border border-black/[0.05] dark:border-white/[0.1] flex items-center gap-2">
              <Search className="w-4 h-4 text-lapki-muted shrink-0" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Поиск по номеру, адресу, имени, приписке..."
                className="w-full bg-transparent text-[13.5px] text-lapki-ink outline-none"
              />
              {orderSearch && (
                <button
                  type="button"
                  onClick={() => setOrderSearch('')}
                  className="w-6 h-6 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-muted shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Order Status Filter Chips */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {(
                [
                  { id: 'all', label: `Все (${orderStatusCounts.all})` },
                  { id: 'new', label: `Новые (${orderStatusCounts.new})` },
                  { id: 'confirmed', label: `В работе (${orderStatusCounts.confirmed})` },
                  { id: 'completed', label: `Выполнены (${orderStatusCounts.completed})` },
                  { id: 'cancelled', label: `Отменены (${orderStatusCounts.cancelled})` },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setOrderStatusFilter(chip.id)}
                  className={cn(
                    'shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-bold transition-all',
                    orderStatusFilter === chip.id
                      ? 'bg-lapki-ink text-lapki-card dark:bg-white dark:text-black'
                      : 'bg-lapki-card text-lapki-muted border border-black/[0.04] dark:border-white/[0.08]',
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-6 rounded-[24px] bg-lapki-card text-center border border-black/[0.04] dark:border-white/[0.08] flex flex-col items-center gap-2">
                <ShoppingBag className="w-8 h-8 text-lapki-subtle" />
                <div className="text-[14.5px] font-bold text-lapki-ink">Заказов пока нет</div>
                <p className="text-[12.5px] text-lapki-muted max-w-[270px]">
                  Когда покупатель оформит заказ, здесь появятся состав, время, адрес, телефон и приписка к заказу, а также придёт сообщение в Telegram-бот.
                </p>
              </div>
            ) : (
              filteredOrders.map((order) => {
                const status = order.status || 'new';
                const statusMeta =
                  status === 'confirmed'
                    ? { label: 'В работе', cls: 'bg-lapki-azureSoft text-lapki-azure' }
                    : status === 'completed'
                      ? { label: 'Выполнен', cls: 'bg-lapki-emeraldSoft text-lapki-emerald' }
                      : status === 'cancelled'
                        ? { label: 'Отменён', cls: 'bg-red-500/12 text-red-500' }
                        : { label: 'Новый заказ', cls: 'bg-lapki-accentSoft text-lapki-accent' };

                const formatLabel =
                  order.format === 'delivery'
                    ? 'Зоо-доставка'
                    : order.format === 'video'
                      ? 'Видео-показ'
                      : 'В питомнике';
                const payLabel =
                  order.paymentMethod === 'tg_pay'
                    ? 'Telegram Pay'
                    : order.paymentMethod === 'ton'
                      ? 'TON Wallet'
                      : 'Карта';

                const itemsSubtotal = order.items.reduce(
                  (sum, it) => sum + it.price * it.quantity + (it.addOnKitPrice || 0),
                  0,
                );

                return (
                  <div
                    key={order.id}
                    className="rounded-[24px] bg-lapki-card p-3.5 border border-black/[0.04] dark:border-white/[0.08] shadow-sm flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[15.5px] font-extrabold text-lapki-ink price-numeral">
                            #{order.id}
                          </span>
                          <span className={cn('px-2 py-0.5 rounded-full text-[10.5px] font-bold', statusMeta.cls)}>
                            {statusMeta.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-lapki-elevated text-lapki-ink text-[10.5px] font-semibold">
                            {formatLabel}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-lapki-muted flex items-center gap-1 mt-1 price-numeral">
                          <Clock className="w-3.5 h-3.5 text-lapki-accent shrink-0" />
                          <span>
                            Оформлен: <strong className="text-lapki-ink">{formatDateTime(order.createdAt)}</strong> ({formatRelativeTime(order.createdAt)})
                          </span>
                        </div>
                        <div className="text-[11px] text-lapki-muted mt-0.5">
                          Желаемое время: {order.dateLabel}, {order.timeSlot}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[15.5px] font-extrabold text-lapki-accent price-numeral">
                          {formatPrice(order.orderTotal)}
                        </div>
                        <div className="text-[10.5px] text-lapki-emerald font-semibold price-numeral">
                          Эскроу: {formatPrice(order.depositTotal)}
                        </div>
                        <div className="text-[10.5px] text-lapki-muted">{payLabel}</div>
                      </div>
                    </div>

                    {/* Buyer Contact & Mandatory Address Card */}
                    <div className="p-3 rounded-2xl bg-lapki-elevated flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-bold text-lapki-ink truncate">
                            {order.buyerName}{' '}
                            <span className="font-medium text-lapki-azure">
                              {order.buyerUsername}
                            </span>
                          </div>
                          <div className="text-[11px] text-lapki-muted price-numeral">
                            Telegram ID: {order.buyerTgId}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void copyId(order.buyerTgId)}
                          aria-label="Скопировать ID"
                          className="w-8 h-8 rounded-full bg-lapki-card flex items-center justify-center text-lapki-muted shrink-0"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-black/[0.05] dark:border-white/[0.08]">
                        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-lapki-ink price-numeral min-w-0">
                          <Phone className="w-3.5 h-3.5 text-lapki-emerald shrink-0" />
                          <span className="truncate">{order.buyerPhone || 'Не указан'}</span>
                        </div>
                        {order.buyerPhone && (
                          <button
                            type="button"
                            onClick={() => void copyText(order.buyerPhone, 'Телефон')}
                            className="text-[11px] font-bold text-lapki-azure shrink-0"
                          >
                            Копировать
                          </button>
                        )}
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-1.5 text-[12.5px] text-lapki-ink min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-lapki-accent shrink-0 mt-0.5" />
                          <span className="break-words">
                            {order.address ? `${order.address} (${order.city})` : order.city}
                          </span>
                        </div>
                        {order.address && (
                          <button
                            type="button"
                            onClick={() => void copyText(order.address, 'Адрес')}
                            className="text-[11px] font-bold text-lapki-azure shrink-0"
                          >
                            Копировать
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Ordered Items */}
                    <div className="flex flex-col gap-1.5">
                      {order.items.map((it, idx) => (
                        <div
                          key={`${it.petId}-${idx}`}
                          className="flex items-center gap-2.5 text-[12.5px]"
                        >
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-lapki-elevated shrink-0">
                            <SmartImage
                              src={it.petImage}
                              alt={it.petName}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-lapki-ink truncate">
                              {it.petName}
                              {it.quantity > 1 ? ` × ${it.quantity}` : ''}
                            </div>
                            <div className="text-[11px] text-lapki-muted truncate">
                              {it.petBreed}
                              {it.addOnKitTitle ? ` • + ${it.addOnKitTitle}` : ''}
                            </div>
                          </div>
                          <span className="font-bold text-lapki-ink price-numeral shrink-0">
                            {formatPrice(it.price * it.quantity + (it.addOnKitPrice || 0))}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Financial Summary */}
                    <div className="px-3 py-2 rounded-xl bg-lapki-elevated/60 flex items-center justify-between text-[11.5px] text-lapki-muted price-numeral">
                      <span>
                        Товары: {formatPrice(itemsSubtotal)}
                        {order.deliveryFee > 0 ? ` • Доставка: ${formatPrice(order.deliveryFee)}` : ''}
                      </span>
                      <span className="font-bold text-lapki-ink">
                        Итого: {formatPrice(order.orderTotal)}
                      </span>
                    </div>

                    {/* Customer Order Note (Приписка к заказу) */}
                    <div
                      className={cn(
                        'p-3 rounded-2xl flex items-start gap-2 text-[12.5px]',
                        order.comment
                          ? 'bg-lapki-accentSoft/70 border border-lapki-accent/25 text-lapki-ink'
                          : 'bg-lapki-elevated/70 text-lapki-muted',
                      )}
                    >
                      <MessageSquare
                        className={cn(
                          'w-4 h-4 shrink-0 mt-0.5',
                          order.comment ? 'text-lapki-accent' : 'text-lapki-subtle',
                        )}
                      />
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider opacity-80">
                          Приписка к заказу
                        </div>
                        <div className="font-medium leading-snug mt-0.5 break-words">
                          {order.comment || 'Покупатель не оставил приписку'}
                        </div>
                      </div>
                    </div>

                    {/* Telegram Delivery Diagnostic Badge (when present) */}
                    {order.telegramSent !== undefined && (
                      <div
                        className={cn(
                          'px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-between gap-2',
                          order.telegramSent > 0
                            ? 'bg-lapki-emeraldSoft/70 text-lapki-emerald'
                            : 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
                        )}
                      >
                        <span>
                          {order.telegramSent > 0
                            ? `✓ Отправлено в Telegram-бот админа (${order.telegramSent})`
                            : `⚠ Бот не отправил в TG: ${order.telegramError || 'проверьте TELEGRAM_BOT_TOKEN и /start у бота'}`}
                        </span>
                      </div>
                    )}

                    {/* Status Management Buttons */}
                    <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-black/[0.05] dark:border-white/[0.08]">
                      <button
                        type="button"
                        disabled={status === 'confirmed'}
                        onClick={() => {
                          haptic.selection();
                          void adminUpdateOrderStatus(order.id, 'confirmed');
                        }}
                        className={cn(
                          'py-1.5 rounded-full text-[11px] font-bold transition-all',
                          status === 'confirmed'
                            ? 'bg-lapki-azure text-white'
                            : 'bg-lapki-azureSoft text-lapki-azure',
                        )}
                      >
                        В работу
                      </button>
                      <button
                        type="button"
                        disabled={status === 'completed'}
                        onClick={() => {
                          haptic.notification('success');
                          void adminUpdateOrderStatus(order.id, 'completed');
                        }}
                        className={cn(
                          'py-1.5 rounded-full text-[11px] font-bold transition-all',
                          status === 'completed'
                            ? 'bg-lapki-emerald text-white'
                            : 'bg-lapki-emeraldSoft text-lapki-emerald',
                        )}
                      >
                        Выполнен
                      </button>
                      <button
                        type="button"
                        disabled={status === 'cancelled'}
                        onClick={() => {
                          haptic.notification('warning');
                          void adminUpdateOrderStatus(order.id, 'cancelled');
                        }}
                        className={cn(
                          'py-1.5 rounded-full text-[11px] font-bold transition-all',
                          status === 'cancelled'
                            ? 'bg-red-500 text-white'
                            : 'bg-red-500/12 text-red-500',
                        )}
                      >
                        Отменить
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'analytics' && (
          <AdminAnalyticsChart
            orders={rtOrders}
            logs={rtLogs}
            catalogItems={catalogItems}
            users={allSessionUsers}
            nowMs={now}
          />
        )}

        {tab === 'users' && (
          <>
            {/* Search Users */}
            <div className="rounded-[20px] bg-lapki-card px-3.5 py-2.5 border border-black/[0.05] dark:border-white/[0.1] flex items-center gap-2">
              <Search className="w-4 h-4 text-lapki-muted shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск по ID, имени, @username, городу..."
                className="w-full bg-transparent text-[13.5px] text-lapki-ink outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="w-6 h-6 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-muted shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* User Filter Chips */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {(
                [
                  { id: 'all', label: `Все (${usersCounts.all})` },
                  { id: 'online', label: `Онлайн (${usersCounts.online})` },
                  { id: 'mods', label: `Команда (${usersCounts.mods})` },
                  { id: 'banned', label: `Забанены (${usersCounts.banned})` },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setUserFilter(chip.id)}
                  className={cn(
                    'shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-bold transition-all',
                    userFilter === chip.id
                      ? 'bg-lapki-ink text-lapki-card dark:bg-white dark:text-black'
                      : 'bg-lapki-card text-lapki-muted border border-black/[0.04] dark:border-white/[0.08]',
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Quick Action by Telegram ID (Ban OR Appoint Moderator) */}
            <form
              onSubmit={handleManualAction}
              className="rounded-[22px] bg-lapki-card p-3.5 border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-bold text-lapki-ink">
                  Быстрое действие по Telegram ID
                </span>
                <div className="p-0.5 rounded-full bg-lapki-elevated flex gap-0.5">
                  <button
                    type="button"
                    onClick={() => setManualActionMode('ban')}
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[10.5px] font-bold',
                      manualActionMode === 'ban'
                        ? 'bg-red-500 text-white'
                        : 'text-lapki-muted',
                    )}
                  >
                    Бан
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualActionMode('mod')}
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[10.5px] font-bold',
                      manualActionMode === 'mod'
                        ? 'bg-lapki-azure text-white'
                        : 'text-lapki-muted',
                    )}
                  >
                    Модер
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={manualId}
                  onChange={(e) => setManualId(e.target.value)}
                  placeholder="Введите Telegram ID..."
                  className="flex-1 bg-lapki-elevated px-3 py-2 rounded-xl text-[13px] text-lapki-ink price-numeral outline-none"
                />
                <button
                  type="submit"
                  className={cn(
                    'px-3.5 py-2 rounded-xl text-white text-[12.5px] font-bold shrink-0 flex items-center gap-1',
                    manualActionMode === 'ban' ? 'bg-red-500' : 'bg-lapki-azure',
                  )}
                >
                  {manualActionMode === 'ban' ? (
                    <>
                      <Ban className="w-3.5 h-3.5" />
                      <span>Забанить</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Назначить</span>
                    </>
                  )}
                </button>
              </div>

              {manualActionMode === 'ban' && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap gap-1">
                    {BAN_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setBanReason(preset)}
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10.5px] font-semibold',
                          banReason === preset
                            ? 'bg-red-500/15 text-red-500'
                            : 'bg-lapki-elevated text-lapki-muted',
                        )}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="Причина блокировки..."
                    className="w-full px-3 py-1.5 rounded-xl bg-lapki-elevated text-[12px] text-lapki-ink outline-none"
                  />
                </div>
              )}
            </form>

            {/* Users List */}
            {usersList.length === 0 ? (
              <div className="p-6 rounded-[22px] bg-lapki-card text-center text-[13px] text-lapki-muted border border-black/[0.04] dark:border-white/[0.08]">
                Пользователи по фильтру не найдены
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {usersList.map((u) => {
                  const isOnline = u.lastSeenAt > 0 && now - u.lastSeenAt < 65000;
                  const isBanned = Boolean(rtBans[u.tgId]?.active);
                  const userRole =
                    u.tgId === SUPER_ADMIN_TG_ID ? 'admin' : (rtRoles[u.tgId] ?? 'user');
                  const isSelfOwner = u.tgId === SUPER_ADMIN_TG_ID;

                  return (
                    <div
                      key={u.tgId}
                      className={cn(
                        'rounded-[22px] bg-lapki-card p-3.5 border shadow-sm flex flex-col gap-2.5',
                        isBanned
                          ? 'border-red-500/40 bg-red-500/[0.04]'
                          : 'border-black/[0.04] dark:border-white/[0.08]',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative shrink-0">
                            <Avatar src={u.avatarUrl} name={u.name} className="w-11 h-11" />
                            <span
                              className={cn(
                                'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-lapki-card',
                                isBanned
                                  ? 'bg-red-500'
                                  : isOnline
                                    ? 'bg-lapki-emerald'
                                    : 'bg-lapki-subtle',
                              )}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[14.5px] font-bold text-lapki-ink truncate">
                                {u.name}
                              </span>
                              {userRole === 'admin' && (
                                <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 text-[10px] font-bold">
                                  ADMIN
                                </span>
                              )}
                              {userRole === 'moderator' && (
                                <span className="px-1.5 py-0.5 rounded bg-lapki-accentSoft text-lapki-accent text-[10px] font-bold">
                                  MODER
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => void copyId(u.tgId)}
                              className="text-[12px] text-lapki-muted truncate price-numeral flex items-center gap-1 hover:text-lapki-ink"
                            >
                              <span>
                                {u.username} • ID {u.tgId}
                              </span>
                              <Copy className="w-3 h-3 opacity-60 shrink-0" />
                            </button>
                            <div className="text-[11px] text-lapki-subtle mt-0.5">
                              {u.city} • {u.platform} •{' '}
                              {isOnline
                                ? 'В сети'
                                : u.lastSeenAt > 0
                                  ? formatRelativeTime(u.lastSeenAt)
                                  : 'Офлайн'}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-[12px] font-bold text-lapki-ink price-numeral">
                            Корзина: {u.cartCount}
                          </div>
                          <div className="text-[11px] text-lapki-muted price-numeral">
                            Броней: {u.bookingsCount} • Избр: {u.favoritesCount}
                          </div>
                          {u.totalSpent > 0 && (
                            <div className="text-[11px] font-semibold text-lapki-emerald price-numeral">
                              {formatPrice(u.totalSpent)}
                            </div>
                          )}
                        </div>
                      </div>

                      {isBanned && (
                        <div className="px-3 py-1.5 rounded-xl bg-red-500/10 text-red-500 text-[11.5px] font-semibold">
                          Забанен: {rtBans[u.tgId]?.reason}
                        </div>
                      )}

                      {!isSelfOwner && (
                        <div className="flex items-center gap-2 pt-1 border-t border-black/[0.05] dark:border-white/[0.08]">
                          {isBanned ? (
                            <button
                              type="button"
                              onClick={() => {
                                haptic.notification('success');
                                void adminUnbanUser(u.tgId);
                              }}
                              className="flex-1 py-2 rounded-full bg-lapki-emeraldSoft text-lapki-emerald text-[12px] font-bold flex items-center justify-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Разбанить</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setBanTargetId(banTargetId === u.tgId ? null : u.tgId)}
                              className="flex-1 py-2 rounded-full bg-red-500/12 text-red-500 text-[12px] font-bold flex items-center justify-center gap-1"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Забанить</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              haptic.selection();
                              void adminSetRole(
                                u.tgId,
                                userRole === 'moderator' ? 'user' : 'moderator',
                              );
                            }}
                            className={cn(
                              'flex-1 py-2 rounded-full text-[12px] font-bold flex items-center justify-center gap-1',
                              userRole === 'moderator'
                                ? 'bg-lapki-elevated text-lapki-ink'
                                : 'bg-lapki-azureSoft text-lapki-azure',
                            )}
                          >
                            <UserCog className="w-3.5 h-3.5" />
                            <span>
                              {userRole === 'moderator' ? 'Снять модера' : 'Сделать модером'}
                            </span>
                          </button>
                        </div>
                      )}

                      {banTargetId === u.tgId && (
                        <div className="p-2.5 rounded-2xl bg-lapki-elevated flex flex-col gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {BAN_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setBanReason(preset)}
                                className={cn(
                                  'px-2.5 py-1 rounded-full text-[11px] font-semibold',
                                  banReason === preset
                                    ? 'bg-red-500 text-white'
                                    : 'bg-lapki-card text-lapki-muted',
                                )}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            value={banReason}
                            onChange={(e) => setBanReason(e.target.value)}
                            placeholder="Причина блокировки..."
                            className="w-full px-3 py-2 rounded-xl bg-lapki-card text-[12.5px] text-lapki-ink outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              haptic.notification('warning');
                              void adminBanUser(u.tgId, banReason);
                              setBanTargetId(null);
                            }}
                            className="w-full py-2 rounded-full bg-red-500 text-white text-[12.5px] font-bold"
                          >
                            Подтвердить бан (мгновенно)
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === 'catalog' && <CatalogModerationView />}

        {tab === 'logs' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <div className="flex-1 rounded-[18px] bg-lapki-card px-3 py-2 border border-black/[0.05] dark:border-white/[0.1] flex items-center gap-2">
                <Search className="w-4 h-4 text-lapki-muted shrink-0" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Фильтр по событию или юзеру..."
                  className="w-full bg-transparent text-[13px] text-lapki-ink outline-none"
                />
              </div>
              {!isLiveCloud && rtLogs.length > 0 && (
                <button
                  type="button"
                  onClick={() => void adminClearLogs()}
                  aria-label="Очистить логи"
                  className="px-3 py-2 rounded-[18px] bg-red-500/12 text-red-500 text-[12px] font-bold flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Очистить</span>
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {(
                [
                  { id: 'all', label: 'Все' },
                  { id: 'success', label: 'Успех' },
                  { id: 'warning', label: 'Правки' },
                  { id: 'danger', label: 'Баны/Удаления' },
                  { id: 'info', label: 'Инфо' },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setLogToneFilter(chip.id)}
                  className={cn(
                    'shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-bold',
                    logToneFilter === chip.id
                      ? 'bg-lapki-ink text-lapki-card dark:bg-white dark:text-black'
                      : 'bg-lapki-card text-lapki-muted border border-black/[0.04] dark:border-white/[0.08]',
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {filteredLogs.length === 0 ? (
              <div className="p-6 rounded-[22px] bg-lapki-card text-center text-[13px] text-lapki-muted border border-black/[0.04] dark:border-white/[0.08]">
                События появятся здесь в реальном времени.
              </div>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-[18px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'w-2 h-2 rounded-full shrink-0',
                          log.tone === 'danger'
                            ? 'bg-red-500'
                            : log.tone === 'warning'
                              ? 'bg-amber-500'
                              : log.tone === 'success'
                                ? 'bg-lapki-emerald'
                                : 'bg-lapki-azure',
                        )}
                      />
                      <span className="text-[13px] font-bold text-lapki-ink truncate">
                        {log.action}
                      </span>
                    </div>
                    <p className="text-[12px] text-lapki-muted mt-0.5">{log.detail}</p>
                    <p className="text-[11px] text-lapki-subtle mt-0.5 price-numeral">
                      {log.userName} ({log.username || `ID ${log.tgId}`})
                    </p>
                  </div>
                  <span className="text-[10.5px] text-lapki-subtle shrink-0">
                    {formatRelativeTime(log.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'settings' && (
          <div className="flex flex-col gap-3.5">
            {/* Storefront Analytics Summary */}
            <div className="rounded-[24px] bg-lapki-card p-4 border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-lapki-azure" />
                  <h2 className="text-[15.5px] font-bold text-lapki-ink">Аналитика витрины</h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-lapki-emeraldSoft text-lapki-emerald text-[11px] font-bold price-numeral">
                  {formatPrice(catalogAnalytics.totalGmv)} эскроу
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-2xl bg-lapki-elevated text-center">
                  <div className="text-[15px] font-extrabold text-lapki-ink price-numeral">
                    {catalogAnalytics.visible}
                  </div>
                  <div className="text-[10.5px] text-lapki-muted">На витрине</div>
                </div>
                <div className="p-2.5 rounded-2xl bg-lapki-elevated text-center">
                  <div className="text-[15px] font-extrabold text-amber-500 price-numeral">
                    {catalogAnalytics.reserved}
                  </div>
                  <div className="text-[10.5px] text-lapki-muted">В резерве</div>
                </div>
                <div className="p-2.5 rounded-2xl bg-lapki-elevated text-center">
                  <div className="text-[15px] font-extrabold text-lapki-azure price-numeral">
                    {catalogAnalytics.totalBookings}
                  </div>
                  <div className="text-[10.5px] text-lapki-muted">Всего броней</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-lime-500/15 text-lime-700 dark:text-lime-400">
                  Во все тяжкие: {catalogAnalytics.breakingBad}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  FNAF: {catalogAnalytics.fnaf}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-lapki-accentSoft text-lapki-accent">
                  Пацаны: {catalogAnalytics.theBoys}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-lapki-azureSoft text-lapki-azure">
                  Магическая битва: {catalogAnalytics.jjk}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-lapki-emeraldSoft text-lapki-emerald">
                  Рик и Морти: {catalogAnalytics.rick}
                </span>
                {catalogAnalytics.hidden > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-lapki-elevated text-lapki-muted">
                    Скрыто: {catalogAnalytics.hidden}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setTab('analytics')}
                className="w-full py-2.5 rounded-full bg-lapki-azureSoft text-lapki-azure text-[12.5px] font-bold flex items-center justify-center gap-1.5"
              >
                <TrendingUp className="w-4 h-4" />
                <span>Открыть подробный график динамики</span>
              </button>
            </div>

            {/* Announcement Banner Controls */}
            <div className="rounded-[24px] bg-lapki-card p-4 border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-lapki-accent" />
                  <h2 className="text-[15.5px] font-bold text-lapki-ink">
                    Глобальное объявление
                  </h2>
                </div>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[10.5px] font-bold',
                    rtAnnouncement.active
                      ? 'bg-lapki-emeraldSoft text-lapki-emerald'
                      : 'bg-lapki-elevated text-lapki-muted',
                  )}
                >
                  {rtAnnouncement.active ? 'Активно' : 'Скрыто'}
                </span>
              </div>

              {/* Tone Selector */}
              <div className="grid grid-cols-4 gap-1.5">
                {ANNOUNCEMENT_TONES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAnnouncementToneDraft(t.id)}
                    className={cn(
                      'py-1.5 px-1 rounded-xl text-[11px] font-bold border transition-all',
                      announcementTone === t.id
                        ? 'border-lapki-accent bg-lapki-accentSoft text-lapki-accent'
                        : 'border-transparent bg-lapki-elevated text-lapki-muted',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={announcementText}
                onChange={(e) => setAnnouncementTextDraft(e.target.value)}
                placeholder="Например: Скидка 15% на всю коллекцию Магическая битва и Пацаны!"
                className="w-full p-3 rounded-2xl bg-lapki-elevated text-[13.5px] text-lapki-ink outline-none resize-none"
              />

              {/* Quick Templates */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold text-lapki-muted flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-lapki-accent" />
                  Быстрые шаблоны
                </span>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  {ANNOUNCEMENT_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setAnnouncementTextDraft(tpl)}
                      className="shrink-0 max-w-[230px] truncate px-3 py-1.5 rounded-full bg-lapki-elevated text-[11.5px] font-medium text-lapki-ink hover:bg-lapki-soft"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Preview */}
              {announcementText.trim() && (
                <div className="flex flex-col gap-1">
                  <span className="text-[10.5px] font-semibold text-lapki-muted">
                    Предпросмотр на витрине:
                  </span>
                  <div
                    className={cn(
                      'rounded-[18px] px-3.5 py-2.5 flex items-center gap-2.5 shadow-sm',
                      selectedToneStyle.previewClass,
                    )}
                  >
                    <Megaphone className="w-4 h-4 shrink-0" />
                    <span className="text-[12.5px] font-semibold leading-snug">
                      {announcementText}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!announcementText.trim()) {
                      showToast('Введите текст объявления', 'warning');
                      return;
                    }
                    haptic.notification('success');
                    void adminSetAnnouncement(announcementText.trim(), true, announcementTone);
                    setAnnouncementTextDraft(null);
                    setAnnouncementToneDraft(null);
                  }}
                  className="py-2.5 rounded-full bg-lapki-accent text-white text-[13px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Опубликовать</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptic.selection();
                    void adminSetAnnouncement('', false, announcementTone);
                    setAnnouncementTextDraft(null);
                    setAnnouncementToneDraft(null);
                  }}
                  className="py-2.5 rounded-full bg-lapki-elevated text-lapki-ink text-[13px] font-semibold active:scale-95 transition-transform"
                >
                  Скрыть баннер
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
