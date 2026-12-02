import { isSupabaseConfigured, supabase } from './supabaseClient';
import { isLocalhostEnv, SUPER_ADMIN_TG_ID } from './accountStorage';
import type {
  ActivityLogEntry,
  BanRecord,
  CatalogOverride,
  PetItem,
  RealtimeOrderRecord,
  RealtimeOrderStatus,
  RealtimeUserRecord,
  SystemAnnouncement,
  UserRole,
} from '../types';

const LOCAL_RT_KEY = 'lapki-shared-realtime-v2';
const BROADCAST_CHANNEL_NAME = 'lapki-realtime-v2';

export interface SharedRealtimeState {
  overrides: Record<string, CatalogOverride>;
  customItems: PetItem[];
  users: Record<number, RealtimeUserRecord>;
  bans: Record<number, BanRecord>;
  roles: Record<number, UserRole>;
  logs: ActivityLogEntry[];
  orders: RealtimeOrderRecord[];
  announcement: SystemAnnouncement;
}

const DEFAULT_SHARED_STATE: SharedRealtimeState = {
  overrides: {},
  customItems: [],
  users: {},
  bans: {},
  roles: { [SUPER_ADMIN_TG_ID]: 'admin' },
  logs: [],
  orders: [],
  announcement: { text: '', active: false },
};

let channel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  } catch {
    channel = null;
  }
}

