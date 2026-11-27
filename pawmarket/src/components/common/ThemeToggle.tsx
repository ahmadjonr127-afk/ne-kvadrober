import { Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme, useTelegram } from '../../hooks/useTelegram';
import { cn } from '../../utils/cn';

interface ThemeToggleProps {
  showLabel?: boolean;
  className?: string;
}

export default function ThemeToggle({ showLabel = false, className }: ThemeToggleProps) {
  const { isDark, toggleDayNight } = useTheme();
  const { haptic } = useTelegram();

  return (
    <button
      type="button"
      onClick={() => {
        haptic.selection();
        toggleDayNight();
      }}
      aria-label={isDark ? 'Включить дневной режим' : 'Включить ночной режим'}
      title={isDark ? 'Переключить на дневной режим' : 'Переключить на ночной режим'}
      className={cn(
        'relative inline-flex items-center justify-center gap-1.5 rounded-full border transition-all active:scale-95 shadow-sm',
        isDark
          ? 'bg-[#171E2E] border-indigo-400/25 text-indigo-200 hover:border-indigo-400/45 shadow-[0_2px_10px_rgba(99,102,241,0.16)]'
          : 'bg-white border-amber-300/60 text-amber-600 hover:border-amber-400 shadow-[0_2px_10px_rgba(245,158,11,0.12)]',
        showLabel ? 'h-9 px-2.5' : 'w-9 h-9',
        className,
      )}
    >
      <span className="relative w-4 h-4 flex items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="moon"
              initial={{ rotate: -45, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 45, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-center text-indigo-300"
            >
              <Moon size={15} className="fill-indigo-300/25" />
            </motion.span>
          ) : (
            <motion.span
              key="sun"
              initial={{ rotate: 45, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -45, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-center text-amber-500"
            >
              <Sun size={16} className="fill-amber-400/25" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>

      {showLabel && (
        <span
          className={cn(
            'hidden min-[380px]:inline text-[11px] font-bold leading-none',
            isDark ? 'text-indigo-100' : 'text-gray-800',
          )}
        >
          {isDark ? 'Ночь' : 'День'}
        </span>
      )}
    </button>
  );
}
