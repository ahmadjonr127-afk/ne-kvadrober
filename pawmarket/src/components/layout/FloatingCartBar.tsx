import { ShoppingBag, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import { pets } from '../../data/pets';
import { formatPrice } from '../../utils/format';

export default function FloatingCartBar() {
  const activeTab = useAppStore((s) => s.activeTab);
  const cart = useAppStore((s) => s.cart);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const selectedPetId = useAppStore((s) => s.selectedPetId);
  const { haptic } = useTelegram();

  const totalItems = cart.reduce((sum, c) => sum + c.quantity, 0);
  const subtotal = cart.reduce((sum, c) => {
    const pet = pets.find((p) => p.id === c.petId);
    return sum + (pet ? pet.price * c.quantity : 0);
  }, 0);

  const visible =
    totalItems > 0 &&
    !selectedPetId &&
    (activeTab === 'home' || activeTab === 'catalog');

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 72, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 72, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] inset-x-0 z-30 px-4 pointer-events-none gpu-layer"
        >
          <div className="max-w-[430px] mx-auto pointer-events-auto">
            <button
              onClick={() => {
                haptic.impact('medium');
                setActiveTab('checkout');
              }}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gray-900 dark:bg-[#1A2130] text-white border border-white/10 shadow-xl active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand to-brand-light flex items-center justify-center shrink-0">
                  <ShoppingBag size={17} />
                </div>
                <div className="text-left">
                  <p className="text-xs text-gray-300 leading-none">
                    В корзине • {totalItems} шт.
                  </p>
                  <p className="font-bold text-sm mt-1 leading-none">
                    {formatPrice(subtotal)}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 bg-brand px-3.5 py-2 rounded-xl text-xs font-bold">
                Оформить
                <ArrowRight size={14} />
              </span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
