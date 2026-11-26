import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Loader2, Home, ClipboardList, Sparkles, ShieldCheck } from 'lucide-react';
import { formatPrice, formatStars, formatTon } from '../../utils/format';
import { cn } from '../../utils/cn';
import { useTelegram } from '../../hooks/useTelegram';
import { useAppStore } from '../../store/useAppStore';
import type { PaymentMethodId } from '../../types';

interface PaymentFlowModalProps {
  isOpen: boolean;
  total: number;
  earnedBonus: number;
  orderId: string;
  paymentMethod: PaymentMethodId;
  onPaymentSuccess: () => void;
  onComplete: () => void;
}

const confettiParticles = [
  { x: -55, delay: 0.05, duration: 1.1, color: 'bg-brand' },
  { x: 45, delay: 0.12, duration: 1.3, color: 'bg-yellow-400' },
  { x: -28, delay: 0.08, duration: 1.2, color: 'bg-emerald-400' },
  { x: 60, delay: 0.18, duration: 1.4, color: 'bg-sky-400' },
  { x: -42, delay: 0.22, duration: 1.15, color: 'bg-pink-400' },
  { x: 18, delay: 0.06, duration: 1.25, color: 'bg-violet-400' },
  { x: -12, delay: 0.16, duration: 1.35, color: 'bg-yellow-400' },
  { x: 48, delay: 0.1, duration: 1.2, color: 'bg-emerald-400' },
  { x: -62, delay: 0.2, duration: 1.3, color: 'bg-sky-400' },
  { x: 30, delay: 0.04, duration: 1.1, color: 'bg-pink-400' },
  { x: -24, delay: 0.14, duration: 1.25, color: 'bg-brand' },
  { x: 8, delay: 0.25, duration: 1.4, color: 'bg-amber-400' },
];

const methodSteps: Record<PaymentMethodId, { step1: string; step2: string; badge: string; emoji: string }> = {
  tg_stars: {
    step1: 'Открываем счёт Telegram Stars...',
    step2: 'Подтверждаем списание звёзд...',
    badge: 'Telegram Stars',
    emoji: '⭐',
  },
  ton: {
    step1: 'Связь с TON Connect...',
    step2: 'Подтверждение транзакции в блокчейне...',
    badge: 'TON Network',
    emoji: '💎',
  },
  card: {
    step1: 'Проверка 3D-Secure...',
    step2: 'Проводим платёж банком...',
    badge: 'Банковская карта',
    emoji: '💳',
  },
  cash: {
    step1: 'Резервируем питомца в питомнике...',
    step2: 'Назначаем спецкурьера с ветеринаром...',
    badge: 'Оплата при получении',
    emoji: '💵',
  },
};

export default function PaymentFlowModal(props: PaymentFlowModalProps) {
  return (
    <AnimatePresence>
      {props.isOpen && (
        <PaymentFlowModalContent key="payment-flow-overlay" {...props} />
      )}
    </AnimatePresence>
  );
}

function PaymentFlowModalContent({
  total,
  earnedBonus,
  orderId,
  paymentMethod,
  onPaymentSuccess,
  onComplete,
}: PaymentFlowModalProps) {
  const copy = methodSteps[paymentMethod];
  const [step, setStep] = useState<'processing' | 'success'>('processing');
  const [statusText, setStatusText] = useState(copy.step1);
  const { haptic } = useTelegram();
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setProfileTab = useAppStore((s) => s.setProfileTab);
  const onSuccessRef = useRef(onPaymentSuccess);

  useEffect(() => {
    onSuccessRef.current = onPaymentSuccess;
  }, [onPaymentSuccess]);

  useEffect(() => {
    const t1 = setTimeout(() => setStatusText(copy.step2), 850);
    const t2 = setTimeout(() => {
      setStep('success');
      haptic.notification('success');
      onSuccessRef.current();
    }, 1750);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [haptic, copy.step2]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center px-6"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white dark:bg-card-dark rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-white/10"
      >
        {step === 'processing' && (
          <div className="flex flex-col items-center py-8 text-center">
            <div className="relative">
              <Loader2 size={52} className="text-brand animate-spin" />
              <span className="absolute inset-0 flex items-center justify-center text-lg">
                {copy.emoji}
              </span>
            </div>
            <span className="mt-4 text-[11px] font-bold uppercase tracking-wider text-brand bg-brand/10 px-3 py-1 rounded-full">
              {copy.badge}
            </span>
            <p className="mt-3 text-gray-700 dark:text-gray-200 font-semibold text-sm">
              {statusText}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              {paymentMethod === 'tg_stars'
                ? formatStars(total)
                : paymentMethod === 'ton'
                  ? formatTon(total)
                  : formatPrice(total)}
            </p>
          </div>
        )}

        {step === 'success' && (
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 12 }}
              className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center mb-4"
            >
              <Check size={40} className="text-emerald-500" strokeWidth={3} />
            </motion.div>

            <h3 className="font-display text-xl font-extrabold text-gray-900 dark:text-white">
              {paymentMethod === 'cash' ? 'Заказ подтверждён!' : 'Оплата прошла!'}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Заказ #{orderId} • {copy.badge}
            </p>

            <div className="mt-4 bg-gray-50 dark:bg-surface-dark rounded-2xl p-4 w-full space-y-2 border border-black/[0.04] dark:border-white/[0.06]">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 dark:text-gray-400">Сумма</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {formatPrice(total)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Sparkles size={13} className="text-amber-500" />
                  Начислено кэшбэка
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  +{earnedBonus} Б
                </span>
              </div>
              <div className="flex items-center gap-1.5 pt-2 border-t border-gray-200/70 dark:border-white/10 text-[11px] text-gray-500 dark:text-gray-400">
                <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
                <span>Питомец забронирован и готовится к ветосмотру</span>
              </div>
            </div>

            <div className="relative w-full h-8 mt-1 overflow-hidden pointer-events-none">
              {confettiParticles.map((p, i) => (
                <motion.div
                  key={i}
                  initial={{ y: -10, opacity: 1 }}
                  animate={{ y: 40, opacity: 0, x: p.x }}
                  transition={{ duration: p.duration, delay: p.delay }}
                  className={cn('absolute w-2 h-2 rounded-full', p.color)}
                  style={{ left: `${8 + i * 7.5}%` }}
                />
              ))}
            </div>

            <div className="flex gap-2.5 w-full mt-2">
              <button
                onClick={() => {
                  onComplete();
                  setProfileTab('orders');
                  setActiveTab('profile');
                }}
                className="flex-1 flex items-center justify-center gap-1.5 bg-gray-100 dark:bg-surface-dark text-gray-800 dark:text-white font-semibold rounded-2xl min-h-[48px] px-2 text-xs sm:text-sm"
              >
                <ClipboardList size={16} className="shrink-0" />
                <span>К заказам</span>
              </button>
              <button
                onClick={() => {
                  onComplete();
                  setActiveTab('home');
                }}
                className="flex-1 flex items-center justify-center gap-1.5 bg-gradient-to-r from-brand to-brand-light text-white font-bold rounded-2xl min-h-[48px] px-2 text-xs sm:text-sm shadow-glow"
              >
                <Home size={16} className="shrink-0" />
                <span>На главную</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
