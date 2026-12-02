import {
  Award,
  Check,
  FileText,
  Flame,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { memo } from 'react';
import type { PetItem } from '../../types';
import SmartImage from './SmartImage';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';

interface HomePetCardProps {
  pet: PetItem;
  isFavorite: boolean;
  inCart?: boolean;
  selectedCity?: string;
  onToggleFavorite: (id: string) => void;
  onAddToCart?: (id: string) => void;
  onOpen: (id: string) => void;
}

const HomePetCard = memo(function HomePetCard({
  pet,
  isFavorite,
  inCart = false,
  selectedCity,
  onToggleFavorite,
  onAddToCart,
  onOpen,
}: HomePetCardProps) {
  const hasDiscount = Boolean(pet.oldPrice && pet.oldPrice > pet.price);
  const discountPct = hasDiscount
    ? Math.round(((pet.oldPrice! - pet.price) / pet.oldPrice!) * 100)
    : 0;
  const isReserved = pet.status === 'reserved';
  const showDeliveryOrigin =
    Boolean(selectedCity) && selectedCity !== 'Вся Россия' && pet.city !== selectedCity;

  return (
    <article
      onClick={() => onOpen(pet.id)}
      className={cn(
        'card-contain gpu-layer group bg-lapki-card rounded-[24px] p-2.5 flex flex-col gap-2 cursor-pointer shadow-glass-card border border-black/[0.03] dark:border-white/[0.08] active:scale-[0.98] transition-transform duration-150',
        isReserved && 'opacity-75',
      )}
    >
      <div className="relative aspect-[4/5] rounded-[18px] overflow-hidden bg-lapki-elevated">
        <SmartImage
          src={pet.image}
          alt={`${pet.name} — ${pet.breed}`}
          category={pet.category}
          className="w-full h-full"
        />

        {/* Top-left Discount or Collection tag */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 max-w-[66%]">
          {hasDiscount && (
            <span className="self-start px-2 py-0.5 rounded-full bg-lapki-coral text-white text-[10.5px] font-extrabold shadow-sm price-numeral">
              -{discountPct}%
            </span>
          )}
          {pet.collection === 'the_boys' && (
            <span className="self-start px-2 py-0.5 rounded-full bg-black/75 text-amber-300 text-[10px] font-bold flex items-center gap-1 shadow-sm backdrop-blur-xs">
              <Flame className="w-3 h-3 text-lapki-accent fill-lapki-accent shrink-0" />
              <span className="truncate">Пацаны</span>
            </span>
          )}
          {pet.collection === 'jjk' && (
            <span className="self-start px-2 py-0.5 rounded-full bg-[#0f172a]/85 text-sky-300 text-[10px] font-bold flex items-center gap-1 shadow-sm backdrop-blur-xs">
              <Sparkles className="w-3 h-3 text-sky-400 shrink-0" />
              <span className="truncate">Магич. битва</span>
            </span>
          )}
          {pet.collection === 'rick_morty' && (
            <span className="self-start px-2 py-0.5 rounded-full bg-emerald-950/85 text-emerald-300 text-[10px] font-bold flex items-center gap-1 shadow-sm backdrop-blur-xs">
              <Sparkles className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">Рик и Морти</span>
            </span>
          )}
          {pet.collection === 'fnaf' && (
            <span className="self-start px-2 py-0.5 rounded-full bg-[#241219]/88 text-amber-300 text-[10px] font-bold flex items-center gap-1 shadow-sm backdrop-blur-xs">
              <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="truncate">FNAF</span>
            </span>
          )}
          {pet.collection === 'breaking_bad' && (
            <span className="self-start px-2 py-0.5 rounded-full bg-[#0d2818]/88 text-lime-300 text-[10px] font-bold flex items-center gap-1 shadow-sm backdrop-blur-xs">
              <Sparkles className="w-3 h-3 text-lime-400 shrink-0" />
              <span className="truncate">Во все тяжкие</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(pet.id);
          }}
          aria-label={isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 dark:bg-black/65 shadow-sm flex items-center justify-center active:scale-90 transition-transform"
        >
          <Heart
            className={cn(
              'w-4 h-4',
              isFavorite ? 'text-[#FF453A] fill-[#FF453A]' : 'text-lapki-ink/80',
            )}
            strokeWidth={2.2}
          />
        </button>

        {isReserved && (
          <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
            <span className="px-3 py-1 rounded-full bg-black/80 text-white text-[11px] font-bold uppercase tracking-wider">
              В резерве
            </span>
          </div>
        )}

        <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/92 dark:bg-[#1c1c1e]/92 shadow-sm flex items-center gap-1 max-w-[82%]">
          {pet.badgeVariant === 'emerald' ? (
            <ShieldCheck className="w-3.5 h-3.5 text-lapki-emerald shrink-0" strokeWidth={2.2} />
          ) : pet.badgeVariant === 'azure' ? (
            <Award className="w-3.5 h-3.5 text-lapki-azure shrink-0" strokeWidth={2.2} />
          ) : (
            <FileText className="w-3.5 h-3.5 text-lapki-accent shrink-0" strokeWidth={2.2} />
          )}
          <span className="text-[11px] font-bold text-lapki-ink truncate">{pet.badge}</span>
        </div>
      </div>

      <div className="px-1 pb-0.5 flex flex-col gap-0.5 flex-1 justify-between">
        <div>
          <h3 className="text-[15.5px] font-bold text-lapki-ink leading-tight truncate">
            {pet.name}
          </h3>
          <p className="text-[12px] text-lapki-muted truncate">
            {pet.breed}, {pet.ageLabel}
          </p>
          {showDeliveryOrigin ? (
            <p className="text-[10.5px] font-semibold text-lapki-azure truncate mt-0.5">
              Доставка из г. {pet.city}
            </p>
          ) : (
            <p
              className={cn(
                'text-[11px] font-semibold truncate mt-0.5',
                pet.homeStatusHighlight ? 'text-lapki-emerald' : 'text-lapki-muted',
              )}
            >
              {pet.homeStatus}
            </p>
          )}
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-1.5">
          <div className="min-w-0">
            <div className="text-[15.5px] font-extrabold text-lapki-ink price-numeral leading-none">
              {formatPrice(pet.price)}
            </div>
            {hasDiscount && (
              <div className="text-[11px] text-lapki-subtle line-through price-numeral mt-0.5">
                {formatPrice(pet.oldPrice!)}
              </div>
            )}
          </div>

          {onAddToCart && (
            <button
              type="button"
              disabled={isReserved}
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(pet.id);
              }}
              aria-label={inCart ? 'В корзине' : 'Добавить в корзину'}
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-90',
                inCart
                  ? 'bg-lapki-emerald text-white shadow-sm'
                  : 'bg-lapki-accentSoft text-lapki-accent hover:bg-lapki-accent hover:text-white',
                isReserved && 'opacity-40 pointer-events-none',
              )}
            >
              {inCart ? (
                <Check className="w-4 h-4" strokeWidth={2.8} />
              ) : (
                <ShoppingBag className="w-4 h-4" strokeWidth={2.2} />
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
});

export default HomePetCard;
