import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import type { PetItem } from '../../types';
import { getNurseryById } from '../../data/nurseries';
import SmartImage from '../common/SmartImage';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';

interface HeroCatalogCarouselProps {
  items: PetItem[];
  favoritePetIds: string[];
  cartPetIds: string[];
  onToggleFavorite: (id: string) => void;
  onAddToCart: (id: string) => void;
  onOpenPet: (id: string) => void;
}

export default function HeroCatalogCarousel({
  items,
  favoritePetIds,
  cartPetIds,
  onToggleFavorite,
  onAddToCart,
  onOpenPet,
}: HeroCatalogCarouselProps) {
  // Prioritize featured items first, then include rest of catalog for endless browsing
  const slides = useMemo(() => {
    const visible = items.filter((p) => p.status !== 'hidden');
    const featured = visible.filter((p) => p.isFeatured);
    const rest = visible.filter((p) => !p.isFeatured);
    return [...featured, ...rest];
  }, [items]);

  const count = slides.length;
  if (count === 0) return null;

  return (
    <HeroCatalogCarouselInner
      key={count > 1 ? 'multi' : 'single'}
      slides={slides}
      favoritePetIds={favoritePetIds}
      cartPetIds={cartPetIds}
      onToggleFavorite={onToggleFavorite}
      onAddToCart={onAddToCart}
      onOpenPet={onOpenPet}
    />
  );
}

