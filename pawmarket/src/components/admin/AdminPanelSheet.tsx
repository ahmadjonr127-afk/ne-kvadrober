import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Megaphone,
  Radio,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import { SUPER_ADMIN_TG_ID } from '../../services/accountStorage';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import Avatar from '../common/Avatar';
import { formatPrice, formatRelativeTime } from '../../utils/format';
import { cn } from '../../utils/cn';

const BAN_PRESETS = ['Нарушение правил', 'Фейковые брони', 'Спам в чате'];

export default function AdminPanelSheet() {
  const open = useAppStore((s) => s.isAdminPanelOpen);
  const setOpen = useAppStore((s) => s.setAdminPanelOpen);
  const setModPanelOpen = useAppStore((s) => s.setModPanelOpen);
  const activeTgId = useAppStore((s) => s.activeTgId);
  const rtUsers = useAppStore((s) => s.rtUsers);
  const rtBans = useAppStore((s) => s.rtBans);
  const rtRoles = useAppStore((s) => s.rtRoles);
  const rtLogs = useAppStore((s) => s.rtLogs);
  const rtAnnouncement = useAppStore((s) => s.rtAnnouncement);
  const adminBanUser = useAppStore((s) => s.adminBanUser);
  const adminUnbanUser = useAppStore((s) => s.adminUnbanUser);
  const adminSetRole = useAppStore((s) => s.adminSetRole);
  const adminSetAnnouncement = useAppStore((s) => s.adminSetAnnouncement);
  const { haptic } = useTelegram();

  const [tab, setTab] = useState<'users' | 'logs' | 'settings'>('users');
  const [search, setSearch] = useState('');
  const [banTargetId, setBanTargetId] = useState<number | null>(null);
  const [banReason, setBanReason] = useState('Нарушение правил площадки');
  const [manualBanId, setManualBanId] = useState('');
  const [announcementText, setAnnouncementText] = useState(rtAnnouncement.text || '');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, [open]);

  useBackButton(open, () => setOpen(false));

  const isAllowed = activeTgId === SUPER_ADMIN_TG_ID || rtRoles[activeTgId] === 'admin';

  const usersList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(rtUsers)
      .filter((u) => {
        if (!q) return true;
        return (
          String(u.tgId).includes(q) ||
          u.name.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt);
  }, [rtUsers, search]);

  if (!open || !isAllowed) return null;

  const allUsers = Object.values(rtUsers);
  const onlineCount = allUsers.filter((u) => now - u.lastSeenAt < 65000).length;
  const totalCartItems = allUsers.reduce((sum, u) => sum + (u.cartCount || 0), 0);
  const bannedCount = Object.values(rtBans).filter((b) => b.active).length;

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
          onClick={() => {
            setOpen(false);
            setModPanelOpen(true);
          }}
          className="px-2.5 py-1 rounded-full bg-lapki-accentSoft text-lapki-accent text-[11.5px] font-bold flex items-center gap-1 shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Модер</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-10 flex flex-col gap-4 no-scrollbar">
        {/* Live Connection Pill */}
        <div className="px-3.5 py-2 rounded-[18px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-lapki-ink">
            <Radio
              className={cn(
                'w-4 h-4 animate-pulse',
                isSupabaseConfigured ? 'text-lapki-emerald' : 'text-amber-500',
              )}
            />
            <span>
              {isSupabaseConfigured
                ? 'Supabase WebSocket Live'
                : 'Local Realtime (BroadcastChannel)'}
            </span>
          </div>
          <span className="text-[11px] font-bold text-lapki-muted price-numeral">
            ID {activeTgId}
          </span>
        </div>

        {/* 4 KPI Metrics */}
        <div className="grid grid-cols-4 gap-2">
          <div className="rounded-[18px] bg-lapki-card p-2.5 text-center border border-black/[0.04] dark:border-white/[0.08]">
            <div className="text-[17px] font-extrabold text-lapki-emerald price-numeral">
              {onlineCount}
            </div>
            <div className="text-[10.5px] text-lapki-muted font-medium">Онлайн</div>
          </div>
          <div className="rounded-[18px] bg-lapki-card p-2.5 text-center border border-black/[0.04] dark:border-white/[0.08]">
            <div className="text-[17px] font-extrabold text-lapki-ink price-numeral">
              {allUsers.length}
            </div>
            <div className="text-[10.5px] text-lapki-muted font-medium">Юзеров</div>
          </div>
          <div className="rounded-[18px] bg-lapki-card p-2.5 text-center border border-black/[0.04] dark:border-white/[0.08]">
            <div className="text-[17px] font-extrabold text-lapki-accent price-numeral">
              {totalCartItems}
            </div>
            <div className="text-[10.5px] text-lapki-muted font-medium">В корз.</div>
          </div>
          <div className="rounded-[18px] bg-lapki-card p-2.5 text-center border border-black/[0.04] dark:border-white/[0.08]">
            <div className="text-[17px] font-extrabold text-red-500 price-numeral">
              {bannedCount}
            </div>
            <div className="text-[10.5px] text-lapki-muted font-medium">В бане</div>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="p-1 rounded-full bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] flex gap-1">
          {(
            [
              { id: 'users', label: 'Пользователи', icon: Users },
              { id: 'logs', label: 'Логи Live', icon: Activity },
              { id: 'settings', label: 'Витрина', icon: Megaphone },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  'flex-1 py-2 rounded-full text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-all',
                  active ? 'bg-lapki-accent text-white shadow-sm' : 'text-lapki-muted',
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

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
            </div>

            {/* Quick Manual Ban by Telegram ID */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const targetNum = Number(manualBanId.trim());
                if (!targetNum) return;
                haptic.notification('warning');
                void adminBanUser(targetNum, banReason);
                setManualBanId('');
              }}
              className="rounded-[20px] bg-lapki-card p-3 border border-black/[0.04] dark:border-white/[0.08] flex items-center gap-2"
            >
              <input
                type="number"
                value={manualBanId}
                onChange={(e) => setManualBanId(e.target.value)}
                placeholder="Быстрый бан по Telegram ID..."
                className="flex-1 bg-lapki-elevated px-3 py-2 rounded-xl text-[13px] text-lapki-ink price-numeral outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-red-500 text-white text-[12.5px] font-bold shrink-0"
              >
                Забанить
              </button>
            </form>

            {/* Users List */}
            <div className="flex flex-col gap-2.5">
              {usersList.map((u) => {
                const isOnline = now - u.lastSeenAt < 65000;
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
                          <div className="text-[12px] text-lapki-muted truncate price-numeral">
                            {u.username} • ID {u.tgId}
                          </div>
                          <div className="text-[11px] text-lapki-subtle mt-0.5">
                            {u.city} • {u.platform} •{' '}
                            {isOnline ? 'В сети' : formatRelativeTime(u.lastSeenAt)}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[12px] font-bold text-lapki-ink price-numeral">
                          Корзина: {u.cartCount}
                        </div>
                        <div className="text-[11px] text-lapki-muted price-numeral">
                          Броней: {u.bookingsCount}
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
          </>
        )}

        {tab === 'logs' && (
          <div className="flex flex-col gap-2">
            {rtLogs.length === 0 ? (
              <div className="p-6 rounded-[22px] bg-lapki-card text-center text-[13px] text-lapki-muted">
                События появятся здесь в реальном времени.
              </div>
            ) : (
              rtLogs.map((log) => (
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
          <div className="rounded-[24px] bg-lapki-card p-4 border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-lapki-accent" />
              <h2 className="text-[16px] font-bold text-lapki-ink">
                Глобальное объявление на витрине
              </h2>
            </div>
            <p className="text-[12.5px] text-lapki-muted">
              Мгновенно появится на главном экране у всех пользователей.
            </p>
            <textarea
              rows={3}
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder="Например: Скидка 15% на всех хомячков Семёрки сегодня!"
              className="w-full p-3 rounded-2xl bg-lapki-elevated text-[13.5px] text-lapki-ink outline-none resize-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void adminSetAnnouncement(announcementText, true)}
                className="py-2.5 rounded-full bg-lapki-accent text-white text-[13px] font-bold flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Опубликовать</span>
              </button>
              <button
                type="button"
                onClick={() => void adminSetAnnouncement('', false)}
                className="py-2.5 rounded-full bg-lapki-elevated text-lapki-ink text-[13px] font-semibold"
              >
                Скрыть баннер
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
