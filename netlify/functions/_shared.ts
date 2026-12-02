import crypto from 'node:crypto';

export const SUPER_ADMIN_TG_ID = 7746688563;

export interface VerifiedTgUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    },
  });
}

export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  maxAgeSeconds = 86400,
): VerifiedTgUser | null {
  if (!initData || !botToken) return null;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;

    const pairs: string[] = [];
    params.forEach((value, key) => {
      if (key !== 'hash') {
        pairs.push(`${key}=${value}`);
      }
    });
    pairs.sort();
    const dataCheckString = pairs.join('\n');

    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const computedHex = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    const hashBuf = Buffer.from(hash, 'hex');
    const computedBuf = Buffer.from(computedHex, 'hex');
    if (hashBuf.length !== computedBuf.length) return null;
    if (!crypto.timingSafeEqual(hashBuf, computedBuf)) return null;

    const authDate = Number(params.get('auth_date') || '0');
    if (maxAgeSeconds > 0 && authDate > 0 && Math.floor(Date.now() / 1000) - authDate > maxAgeSeconds) {
      return null;
    }

    const rawUser = params.get('user');
    if (!rawUser) return null;
    const parsed = JSON.parse(rawUser) as VerifiedTgUser;
    return typeof parsed?.id === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

export async function supabaseRest<T = unknown>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    prefer?: string;
  } = {},
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return { ok: false, status: 503, data: null };
  }

  const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${path}`, {
    method: options.method ?? 'GET',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...(options.prefer ? { Prefer: options.prefer } : {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  const text = await res.text();
  let data: T | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as T;
    } catch {
      data = null;
    }
  }
  return { ok: res.ok, status: res.status, data };
}

export async function getUserRoleFromDb(tgId: number): Promise<'admin' | 'moderator' | 'user'> {
  if (tgId === SUPER_ADMIN_TG_ID) return 'admin';
  const res = await supabaseRest<Array<{ role: string }>>(
    `user_roles?tg_id=eq.${tgId}&select=role&limit=1`,
  );
  const role = res.data?.[0]?.role;
  if (role === 'admin' || role === 'moderator') return role;
  return 'user';
}

export async function writeActivityLog(entry: {
  tgId: number;
  userName: string;
  username: string;
  action: string;
  detail: string;
  tone?: 'info' | 'success' | 'warning' | 'danger';
}) {
  await supabaseRest('activity_logs', {
    method: 'POST',
    prefer: 'return=minimal',
    body: {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tg_id: entry.tgId,
      user_name: entry.userName,
      username: entry.username,
      action: entry.action,
      detail: entry.detail,
      tone: entry.tone ?? 'info',
    },
  });
}
