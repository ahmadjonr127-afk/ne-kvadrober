import { Heart, ShieldCheck, FileText, Award } from 'lucide-react';
import { memo } from 'react';
import type { PetItem } from '../../types';
import SmartImage from './SmartImage';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';

interface HomePetCardProps {
  pet: PetItem;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOpen: (id: string) => void;
}

const HomePetCard = memo(function HomePetCard({
  pet,
  isFavorite,
  onToggleFavorite,
  onOpen,
}: HomePetCardProps) {
  return (
    <article
      onClick={() => onOpen(pet.id)}
      className="card-contain gpu-layer group bg-lapki-card rounded-[24px] p-2.5 flex flex-col gap-2.5 cursor-pointer shadow-glass-card border border-black/[0.03] dark:border-white/[0.08] active:scale-[0.98] transition-transform duration-150"
    >
      <div className="relative aspect-[4/5] rounded-[18px] overflow-hidden bg-lapki-elevated">
        <SmartImage src={pet.image} alt={`${pet.name} — ${pet.breed}`} category={pet.category} className="w-full h-full" />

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

      <div className="px-1 pb-0.5 flex flex-col gap-0.5">
        <h3 className="text-[16px] font-bold text-lapki-ink leading-tight truncate">{pet.name}</h3>
        <p className="text-[12.5px] text-lapki-muted truncate">
          {pet.breed}, {pet.ageLabel}
        </p>
        <div className="mt-1.5 flex items-baseline justify-between gap-1">
          <span className="text-[16px] font-bold text-lapki-ink price-numeral">
            {formatPrice(pet.price)}
          </span>
          <span
            className={cn(
              'text-[11.5px] font-semibold truncate',
              pet.homeStatusHighlight ? 'text-lapki-emerald' : 'text-lapki-muted',
            )}
          >
            {pet.homeStatus}
          </span>
        </div>
      </div>
    </article>
  );
});

export default HomePetCard;
