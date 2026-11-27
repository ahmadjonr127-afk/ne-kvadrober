import { motion, AnimatePresence } from 'framer-motion';
import { X, Truck, CheckCircle2, Clock, PackageCheck, RotateCw, RefreshCw } from 'lucide-react';
import type { Order } from '../../types';
import { formatPrice } from '../../utils/format';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import { cn } from '../../utils/cn';
import SmartImage from '../common/SmartImage';

interface OrderDetailModalProps {
  order: Order | null;
  onClose: () => void;
}

const timelineSteps: Array<{
  status: Order['status'];
  label: string;
  desc: string;
  icon: typeof Clock;
}> = [
  { status: 'processing', label: 'Заказ оформлен', desc: 'Резерв питомца и проверка данных', icon: Clock },
  { status: 'preparing', label: 'Ветосмотр и подготовка', desc: 'Оформление паспорта и термо-бокса', icon: PackageCheck },
  { status: 'delivering', label: 'Курьер в пути', desc: 'Спецтранспорт с климат-контролем', icon: Truck },
  { status: 'completed', label: 'Доставлен', desc: 'Питомец успешно передан владельцу', icon: CheckCircle2 },
];

const nextStatusMap: Record<Order['status'], Order['status'] | null> = {
  processing: 'preparing',
  preparing: 'delivering',
  delivering: 'completed',
  completed: null,
};

export default function OrderDetailModal({ order, onClose }: OrderDetailModalProps) {
  const updateOrderStatus = useAppStore((s) => s.updateOrderStatus);
  const repeatOrder = useAppStore((s) => s.repeatOrder);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic } = useTelegram();

  const currentStepIdx = order
    ? timelineSteps.findIndex((s) => s.status === order.status)
    : 0;
  const nextStatus = order ? nextStatusMap[order.status] : null;

  return (
    <AnimatePresence>
      {order && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="relative w-full max-w-[430px] max-h-[88vh] bg-white dark:bg-surface-dark rounded-t-[28px] shadow-2xl overflow-hidden flex flex-col border-t border-white/10"
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
            </div>

            <div className="px-4 py-3 border-b border-gray-100 dark:border-white/10 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-base text-gray-900 dark:text-white">
                  Заказ #{order.id}
                </h2>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {new Date(order.createdAt).toLocaleString('ru-RU', {
                    day: 'numeric',
                    month: 'long',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label="Закрыть"
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-card-dark flex items-center justify-center text-gray-600 dark:text-gray-300"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="bg-gray-50 dark:bg-card-dark rounded-2xl p-3.5 space-y-3 border border-black/[0.04] dark:border-white/[0.06]">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white">
                    Статус доставки
                  </h3>
                  {nextStatus && (
                    <button
                      onClick={() => {
                        haptic.selection();
                        updateOrderStatus(order.id, nextStatus);
                        showToast('Статус доставки обновлён', 'info');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-brand"
                    >
                      <RefreshCw size={11} />
                      Обновить
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {timelineSteps.map((st, idx) => {
                    const Icon = st.icon;
                    const done = idx <= currentStepIdx;
                    const active = idx === currentStepIdx;
                    return (
                      <div key={st.status} className="flex items-start gap-2.5">
                        <div
                          className={cn(
                            'w-7 h-7 rounded-full flex items-center justify-center shrink-0',
                            done
                              ? active
                                ? 'bg-brand text-white shadow-sm'
                                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-gray-200 dark:bg-surface-dark text-gray-400',
                          )}
                        >
                          <Icon size={14} />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'text-xs font-bold',
                              done ? 'text-gray-900 dark:text-white' : 'text-gray-400',
                            )}
                          >
                            {st.label}
                          </p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">{st.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white">
                  Состав заказа
                </h3>
                {order.items.map((item) => (
                  <div
                    key={item.petId}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-gray-50 dark:bg-card-dark border border-black/[0.04] dark:border-white/[0.06]"
                  >
                    <SmartImage
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 rounded-xl shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-xs text-gray-900 dark:text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                        {item.breed}
                      </p>
                      <p className="text-xs font-bold text-gray-800 dark:text-gray-200 mt-0.5">
                        {formatPrice(item.price)} × {item.quantity}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-gray-50 dark:bg-card-dark rounded-2xl p-3.5 space-y-2 text-xs border border-black/[0.04] dark:border-white/[0.06]">
                <div className="flex justify-between">
                  <span className="text-gray-500">Получатель</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {order.customerName}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500 shrink-0">Адрес</span>
                  <span className="font-semibold text-gray-900 dark:text-white text-right">
                    {order.address}
                  </span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Скидка {order.promoCode}</span>
                    <span>−{formatPrice(order.discount)}</span>
                  </div>
                )}
                {Boolean(order.usedBonus) && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Списано бонусов</span>
                    <span>−{formatPrice(order.usedBonus ?? 0)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-gray-200 dark:border-white/10 text-sm font-bold">
                  <span className="text-gray-900 dark:text-white">Итого</span>
                  <span className="text-brand">{formatPrice(order.total)}</span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-100 dark:border-white/10 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <button
                onClick={() => {
                  haptic.impact('medium');
                  repeatOrder(order.id);
                  onClose();
                  showToast('Товары добавлены в корзину', 'success');
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand to-brand-light text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow"
              >
                <RotateCw size={15} />
                Повторить заказ
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