export function loadLocalSharedState(): SharedRealtimeState {
  try {
    const raw = localStorage.getItem(LOCAL_RT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SharedRealtimeState>;
      return {
        ...DEFAULT_SHARED_STATE,
        ...parsed,
        roles: { [SUPER_ADMIN_TG_ID]: 'admin', ...(parsed.roles || {}) },
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SHARED_STATE };
}

function saveAndBroadcastLocal(next: SharedRealtimeState) {
  try {
    localStorage.setItem(LOCAL_RT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  try {
    channel?.postMessage({ type: 'sync', state: next });
  } catch {
    // ignore
  }
}

function getTgInitData(): string {
  return typeof window !== 'undefined' ? window.Telegram?.WebApp?.initData || '' : '';
}

export async function fetchInitialRealtimeState(): Promise<SharedRealtimeState> {
  if (!isSupabaseConfigured || !supabase) {
    return loadLocalSharedState();
  }

  try {
    const [catalogRes, sessionsRes, bansRes, rolesRes, logsRes, settingsRes] = await Promise.all([
      supabase.from('catalog_items').select('*'),
      supabase.from('user_sessions').select('*').order('last_seen_at', { ascending: false }),
      supabase.from('user_bans').select('*'),
      supabase.from('user_roles').select('*'),
      supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(80),
      supabase.from('system_settings').select('*').in('key', ['announcement', 'recent_orders']),
    ]);

    const overrides: Record<string, CatalogOverride> = {};
    const customItems: PetItem[] = [];

    for (const row of catalogRes.data || []) {
      const rowPayload = (row.payload || {}) as Partial<PetItem> & { homeStatus?: string };
      if (row.is_custom && row.payload) {
        const item = row.payload as PetItem;
        customItems.push({
          ...item,
          id: row.id,
          price: row.price ?? item.price,
          oldPrice:
            row.old_price === null ? undefined : (row.old_price ?? item.oldPrice),
          depositAmount: row.deposit_amount ?? item.depositAmount,
          status: row.status ?? item.status ?? 'available',
          isFeatured: row.is_featured ?? item.isFeatured,
        });
      } else {
        overrides[row.id] = {
          id: row.id,
          price: row.price ?? undefined,
          oldPrice: row.old_price === null ? null : (row.old_price ?? undefined),
          depositAmount: row.deposit_amount ?? undefined,
          status: row.status ?? undefined,
          isFeatured: row.is_featured ?? undefined,
          homeStatus: rowPayload.homeStatus,
          updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
          updatedBy: Number(row.updated_by || SUPER_ADMIN_TG_ID),
        };
      }
    }

    const users: Record<number, RealtimeUserRecord> = {};
    for (const row of sessionsRes.data || []) {
      const tgId = Number(row.tg_id);
      users[tgId] = {
        tgId,
        accountId: String(row.account_id || `tg_${tgId}`),
        name: String(row.name || 'Пользователь'),
        username: String(row.username || ''),
        avatarUrl: String(row.avatar_url || ''),
        city: String(row.city || 'Москва'),
        platform: String(row.platform || 'Telegram'),
        cartCount: Number(row.cart_count || 0),
        favoritesCount: Number(row.favorites_count || 0),
        bookingsCount: Number(row.bookings_count || 0),
        totalSpent: Number(row.total_spent || 0),
        online: Boolean(row.online),
        lastSeenAt: row.last_seen_at ? new Date(row.last_seen_at).getTime() : Date.now(),
      };
    }

    const bans: Record<number, BanRecord> = {};
    for (const row of bansRes.data || []) {
      const tgId = Number(row.tg_id);
      bans[tgId] = {
        tgId,
        reason: String(row.reason || 'Доступ ограничен'),
        bannedBy: Number(row.banned_by || SUPER_ADMIN_TG_ID),
        active: Boolean(row.active),
        bannedAt: String(row.banned_at || ''),
      };
    }

    const roles: Record<number, UserRole> = { [SUPER_ADMIN_TG_ID]: 'admin' };
    for (const row of rolesRes.data || []) {
      const tgId = Number(row.tg_id);
      if (row.role === 'admin' || row.role === 'moderator' || row.role === 'user') {
        roles[tgId] = row.role;
      }
    }

    const logs: ActivityLogEntry[] = (logsRes.data || []).map((row) => ({
      id: String(row.id),
      tgId: Number(row.tg_id),
      userName: String(row.user_name || ''),
      username: String(row.username || ''),
      action: String(row.action || ''),
      detail: String(row.detail || ''),
      tone: (row.tone as ActivityLogEntry['tone']) || 'info',
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    }));

    const settingsRows = (settingsRes.data || []) as Array<{ key: string; value: unknown }>;
    const announcementRow = settingsRows.find((r) => r.key === 'announcement');
    const ordersRow = settingsRows.find((r) => r.key === 'recent_orders');
    const announcementVal = announcementRow?.value as SystemAnnouncement | undefined;
    const ordersVal = (ordersRow?.value as { orders?: RealtimeOrderRecord[] } | undefined)?.orders;

    return {
      overrides,
      customItems,
      users,
      bans,
      roles,
      logs,
      orders: Array.isArray(ordersVal) ? ordersVal : [],
      announcement: announcementVal ?? { text: '', active: false },
    };
  } catch {
    return loadLocalSharedState();
  }
}

export function subscribeRealtimeUpdates(
  onUpdate: (next: SharedRealtimeState) => void,
): () => void {
  if (!isSupabaseConfigured || !supabase) {
    const onMessage = (ev: MessageEvent) => {
      if (ev.data?.type === 'sync' && ev.data?.state) {
        onUpdate(ev.data.state as SharedRealtimeState);
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === LOCAL_RT_KEY) {
        onUpdate(loadLocalSharedState());
      }
    };
    channel?.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);
    return () => {
      channel?.removeEventListener('message', onMessage);
      window.removeEventListener('storage', onStorage);
    };
  }

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const triggerRefresh = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      fetchInitialRealtimeState().then(onUpdate).catch(() => { });
    }, 120);
  };

  const rtChannel = supabase
    .channel('lapki-live-v2')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'catalog_items' }, triggerRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'user_sessions' }, triggerRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'user_bans' }, triggerRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles' }, triggerRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, triggerRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'system_settings' }, triggerRefresh)
    .subscribe();

  const onVisibilityOrFocus = () => {
    if (document.visibilityState === 'visible') {
      triggerRefresh();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityOrFocus);
  window.addEventListener('focus', onVisibilityOrFocus);
  const pollInterval = setInterval(() => {
    if (document.visibilityState === 'visible') {
      fetchInitialRealtimeState().then(onUpdate).catch(() => { });
    }
  }, 20000);

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    clearInterval(pollInterval);
    document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    window.removeEventListener('focus', onVisibilityOrFocus);
    supabase?.removeChannel(rtChannel);
  };
}

