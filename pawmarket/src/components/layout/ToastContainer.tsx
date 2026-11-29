import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export default function ToastContainer() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-24 inset-x-0 z-50 pointer-events-none px-4">
      <div className="max-w-[420px] mx-auto flex flex-col gap-2 items-center">
        {toasts.map((toast) => (
          <button
            key={toast.id}
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="pointer-events-auto glass-capsule px-4 py-2.5 rounded-full flex items-center gap-2 text-[13px] font-semibold text-lapki-ink shadow-glass-dock"
          >
            {toast.tone === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-lapki-emerald shrink-0" />
            )}
            {toast.tone === 'warning' && (
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            )}
            {toast.tone === 'info' && <Info className="w-4 h-4 text-lapki-azure shrink-0" />}
            <span className="truncate">{toast.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
