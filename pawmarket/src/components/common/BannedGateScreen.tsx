import { Ban, ShieldAlert, Users } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { SUPER_ADMIN_TG_ID } from '../../services/accountStorage';
import { useTelegram } from '../../hooks/useTelegram';

export default function BannedGateScreen() {
  const activeTgId = useAppStore((s) => s.activeTgId);
  const rtBans = useAppStore((s) => s.rtBans);
  const deviceAccounts = useAppStore((s) => s.deviceAccounts);
  const setAccountSwitcherOpen = useAppStore((s) => s.setAccountSwitcherOpen);
  const { isTelegramEnv } = useTelegram();

  if (activeTgId === SUPER_ADMIN_TG_ID) return null;
  const ban = rtBans[activeTgId];
  if (!ban || !ban.active) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-lapki-bg flex flex-col items-center justify-center p-6 text-center max-w-[440px] mx-auto">
      <div className="w-20 h-20 rounded-full bg-red-500/15 text-red-500 flex items-center justify-center mb-4">
        <Ban className="w-10 h-10" />
      </div>
      <div className="px-3 py-1 rounded-full bg-red-500/12 text-red-500 text-[11px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
        <ShieldAlert className="w-3.5 h-3.5" />
        <span>Доступ ограничен в реальном времени</span>
      </div>
      <h1 className="text-[22px] font-bold text-lapki-ink">Аккаунт заблокирован</h1>
      <p className="text-[14px] text-lapki-muted mt-2 max-w-[300px] leading-relaxed">
        Причина: <strong className="text-lapki-ink">{ban.reason}</strong>
      </p>
      <div className="mt-4 px-4 py-2.5 rounded-2xl bg-lapki-card border border-black/[0.06] dark:border-white/[0.1] text-[12px] text-lapki-muted price-numeral">
        Telegram ID: {activeTgId} • {ban.bannedAt || 'Сейчас'}
      </div>

      {!isTelegramEnv && deviceAccounts.length > 1 && (
        <button
          type="button"
          onClick={() => setAccountSwitcherOpen(true)}
          className="mt-6 px-5 py-3 rounded-full bg-lapki-accent text-white font-bold text-[13.5px] flex items-center gap-2 shadow-cta-orange"
        >
          <Users className="w-4 h-4" />
          <span>Переключить аккаунт на устройстве</span>
        </button>
      )}
    </div>
  );
}
