import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ChevronRight,
  Heart,
  MapPin,
  MessageSquare,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { NURSERIES, getNurseryById, getNurseryPetCount } from '../data/nurseries';
import { useAppStore } from '../store/useAppStore';
import { useTelegram } from '../hooks/useTelegram';
import Avatar from '../components/common/Avatar';
import SmartImage from '../components/common/SmartImage';
import { formatPrice, pluralizePets } from '../utils/format';
import { cn } from '../utils/cn';

export default function FavoritesPage() {
  const [segment, setSegment] = useState<'pets' | 'nurseries'>('pets');

  const catalogItems = useAppStore((s) => s.catalogItems);
  const favoritePetIds = useAppStore((s) => s.favoritePetIds);
  const toggleFavoritePet = useAppStore((s) => s.toggleFavoritePet);
  const clearFavoritePets = useAppStore((s) => s.clearFavoritePets);
  const favoriteNurseryIds = useAppStore((s) => s.favoriteNurseryIds);
  const toggleFavoriteNursery = useAppStore((s) => s.toggleFavoriteNursery);
  const compareIds = useAppStore((s) => s.compareIds);
  const toggleCompare = useAppStore((s) => s.toggleCompare);
  const removeCompare = useAppStore((s) => s.removeCompare);
  const setCompareOpen = useAppStore((s) => s.setCompareOpen);
  const cartItems = useAppStore((s) => s.cartItems);
  const addToCart = useAppStore((s) => s.addToCart);
  const openPetDetail = useAppStore((s) => s.openPetDetail);
  const openBooking = useAppStore((s) => s.openBooking);
  const openBreederChat = useAppStore((s) => s.openBreederChat);
  const openSearchWithQuery = useAppStore((s) => s.openSearchWithQuery);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const { haptic } = useTelegram();

  const favPets = useMemo(
    () => catalogItems.filter((p) => favoritePetIds.includes(p.id) && p.status !== 'hidden'),
    [catalogItems, favoritePetIds],
  );
  const savedNurseries = useMemo(
    () => NURSERIES.filter((n) => favoriteNurseryIds.includes(n.id)),
    [favoriteNurseryIds],
  );
  const comparePets = useMemo(
    () => catalogItems.filter((p) => compareIds.includes(p.id) && p.status !== 'hidden'),
    [catalogItems, compareIds],
  );
  const cartPetIds = useMemo(() => cartItems.map((c) => c.petId), [cartItems]);

  return (
    <div className="px-4 pt-3 pb-44 flex flex-col gap-4">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-[26px] font-bold tracking-tight text-lapki-ink">Избранное</h1>
          <span className="px-2.5 py-0.5 rounded-full bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] text-[12px] font-semibold text-lapki-muted price-numeral">
            {favPets.length + savedNurseries.length} сохранено
          </span>
        </div>

        {favoritePetIds.length > 0 && segment === 'pets' && (
          <button
            type="button"
            onClick={() => {
              haptic.selection();
              clearFavoritePets();
            }}
            className="text-[13.5px] font-semibold text-lapki-azure active:opacity-70"
          >
            Очистить
          </button>
        )}
      </div>

      {/* Segmented Switcher: Питомцы / Питомники */}
      <div className="p-1.5 rounded-full bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] shadow-glass-card flex items-center gap-1">
        <button
          type="button"
          onClick={() => {
            haptic.selection();
            setSegment('pets');
          }}
          className={cn(
            'flex-1 py-2.5 rounded-full text-[13.5px] font-semibold transition-all',
            segment === 'pets'
              ? 'bg-lapki-accent text-white shadow-cta-orange'
              : 'text-lapki-muted hover:text-lapki-ink',
          )}
        >
          Избранное ({favPets.length})
        </button>
        <button
          type="button"
          onClick={() => {
            haptic.selection();
            setSegment('nurseries');
          }}
          className={cn(
            'flex-1 py-2.5 rounded-full text-[13.5px] font-semibold transition-all',
            segment === 'nurseries'
              ? 'bg-lapki-accent text-white shadow-cta-orange'
              : 'text-lapki-muted hover:text-lapki-ink',
          )}
        >
          Питомники ({savedNurseries.length})
        </button>
      </div>

      {segment === 'pets' ? (
        <>
          {/* Verification Strip */}
          {favPets.length > 0 && (
            <button
              type="button"
              onClick={() =>
                openSearchWithQuery({
                  onlyVetPassport: true,
                  onlyPedigree: true,
                  query: '',
                  categoryGroup: 'all',
                })
              }
              className="w-full px-3.5 py-2.5 rounded-[18px] bg-lapki-azureSoft/70 dark:bg-lapki-azureSoft flex items-center justify-between gap-2 text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-4 h-4 text-lapki-azure shrink-0" />
                <span className="text-[12.5px] font-semibold text-lapki-ink truncate">
                  {pluralizePets(favPets.length)} в подборке с проверкой питомников
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-lapki-muted shrink-0" />
            </button>
          )}

          {favPets.length === 0 ? (
            <div className="rounded-[26px] bg-lapki-card p-7 text-center shadow-glass-card">
              <Heart className="w-10 h-10 text-lapki-subtle mx-auto mb-3" />
              <h2 className="text-[17px] font-bold text-lapki-ink">Пока нет сохранённых позиций</h2>
              <p className="text-[13px] text-lapki-muted mt-1">
                Нажмите на сердечко в любой анкете, чтобы вернуться к ней позже или сравнить
                нескольких малышей.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="mt-4 px-5 py-2.5 rounded-full bg-lapki-accent text-white text-[13.5px] font-bold"
              >
                Перейти к витрине
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {favPets.map((pet) => {
                const nursery = getNurseryById(pet.nurseryId);
                const isCompared = compareIds.includes(pet.id);
                const isQuickBook = pet.favStatusTone === 'accent';
                const inCart = cartPetIds.includes(pet.id);
                const isReserved = pet.status === 'reserved';

                return (
                  <article
                    key={pet.id}
                    className="card-contain gpu-layer rounded-[28px] bg-lapki-card p-3 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3"
                  >
                    {/* 4:3 Pet Photo */}
                    <div
                      onClick={() => openPetDetail(pet.id)}
                      className="relative aspect-[4/3] rounded-[20px] overflow-hidden bg-lapki-elevated cursor-pointer"
                    >
                      <SmartImage
                        src={pet.image}
                        alt={pet.name}
                        category={pet.category}
                        className="w-full h-full"
                      />

                      {/* Status Pill */}
                      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/92 dark:bg-[#1c1c1e]/92 shadow-sm flex items-center gap-1.5">
                        <span
                          className={cn(
                            'w-2 h-2 rounded-full',
                            pet.favStatusTone === 'emerald'
                              ? 'bg-lapki-emerald'
                              : pet.favStatusTone === 'accent'
                                ? 'bg-lapki-accent'
                                : 'bg-lapki-azure',
                          )}
                        />
                        <span className="text-[11.5px] font-bold text-lapki-ink">
                          {pet.favStatus}
                        </span>
                      </div>

                      {/* Favorite Toggle */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          haptic.selection();
                          toggleFavoritePet(pet.id);
                        }}
                        aria-label="Убрать из избранного"
                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/92 dark:bg-black/65 shadow-sm flex items-center justify-center active:scale-90 transition-transform"
                      >
                        <Heart className="w-4 h-4 text-[#FF453A] fill-[#FF453A]" />
                      </button>

                      {/* Compare Checkbox Pill */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          haptic.selection();
                          toggleCompare(pet.id);
                        }}
                        className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded-full bg-white/95 dark:bg-[#1c1c1e]/95 shadow-sm flex items-center gap-1.5 active:scale-95 transition-transform"
                      >
                        <span
                          className={cn(
                            'w-4 h-4 rounded-[5px] flex items-center justify-center border',
                            isCompared
                              ? 'bg-lapki-accent border-lapki-accent text-white'
                              : 'border-lapki-subtle bg-transparent',
                          )}
                        >
                          {isCompared && <Check className="w-3 h-3" strokeWidth={3} />}
                        </span>
                        <span className="text-[11.5px] font-bold text-lapki-ink">К сравнению</span>
                      </button>

                      {isReserved && (
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center pointer-events-none">
                          <span className="px-3.5 py-1.5 rounded-full bg-black/80 text-white text-[12px] font-bold uppercase tracking-wider">
                            В резерве
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Pet Metadata & Actions */}
                    <div className="px-1 flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div
                          onClick={() => openPetDetail(pet.id)}
                          className="min-w-0 cursor-pointer"
                        >
                          <h2 className="text-[18px] font-bold text-lapki-ink leading-tight">
                            {pet.name}
                          </h2>
                          <p className="text-[13px] text-lapki-muted mt-0.5">
                            {pet.breed} • {pet.ageLabel}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-[18px] font-bold text-lapki-accent price-numeral leading-tight">
                            {formatPrice(pet.price)}
                          </div>
                          {pet.oldPrice && pet.oldPrice > pet.price && (
                            <div className="text-[11.5px] text-lapki-subtle line-through price-numeral">
                              {formatPrice(pet.oldPrice)}
                            </div>
                          )}
                          <div className="text-[11.5px] font-semibold text-lapki-emerald flex items-center justify-end gap-1 mt-0.5">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{pet.registrySystem}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {pet.traits.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="px-2.5 py-1 rounded-full bg-lapki-elevated text-[11.5px] font-medium text-lapki-muted"
                          >
                            {t}
                          </span>
                        ))}
                        <span className="px-2.5 py-1 rounded-full bg-lapki-azureSoft text-lapki-azure text-[11.5px] font-semibold">
                          «{nursery.name}»
                        </span>
                      </div>

                      {/* Primary + Cart + Chat Actions */}
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          disabled={isReserved}
                          onClick={() => {
                            haptic.impact('medium');
                            openBooking(pet.id);
                          }}
                          className={cn(
                            'flex-1 h-11 rounded-full font-bold text-[14px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform disabled:opacity-45',
                            isQuickBook || pet.isFeatured
                              ? 'bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white shadow-cta-orange'
                              : 'bg-lapki-card border border-black/[0.08] dark:border-white/[0.15] text-lapki-ink',
                          )}
                        >
                          {isQuickBook && !isReserved ? (
                            <Zap className="w-4 h-4 fill-white" />
                          ) : (
                            <Calendar className="w-4 h-4" />
                          )}
                          <span>
                            {isReserved
                              ? 'В резерве'
                              : isQuickBook
                                ? 'Быстрая бронь'
                                : 'Встреча'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={isReserved}
                          onClick={() => {
                            haptic.impact('light');
                            addToCart(pet.id);
                          }}
                          aria-label="Добавить в корзину"
                          className={cn(
                            'w-11 h-11 rounded-full flex items-center justify-center shrink-0 active:scale-95 transition-transform disabled:opacity-40',
                            inCart
                              ? 'bg-lapki-emerald text-white'
                              : 'bg-lapki-accentSoft text-lapki-accent',
                          )}
                        >
                          {inCart ? (
                            <Check className="w-4 h-4" strokeWidth={2.5} />
                          ) : (
                            <ShoppingBag className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            haptic.impact('light');
                            openBreederChat(pet.nurseryId, pet.name);
                          }}
                          aria-label="Чат с заводчиком"
                          className="w-11 h-11 rounded-full bg-lapki-elevated text-lapki-ink flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Saved Nurseries Tab */
        <div className="flex flex-col gap-3">
          {NURSERIES.map((nursery) => {
            const isSaved = favoriteNurseryIds.includes(nursery.id);
            const liveCount = getNurseryPetCount(nursery.id, catalogItems);
            return (
              <div
                key={nursery.id}
                className="rounded-[24px] bg-lapki-card p-4 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={nursery.ownerAvatar}
                      name={nursery.ownerName}
                      className="w-12 h-12"
                      textClassName="text-[17px]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[16px] font-bold text-lapki-ink truncate">
                          «{nursery.name}»
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[12px] font-bold text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-amber-500" />
                          {nursery.rating}
                        </span>
                      </div>
                      <div className="text-[12.5px] text-lapki-muted truncate flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {nursery.city} • {nursery.ownerName}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      haptic.selection();
                      toggleFavoriteNursery(nursery.id);
                    }}
                    className="w-9 h-9 rounded-full bg-lapki-elevated flex items-center justify-center shrink-0"
                  >
                    <Heart
                      className={cn(
                        'w-4 h-4',
                        isSaved ? 'text-[#FF453A] fill-[#FF453A]' : 'text-lapki-muted',
                      )}
                    />
                  </button>
                </div>

                <p className="text-[13px] text-lapki-muted leading-snug">{nursery.specialization}</p>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="px-2.5 py-1 rounded-full bg-lapki-emeraldSoft text-lapki-emerald text-[11px] font-bold flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" />
                    {nursery.verifiedClub}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openBreederChat(nursery.id)}
                      className="px-3.5 py-2 rounded-full bg-lapki-elevated text-[12.5px] font-semibold text-lapki-ink"
                    >
                      Чат
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openSearchWithQuery({
                          nurseryId: nursery.id,
                          query: '',
                          categoryGroup: 'all',
                          collection: 'all',
                        })
                      }
                      className="px-3.5 py-2 rounded-full bg-lapki-accent text-white text-[12.5px] font-semibold"
                    >
                      Анкеты ({liveCount})
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Compare Tray Bar cleanly elevated above LiquidBottomDock */}
      {comparePets.length > 0 && (
        <div className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+84px)] inset-x-0 z-30 pointer-events-none">
          <div className="max-w-[440px] mx-auto px-4">
            <div className="pointer-events-auto rounded-full glass-capsule p-2 pl-3 flex items-center justify-between gap-2.5 shadow-glass-dock">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-lapki-accentSoft text-lapki-accent shrink-0 flex items-center justify-center">
                  <Scale className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14px] font-bold text-lapki-ink">
                      Сравнить ({comparePets.length})
                    </span>
                    <span className="text-[11px] font-bold text-lapki-emerald">
                      {comparePets.length >= 2 ? '• Готово' : '• Ещё 1'}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-lapki-muted truncate">
                    {comparePets.map((p) => p.name).join(' и ')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    haptic.selection();
                    comparePets.forEach((p) => removeCompare(p.id));
                  }}
                  aria-label="Очистить сравнение"
                  className="w-9 h-9 rounded-full bg-lapki-elevated text-lapki-muted flex items-center justify-center active:scale-90 transition-transform"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={comparePets.length < 2}
                  onClick={() => {
                    haptic.impact('light');
                    setCompareOpen(true);
                  }}
                  className={cn(
                    'h-10 px-4 rounded-full font-bold text-[13px] flex items-center gap-1 shrink-0 transition-all',
                    comparePets.length >= 2
                      ? 'bg-lapki-ink text-lapki-card dark:bg-white dark:text-black active:scale-95'
                      : 'bg-lapki-elevated text-lapki-muted opacity-70',
                  )}
                >
                  <span>Открыть</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
