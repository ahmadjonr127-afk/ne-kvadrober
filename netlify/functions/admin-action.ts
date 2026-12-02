import {
  SUPER_ADMIN_TG_ID,
  getUserRoleFromDb,
  jsonResponse,
  supabaseRest,
  verifyTelegramInitData,
  writeActivityLog,
} from './_shared.ts';

type AdminPayload =
  | { action: 'ban'; targetTgId: number; reason: string }
  | { action: 'unban'; targetTgId: number }
  | { action: 'set_role'; targetTgId: number; role: 'user' | 'moderator' }
  | {
      action: 'set_announcement';
      text: string;
      active: boolean;
      tone?: 'accent' | 'emerald' | 'dark' | 'danger';
    }
  | {
      action: 'update_order_status';
      orderId: string;
      status: 'new' | 'confirmed' | 'completed' | 'cancelled';
    };

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return jsonResponse({ ok: true });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  const botToken = process.env.TELEGRAM_BOT_TOKEN || '';
  const initData = req.headers.get('X-Telegram-Init-Data') || '';
  const actor = verifyTelegramInitData(initData, botToken);

  if (!actor) {
    return jsonResponse({ error: 'Invalid Telegram signature' }, 401);
  }

  const role = await getUserRoleFromDb(actor.id);
  if (role !== 'admin') {
    return jsonResponse({ error: 'Admin access denied' }, 403);
  }

  const body = (await req.json()) as AdminPayload;
  const actorName = [actor.first_name, actor.last_name].filter(Boolean).join(' ') || 'Admin';
  const actorUsername = actor.username ? `@${actor.username}` : `id:${actor.id}`;

  if (body.action === 'ban') {
    if (body.targetTgId === SUPER_ADMIN_TG_ID) {
      return jsonResponse({ error: 'Cannot ban super admin' }, 400);
    }
    const res = await supabaseRest('user_bans?on_conflict=tg_id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=representation',
      body: {
        tg_id: body.targetTgId,
        reason: body.reason || 'Доступ ограничен администратором',
        banned_by: actor.id,
        active: true,
        banned_at: new Date().toISOString(),
      },
    });
    if (!res.ok) return jsonResponse({ error: 'Database error' }, 500);
    await writeActivityLog({
      tgId: actor.id,
      userName: actorName,
      username: actorUsername,
      action: 'Бан пользователя',
      detail: `ID ${body.targetTgId} — ${body.reason || 'Нарушение правил'}`,
      tone: 'danger',
    });
    return jsonResponse({ ok: true });
  }

  if (body.action === 'unban') {
    const res = await supabaseRest(`user_bans?tg_id=eq.${body.targetTgId}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: { active: false },
    });
    if (!res.ok) return jsonResponse({ error: 'Database error' }, 500);
    await writeActivityLog({
      tgId: actor.id,
      userName: actorName,
      username: actorUsername,
      action: 'Разбан пользователя',
      detail: `ID ${body.targetTgId} разблокирован`,
      tone: 'success',
    });
    return jsonResponse({ ok: true });
  }

  if (body.action === 'set_role') {
    if (body.targetTgId === SUPER_ADMIN_TG_ID) {
      return jsonResponse({ error: 'Cannot modify super admin role' }, 400);
    }
    const res = await supabaseRest('user_roles?on_conflict=tg_id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        tg_id: body.targetTgId,
        role: body.role,
        assigned_by: actor.id,
        updated_at: new Date().toISOString(),
      },
    });
    if (!res.ok) return jsonResponse({ error: 'Database error' }, 500);
    await writeActivityLog({
      tgId: actor.id,
      userName: actorName,
      username: actorUsername,
      action: body.role === 'moderator' ? 'Назначен модератор' : 'Сняты права модератора',
      detail: `Telegram ID ${body.targetTgId}`,
      tone: 'warning',
    });
    return jsonResponse({ ok: true });
  }

  if (body.action === 'set_announcement') {
    const res = await supabaseRest('system_settings?on_conflict=key', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        key: 'announcement',
        value: { text: body.text, active: body.active, tone: body.tone ?? 'accent' },
        updated_at: new Date().toISOString(),
      },
    });
    if (!res.ok) return jsonResponse({ error: 'Database error' }, 500);
    await writeActivityLog({
      tgId: actor.id,
      userName: actorName,
      username: actorUsername,
      action: body.active ? 'Объявление на витрине' : 'Объявление скрыто',
      detail: body.text || 'Обновление витрины',
      tone: 'info',
    });
    return jsonResponse({ ok: true });
  }

  if (body.action === 'update_order_status') {
    const existingRes = await supabaseRest<
      Array<{ value?: { orders?: Array<Record<string, unknown>> } }>
    >('system_settings?key=eq.recent_orders&select=value&limit=1');
    const existingOrders = Array.isArray(existingRes.data?.[0]?.value?.orders)
      ? existingRes.data[0].value.orders
      : [];
    const nextOrders = existingOrders.map((o) =>
      String(o.id) === body.orderId ? { ...o, status: body.status } : o,
    );
    const res = await supabaseRest('system_settings?on_conflict=key', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        key: 'recent_orders',
        value: { orders: nextOrders },
        updated_at: new Date().toISOString(),
      },
    });
    if (!res.ok) return jsonResponse({ error: 'Database error' }, 500);
    await writeActivityLog({
      tgId: actor.id,
      userName: actorName,
      username: actorUsername,
      action: `Статус заказа #${body.orderId}`,
      detail: `Статус изменён на «${body.status}»`,
      tone: 'info',
    });
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: 'Unknown action' }, 400);
}
