import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Heart,
  Home,
  MessageSquare,
  Palette,
  Scale,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { getNurseryById, getNurseryPetCount } from '../../data/nurseries';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import Avatar from './Avatar';
import SmartImage from './SmartImage';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';

export default function PetDetailSheet() {
  const activePetId = useAppStore((s) => s.activePetId);
  if (!activePetId) return null;
  return <PetDetailInner key={activePetId} activePetId={activePetId} />;
}

function PetDetailInner({ activePetId }: { activePetId: string }) {
  const catalogItems = useAppStore((s) => s.catalogItems);
  const closePetDetail = useAppStore((s) => s.closePetDetail);
  const openBooking = useAppStore((s) => s.openBooking);
  const addToCart = useAppStore((s) => s.addToCart);
  const cartItems = useAppStore((s) => s.cartItems);
  const openBreederChat = useAppStore((s) => s.openBreederChat);
  const openSearchWithQuery = useAppStore((s) => s.openSearchWithQuery);
  const favoritePetIds = useAppStore((s) => s.favoritePetIds);
  const toggleFavoritePet = useAppStore((s) => s.toggleFavoritePet);
  const compareIds = useAppStore((s) => s.compareIds);
  const toggleCompare = useAppStore((s) => s.toggleCompare);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic } = useTelegram();

  const [photoIndex, setPhotoIndex] = useState(0);
  const [showPedigree, setShowPedigree] = useState(false);

  const pet = catalogItems.find((p) => p.id === activePetId && p.status !== 'hidden');

  useEffect(() => {
    if (!pet) {
      closePetDetail();
    }
  }, [pet, closePetDetail]);

  useBackButton(true, () => {
    if (showPedigree) {
      setShowPedigree(false);
    } else {
      closePetDetail();
    }
  });

  if (!pet) return null;

  const nursery = getNurseryById(pet.nurseryId);
  const nurseryPetCount = getNurseryPetCount(nursery.id, catalogItems);
  const photos = pet.photos.length > 0 ? pet.photos : [pet.image];
  const safeIndex = photoIndex % photos.length;
  const activePhoto = photos[safeIndex] ?? pet.image;
  const isFav = favoritePetIds.includes(pet.id);
  const isCompared = compareIds.includes(pet.id);
  const inCart = cartItems.some((c) => c.petId === pet.id);
  const hasDiscount = Boolean(pet.oldPrice && pet.oldPrice > pet.price);
  const isReserved = pet.status === 'reserved';

  const handleShare = async () => {
    haptic.selection();
    const text = `${pet.name} (${pet.breed}) — ${formatPrice(pet.price)} в «Лапках»`;
    try {
      if (navigator.share) {
        await navigator.share({ title: pet.name, text });
        return;
      }
      await navigator.clipboard?.writeText(text);
      showToast('Ссылка на анкету скопирована', 'success');
    } catch {
      showToast('Анкета готова к отправке в Telegram', 'info');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      <div className="flex-1 overflow-y-auto no-scrollbar pb-32">
        {/* 4:5 Hero Photo Gallery */}
        <div className="relative aspect-[4/5] w-full bg-lapki-elevated overflow-hidden">
          <SmartImage
            src={activePhoto}
            alt={pet.name}
            category={pet.category}
            eager
            className="w-full h-full"
          />

          {/* Tap left/right photo switching */}
          {photos.length > 1 && (
            <div className="absolute inset-0 grid grid-cols-2 z-10">
              <button
                type="button"
                aria-label="Предыдущее фото"
                onClick={() => setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)}
                className="w-full h-full opacity-0 cursor-pointer"
              />
              <button
                type="button"
                aria-label="Следующее фото"
                onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                className="w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          )}

          {/* Top Bar Overlays */}
          <div className="absolute top-3 inset-x-4 pt-safe z-20 flex items-center justify-between">
            <button
              type="button"
              onClick={closePetDetail}
              aria-label="Назад"
              className="w-11 h-11 rounded-full glass-capsule flex items-center justify-center text-lapki-ink active:scale-90 transition-transform"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>

            <div className="px-1.5 py-1 rounded-full glass-capsule flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  haptic.selection();
                  toggleCompare(pet.id);
                  if (!isCompared) showToast('Добавлено к сравнению', 'info');
                }}
                aria-label="К сравнению"
                className={cn(
                  'w-9 h-9 rounded-full flex items-center justify-center active:scale-90 transition-transform',
                  isCompared ? 'bg-lapki-accent text-white' : 'text-lapki-ink',
                )}
              >
                <Scale className="w-[17px] h-[17px]" strokeWidth={2.1} />
              </button>
              <button
                type="button"
                onClick={() => {
                  haptic.selection();
                  toggleFavoritePet(pet.id);
                }}
                aria-label="В избранное"
                className="w-9 h-9 rounded-full flex items-center justify-center active:scale-90 transition-transform"
              >
                <Heart
                  className={cn(
                    'w-[19px] h-[19px]',
                    isFav ? 'text-[#FF453A] fill-[#FF453A]' : 'text-lapki-ink',
                  )}
                  strokeWidth={2.2}
                />
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Поделиться"
                className="w-9 h-9 rounded-full flex items-center justify-center text-lapki-ink active:scale-90 transition-transform"
              >
                <Share2 className="w-[18px] h-[18px]" strokeWidth={2.1} />
              </button>
            </div>
          </div>

          {/* Bottom Overlays on Photo — cleanly spaced above sheet overlap */}
          <div className="absolute bottom-12 inset-x-4 z-20 flex items-center justify-between gap-2 pointer-events-none">
            <div className="px-3 py-1.5 rounded-full bg-black/55 text-white text-[12px] font-semibold flex items-center gap-1.5 backdrop-blur-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{pet.registrySystem} Верифицирован</span>
            </div>

            {photos.length > 1 && (
              <div className="px-2.5 py-1 rounded-full bg-black/55 text-white text-[11px] font-semibold flex items-center gap-1.5 price-numeral">
                <div className="flex items-center gap-1">
                  {photos.map((_, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        'w-1.5 h-1.5 rounded-full transition-colors',
                        idx === safeIndex ? 'bg-lapki-accent' : 'bg-white/45',
                      )}
                    />
                  ))}
                </div>
                <span>
                  {safeIndex + 1}/{photos.length}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Overlapping Content Sheet */}
        <div className="-mt-6 relative z-20 rounded-t-[32px] bg-lapki-bg px-4 pt-4 flex flex-col gap-5">
          <div className="w-10 h-1 rounded-full bg-lapki-subtle/35 mx-auto" />

          {/* Name, Breed & Price */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-[23px] font-bold tracking-tight text-lapki-ink leading-tight">
                {pet.name}
              </h1>
              <p className="text-[13.5px] text-lapki-muted mt-0.5">
                {pet.breed} • {pet.city}
              </p>
              <div className="inline-flex items-center gap-1 mt-1 text-[12px] font-bold text-amber-500 price-numeral">
                <Star className="w-3.5 h-3.5 fill-amber-500" />
                <span>{pet.rating.toFixed(1)}</span>
                <span className="text-lapki-muted font-medium">({pet.reviewCount} отзывов)</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[22px] font-bold text-lapki-accent price-numeral leading-tight">
                {formatPrice(pet.price)}
              </div>
              {hasDiscount && (
                <div className="text-[13px] text-lapki-subtle line-through price-numeral">
                  {formatPrice(pet.oldPrice!)}
                </div>
              )}
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] text-[11px] font-medium text-lapki-muted">
                {pet.status === 'reserved' ? 'В резерве' : 'Эскроу защита'}
              </span>
            </div>
          </div>

          {/* 2x2 Key Characteristics */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[20px] bg-lapki-card p-3 flex items-center gap-2.5 shadow-sm border border-black/[0.03] dark:border-white/[0.08]">
              <div className="w-9 h-9 rounded-full bg-lapki-accentSoft text-lapki-accent shrink-0 flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-lapki-muted">
                  {pet.kind === 'accessory' ? 'Наличие' : 'Возраст'}
                </div>
                <div className="text-[14px] font-bold text-lapki-ink truncate">{pet.ageLabel}</div>
              </div>
            </div>

            <div className="rounded-[20px] bg-lapki-card p-3 flex items-center gap-2.5 shadow-sm border border-black/[0.03] dark:border-white/[0.08]">
              <div className="w-9 h-9 rounded-full bg-lapki-azureSoft text-lapki-azure shrink-0 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-lapki-muted">
                  {pet.kind === 'accessory' ? 'Тип' : 'Пол'}
                </div>
                <div className="text-[14px] font-bold text-lapki-ink truncate">
                  {pet.gender === 'boy'
                    ? 'Мальчик'
                    : pet.gender === 'girl'
                      ? 'Девочка'
                      : 'Универсал'}
                </div>
              </div>
            </div>

            <div className="rounded-[20px] bg-lapki-card p-3 flex items-center gap-2.5 shadow-sm border border-black/[0.03] dark:border-white/[0.08]">
              <div className="w-9 h-9 rounded-full bg-lapki-accentSoft text-lapki-accent shrink-0 flex items-center justify-center">
                <Palette className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-lapki-muted">Окрас / Стиль</div>
                <div className="text-[14px] font-bold text-lapki-ink truncate">{pet.color}</div>
              </div>
            </div>

            <div className="rounded-[20px] bg-lapki-card p-3 flex items-center gap-2.5 shadow-sm border border-black/[0.03] dark:border-white/[0.08]">
              <div className="w-9 h-9 rounded-full bg-lapki-emeraldSoft text-lapki-emerald shrink-0 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-lapki-muted">Реестр</div>
                <div className="text-[14px] font-bold text-lapki-ink truncate">
                  {pet.registrySystem}
                </div>
              </div>
            </div>
          </div>

          {/* Health & Documents Verification Card */}
          <section className="rounded-[26px] bg-lapki-card p-4 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-lapki-emeraldSoft text-lapki-emerald flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h2 className="text-[16px] font-bold text-lapki-ink leading-tight">
                  {pet.kind === 'accessory' ? 'Качество и сертификаты' : 'Здоровье и документы'}
                </h2>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-lapki-emeraldSoft text-lapki-emerald text-[11.5px] font-bold flex items-center gap-1 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Проверено
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {pet.hasVetPassport && (
                <button
                  type="button"
                  onClick={() => showToast(`Вакцинация подтверждена: ${pet.vaccinesInfo}`, 'success')}
                  className="w-full p-3 rounded-[18px] bg-lapki-elevated flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Stethoscope className="w-5 h-5 text-lapki-azure shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-bold text-lapki-ink">
                        Международный ветпаспорт
                      </div>
                      <div className="text-[12px] text-lapki-muted truncate">{pet.vaccinesInfo}</div>
                    </div>
                  </div>
                  <BadgeCheck className="w-5 h-5 text-lapki-emerald shrink-0" />
                </button>
              )}

              <button
                type="button"
                onClick={() => showToast(`Идентификатор зарегистрирован: ${pet.chipId}`, 'success')}
                className="w-full p-3 rounded-[18px] bg-lapki-elevated flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Cpu className="w-5 h-5 text-lapki-accent shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-bold text-lapki-ink">
                      {pet.kind === 'accessory' ? 'Серийный код' : 'Электронный микрочип / код'}
                    </div>
                    <div className="text-[12px] text-lapki-muted price-numeral truncate">
                      {pet.chipId}
                    </div>
                  </div>
                </div>
                <BadgeCheck className="w-5 h-5 text-lapki-emerald shrink-0" />
              </button>

              {pet.vetChecked && (
                <button
                  type="button"
                  onClick={() =>
                    showToast(`Проверка сервиса «Лапки»: ${pet.vetCheckDate}`, 'success')
                  }
                  className="w-full p-3 rounded-[18px] bg-lapki-elevated flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CalendarCheck className="w-5 h-5 text-lapki-emerald shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-bold text-lapki-ink">
                        {pet.kind === 'accessory'
                          ? 'Сертификация качества'
                          : 'Осмотр ветеринаром сервиса'}
                      </div>
                      <div className="text-[12px] text-lapki-muted truncate">
                        {pet.vetCheckDate}
                      </div>
                    </div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-lapki-emerald shrink-0" />
                </button>
              )}
            </div>
          </section>

          {/* Character & Habits */}
          <section className="flex flex-col gap-3">
            <h2 className="text-[17px] font-bold text-lapki-ink">Описание и особенности</h2>
            <p className="text-[14.5px] text-lapki-muted leading-relaxed">{pet.description}</p>
            <div className="flex flex-wrap gap-2">
              {pet.traits.map((trait) => (
                <span
                  key={trait}
                  className="px-3 py-1.5 rounded-full bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] text-[12.5px] font-semibold text-lapki-ink flex items-center gap-1.5 shadow-sm"
                >
                  {trait.includes('дет') ? (
                    <Users className="w-3.5 h-3.5 text-lapki-emerald" />
                  ) : trait.includes('кварт') ? (
                    <Home className="w-3.5 h-3.5 text-lapki-azure" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-lapki-accent" />
                  )}
                  <span>{trait}</span>
                </span>
              ))}
            </div>
          </section>

          {/* Pedigree Teaser */}
          {pet.hasPedigree && (
            <button
              type="button"
              onClick={() => {
                haptic.selection();
                setShowPedigree(true);
              }}
              className="w-full text-left rounded-[22px] bg-lapki-card p-3.5 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex items-center justify-between gap-3 active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-lapki-accentSoft text-lapki-accent shrink-0 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-bold text-lapki-ink">
                    Родословная и линия
                  </div>
                  <div className="text-[12.5px] text-lapki-muted truncate">
                    {pet.pedigreeFather}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-lapki-muted shrink-0" />
            </button>
          )}

          {/* Verified Breeder / Nursery Card */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold text-lapki-ink">Заводчик / Продавец</h2>
              <button
                type="button"
                onClick={() => {
                  haptic.selection();
                  openSearchWithQuery({
                    nurseryId: nursery.id,
                    query: '',
                    categoryGroup: 'all',
                    collection: 'all',
                  });
                }}
                className="text-[13px] font-semibold text-lapki-azure"
              >
                Все позиции ({nurseryPetCount})
              </button>
            </div>

            <div className="rounded-[24px] bg-lapki-card p-4 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={nursery.ownerAvatar}
                    name={nursery.ownerName}
                    className="w-12 h-12"
                    textClassName="text-[17px]"
                  />
                  <div className="min-w-0">
                    <div className="text-[15.5px] font-bold text-lapki-ink truncate">
                      {nursery.ownerName}
                    </div>
                    <div className="text-[12.5px] text-lapki-muted truncate flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Питомник «{nursery.name}»</span>
                    </div>
                  </div>
                </div>

                <div className="px-2.5 py-1 rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400 text-[12.5px] font-bold flex items-center gap-1 shrink-0 price-numeral">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span>{nursery.rating}</span>
                  <span className="text-lapki-muted font-normal">({nursery.reviewCount})</span>
                </div>
              </div>

              <div className="px-3 py-2 rounded-xl bg-lapki-emeraldSoft/60 flex items-center gap-2 text-[12px] font-semibold text-lapki-emerald">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Личность подтверждена через Госуслуги / {nursery.verifiedClub}</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Sticky Action Capsule */}
      <div className="fixed bottom-0 inset-x-0 z-30 pb-safe pointer-events-none">
        <div className="max-w-[440px] mx-auto px-4 pb-3 pt-2">
          <div className="pointer-events-auto p-1.5 rounded-full glass-capsule flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                haptic.impact('light');
                openBreederChat(nursery.id, pet.name);
              }}
              aria-label="Чат с заводчиком"
              className="w-12 h-12 rounded-full bg-lapki-elevated text-lapki-ink flex items-center justify-center active:scale-95 transition-transform shrink-0"
            >
              <MessageSquare className="w-5 h-5 text-lapki-azure" />
            </button>

            <button
              type="button"
              disabled={isReserved}
              onClick={() => {
                haptic.impact('light');
                addToCart(pet.id);
              }}
              className={cn(
                'h-12 px-4 rounded-full font-bold text-[13.5px] flex items-center justify-center gap-1.5 active:scale-95 transition-transform shrink-0 disabled:opacity-45',
                inCart
                  ? 'bg-lapki-emerald text-white'
                  : 'bg-lapki-accentSoft text-lapki-accent',
              )}
            >
              {inCart ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
              <span>{inCart ? 'В корзине' : 'В корзину'}</span>
            </button>

            <button
              type="button"
              disabled={isReserved}
              onClick={() => {
                haptic.impact('medium');
                openBooking(pet.id);
              }}
              className="flex-1 h-12 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-bold text-[13.5px] shadow-cta-orange flex items-center justify-center gap-1.5 px-3 active:scale-[0.98] transition-transform truncate disabled:opacity-50"
            >
              <CalendarCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {isReserved ? 'В резерве' : `Бронь • ${formatPrice(pet.price)}`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Pedigree Tree Modal */}
      {showPedigree && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs"
          onClick={() => setShowPedigree(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-t-[32px] bg-lapki-card p-5 pb-8 shadow-2xl"
          >
            <div className="w-10 h-1.5 rounded-full bg-lapki-subtle/30 mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[18px] font-bold text-lapki-ink">Родословная: {pet.name}</h3>
                <p className="text-[12.5px] text-lapki-muted">
                  Реестр {pet.registrySystem}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPedigree(false)}
                className="w-9 h-9 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {pet.pedigreeTree.map((anc, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-[18px] bg-lapki-elevated flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-lapki-accent">
                      {anc.relation}
                    </span>
                    <div className="text-[15px] font-bold text-lapki-ink truncate mt-0.5">
                      {anc.name}
                    </div>
                    <div className="text-[12.5px] text-lapki-muted">{anc.title}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-lapki-card text-[11px] font-bold text-lapki-ink shrink-0">
                    {anc.club}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
