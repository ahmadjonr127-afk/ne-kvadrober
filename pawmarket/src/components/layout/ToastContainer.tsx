import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export default function ToastContainer() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  return (
    <div className="fixed top-16 pt-safe inset-x-0 z-[60] pointer-events-none px-4">
      <div className="max-w-[420px] mx-auto flex flex-col gap-2 items-center">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.button
              key={toast.id}
              type="button"
              initial={{ opacity: 0, y: -14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
              onClick={() => dismissToast(toast.id)}
              className="pointer-events-auto glass-capsule px-4 py-2.5 rounded-full flex items-center gap-2 text-[13px] font-semibold text-lapki-ink shadow-glass-dock max-w-full"
            >
              {toast.tone === 'success' && (
                <CheckCircle2 className="w-4 h-4 text-lapki-emerald shrink-0" />
              )}
              {toast.tone === 'warning' && (
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              {toast.tone === 'info' && <Info className="w-4 h-4 text-lapki-azure shrink-0" />}
              <span className="truncate">{toast.text}</span>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
