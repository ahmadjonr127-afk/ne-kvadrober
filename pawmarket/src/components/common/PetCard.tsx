import { Heart, Plus, Minus, Star, Scale, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import SmartImage from './SmartImage';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import type { Pet } from '../../types';

interface PetCardProps {
  pet: Pet;
  showCompare?: boolean;
}

export default function PetCard({ pet, showCompare = true }: PetCardProps) {
  const { haptic } = useTelegram();
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const toggleCompare = useAppStore((s) => s.toggleCompare);
  const addToCart = useAppStore((s) => s.addToCart);
  const updateQuantity = useAppStore((s) => s.updateQuantity);
  const showToast = useAppStore((s) => s.showToast);
  const favorites = useAppStore((s) => s.favorites);
  const compareIds = useAppStore((s) => s.compareIds);
  const cart = useAppStore((s) => s.cart);
  const setSelectedPetId = useAppStore((s) => s.setSelectedPetId);

  const isFav = favorites.includes(pet.id);
  const isCompared = compareIds.includes(pet.id);
  const cartItem = cart.find((c) => c.petId === pet.id);
  const quantity = cartItem?.quantity ?? 0;

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    haptic.impact('light');
    toggleFavorite(pet.id);
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.stopPropagation();
    haptic.selection();
    toggleCompare(pet.id);
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    haptic.impact('medium');
    addToCart(pet.id);
    showToast(`${pet.name} добавлен в корзину`, 'success');
  };

  const discountPercent = pet.oldPrice
    ? Math.round(((pet.oldPrice - pet.price) / pet.oldPrice) * 100)
    : 0;

  return (
    <div
      onClick={() => setSelectedPetId(pet.id)}
      className="group card-contain bg-white dark:bg-card-dark rounded-3xl overflow-hidden shadow-soft dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] border border-black/[0.04] dark:border-white/[0.08] cursor-pointer flex flex-col transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985]"
    >
      <div className="relative aspect-square overflow-hidden">
        <SmartImage
          src={pet.image}
          alt={pet.name}
          category={pet.category}
          className="w-full h-full"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {/* Crisp bottom gradient for legible overlays (no expensive backdrop-filter) */}
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 via-black/15 to-transparent pointer-events-none" />

        {/* Top-left badges */}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1 pointer-events-none">
          {pet.badges[0] && (
            <span className="bg-gray-900/80 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
              {pet.badges[0]}
            </span>
          )}
          {pet.isNew && (
            <span className="bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
              NEW
            </span>
          )}
        </div>

        {/* Top-right action buttons (no backdrop-blur for 120fps scroll) */}
        <div className="absolute top-1.5 right-1.5 flex flex-col gap-1">
          <button
            onClick={handleFavorite}
            aria-label={isFav ? 'Удалить из избранного' : 'Добавить в избранное'}
            className="w-9 h-9 flex items-center justify-center active:scale-90 transition-transform"
          >
            <motion.span
              animate={{ scale: isFav ? [1, 1.28, 0.94, 1] : 1 }}
              transition={{ duration: 0.28 }}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white/95 dark:bg-[#161B26]/90 shadow-sm"
            >
              <Heart
                size={15}
                className={cn(
                  'transition-colors',
                  isFav ? 'fill-red-500 text-red-500' : 'text-gray-600 dark:text-gray-200',
                )}
              />
            </motion.span>
          </button>

          {showCompare && (
            <button
              onClick={handleCompare}
              aria-label="Сравнить"
              title="Сравнить характеристики"
              className="w-9 h-8 flex items-center justify-center active:scale-90 transition-transform"
            >
              <span
                className={cn(
                  'w-8 h-8 flex items-center justify-center rounded-full shadow-sm transition-colors',
                  isCompared
                    ? 'bg-brand text-white'
                    : 'bg-white/95 dark:bg-[#161B26]/90 text-gray-600 dark:text-gray-200',
                )}
              >
                <Scale size={13} />
              </span>
            </button>
          )}
        </div>

        {/* Bottom badges */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
          {discountPercent > 0 ? (
            <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
              −{discountPercent}%
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-white bg-black/55 px-2 py-0.5 rounded-full">
              <MapPin size={9} />
              {pet.nursery.city}
            </span>
          )}

          {pet.category !== 'accessories' && (
            <span className="text-[10px] font-semibold text-white bg-black/55 px-2 py-0.5 rounded-full">
              {pet.age}
            </span>
          )}
        </div>
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-1.5">
            <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white truncate">
              {pet.name}
            </h3>
            <div className="flex items-center gap-0.5 shrink-0 mt-0.5">
              <Star size={11} className="fill-amber-400 text-amber-400" />
              <span className="text-[11px] text-gray-700 dark:text-gray-200 font-semibold">
                {pet.rating}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
            {pet.breed}
          </p>

          {pet.compatibility[0] && (
            <div className="flex items-center gap-1 mt-1.5 overflow-hidden">
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 dark:bg-white/[0.07] text-gray-600 dark:text-gray-300 truncate">
                {pet.compatibility[0]}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-1.5 mt-2.5 pt-2 border-t border-gray-100 dark:border-white/[0.06]">
          <div className="min-w-0">
            <span className="font-display font-extrabold text-sm text-gray-900 dark:text-white block leading-tight">
              {formatPrice(pet.price)}
            </span>
            {pet.oldPrice && (
              <span className="text-[10px] text-gray-400 line-through block leading-tight">
                {formatPrice(pet.oldPrice)}
              </span>
            )}
          </div>

          {quantity > 0 ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center bg-brand/10 dark:bg-brand/20 rounded-xl p-0.5"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  haptic.impact('light');
                  updateQuantity(pet.id, quantity - 1);
                }}
                aria-label="Уменьшить"
                className="w-7 h-7 flex items-center justify-center text-brand rounded-lg active:scale-90 transition-transform"
              >
                <Minus size={12} />
              </button>
              <span className="text-xs font-bold text-brand min-w-[14px] text-center">
                {quantity}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  haptic.impact('light');
                  updateQuantity(pet.id, quantity + 1);
                }}
                aria-label="Увеличить"
                className="w-7 h-7 flex items-center justify-center text-brand rounded-lg active:scale-90 transition-transform"
              >
                <Plus size={12} />
              </button>
            </div>
          ) : (
            <button
              onClick={handleAddToCart}
              aria-label={`Добавить ${pet.name} в корзину`}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-light text-white shadow-sm active:scale-90 transition-transform shrink-0"
            >
              <Plus size={17} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
