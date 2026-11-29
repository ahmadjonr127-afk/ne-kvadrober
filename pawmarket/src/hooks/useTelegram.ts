import { useEffect, useCallback, useMemo } from 'react';
import type { TelegramWebApp } from '../types/telegram';
import { useAppStore } from '../store/useAppStore';

function getTg(): TelegramWebApp | undefined {
  return window.Telegram?.WebApp;
}

export function useTelegramInit() {
  const themeMode = useAppStore((s) => s.themeMode);
  const setTgIdentity = useAppStore((s) => s.setTgIdentity);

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
          : window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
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

    if (tg) {
      try {
        tg.ready();
        tg.expand();
        tg.enableClosingConfirmation?.();
        tg.onEvent('themeChanged', applyTheme);

        // Sync real Telegram user identity into store
        const tgUser = tg.initDataUnsafe?.user;
        if (tgUser) {
          setTgIdentity({
            name: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' '),
            username: tgUser.username ? `@${tgUser.username}` : '',
            avatarUrl: tgUser.photo_url ?? '',
            id: tgUser.id,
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

    return () => {
      mediaQuery?.removeEventListener?.('change', applyTheme);
      tg?.offEvent('themeChanged', applyTheme);
      tg?.offEvent('viewportChanged', syncViewport);
      window.removeEventListener('resize', syncViewport);
    };
  }, [themeMode, setTgIdentity]);
}

export function useTelegram() {
  const tg = getTg();
  const isTelegramEnv = Boolean(tg?.initData);
  const profile = useAppStore((s) => s.profile);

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
      id: 9042817,
      firstName: profile.name.split(' ')[0] || 'Алексей',
      fullName: profile.name,
      username: profile.username,
      photoUrl: profile.avatarUrl,
    };
  }, [tg, profile.name, profile.username, profile.avatarUrl]);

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
