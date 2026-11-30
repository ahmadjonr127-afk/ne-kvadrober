import { useEffect, useCallback, useMemo, useState } from 'react';
import type { TelegramWebApp } from '../types/telegram';
import { useAppStore } from '../store/useAppStore';

function getTg(): TelegramWebApp | undefined {
  return window.Telegram?.WebApp;
}

export function useResolvedDarkTheme(): boolean {
  const themeMode = useAppStore((s) => s.themeMode);
  const [sysDark, setSysDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? (window.Telegram?.WebApp?.colorScheme === 'dark' ||
          (window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false))
      : false,
  );

  useEffect(() => {
    const tg = getTg();
    const update = () => {
      const tgScheme = tg?.colorScheme;
      setSysDark(
        tgScheme
          ? tgScheme === 'dark'
          : (window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false),
      );
    };
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener?.('change', update);
    tg?.onEvent('themeChanged', update);
    return () => {
      mq?.removeEventListener?.('change', update);
      tg?.offEvent('themeChanged', update);
    };
  }, []);

  if (themeMode === 'dark') return true;
  if (themeMode === 'light') return false;
  return sysDark;
}

export function useTelegramInit() {
  const themeMode = useAppStore((s) => s.themeMode);
  const syncTelegramUser = useAppStore((s) => s.syncTelegramUser);
  const initRealtime = useAppStore((s) => s.initRealtime);

  useEffect(() => {
    const tg = getTg();

    const applyTheme = () => {
      const root = document.documentElement;
      let isDark = false;
      if (themeMode === 'dark') {
        isDark = true;
      } else if (themeMode === 'light') {
        isDark = false;
      } else {
        const tgScheme = tg?.colorScheme;
        isDark = tgScheme
          ? tgScheme === 'dark'
          : (window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
      }

      root.classList.toggle('dark', isDark);
      const canvasHex = isDark ? '#000000' : '#f9f9fb';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvasHex);
      if (tg) {
        try {
          tg.setHeaderColor?.(canvasHex);
          tg.setBackgroundColor?.(canvasHex);
        } catch {
          // Safe fallback for older WebApp clients
        }
      }
    };

    applyTheme();
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    mediaQuery?.addEventListener?.('change', applyTheme);
    tg?.onEvent('themeChanged', applyTheme);

    return () => {
      mediaQuery?.removeEventListener?.('change', applyTheme);
      tg?.offEvent('themeChanged', applyTheme);
    };
  }, [themeMode]);

  useEffect(() => {
    const tg = getTg();

    if (tg) {
      try {
        tg.ready();
        tg.expand();
        tg.enableClosingConfirmation?.();
        tg.disableVerticalSwipes?.();

        const tgUser = tg.initDataUnsafe?.user;
        if (tgUser) {
          syncTelegramUser({
            id: tgUser.id,
            name: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' '),
            username: tgUser.username ? `@${tgUser.username}` : `id:${tgUser.id}`,
            avatarUrl: tgUser.photo_url ?? '',
          });
        }
      } catch {
        // Safe standalone fallback
      }
    }

    const syncViewport = () => {
      const height = tg?.viewportStableHeight || window.innerHeight;
      document.documentElement.style.setProperty('--tg-viewport-stable-height', `${height}px`);
    };

    syncViewport();
    tg?.onEvent('viewportChanged', syncViewport);
    window.addEventListener('resize', syncViewport);

    const stopRealtime = initRealtime();

    return () => {
      stopRealtime();
      tg?.offEvent('viewportChanged', syncViewport);
      window.removeEventListener('resize', syncViewport);
    };
  }, [syncTelegramUser, initRealtime]);
}

export function useTelegram() {
  const tg = getTg();
  const isTelegramEnv = Boolean(tg?.initData);
  const profile = useAppStore((s) => s.profile);
  const activeTgId = useAppStore((s) => s.activeTgId);

  const user = useMemo(() => {
    const tgUser = tg?.initDataUnsafe?.user;
    if (tgUser) {
      const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ');
      return {
        id: tgUser.id,
        firstName: tgUser.first_name,
        fullName: fullName || profile.name,
        username: tgUser.username ? `@${tgUser.username}` : profile.username,
        photoUrl: tgUser.photo_url || profile.avatarUrl,
      };
    }
    return {
      id: activeTgId,
      firstName: profile.name.split(' ')[0] || 'Гость',
      fullName: profile.name,
      username: profile.username,
      photoUrl: profile.avatarUrl,
    };
  }, [tg, activeTgId, profile.name, profile.username, profile.avatarUrl]);

  const haptic = useMemo(
    () => ({
      impact: (style: 'light' | 'medium' | 'heavy' | 'soft' = 'light') => {
        try {
          getTg()?.HapticFeedback?.impactOccurred(style);
        } catch {
          // noop outside TG
        }
      },
      selection: () => {
        try {
          getTg()?.HapticFeedback?.selectionChanged();
        } catch {
          // noop outside TG
        }
      },
      notification: (type: 'error' | 'success' | 'warning' = 'success') => {
        try {
          getTg()?.HapticFeedback?.notificationOccurred(type);
        } catch {
          // noop outside TG
        }
      },
    }),
    [],
  );

  const openTelegramLink = useCallback((url: string) => {
    const currentTg = getTg();
    if (currentTg?.openTelegramLink && url.startsWith('https://t.me/')) {
      currentTg.openTelegramLink(url);
    } else if (currentTg?.openLink) {
      currentTg.openLink(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const closeApp = useCallback(() => {
    const currentTg = getTg();
    if (currentTg?.close) {
      currentTg.close();
    }
  }, []);

  return {
    tg,
    isTelegramEnv,
    user,
    haptic,
    openTelegramLink,
    closeApp,
  };
}

export function useBackButton(isVisible: boolean, onBack: () => void) {
  useEffect(() => {
    const tg = getTg();
    if (!tg?.BackButton) return;

    if (isVisible) {
      tg.BackButton.show();
      tg.BackButton.onClick(onBack);
    } else {
      tg.BackButton.hide();
    }

    return () => {
      try {
        tg.BackButton.offClick(onBack);
        if (isVisible) tg.BackButton.hide();
      } catch {
        // noop
      }
    };
  }, [isVisible, onBack]);
}
