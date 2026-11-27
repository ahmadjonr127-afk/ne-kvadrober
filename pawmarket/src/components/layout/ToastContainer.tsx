import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Info } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { cn } from '../../utils/cn';

export default function ToastContainer() {
  const toasts = useAppStore((s) => s.toasts);
  const removeToast = useAppStore((s) => s.removeToast);

  return (
    <div className="fixed top-4 inset-x-0 z-[75] flex flex-col items-center gap-2 pointer-events-none px-4">
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            id={toast.id}
            message={toast.message}
            type={toast.type}
            duration={toast.duration}
            onRemove={removeToast}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({
  id,
  message,
  type,
  duration = 3000,
  onRemove,
}: {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
  duration?: number;
  onRemove: (id: string) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onRemove]);

  const Icon = type === 'success' ? CheckCircle2 : type === 'error' ? XCircle : Info;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      className={cn(
        'pointer-events-auto max-w-[398px] w-full rounded-2xl px-4 py-3 shadow-lg flex items-center gap-3 backdrop-blur-xl border',
        type === 'success' &&
          'bg-green-50/95 border-green-200/80 text-green-800 dark:bg-emerald-950/90 dark:border-emerald-500/30 dark:text-emerald-200',
        type === 'error' &&
          'bg-red-50/95 border-red-200/80 text-red-800 dark:bg-rose-950/90 dark:border-rose-500/30 dark:text-rose-200',
        type === 'info' &&
          'bg-blue-50/95 border-blue-200/80 text-blue-800 dark:bg-slate-900/95 dark:border-sky-500/30 dark:text-sky-200',
      )}
    >
      <Icon size={18} className="shrink-0" />
      <span className="text-xs sm:text-sm font-semibold">{message}</span>
    </motion.div>
  );
}
