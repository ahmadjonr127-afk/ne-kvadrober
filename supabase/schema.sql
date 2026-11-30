-- ============================================================================
-- Лапки (PawMarket) — Supabase Postgres Schema & Realtime Setup
-- Запустите этот скрипт в SQL Editor вашего проекта Supabase
-- ============================================================================

-- 1. Переопределения и кастомные товары каталога (Модератор + Админ)
CREATE TABLE IF NOT EXISTS public.catalog_items (
  id TEXT PRIMARY KEY,
  is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  price INTEGER,
  old_price INTEGER,
  deposit_amount INTEGER,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'hidden')),
  is_featured BOOLEAN,
  updated_by BIGINT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Активные пользователи и сессии Mini App (для мониторинга Админом)
CREATE TABLE IF NOT EXISTS public.user_sessions (
  tg_id BIGINT PRIMARY KEY,
  account_id TEXT NOT NULL,
  name TEXT NOT NULL,
  username TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'Москва',
  platform TEXT NOT NULL DEFAULT 'Telegram',
  cart_count INTEGER NOT NULL DEFAULT 0,
  favorites_count INTEGER NOT NULL DEFAULT 0,
  bookings_count INTEGER NOT NULL DEFAULT 0,
  total_spent INTEGER NOT NULL DEFAULT 0,
  online BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Баны пользователей в реальном времени
CREATE TABLE IF NOT EXISTS public.user_bans (
  tg_id BIGINT PRIMARY KEY,
  reason TEXT NOT NULL DEFAULT 'Нарушение правил площадки «Лапки»',
  banned_by BIGINT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  banned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Роли доступа (Супер-админ: 7746688563, модераторы)
CREATE TABLE IF NOT EXISTS public.user_roles (
  tg_id BIGINT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('user', 'moderator', 'admin')),
  assigned_by BIGINT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.user_roles (tg_id, role, assigned_by)
VALUES (7746688563, 'admin', 7746688563)
ON CONFLICT (tg_id) DO UPDATE SET role = 'admin';

-- 5. Живая лента событий для Админ-панели
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id TEXT PRIMARY KEY,
  tg_id BIGINT NOT NULL,
  user_name TEXT NOT NULL,
  username TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  tone TEXT NOT NULL DEFAULT 'info' CHECK (tone IN ('info', 'success', 'warning', 'danger')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Глобальные настройки витрины (объявления админа)
CREATE TABLE IF NOT EXISTS public.system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Включаем Row Level Security (чтение открыто для витрины, запись только через Service Role в Netlify Functions)
ALTER TABLE public.catalog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_bans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'catalog_items' AND policyname = 'Public read catalog') THEN
    CREATE POLICY "Public read catalog" ON public.catalog_items FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_sessions' AND policyname = 'Public read sessions') THEN
    CREATE POLICY "Public read sessions" ON public.user_sessions FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_bans' AND policyname = 'Public read bans') THEN
    CREATE POLICY "Public read bans" ON public.user_bans FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_roles' AND policyname = 'Public read roles') THEN
    CREATE POLICY "Public read roles" ON public.user_roles FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'activity_logs' AND policyname = 'Public read logs') THEN
    CREATE POLICY "Public read logs" ON public.activity_logs FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'system_settings' AND policyname = 'Public read settings') THEN
    CREATE POLICY "Public read settings" ON public.system_settings FOR SELECT USING (true);
  END IF;
END $$;

-- Включаем Supabase Realtime на все 6 таблиц
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.catalog_items,
  public.user_sessions,
  public.user_bans,
  public.user_roles,
  public.activity_logs,
  public.system_settings;
