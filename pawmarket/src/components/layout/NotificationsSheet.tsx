import { Bell, CalendarCheck2, ShieldCheck, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton } from '../../hooks/useTelegram';

interface NotificationsSheetProps {
  open: boolean;
  onClose: () => void;
}

export default function NotificationsSheet({ open, onClose }: NotificationsSheetProps) {
  const notifications = useAppStore((s) => s.notifications);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const openPetDetail = useAppStore((s) => s.openPetDetail);
  const setAdminPanelTab = useAppStore((s) => s.setAdminPanelTab);
  const setAdminPanelOpen = useAppStore((s) => s.setAdminPanelOpen);

  useBackButton(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] max-h-[80vh] flex flex-col rounded-t-[32px] bg-lapki-card border-t border-white/20 p-5 pb-8 shadow-2xl"
      >
        <div className="w-11 h-1.5 rounded-full bg-lapki-subtle/30 mx-auto mb-4 shrink-0" />
        <div className="flex items-center justify-between mb-4 shrink-0">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-lapki-accent" />
            <h2 className="text-[19px] font-bold text-lapki-ink">Уведомления</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-[13px] font-semibold text-lapki-azure px-2 py-1"
            >
              Прочитать все
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-muted"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 overflow-y-auto no-scrollbar">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                markNotificationRead(n.id);
                if (n.type === 'admin_order') {
                  onClose();
                  setAdminPanelTab('orders');
                  setAdminPanelOpen(true);
                } else if (n.petId) {
                  onClose();
                  openPetDetail(n.petId);
                }
              }}
              className={`w-full text-left p-3.5 rounded-[20px] flex items-start gap-3 transition-colors ${
                n.read ? 'bg-lapki-elevated/60' : 'bg-lapki-accent/10 border border-lapki-accent/25'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center ${
                  n.type === 'admin_order'
                    ? 'bg-red-500 text-white'
                    : n.type === 'booking'
                      ? 'bg-lapki-accent text-white'
                      : n.type === 'vet'
                        ? 'bg-lapki-emerald text-white'
                        : 'bg-lapki-azure text-white'
                }`}
              >
                {n.type === 'admin_order' ? (
                  <ShoppingBag className="w-4 h-4" />
                ) : n.type === 'booking' ? (
                  <CalendarCheck2 className="w-4 h-4" />
                ) : n.type === 'vet' ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-lapki-ink truncate">
                    {n.title}
                  </span>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-lapki-accent shrink-0" />}
                </div>
                <p className="text-[13px] text-lapki-muted mt-0.5 leading-snug whitespace-pre-line">
                  {n.body}
                </p>
                <span className="text-[11px] text-lapki-subtle mt-1 block">{n.time}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