export async function publishPresence(
  user: RealtimeUserRecord,
  logAction?: { action: string; detail: string; tone?: ActivityLogEntry['tone'] },
): Promise<SharedRealtimeState | null> {
  if (isSupabaseConfigured) {
    try {
      await fetch('/api/presence', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Init-Data': getTgInitData(),
        },
        body: JSON.stringify({ ...user, logAction }),
      });
      return null;
    } catch {
      // fallback to local below if API unavailable locally
    }
  }

  const cur = loadLocalSharedState();
  const nextLogs = logAction
    ? [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tgId: user.tgId,
        userName: user.name,
        username: user.username,
        action: logAction.action,
        detail: logAction.detail,
        tone: logAction.tone ?? 'info',
        createdAt: Date.now(),
      },
      ...cur.logs,
    ].slice(0, 80)
    : cur.logs;

  const next: SharedRealtimeState = {
    ...cur,
    users: {
      ...cur.users,
      [user.tgId]: { ...user, lastSeenAt: Date.now() },
    },
    logs: nextLogs,
  };
  saveAndBroadcastLocal(next);
  return next;
}

export async function publishOrderNotification(
  order: RealtimeOrderRecord,
): Promise<SharedRealtimeState> {
  let telegramSent: number | undefined;
  let telegramError: string | undefined;

  if (isSupabaseConfigured || (!isLocalhostEnv() && typeof window !== 'undefined')) {
    try {
      const res = await fetch('/api/order-notify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Init-Data': getTgInitData(),
        },
        body: JSON.stringify(order),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        telegramSent?: number;
        telegramError?: string;
        error?: string;
      };
      if (res.ok) {
        telegramSent = typeof data.telegramSent === 'number' ? data.telegramSent : 0;
        telegramError = data.telegramError;
      } else {
        telegramSent = 0;
        telegramError = data.error || `HTTP ${res.status}`;
      }
    } catch (err) {
      telegramSent = 0;
      telegramError = err instanceof Error ? err.message : 'Сервер уведомлений недоступен';
    }
  } else {
    telegramSent = 0;
    telegramError = 'Локальный режим (Telegram-бот работает на сервере)';
  }

  const enrichedOrder: RealtimeOrderRecord = {
    ...order,
    status: order.status || 'new',
    telegramSent,
    telegramError,
  };

  const cur = loadLocalSharedState();
  const itemsShort = enrichedOrder.items
    .map((it) => `${it.petName}${it.quantity > 1 ? ` × ${it.quantity}` : ''}`)
    .join(', ');
  const addressSuffix = enrichedOrder.address ? ` • Адрес: ${enrichedOrder.address}` : '';
  const commentSuffix = enrichedOrder.comment ? ` • Приписка: «${enrichedOrder.comment}»` : '';

  const nextLogs: ActivityLogEntry[] = [
    {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tgId: enrichedOrder.buyerTgId,
      userName: enrichedOrder.buyerName,
      username: enrichedOrder.buyerUsername,
      action: `Новый заказ #${enrichedOrder.id}`,
      detail: `${itemsShort} — ${Math.round(enrichedOrder.depositTotal).toLocaleString('ru-RU')} ₽${addressSuffix}${commentSuffix}`,
      tone: 'success' as const,
      createdAt: Date.now(),
    },
    ...cur.logs,
  ].slice(0, 80);

  const nextOrders = [enrichedOrder, ...cur.orders.filter((o) => o.id !== enrichedOrder.id)].slice(0, 60);

  const localNext: SharedRealtimeState = {
    ...cur,
    orders: nextOrders,
    logs: nextLogs,
  };
  saveAndBroadcastLocal(localNext);

  if (isSupabaseConfigured && supabase) {
    const cloudState = await fetchInitialRealtimeState();
    const hasOrder = cloudState.orders.some((o) => o.id === enrichedOrder.id);
    const mergedOrders = hasOrder
      ? cloudState.orders.map((o) =>
          o.id === enrichedOrder.id ? { ...o, telegramSent, telegramError } : o,
        )
      : [enrichedOrder, ...cloudState.orders].slice(0, 60);
    return {
      ...cloudState,
      orders: mergedOrders,
    };
  }

  return localNext;
}

