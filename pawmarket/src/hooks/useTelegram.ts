import { useEffect, useCallback, useMemo, useRef } from 'react';
import type { TelegramUser, TelegramWebApp } from '../types/telegram';
import { useAppStore } from '../store/useAppStore';

const MOCK_TELEGRAM_USER: TelegramUser = {
  id: 749201845,
  first_name: 'Алексей',
  last_name: 'Смирнов',
  username: 'alex_paw',
  is_premium: true,
  photo_url: undefined,
};

function getTg(): TelegramWebApp | undefined {
  return window.Telegram?.WebApp;
}

export function useTelegramInit() {
  const themeMode = useAppStore((s) => s.themeMode);
  const tg = useMemo(() => getTg(), []);
  const isTelegramEnv = Boolean(tg?.initDataUnsafe?.user);

  useEffect(() => {
    if (tg) {
      tg.ready();
      tg.expand();
      tg.disableVerticalSwipes?.();
    }
  }, [tg]);

  useEffect(() => {
    const syncViewport = () => {
      if (tg?.viewportStableHeight) {
        document.documentElement.style.setProperty(
          '--tg-viewport-stable-height',
          `${tg.viewportStableHeight}px`,
        );
      }
    };

    const syncTheme = () => {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const autoDark = isTelegramEnv && tg ? tg.colorScheme === 'dark' : systemDark;
      const isDark = themeMode === 'dark' || (themeMode === 'auto' && autoDark);

      if (isDark) {
        document.documentElement.classList.add('dark');
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0B0F17');
        if (isTelegramEnv && tg) {
          tg.setHeaderColor('#0B0F17');
          tg.setBackgroundColor('#0B0F17');
        }
      } else {
        document.documentElement.classList.remove('dark');
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#F6F7FB');
        if (isTelegramEnv && tg) {
          tg.setHeaderColor('#F6F7FB');
          tg.setBackgroundColor('#F6F7FB');
        }
      }
    };

    syncTheme();
    syncViewport();

    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    mql.addEventListener('change', syncTheme);

    if (tg) {
      tg.onEvent('themeChanged', syncTheme);
      tg.onEvent('viewportChanged', syncViewport);
    }

    return () => {
      mql.removeEventListener('change', syncTheme);
      if (tg) {
        tg.offEvent('themeChanged', syncTheme);
        tg.offEvent('viewportChanged', syncViewport);
      }
    };
  }, [tg, isTelegramEnv, themeMode]);
}

export function useTelegram() {
  const tg = useMemo(() => getTg(), []);
  const isTelegramEnv = Boolean(tg?.initDataUnsafe?.user);

  const user: TelegramUser = useMemo(() => {
    return tg?.initDataUnsafe?.user ?? MOCK_TELEGRAM_USER;
  }, [tg]);

  const haptic = useMemo(
    () => ({
      impact: (style: 'light' | 'medium' | 'heavy') => {
        if (isTelegramEnv) {
          tg?.HapticFeedback?.impactOccurred(style);
        }
      },
      selection: () => {
        if (isTelegramEnv) {
          tg?.HapticFeedback?.selectionChanged();
        }
      },
      notification: (type: 'success' | 'error' | 'warning') => {
        if (isTelegramEnv) {
          tg?.HapticFeedback?.notificationOccurred(type);
        }
      },
    }),
    [tg, isTelegramEnv],
  );

  const openTelegramLink = useCallback(
    (url: string) => {
      if (isTelegramEnv && tg) {
        tg.openTelegramLink(url);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    },
    [tg, isTelegramEnv],
  );

  return { tg, isTelegramEnv, user, haptic, openTelegramLink };
}

export function useBackButton(isVisible: boolean, onBack: () => void) {
  const tg = useMemo(() => getTg(), []);
  const isTelegramEnv = Boolean(tg?.initDataUnsafe?.user);
  const callbackRef = useRef(onBack);

  useEffect(() => {
    callbackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    if (!tg || !isTelegramEnv || !isVisible) return;

    const handler = () => callbackRef.current();
    tg.BackButton.show();
    tg.BackButton.onClick(handler);

    return () => {
      tg.BackButton.offClick(handler);
      tg.BackButton.hide();
    };
  }, [tg, isTelegramEnv, isVisible]);
}