function HeroCatalogCarouselInner({
  slides,
  favoritePetIds,
  cartPetIds,
  onToggleFavorite,
  onAddToCart,
  onOpenPet,
}: {
  slides: PetItem[];
  favoritePetIds: string[];
  cartPetIds: string[];
  onToggleFavorite: (id: string) => void;
  onAddToCart: (id: string) => void;
  onOpenPet: (id: string) => void;
}) {
  const count = slides.length;
  // Circular buffer: [last, ...slides, first] -> real slides live at indices 1..count
  const extendedSlides = useMemo(() => {
    if (count <= 1) return slides;
    return [slides[count - 1]!, ...slides, slides[0]!];
  }, [slides, count]);

  const [trackIdx, setTrackIdx] = useState(count > 1 ? 1 : 0);
  const [animate, setAnimate] = useState(true);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragPercent, setDragPercent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const isDraggingHorizRef = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const justDraggedRef = useRef(false);

  // Clamp index if catalog size changes dynamically
  const safeTrackIdx =
    count <= 1 ? 0 : Math.min(Math.max(trackIdx, 0), extendedSlides.length - 1);
  const activeLogicalIdx =
    count <= 1 ? 0 : (safeTrackIdx - 1 + count) % count;

  const goNext = () => {
    if (count <= 1) return;
    setAnimate(true);
    setTrackIdx((i) => (i >= count + 1 ? count + 1 : i + 1));
  };

  const goPrev = () => {
    if (count <= 1) return;
    setAnimate(true);
    setTrackIdx((i) => (i <= 0 ? 0 : i - 1));
  };

  const goToLogical = (logicalIdx: number) => {
    if (count <= 1) return;
    setAnimate(true);
    setTrackIdx(logicalIdx + 1);
  };

  // Auto-advance every 4.5s when idle
  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setAnimate(true);
      setTrackIdx((i) => (i >= count + 1 ? 1 : i + 1));
    }, 4500);
    return () => clearInterval(timer);
  }, [count, isPaused]);

  const handleTransitionEnd = () => {
    if (count <= 1) return;
    if (trackIdx === 0) {
      setAnimate(false);
      setTrackIdx(count);
    } else if (trackIdx === count + 1) {
      setAnimate(false);
      setTrackIdx(1);
    }
  };

  // Re-enable transitions on next frame after silent boundary reset
  useEffect(() => {
    if (!animate) {
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimate(true));
      });
      return () => cancelAnimationFrame(id);
    }
  }, [animate]);

  const onPointerDown = (e: React.PointerEvent) => {
    setIsPaused(true);
    pointerStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    isDraggingHorizRef.current = false;
    justDraggedRef.current = false;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointerStartRef.current || count <= 1) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    if (!isDraggingHorizRef.current) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        isDraggingHorizRef.current = true;
        setAnimate(false);
      } else if (Math.abs(dy) > 14) {
        pointerStartRef.current = null;
        return;
      }
    }
    if (isDraggingHorizRef.current) {
      const width = containerRef.current?.clientWidth || 400;
      setDragOffset(dx);
      setDragPercent((dx / width) * 100);
    }
  };

  const finishDrag = () => {
    if (!pointerStartRef.current) {
      setIsPaused(false);
      return;
    }
    const width = containerRef.current?.clientWidth || 360;
    const threshold = Math.min(60, width * 0.16);

    if (isDraggingHorizRef.current) {
      justDraggedRef.current = Math.abs(dragOffset) > 12;
      setAnimate(true);
      if (dragOffset < -threshold) {
        goNext();
      } else if (dragOffset > threshold) {
        goPrev();
      }
    }

    setDragOffset(0);
    setDragPercent(0);
    pointerStartRef.current = null;
    isDraggingHorizRef.current = false;
    setTimeout(() => {
      justDraggedRef.current = false;
    }, 80);
    setIsPaused(false);
  };

  if (count === 0) return null;

  const translatePercent = -(safeTrackIdx * 100) + dragPercent;

  // Compact pagination window (max 7 dots visible cleanly)
  const visibleDots = Math.min(count, 7);
  const dotWindowStart =
    count <= 7 ? 0 : Math.min(Math.max(0, activeLogicalIdx - 3), count - 7);

  return (
    <section
      ref={containerRef}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => {
        setIsPaused(false);
        if (pointerStartRef.current) finishDrag();
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      className="relative aspect-[1/0.92] w-full rounded-[30px] overflow-hidden bg-lapki-elevated shadow-glass-card select-none touch-pan-y"
    >
      {/* Seamless Infinite Track */}
      <div
        onTransitionEnd={handleTransitionEnd}
        style={{
          transform: `translate3d(${translatePercent}%, 0, 0)`,
          transition: animate ? 'transform 440ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
        }}
        className="flex w-full h-full will-change-transform"
      >
        {extendedSlides.map((pet, idx) => {
          const nursery = getNurseryById(pet.nurseryId);
          const isFav = favoritePetIds.includes(pet.id);
          const inCart = cartPetIds.includes(pet.id);
          const hasDiscount = Boolean(pet.oldPrice && pet.oldPrice > pet.price);
          const discountPct = hasDiscount
            ? Math.round(((pet.oldPrice! - pet.price) / pet.oldPrice!) * 100)
            : 0;

          return (
            <div
              key={`${pet.id}-slide-${idx}`}
              onClick={() => {
                if (!justDraggedRef.current) onOpenPet(pet.id);
              }}
              className="relative w-full h-full shrink-0 cursor-pointer"
            >
              <SmartImage
                src={pet.image}
                alt={pet.name}
                category={pet.category}
                eager={idx <= 2}
                className="w-full h-full"
              />

              <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/60 via-black/15 to-transparent pointer-events-none" />

              {/* Top Badges */}
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="px-3 py-1.5 rounded-full bg-white/92 dark:bg-black/70 shadow-sm flex items-center gap-1.5 backdrop-blur-md">
                    {pet.collection === 'the_boys' ? (
                      <Flame className="w-3.5 h-3.5 text-lapki-accent fill-lapki-accent" />
                    ) : pet.collection === 'jjk' || pet.collection === 'rick_morty' ? (
                      <Sparkles className="w-3.5 h-3.5 text-lapki-azure" />
                    ) : (
                      <Star className="w-3.5 h-3.5 text-lapki-accent fill-lapki-accent" />
                    )}
                    <span className="text-[11px] font-bold tracking-wider uppercase text-lapki-ink truncate">
                      {pet.collection === 'the_boys'
                        ? 'Пацаны • Семёрка'
                        : pet.collection === 'jjk'
                          ? 'Магическая битва'
                          : pet.collection === 'rick_morty'
                            ? 'Рик и Морти'
                            : pet.collection === 'fnaf'
                              ? 'Пять ночей с Фредди'
                              : pet.collection === 'breaking_bad'
                                ? 'Во все тяжкие'
                                : pet.isFeatured
                                  ? 'Выбор витрины'
                                  : pet.categoryLabel}
                    </span>
                  </div>

                  {hasDiscount && (
                    <span className="px-2.5 py-1.5 rounded-full bg-lapki-coral text-white text-[11px] font-extrabold shadow-sm price-numeral">
                      -{discountPct}%
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {count > 1 && (
                    <span className="px-2.5 py-1 rounded-full bg-black/50 text-white text-[11px] font-bold price-numeral backdrop-blur-sm">
                      {activeLogicalIdx + 1}/{count}
                    </span>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(pet.id);
                    }}
                    aria-label="В избранное"
                    className="w-9 h-9 rounded-full bg-white/92 dark:bg-black/65 shadow-sm flex items-center justify-center active:scale-90 transition-transform"
                  >
                    <Heart
                      className={cn(
                        'w-[18px] h-[18px]',
                        isFav ? 'text-[#FF453A] fill-[#FF453A]' : 'text-lapki-ink',
                      )}
                      strokeWidth={2.2}
                    />
                  </button>
                </div>
              </div>

              {/* Bottom Glass Summary Bar */}
              <div className="absolute bottom-7 inset-x-3 rounded-[24px] glass-capsule p-2.5 pl-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-[17px] font-bold text-lapki-ink leading-tight truncate">
                      {pet.name}
                    </h2>
                    {pet.isNew && (
                      <Sparkles className="w-3.5 h-3.5 text-lapki-accent shrink-0" />
                    )}
                  </div>
                  <p className="text-[12px] text-lapki-muted truncate mt-0.5">
                    {pet.breed} • «{nursery.name}»
                  </p>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-[15px] font-extrabold text-lapki-accent price-numeral">
                      {formatPrice(pet.price)}
                    </span>
                    {hasDiscount && (
                      <span className="text-[11.5px] text-lapki-subtle line-through price-numeral">
                        {formatPrice(pet.oldPrice!)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={pet.status === 'reserved'}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToCart(pet.id);
                    }}
                    aria-label="В корзину"
                    className={cn(
                      'h-10 px-3 rounded-full font-bold text-[12px] flex items-center gap-1 active:scale-95 transition-transform disabled:opacity-50',
                      inCart
                        ? 'bg-lapki-emerald text-white'
                        : 'bg-lapki-elevated text-lapki-ink border border-black/[0.06] dark:border-white/[0.12]',
                    )}
                  >
                    {inCart ? (
                      <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                    ) : (
                      <ShoppingBag className="w-3.5 h-3.5" />
                    )}
                    <span className="whitespace-nowrap">
                      {pet.status === 'reserved' ? 'Резерв' : inCart ? 'В корзине' : 'В корзину'}
                    </span>
                  </button>

                  <div className="w-10 h-10 rounded-full bg-lapki-accent text-white shrink-0 flex items-center justify-center shadow-cta-orange">
                    <ArrowRight className="w-5 h-5" strokeWidth={2.4} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Left / Right Navigation Pills */}
      {count > 1 && (
        <>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Предыдущий товар"
            className="absolute left-2.5 top-[40%] -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/55 text-white flex items-center justify-center backdrop-blur-sm active:scale-90 transition-transform z-20"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Следующий товар"
            className="absolute right-2.5 top-[40%] -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/55 text-white flex items-center justify-center backdrop-blur-sm active:scale-90 transition-transform z-20"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </>
      )}

      {/* Infinite Carousel Pagination Dots */}
      {count > 1 && (
        <div className="absolute bottom-2 inset-x-0 flex items-center justify-center gap-1.5 z-20 pointer-events-auto">
          {Array.from({ length: visibleDots }).map((_, idx) => {
            const logicalIdx = dotWindowStart + idx;
            const active = logicalIdx === activeLogicalIdx;
            return (
              <button
                key={logicalIdx}
                type="button"
                aria-label={`Слайд ${logicalIdx + 1}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  goToLogical(logicalIdx);
                }}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  active ? 'w-5 bg-lapki-accent' : 'w-1.5 bg-white/60 hover:bg-white/90',
                )}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
