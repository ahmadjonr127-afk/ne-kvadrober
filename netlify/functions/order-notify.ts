import {
  SUPER_ADMIN_TG_ID,
  jsonResponse,
  supabaseRest,
  verifyTelegramInitData,
  writeActivityLog,
} from './_shared.ts';

interface OrderItemPayload {
  petId: string;
  petName: string;
  petBreed: string;
  petImage: string;
  quantity: number;
  price: number;
  depositAmount: number;
  addOnKitTitle?: string;
  addOnKitPrice?: number;
}

interface OrderNotifyPayload {
  id: string;
  buyerTgId: number;
  buyerName: string;
  buyerUsername: string;
  buyerPhone: string;
  city: string;
  items: OrderItemPayload[];
  format: 'meeting' | 'delivery' | 'video';
  dateLabel: string;
  timeSlot: string;
  paymentMethod: 'tg_pay' | 'card' | 'ton';
  depositTotal: number;
  deliveryFee: number;
  orderTotal: number;
  comment: string;
  createdAt: number;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const FORMAT_LABELS: Record<OrderNotifyPayload['format'], string> = {
  delivery: 'Зоо-доставка',
  meeting: 'Личная встреча в питомнике',
  video: 'Видеознакомство в Telegram',
};

const PAYMENT_LABELS: Record<OrderNotifyPayload['paymentMethod'], string> = {
  tg_pay: 'Telegram Pay',
  card: 'Банковская карта',
  ton: 'TON Wallet',
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return jsonResponse({ ok: true });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  const botToken = process.env.TELEGRAM_BOT_TOKEN || '';
  const initData = req.headers.get('X-Telegram-Init-Data') || '';
  const verifiedUser = verifyTelegramInitData(initData, botToken);

  if (botToken && initData && !verifiedUser) {
    return jsonResponse({ error: 'Invalid Telegram initData' }, 401);
  }

  const order = (await req.json()) as OrderNotifyPayload;
  if (!order?.id || !Array.isArray(order.items) || order.items.length === 0) {
    return jsonResponse({ error: 'Invalid order payload' }, 400);
  }

  const buyerTgId = verifiedUser?.id ?? order.buyerTgId;
  const buyerName = verifiedUser
    ? [verifiedUser.first_name, verifiedUser.last_name].filter(Boolean).join(' ') || order.buyerName
    : order.buyerName || 'Покупатель';
  const buyerUsername = verifiedUser?.username
    ? `@${verifiedUser.username}`
    : order.buyerUsername || `id:${buyerTgId}`;

  const cleanOrder: OrderNotifyPayload = {
    ...order,
    buyerTgId,
    buyerName,
    buyerUsername,
    comment: (order.comment || '').trim(),
    createdAt: order.createdAt || Date.now(),
  };

  // 1. Save into Supabase system_settings ('recent_orders') if configured
  const existingOrdersRes = await supabaseRest<
    Array<{ value?: { orders?: OrderNotifyPayload[] } }>
  >('system_settings?key=eq.recent_orders&select=value&limit=1');

  const existingList = Array.isArray(existingOrdersRes.data?.[0]?.value?.orders)
    ? existingOrdersRes.data[0].value.orders
    : [];
  const nextOrders = [
    cleanOrder,
    ...existingList.filter((o) => o.id !== cleanOrder.id),
  ].slice(0, 60);

  await supabaseRest('system_settings?on_conflict=key', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      key: 'recent_orders',
      value: { orders: nextOrders },
      updated_at: new Date().toISOString(),
    },
  });

  // 2. Write detailed activity log entry including comment
  const itemsShort = cleanOrder.items
    .map((it) => `${it.petName}${it.quantity > 1 ? ` × ${it.quantity}` : ''}`)
    .join(', ');
  const commentPart = cleanOrder.comment ? ` • Комментарий: «${cleanOrder.comment}»` : '';

  await writeActivityLog({
    tgId: buyerTgId,
    userName: buyerName,
    username: buyerUsername,
    action: `Новый заказ #${cleanOrder.id}`,
    detail: `${itemsShort} — депозит ${Math.round(cleanOrder.depositTotal).toLocaleString('ru-RU')} ₽${commentPart}`,
    tone: 'success',
  });

  // 3. Send Telegram Bot message to Super Admin + any DB admins
  let telegramSent = 0;
  if (botToken) {
    const adminIds = new Set<number>([SUPER_ADMIN_TG_ID]);
    const adminsRes = await supabaseRest<Array<{ tg_id: number }>>(
      'user_roles?role=eq.admin&select=tg_id',
    );
    for (const row of adminsRes.data || []) {
      const id = Number(row.tg_id);
      if (id > 0) adminIds.add(id);
    }

    const itemLines = cleanOrder.items
      .map((it) => {
        const kitLine = it.addOnKitTitle
          ? ` (+ ${escapeHtml(it.addOnKitTitle)} ${Math.round(it.addOnKitPrice || 0).toLocaleString('ru-RU')} ₽)`
          : '';
        return `• ${escapeHtml(it.petName)} × ${it.quantity} — ${Math.round(it.price * it.quantity).toLocaleString('ru-RU')} ₽${kitLine}`;
      })
      .join('\n');

    const commentBlock = cleanOrder.comment
      ? `\n\n💬 <b>Комментарий к заказу:</b>\n<blockquote>${escapeHtml(cleanOrder.comment)}</blockquote>`
      : '\n\n💬 <i>Комментарий не указан</i>';

    const accountBadge =
      buyerTgId === SUPER_ADMIN_TG_ID ? ' (тест из админ-аккаунта)' : '';

    const text = [
      `🛍 <b>Новый заказ #${escapeHtml(cleanOrder.id)}</b>${accountBadge}`,
      '',
      `👤 <b>Покупатель:</b> ${escapeHtml(buyerName)} (${escapeHtml(buyerUsername)})`,
      `🆔 <b>Telegram ID:</b> <code>${buyerTgId}</code>`,
      `📞 <b>Телефон:</b> ${escapeHtml(cleanOrder.buyerPhone || 'не указан')}`,
      `🏙 <b>Город:</b> ${escapeHtml(cleanOrder.city || 'Москва')}`,
      '',
      `🐾 <b>Состав заказа:</b>`,
      itemLines,
      '',
      `📅 <b>Формат:</b> ${FORMAT_LABELS[cleanOrder.format]}`,
      `🕒 <b>Дата и время:</b> ${escapeHtml(cleanOrder.dateLabel)}, ${escapeHtml(cleanOrder.timeSlot)}`,
      `💳 <b>Оплата:</b> ${PAYMENT_LABELS[cleanOrder.paymentMethod]}`,
      `💰 <b>К оплате сейчас (эскроу):</b> ${Math.round(cleanOrder.depositTotal).toLocaleString('ru-RU')} ₽ (сумма заказа ${Math.round(cleanOrder.orderTotal).toLocaleString('ru-RU')} ₽)${commentBlock}`,
    ].join('\n');

    for (const chatId of adminIds) {
      try {
        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
        });
        if (tgRes.ok) telegramSent += 1;
      } catch {
        // Ignore individual Telegram delivery failure
      }
    }
  }

  return jsonResponse({ ok: true, telegramSent });
}
