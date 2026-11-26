import { useState } from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import {
  Heart,
  ShoppingCart,
  Star,
  Shield,
  FileText,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  Video,
  Plus,
  Check,
  Scale,
} from 'lucide-react';
import SmartImage from './SmartImage';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram, useBackButton } from '../../hooks/useTelegram';
import { pets } from '../../data/pets';
import type { Pet } from '../../types';

const traitLabels: Array<{ key: keyof Pet['traits']; label: string; color: string }> = [
  { key: 'friendliness', label: 'Дружелюбие', color: 'from-rose-400 to-pink-500' },
  { key: 'playfulness', label: 'Игривость', color: 'from-amber-400 to-orange-500' },
  { key: 'intelligence', label: 'Интеллект', color: 'from-violet-400 to-indigo-500' },
  { key: 'quietness', label: 'Спокойствие', color: 'from-emerald-400 to-teal-500' },
];

export default function PetDetailSheet() {
  const selectedPetId = useAppStore((s) => s.selectedPetId);
  const setSelectedPetId = useAppStore((s) => s.setSelectedPetId);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const toggleCompare = useAppStore((s) => s.toggleCompare);
  const addToCart = useAppStore((s) => s.addToCart);
  const updateQuantity = useAppStore((s) => s.updateQuantity);
  const cart = useAppStore((s) => s.cart);
  const favorites = useAppStore((s) => s.favorites);
  const compareIds = useAppStore((s) => s.compareIds);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic, openTelegramLink } = useTelegram();
  const dragControls = useDragControls();

  const pet: Pet | undefined = pets.find((p) => p.id === selectedPetId);
  const isOpen = Boolean(pet);

  const [photoState, setPhotoState] = useState<{ petId: string | null; index: number }>({
    petId: selectedPetId,
    index: 0,
  });
  const photoIndex = photoState.petId === selectedPetId ? photoState.index : 0;
  const setPhotoIndex = (updater: number | ((prev: number) => number)) => {
    setPhotoState((prev) => {
      const current = prev.petId === selectedPetId ? prev.index : 0;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { petId: selectedPetId, index: next };
    });
  };

  useBackButton(isOpen, () => setSelectedPetId(null));

  const photos = pet ? (pet.gallery && pet.gallery.length > 0 ? pet.gallery : [pet.image]) : [];
  const currentPhoto = photos[photoIndex] ?? pet?.image ?? '';

  const isFav = pet ? favorites.includes(pet.id) : false;
  const isCompared = pet ? compareIds.includes(pet.id) : false;
  const cartItem = pet ? cart.find((c) => c.petId === pet.id) : undefined;
  const quantity = cartItem?.quantity ?? 0;

  const recommendedItems = pet?.recommendedAccessoryIds
    ? pets.filter((p) => pet.recommendedAccessoryIds?.includes(p.id))
    : [];

  const handleClose = () => setSelectedPetId(null);

  const handleFavorite = () => {
    if (!pet) return;
    haptic.impact('light');
    toggleFavorite(pet.id);
  };

  const handleAddToCart = () => {
    if (!pet) return;
    haptic.impact('medium');
    addToCart(pet.id);
    showToast(`${pet.name} добавлен в корзину`, 'success');
  };

  const handleBuyNow = () => {
    if (!pet) return;
    haptic.impact('heavy');
    if (quantity === 0) addToCart(pet.id);
    setSelectedPetId(null);
    setActiveTab('checkout');
  };

  const genderLabel = pet
    ? pet.gender === 'male'
      ? '♂ Мальчик'
      : pet.gender === 'female'
        ? '♀ Девочка'
        : 'Универсально'
    : '—';

  return (
    <AnimatePresence>
      {pet && (
        <div key={pet.id} className="fixed inset-0 z-50 flex justify-center items-end pointer-events-none">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={0.2}
            onDragEnd={(_, info) => {
              if (info.offset.y > 140) handleClose();
            }}
            className="relative w-full max-w-[430px] max-h-[92vh] bg-white dark:bg-surface-dark rounded-t-[28px] overflow-hidden flex flex-col pointer-events-auto shadow-2xl border-t border-white/10"
          >
            {/* Drag handle */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="flex justify-center pt-3 pb-2 shrink-0 cursor-grab active:cursor-grabbing touch-none"
            >
              <div className="w-11 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600" />
            </div>

            {/* Scrollable vertical content */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
              <div className="relative aspect-[4/3] bg-gray-100 dark:bg-gray-800">
                <SmartImage
                  src={currentPhoto}
                  alt={pet.name}
                  category={pet.category}
                  className="w-full h-full"
                />

                <button
                  onClick={handleClose}
                  aria-label="Закрыть"
                  className="absolute top-3 left-3 w-10 h-10 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white"
                >
                  <X size={19} />
                </button>

                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={() => {
                      haptic.selection();
                      toggleCompare(pet.id);
                    }}
                    aria-label="Сравнить"
                    className={cn(
                      'w-10 h-10 flex items-center justify-center rounded-full backdrop-blur-md transition-colors',
                      isCompared ? 'bg-brand text-white' : 'bg-black/40 text-white',
                    )}
                  >
                    <Scale size={17} />
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={handleFavorite}
                    aria-label="В избранное"
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white"
                  >
                    <Heart size={18} className={cn(isFav && 'fill-red-500 text-red-500')} />
                  </motion.button>
                </div>

                {photos.length > 1 && (
                  <>
                    <button
                      onClick={() =>
                        setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length)
                      }
                      aria-label="Предыдущее фото"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 backdrop-blur-md text-white flex items-center justify-center"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      onClick={() => setPhotoIndex((prev) => (prev + 1) % photos.length)}
                      aria-label="Следующее фото"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 backdrop-blur-md text-white flex items-center justify-center"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}

                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                  <div className="flex gap-1.5 flex-wrap">
                    {pet.badges.map((badge) => (
                      <span
                        key={badge}
                        className="bg-white/90 dark:bg-black/65 text-gray-800 dark:text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full backdrop-blur-md shadow-sm"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-4 pt-4 pb-6 space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-gray-900 dark:text-white">
                        {pet.name}
                      </h2>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{pet.breed}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-full text-xs font-bold shrink-0">
                      <Star size={12} className="fill-amber-400 text-amber-400" />
                      {pet.rating} ({pet.reviewsCount})
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {pet.compatibility.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-brand/10 text-brand dark:bg-brand/15"
                      >
                        ✓ {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Specs */}
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: 'Возраст', value: pet.age, icon: '🎂' },
                    {
                      label: 'Пол',
                      value: genderLabel,
                      icon: pet.gender === 'male' ? '👦' : pet.gender === 'female' ? '👧' : '📦',
                    },
                    { label: 'Вес', value: pet.weight, icon: '⚖️' },
                    { label: 'Уход', value: pet.careLevel, icon: '🌿' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="bg-gray-50 dark:bg-card-dark rounded-2xl p-3 text-center border border-black/[0.03] dark:border-white/[0.06]"
                    >
                      <span className="text-lg">{item.icon}</span>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {item.label}
                      </p>
                      <p className="text-xs font-bold text-gray-800 dark:text-white mt-0.5">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Temperament */}
                {pet.category !== 'accessories' && (
                  <div className="bg-gray-50 dark:bg-card-dark rounded-2xl p-3.5 space-y-2 border border-black/[0.03] dark:border-white/[0.06]">
                    <h3 className="font-display font-bold text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Характер и темперамент
                    </h3>
                    {traitLabels.map((t) => {
                      const val = pet.traits[t.key];
                      return (
                        <div key={t.key} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-600 dark:text-gray-300 font-medium">
                              {t.label}
                            </span>
                            <span className="text-gray-900 dark:text-white font-bold">{val}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-gray-200/80 dark:bg-surface-dark overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${val}%` }}
                              transition={{ duration: 0.6, ease: 'easeOut' }}
                              className={cn('h-full rounded-full bg-gradient-to-r', t.color)}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Description */}
                <div>
                  <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white mb-1">
                    {pet.category === 'accessories' ? 'О товаре' : 'О питомце'}
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    {pet.description}
                  </p>
                </div>

                {/* Nursery Card */}
                <div className="bg-gray-50 dark:bg-card-dark rounded-2xl p-3.5 border border-black/[0.04] dark:border-white/10 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <BadgeCheck size={15} className="text-tg-blue shrink-0" />
                      <span className="font-bold text-xs text-gray-900 dark:text-white truncate">
                        {pet.nursery.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                      {pet.nursery.city} • Рейтинг {pet.nursery.rating} ★
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      showToast('Запрос на видеознакомство отправлен в Telegram', 'info');
                      openTelegramLink('https://t.me/pawmarket_support');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-tg-blue/10 text-tg-blue text-xs font-bold shrink-0"
                  >
                    <Video size={13} />
                    Видео
                  </button>
                </div>

                {/* Health & Documents */}
                <div className="space-y-2.5 bg-gray-50 dark:bg-card-dark rounded-2xl p-3.5 border border-black/[0.03] dark:border-white/[0.06]">
                  <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white">
                    {pet.category === 'accessories' ? 'Документы и уход' : 'Здоровье и документы'}
                  </h3>
                  {pet.category !== 'accessories' && (
                    <div className="flex items-start gap-2.5 text-xs">
                      <Shield size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          Прививки:{' '}
                        </span>
                        <span className="text-gray-600 dark:text-gray-400">{pet.vaccinations}</span>
                      </div>
                    </div>
                  )}
                  <div className="flex items-start gap-2.5 text-xs">
                    <FileText size={16} className="text-blue-500 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                        Документы:{' '}
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">{pet.documents}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs">
                    <Sparkles size={16} className="text-amber-500 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                        Советы:{' '}
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">{pet.careTips}</span>
                    </div>
                  </div>
                </div>

                {/* Recommended accessories */}
                {recommendedItems.length > 0 && (
                  <div>
                    <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white mb-2">
                      Полезно к переезду
                    </h3>
                    <div className="space-y-2">
                      {recommendedItems.map((acc) => {
                        const inCart = cart.some((c) => c.petId === acc.id);
                        return (
                          <div
                            key={acc.id}
                            className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-gray-50 dark:bg-card-dark border border-black/[0.04] dark:border-white/[0.06]"
                          >
                            <SmartImage
                              src={acc.image}
                              alt={acc.name}
                              category={acc.category}
                              className="w-11 h-11 rounded-xl shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-xs text-gray-900 dark:text-white truncate">
                                {acc.name}
                              </p>
                              <p className="text-xs font-bold text-brand mt-0.5">
                                {formatPrice(acc.price)}
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                haptic.impact('light');
                                addToCart(acc.id);
                                showToast(`${acc.name} добавлен в корзину`, 'success');
                              }}
                              className={cn(
                                'px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0',
                                inCart
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-brand text-white',
                              )}
                            >
                              {inCart ? <Check size={13} /> : <Plus size={13} />}
                              {inCart ? 'В корзине' : 'Взять'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Reviews */}
                {pet.reviews && pet.reviews.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white">
                      Отзывы о питомнике
                    </h3>
                    {pet.reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-gray-50 dark:bg-card-dark rounded-2xl p-3 border border-black/[0.03] dark:border-white/[0.06]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-gray-900 dark:text-white">
                            {rev.author}
                          </span>
                          <span className="text-[10px] text-gray-400">{rev.date}</span>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mt-1">
                          {rev.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="border-t border-gray-100 dark:border-white/10 px-4 py-3.5 bg-white dark:bg-surface-dark pb-[calc(0.9rem+env(safe-area-inset-bottom))] shrink-0">
              <div className="flex items-baseline justify-between mb-2.5">
                <div>
                  <span className="font-display text-xl font-extrabold text-gray-900 dark:text-white">
                    {formatPrice(pet.price)}
                  </span>
                  {pet.oldPrice && (
                    <span className="text-xs text-gray-400 line-through ml-2">
                      {formatPrice(pet.oldPrice)}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                  +{Math.round(pet.price * 0.05).toLocaleString('ru-RU')} Б кэшбэк
                </span>
              </div>
              <div className="flex gap-2.5">
                {quantity > 0 ? (
                  <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-card-dark rounded-2xl px-1.5 min-h-[46px]">
                    <button
                      onClick={() => {
                        haptic.impact('light');
                        updateQuantity(pet.id, quantity - 1);
                      }}
                      className="w-10 h-10 flex items-center justify-center text-lg font-bold text-gray-600 dark:text-gray-300"
                    >
                      −
                    </button>
                    <span className="font-bold text-gray-900 dark:text-white min-w-[20px] text-center">
                      {quantity}
                    </span>
                    <button
                      onClick={() => {
                        haptic.impact('light');
                        updateQuantity(pet.id, quantity + 1);
                      }}
                      className="w-10 h-10 flex items-center justify-center text-lg font-bold text-brand"
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleAddToCart}
                    className="flex-1 flex items-center justify-center gap-2 bg-gray-100 dark:bg-card-dark text-gray-800 dark:text-white font-bold text-sm rounded-2xl min-h-[46px]"
                  >
                    <ShoppingCart size={17} />
                    В корзину
                  </button>
                )}
                <button
                  onClick={handleBuyNow}
                  className="flex-1 bg-gradient-to-r from-brand to-brand-light text-white font-bold text-sm rounded-2xl min-h-[46px] shadow-glow active:scale-[0.98] transition-transform"
                >
                  Забрать сейчас
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
