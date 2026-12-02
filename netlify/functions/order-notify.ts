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
  address: string;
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
  status?: 'new' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: number;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatMoscowDateTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      timeZone: 'Europe/Moscow',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString();
  }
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

  const webappToken = process.env.TELEGRAM_BOT_TOKEN || '';
  const notifyToken = process.env.TELEGRAM_NOTIFY_BOT_TOKEN || webappToken;
  const initData = req.headers.get('X-Telegram-Init-Data') || '';
  const verifiedUser = verifyTelegramInitData(initData, webappToken, 30 * 86400);

  if (webappToken && initData && !verifiedUser) {
    return jsonResponse({ error: 'Invalid Telegram initData' }, 401);
  }

  const body = (await req.json()) as OrderNotifyPayload & { testBot?: boolean };

  // Admin-only bot connectivity test ping
  if (body?.testBot) {
    const isDev = process.env.CONTEXT === 'dev' || process.env.NETLIFY_DEV === 'true';
    if (!isDev && verifiedUser?.id !== SUPER_ADMIN_TG_ID) {
      return jsonResponse({ error: 'Admin access denied' }, 403);
    }
    if (!notifyToken) {
      return jsonResponse({
        ok: false,
        telegramSent: 0,
        telegramError: 'TELEGRAM_BOT_TOKEN не задан в переменных окружения Netlify',
      }, 200);
    }

    const pingText = [
      '✅ <b>Бот уведомлений «Лапки» подключён!</b>',
      `⏱ ${escapeHtml(formatMoscowDateTime(Date.now()))} (МСК)`,
      `🆔 Получатель: только админ (<code>${SUPER_ADMIN_TG_ID}</code>)`,
      '',
      'Новые заказы будут приходить в этот чат с полными данными: контакты, адрес, состав, суммы и приписка к заказу.',
    ].join('\n');

    try {
      const tgRes = await fetch(`https://api.telegram.org/bot${notifyToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: SUPER_ADMIN_TG_ID,
          text: pingText,
          parse_mode: 'HTML',
        }),
      });
      if (tgRes.ok) {
        return jsonResponse({ ok: true, telegramSent: 1 });
      }
      const errJson = (await tgRes.json().catch(() => ({}))) as { description?: string };
      return jsonResponse({
        ok: false,
        telegramSent: 0,
        telegramError: errJson.description || `HTTP ${tgRes.status}`,
      });
    } catch (err) {
      return jsonResponse({
        ok: false,
        telegramSent: 0,
        telegramError: err instanceof Error ? err.message : 'Network error',
      });
    }
  }

  const order = body;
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
    address: (order.address || '').trim(),
    comment: (order.comment || '').trim(),
    status: order.status || 'new',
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

  const saveRes = await supabaseRest('system_settings?on_conflict=key', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      key: 'recent_orders',
      value: { orders: nextOrders },
      updated_at: new Date().toISOString(),
    },
  });

  // 2. Write detailed activity log entry including address and comment
  const itemsShort = cleanOrder.items
    .map((it) => `${it.petName}${it.quantity > 1 ? ` × ${it.quantity}` : ''}`)
    .join(', ');
  const addressPart = cleanOrder.address ? ` • Адрес: ${cleanOrder.address}` : '';
  const commentPart = cleanOrder.comment ? ` • Приписка: «${cleanOrder.comment}»` : '';

  await writeActivityLog({
    tgId: buyerTgId,
    userName: buyerName,
    username: buyerUsername,
    action: `Новый заказ #${cleanOrder.id}`,
    detail: `${itemsShort} — ${Math.round(cleanOrder.depositTotal).toLocaleString('ru-RU')} ₽${addressPart}${commentPart}`,
    tone: 'success',
  });

  // 3. Send Telegram Bot message STRICTLY ONLY to Admin account (SUPER_ADMIN_TG_ID)
  let telegramSent = 0;
  const telegramErrors: string[] = [];
  if (!notifyToken) {
    telegramErrors.push('TELEGRAM_BOT_TOKEN не задан в переменных окружения сервера');
  } else {
    const itemsSubtotal = cleanOrder.items.reduce(
      (sum, it) => sum + it.price * it.quantity + (it.addOnKitPrice || 0),
      0,
    );
    const remainderAmount = Math.max(0, cleanOrder.orderTotal - cleanOrder.depositTotal);

    const itemLines = cleanOrder.items
      .map((it) => {
        const lineSum = Math.round(it.price * it.quantity).toLocaleString('ru-RU');
        const qtyPart =
          it.quantity > 1
            ? ` × ${it.quantity} (${Math.round(it.price).toLocaleString('ru-RU')} ₽/шт)`
            : '';
        const breedPart = it.petBreed ? ` — ${escapeHtml(it.petBreed)}` : '';
        const kitLine = it.addOnKitTitle
          ? `\n   ➕ Набор: ${escapeHtml(it.addOnKitTitle)} (${Math.round(it.addOnKitPrice || 0).toLocaleString('ru-RU')} ₽)`
          : '';
        return `• <b>${escapeHtml(it.petName)}</b>${breedPart}${qtyPart} = <b>${lineSum} ₽</b>${kitLine}`;
      })
      .join('\n');

    const plainItemLines = cleanOrder.items
      .map((it) => {
        const kit = it.addOnKitTitle ? ` (+ ${it.addOnKitTitle})` : '';
        return `- ${it.petName} (${it.petBreed}) x${it.quantity} = ${Math.round(it.price * it.quantity).toLocaleString('ru-RU')} ₽${kit}`;
      })
      .join('\n');

    const commentBlock = cleanOrder.comment
      ? `\n\n💬 <b>Приписка к заказу:</b>\n<blockquote>${escapeHtml(cleanOrder.comment)}</blockquote>`
      : '\n\n💬 <b>Приписка к заказу:</b> <i>не указана</i>';

    const createdFormatted = formatMoscowDateTime(cleanOrder.createdAt);

    const htmlText = [
      `🛍 <b>Новый заказ #${escapeHtml(cleanOrder.id)}</b>`,
      `⏱ <b>Оформлен:</b> ${escapeHtml(createdFormatted)} (МСК)`,
      '',
      `👤 <b>Покупатель:</b> ${escapeHtml(buyerName)} (${escapeHtml(buyerUsername)})`,
      `🆔 <b>Telegram ID:</b> <code>${buyerTgId}</code>`,
      `📞 <b>Телефон:</b> <code>${escapeHtml(cleanOrder.buyerPhone || 'не указан')}</code>`,
      `📍 <b>Адрес:</b> ${escapeHtml(cleanOrder.address || 'не указан')} (${escapeHtml(cleanOrder.city || 'Москва')})`,
      '',
      `🐾 <b>Состав заказа:</b>`,
      itemLines,
      '',
      `📅 <b>Формат:</b> ${FORMAT_LABELS[cleanOrder.format]}`,
      `🕒 <b>Дата и время встречи/доставки:</b> ${escapeHtml(cleanOrder.dateLabel)}, ${escapeHtml(cleanOrder.timeSlot)}`,
      `💳 <b>Способ оплаты:</b> ${PAYMENT_LABELS[cleanOrder.paymentMethod]}`,
      '',
      `📦 <b>Товары и наборы:</b> ${Math.round(itemsSubtotal).toLocaleString('ru-RU')} ₽`,
      `🚚 <b>Доставка:</b> ${cleanOrder.deliveryFee > 0 ? `${Math.round(cleanOrder.deliveryFee).toLocaleString('ru-RU')} ₽` : 'Бесплатно'}`,
      `🔐 <b>Эскроу к оплате сейчас:</b> ${Math.round(cleanOrder.depositTotal).toLocaleString('ru-RU')} ₽`,
      `💵 <b>Остаток при передаче:</b> ${Math.round(remainderAmount).toLocaleString('ru-RU')} ₽`,
      `💰 <b>Итого сумма заказа:</b> <b>${Math.round(cleanOrder.orderTotal).toLocaleString('ru-RU')} ₽</b>${commentBlock}`,
    ].join('\n');

    const plainText = [
      `🛍 Новый заказ #${cleanOrder.id}`,
      `⏱ Оформлен: ${createdFormatted} (МСК)`,
      `👤 Покупатель: ${buyerName} (${buyerUsername}) | ID: ${buyerTgId}`,
      `📞 Телефон: ${cleanOrder.buyerPhone || 'не указан'}`,
      `📍 Адрес: ${cleanOrder.address || 'не указан'} (${cleanOrder.city || 'Москва'})`,
      `🐾 Состав:\n${plainItemLines}`,
      `📅 ${FORMAT_LABELS[cleanOrder.format]}: ${cleanOrder.dateLabel}, ${cleanOrder.timeSlot}`,
      `💳 Оплата: ${PAYMENT_LABELS[cleanOrder.paymentMethod]}`,
      `🔐 Эскроу сейчас: ${Math.round(cleanOrder.depositTotal).toLocaleString('ru-RU')} ₽ | Остаток: ${Math.round(remainderAmount).toLocaleString('ru-RU')} ₽ | Итого: ${Math.round(cleanOrder.orderTotal).toLocaleString('ru-RU')} ₽`,
      `💬 Приписка к заказу: ${cleanOrder.comment || 'не указана'}`,
    ].join('\n');

    const chatId = SUPER_ADMIN_TG_ID;
    try {
      const tgRes = await fetch(`https://api.telegram.org/bot${notifyToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlText,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });
      if (tgRes.ok) {
        telegramSent = 1;
      } else {
        const errJson = (await tgRes.json().catch(() => ({}))) as { description?: string };
        const retryRes = await fetch(`https://api.telegram.org/bot${notifyToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: plainText,
            disable_web_page_preview: true,
          }),
        });
        if (retryRes.ok) {
          telegramSent = 1;
        } else {
          const retryErr = (await retryRes.json().catch(() => ({}))) as { description?: string };
          telegramErrors.push(
            `admin ${chatId}: ${retryErr.description || errJson.description || `HTTP ${tgRes.status}`}`,
          );
        }
      }
    } catch (err) {
      telegramErrors.push(
        `admin ${chatId}: ${err instanceof Error ? err.message : 'network error'}`,
      );
    }
  }

  return jsonResponse({
    ok: true,
    dbSaved: saveRes.ok,
    telegramSent,
    telegramError: telegramErrors.length > 0 ? telegramErrors.join('; ') : undefined,
  });
}