export async function testAdminBotNotification(): Promise<{
  ok: boolean;
  telegramSent: number;
  telegramError?: string;
}> {
  try {
    const res = await fetch('/api/order-notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': getTgInitData(),
      },
      body: JSON.stringify({ testBot: true }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      telegramSent?: number;
      telegramError?: string;
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      telegramSent: data.telegramSent ?? 0,
      telegramError: data.telegramError || data.error || (!res.ok ? `HTTP ${res.status}` : undefined),
    };
  } catch (err) {
    return {
      ok: false,
      telegramSent: 0,
      telegramError: err instanceof Error ? err.message : 'Сервер недоступен',
    };
  }
}

export async function dispatchAdminAction(
  actor: { tgId: number; name: string; username: string },
  payload:
    | { action: 'ban'; targetTgId: number; reason: string }
    | { action: 'unban'; targetTgId: number }
    | { action: 'set_role'; targetTgId: number; role: 'user' | 'moderator' }
    | {
      action: 'set_announcement';
      text: string;
      active: boolean;
      tone?: 'accent' | 'emerald' | 'dark' | 'danger';
    }
    | { action: 'update_order_status'; orderId: string; status: RealtimeOrderStatus }
    | { action: 'clear_logs' },
): Promise<SharedRealtimeState> {
  if (isSupabaseConfigured && getTgInitData() && payload.action !== 'clear_logs') {
    const res = await fetch('/api/admin-action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': getTgInitData(),
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      let errMsg = `Ошибка сервера (${res.status})`;
      try {
        const errJson = (await res.json()) as { error?: string };
        if (errJson.error) errMsg = errJson.error;
      } catch {
        // ignore
      }
      throw new Error(errMsg);
    }
    return await fetchInitialRealtimeState();
  }

  const cur = loadLocalSharedState();
  const next: SharedRealtimeState = {
    ...cur,
    bans: { ...cur.bans },
    roles: { ...cur.roles },
    logs: [...cur.logs],
    orders: [...(cur.orders || [])],
  };

  const pushLog = (action: string, detail: string, tone: ActivityLogEntry['tone']) => {
    next.logs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tgId: actor.tgId,
      userName: actor.name,
      username: actor.username,
      action,
      detail,
      tone,
      createdAt: Date.now(),
    });
    next.logs = next.logs.slice(0, 80);
  };

  if (payload.action === 'ban' && payload.targetTgId !== SUPER_ADMIN_TG_ID) {
    next.bans[payload.targetTgId] = {
      tgId: payload.targetTgId,
      reason: payload.reason || 'Доступ ограничен администратором',
      bannedBy: actor.tgId,
      active: true,
      bannedAt: new Date().toLocaleString('ru-RU'),
    };
    pushLog('Бан пользователя', `ID ${payload.targetTgId} — ${payload.reason}`, 'danger');
  } else if (payload.action === 'unban') {
    const existing = next.bans[payload.targetTgId];
    if (existing) {
      next.bans[payload.targetTgId] = { ...existing, active: false };
    }
    pushLog('Разбан пользователя', `ID ${payload.targetTgId} разблокирован`, 'success');
  } else if (payload.action === 'set_role' && payload.targetTgId !== SUPER_ADMIN_TG_ID) {
    next.roles[payload.targetTgId] = payload.role;
    pushLog(
      payload.role === 'moderator' ? 'Назначен модератор' : 'Снята роль модератора',
      `Telegram ID ${payload.targetTgId}`,
      'warning',
    );
  } else if (payload.action === 'set_announcement') {
    next.announcement = {
      text: payload.text,
      active: payload.active,
      tone: payload.tone ?? 'accent',
    };
    pushLog(
      payload.active ? 'Объявление на витрине' : 'Объявление отключено',
      payload.text || 'Баннер обновлён',
      'info',
    );
  } else if (payload.action === 'update_order_status') {
    next.orders = next.orders.map((o) =>
      o.id === payload.orderId ? { ...o, status: payload.status } : o,
    );
    pushLog(`Статус заказа #${payload.orderId}`, `Изменён на «${payload.status}»`, 'info');
  } else if (payload.action === 'clear_logs') {
    next.logs = [];
  }

  saveAndBroadcastLocal(next);
  return next;
}

