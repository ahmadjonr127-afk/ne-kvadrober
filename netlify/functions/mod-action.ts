import {
  getUserRoleFromDb,
  jsonResponse,
  supabaseRest,
  verifyTelegramInitData,
  writeActivityLog,
} from './_shared.ts';

type ModPayload =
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
  | {
      action: 'upsert_custom_item';
      item: Record<string, unknown>;
    }
  | {
      action: 'delete_custom_item';
      id: string;
    }
  | {
      action: 'reset_override';
      id: string;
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
  if (role !== 'admin' && role !== 'moderator') {
    return jsonResponse({ error: 'Moderator access denied' }, 403);
  }

  const body = (await req.json()) as ModPayload;
  const actorName = [actor.first_name, actor.last_name].filter(Boolean).join(' ') || 'Moderator';
  const actorUsername = actor.username ? `@${actor.username}` : `id:${actor.id}`;

  if (body.action === 'update_override') {
    const res = await supabaseRest('catalog_items?on_conflict=id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        id: body.id,
        ...(body.price !== undefined ? { price: Math.max(0, Math.round(body.price)) } : {}),
        ...(body.oldPrice !== undefined ? { old_price: body.oldPrice } : {}),
        ...(body.depositAmount !== undefined
          ? { deposit_amount: Math.max(0, Math.round(body.depositAmount)) }
          : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.isFeatured !== undefined ? { is_featured: body.isFeatured } : {}),
        ...(body.homeStatus !== undefined ? { payload: { homeStatus: body.homeStatus } } : {}),
        updated_by: actor.id,
        updated_at: new Date().toISOString(),
      },
    });
    if (!res.ok) return jsonResponse({ error: 'Database error' }, 500);
    await writeActivityLog({
      tgId: actor.id,
      userName: actorName,
      username: actorUsername,
      action: 'Обновление цены/статуса',
      detail: `Товар ${body.id}${body.price !== undefined ? ` → ${body.price.toLocaleString('ru-RU')} ₽` : ''}`,
      tone: 'warning',
    });
    return jsonResponse({ ok: true });
  }

  if (body.action === 'upsert_custom_item') {
    const item = body.item;
    const id = String(item.id || `custom-${Date.now()}`);
    const price = Number(item.price || 0);
    const depositAmount = Number(item.depositAmount || 0);
    const res = await supabaseRest('catalog_items?on_conflict=id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        id,
        is_custom: true,
        payload: { ...item, id },
        price,
        old_price: item.oldPrice ? Number(item.oldPrice) : null,
        deposit_amount: depositAmount,
        status: item.status || 'available',
        is_featured: Boolean(item.isFeatured),
        updated_by: actor.id,
        updated_at: new Date().toISOString(),
      },
    });
    if (!res.ok) return jsonResponse({ error: 'Database error' }, 500);
    await writeActivityLog({
      tgId: actor.id,
      userName: actorName,
      username: actorUsername,
      action: 'Новый товар добавлен',
      detail: `${String(item.name || id)} (${price.toLocaleString('ru-RU')} ₽)`,
      tone: 'success',
    });
    return jsonResponse({ ok: true, id });
  }

  if (body.action === 'delete_custom_item') {
    const res = await supabaseRest(`catalog_items?id=eq.${encodeURIComponent(body.id)}&is_custom=eq.true`, {
      method: 'DELETE',
      prefer: 'return=minimal',
    });
    if (!res.ok) return jsonResponse({ error: 'Database error' }, 500);
    await writeActivityLog({
      tgId: actor.id,
      userName: actorName,
      username: actorUsername,
      action: 'Товар удалён',
      detail: `ID ${body.id}`,
      tone: 'danger',
    });
    return jsonResponse({ ok: true });
  }

  if (body.action === 'reset_override') {
    const res = await supabaseRest(
      `catalog_items?id=eq.${encodeURIComponent(body.id)}&is_custom=eq.false`,
      {
        method: 'DELETE',
        prefer: 'return=minimal',
      },
    );
    if (!res.ok) return jsonResponse({ error: 'Database error' }, 500);
    await writeActivityLog({
      tgId: actor.id,
      userName: actorName,
      username: actorUsername,
      action: 'Сброс правок товара',
      detail: `ID ${body.id}`,
      tone: 'info',
    });
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: 'Unknown action' }, 400);
}
