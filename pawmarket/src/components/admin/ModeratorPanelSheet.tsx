import { ArrowLeft, ShieldAlert, Sparkles } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton } from '../../hooks/useTelegram';
import { SUPER_ADMIN_TG_ID } from '../../services/accountStorage';
import CatalogModerationView from './CatalogModerationView';

export default function ModeratorPanelSheet() {
  const open = useAppStore((s) => s.isModPanelOpen);
  const setOpen = useAppStore((s) => s.setModPanelOpen);
  const setAdminPanelOpen = useAppStore((s) => s.setAdminPanelOpen);
  const activeTgId = useAppStore((s) => s.activeTgId);
  const rtRoles = useAppStore((s) => s.rtRoles);

  useBackButton(open, () => setOpen(false));

  const isAdmin = activeTgId === SUPER_ADMIN_TG_ID || rtRoles[activeTgId] === 'admin';
  const isMod = isAdmin || rtRoles[activeTgId] === 'moderator';

  if (!open || !isMod) return null;

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      <header className="h-14 px-4 glass-bar flex items-center justify-between gap-2 shrink-0 pt-safe">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex items-center gap-0.5 text-[15px] font-medium text-lapki-azure -ml-1"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Назад</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-4 h-4 text-lapki-accent shrink-0" />
          <span className="text-[15.5px] font-bold text-lapki-ink truncate">
            Панель Модератора
          </span>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setAdminPanelOpen(true);
            }}
            className="px-2.5 py-1 rounded-full bg-red-500/12 text-red-500 text-[11.5px] font-bold flex items-center gap-1 shrink-0"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Админ</span>
          </button>
        ) : (
          <div className="w-12" />
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-12 no-scrollbar">
        <CatalogModerationView />
      </div>
    </div>
  );
}