export async function dispatchModAction(
  actor: { tgId: number; name: string; username: string },
  payload:
    | {
      action: 'update_override';
      id: string;
      price?: number;
      oldPrice?: number | null;
      depositAmount?: number;
      status?: 'available' | 'reserved' | 'hidden';
      isFeatured?: boolean;
      homeStatus?: string;
    }
    | { action: 'upsert_custom_item'; item: PetItem }
    | { action: 'delete_custom_item'; id: string }
    | { action: 'reset_override'; id: string },
): Promise<SharedRealtimeState> {
  if (isSupabaseConfigured && getTgInitData()) {
    const res = await fetch('/api/mod-action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': getTgInitData(),
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      let errMsg = `Ошибка сервера (${res.status})`;
      try {
        const errJson = (await res.json()) as { error?: string };
        if (errJson.error) errMsg = errJson.error;
      } catch {
        // ignore
      }
      throw new Error(errMsg);
    }
    return await fetchInitialRealtimeState();
  }

  const cur = loadLocalSharedState();
  const next: SharedRealtimeState = {
    ...cur,
    overrides: { ...cur.overrides },
    customItems: [...cur.customItems],
    logs: [...cur.logs],
  };

  const pushLog = (action: string, detail: string, tone: ActivityLogEntry['tone']) => {
    next.logs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tgId: actor.tgId,
      userName: actor.name,
      username: actor.username,
      action,
      detail,
      tone,
      createdAt: Date.now(),
    });
    next.logs = next.logs.slice(0, 80);
  };

  if (payload.action === 'update_override') {
    const prev = next.overrides[payload.id];
    const updated: CatalogOverride = {
      id: payload.id,
      price: payload.price ?? prev?.price,
      oldPrice: payload.oldPrice === undefined ? prev?.oldPrice : payload.oldPrice,
      depositAmount: payload.depositAmount ?? prev?.depositAmount,
      status: payload.status ?? prev?.status,
      isFeatured: payload.isFeatured ?? prev?.isFeatured,
      homeStatus: payload.homeStatus ?? prev?.homeStatus,
      updatedAt: Date.now(),
      updatedBy: actor.tgId,
    };
    next.overrides[payload.id] = updated;

    // Also reflect directly if it's a custom item
    next.customItems = next.customItems.map((item) =>
      item.id === payload.id
        ? {
          ...item,
          ...(payload.price !== undefined ? { price: payload.price } : {}),
          ...(payload.oldPrice !== undefined ? { oldPrice: payload.oldPrice ?? undefined } : {}),
          ...(payload.depositAmount !== undefined ? { depositAmount: payload.depositAmount } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.isFeatured !== undefined ? { isFeatured: payload.isFeatured } : {}),
          ...(payload.homeStatus !== undefined ? { homeStatus: payload.homeStatus } : {}),
        }
        : item,
    );

    pushLog(
      'Модератор обновил товар',
      `${payload.id}${payload.price !== undefined ? ` → ${payload.price.toLocaleString('ru-RU')} ₽` : ''}`,
      'warning',
    );
  } else if (payload.action === 'upsert_custom_item') {
    const exists = next.customItems.some((i) => i.id === payload.item.id);
    next.customItems = exists
      ? next.customItems.map((i) => (i.id === payload.item.id ? payload.item : i))
      : [payload.item, ...next.customItems];
    pushLog(
      exists ? 'Модератор обновил карточку' : 'Модератор добавил товар',
      `${payload.item.name} (${payload.item.price.toLocaleString('ru-RU')} ₽)`,
      'success',
    );
  } else if (payload.action === 'delete_custom_item') {
    next.customItems = next.customItems.filter((i) => i.id !== payload.id);
    delete next.overrides[payload.id];
    pushLog('Модератор удалил товар', `ID ${payload.id}`, 'danger');
  } else if (payload.action === 'reset_override') {
    delete next.overrides[payload.id];
    pushLog('Сброс правок карточки', `ID ${payload.id}`, 'info');
  }

  saveAndBroadcastLocal(next);
  return next;
}
