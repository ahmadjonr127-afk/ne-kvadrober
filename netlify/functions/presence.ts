import { jsonResponse, supabaseRest, verifyTelegramInitData, writeActivityLog } from './_shared.ts';

interface PresencePayload {
  tgId: number;
  accountId: string;
  name: string;
  username: string;
  avatarUrl: string;
  city: string;
  platform: string;
  cartCount: number;
  favoritesCount: number;
  bookingsCount: number;
  totalSpent: number;
  online: boolean;
  logAction?: {
    action: string;
    detail: string;
    tone?: 'info' | 'success' | 'warning' | 'danger';
  };
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return jsonResponse({ ok: true });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  const botToken = process.env.TELEGRAM_BOT_TOKEN || '';
  const initData = req.headers.get('X-Telegram-Init-Data') || '';
  const body = (await req.json()) as PresencePayload;

  // If running in Telegram with bot token configured, prefer verified user ID
  const verifiedUser = verifyTelegramInitData(initData, botToken, 30 * 86400);
  if (botToken && initData && !verifiedUser) {
    return jsonResponse({ error: 'Invalid initData' }, 401);
  }

  const tgId = verifiedUser?.id ?? body.tgId;
  if (!tgId) return jsonResponse({ error: 'Missing tgId' }, 400);

  await supabaseRest('user_sessions?on_conflict=tg_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      tg_id: tgId,
      account_id: body.accountId || `tg_${tgId}`,
      name: body.name,
      username: body.username || '',
      avatar_url: body.avatarUrl || '',
      city: body.city || 'Москва',
      platform: body.platform || 'Web',
      cart_count: body.cartCount ?? 0,
      favorites_count: body.favoritesCount ?? 0,
      bookings_count: body.bookingsCount ?? 0,
      total_spent: body.totalSpent ?? 0,
      online: body.online ?? true,
      last_seen_at: new Date().toISOString(),
    },
  });

  if (body.logAction) {
    await writeActivityLog({
      tgId,
      userName: body.name,
      username: body.username || '',
      action: body.logAction.action,
      detail: body.logAction.detail,
      tone: body.logAction.tone,
    });
  }

  return jsonResponse({ ok: true });
}
