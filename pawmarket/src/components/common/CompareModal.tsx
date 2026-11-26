import { motion, AnimatePresence } from 'framer-motion';
import { X, Scale, Trash2, ShoppingBag } from 'lucide-react';
import SmartImage from './SmartImage';
import { useAppStore } from '../../store/useAppStore';
import { pets } from '../../data/pets';
import { formatPrice } from '../../utils/format';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CompareModal({ isOpen, onClose }: CompareModalProps) {
  const compareIds = useAppStore((s) => s.compareIds);
  const toggleCompare = useAppStore((s) => s.toggleCompare);
  const clearCompare = useAppStore((s) => s.clearCompare);
  const addToCart = useAppStore((s) => s.addToCart);
  const setSelectedPetId = useAppStore((s) => s.setSelectedPetId);
  const showToast = useAppStore((s) => s.showToast);

  const items = pets.filter((p) => compareIds.includes(p.id));

  return (
    <AnimatePresence>
      {isOpen && (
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

            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Scale size={17} className="text-brand" />
                <h2 className="font-display font-bold text-base text-gray-900 dark:text-white">
                  Сравнение ({items.length}/3)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <button
                    onClick={() => {
                      clearCompare();
                      onClose();
                    }}
                    className="text-xs font-semibold text-gray-500 hover:text-red-500 px-2 py-1"
                  >
                    Очистить
                  </button>
                )}
                <button
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-card-dark flex items-center justify-center text-gray-600 dark:text-gray-300"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4">
              {items.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Нажмите на значок весов на карточках, чтобы сравнить питомцев
                  </p>
                </div>
              ) : (
                <div className="flex gap-3 overflow-x-auto scrollbar-none pb-2">
                  {items.map((pet) => (
                    <div
                      key={pet.id}
                      className="shrink-0 w-[180px] bg-gray-50 dark:bg-card-dark rounded-2xl p-3 flex flex-col justify-between border border-black/[0.04] dark:border-white/[0.06]"
                    >
                      <div>
                        <div className="relative aspect-square rounded-xl overflow-hidden mb-2.5">
                          <SmartImage
                            src={pet.image}
                            alt={pet.name}
                            category={pet.category}
                            className="w-full h-full"
                          />
                          <button
                            onClick={() => toggleCompare(pet.id)}
                            aria-label="Убрать из сравнения"
                            className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            onClose();
                            setSelectedPetId(pet.id);
                          }}
                          className="text-left w-full"
                        >
                          <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white truncate">
                            {pet.name}
                          </h3>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                            {pet.breed}
                          </p>
                        </button>

                        <div className="mt-2.5 space-y-1.5 text-[11px]">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Цена</span>
                            <span className="font-bold text-brand">{formatPrice(pet.price)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Возраст</span>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              {pet.age}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Вес</span>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              {pet.weight}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Уход</span>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              {pet.careLevel}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Дружелюбие</span>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              {pet.traits.friendliness}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Тишина</span>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              {pet.traits.quietness}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          addToCart(pet.id);
                          showToast(`${pet.name} добавлен в корзину`, 'success');
                        }}
                        className="mt-3 w-full py-2 rounded-xl bg-brand text-white text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <ShoppingBag size={13} />
                        В корзину
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
