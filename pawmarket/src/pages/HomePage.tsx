import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Bird,
  Cat,
  ChevronDown,
  Dog,
  Heart,
  MapPin,
  PawPrint,
  Rabbit,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { PETS } from '../data/pets';
import { getNurseryById } from '../data/nurseries';
import { useAppStore } from '../store/useAppStore';
import { useTelegram } from '../hooks/useTelegram';
import SmartImage from '../components/common/SmartImage';
import HomePetCard from '../components/common/HomePetCard';
import CitySelectorSheet from '../components/layout/CitySelectorSheet';
import NotificationsSheet from '../components/layout/NotificationsSheet';
import type { PetCategory } from '../types';
import { cn } from '../utils/cn';

const CATEGORY_TABS: { id: PetCategory; label: string; icon: typeof PawPrint }[] = [
  { id: 'all', label: 'Все', icon: PawPrint },
  { id: 'dogs', label: 'Щенки', icon: Dog },
  { id: 'cats', label: 'Котята', icon: Cat },
  { id: 'birds', label: 'Птицы', icon: Bird },
  { id: 'rodents', label: 'Грызуны', icon: Rabbit },
  { id: 'exotics', label: 'Экзотика', icon: Sparkles },
];

export default function HomePage() {
  const selectedCity = useAppStore((s) => s.selectedCity);
  const setSelectedCity = useAppStore((s) => s.setSelectedCity);
  const homeCategory = useAppStore((s) => s.homeCategory);
  const setHomeCategory = useAppStore((s) => s.setHomeCategory);
  const favoritePetIds = useAppStore((s) => s.favoritePetIds);
  const toggleFavoritePet = useAppStore((s) => s.toggleFavoritePet);
  const openPetDetail = useAppStore((s) => s.openPetDetail);
  const openSearchWithQuery = useAppStore((s) => s.openSearchWithQuery);
  const notifications = useAppStore((s) => s.notifications);
  const { haptic } = useTelegram();

  const [isCityOpen, setIsCityOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const heroPet = useMemo(() => PETS.find((p) => p.isFeatured) ?? PETS[0], []);
  const heroNursery = heroPet ? getNurseryById(heroPet.nurseryId) : null;
  const isHeroFav = heroPet ? favoritePetIds.includes(heroPet.id) : false;

  const gridPets = useMemo(() => {
    const rest = heroPet ? PETS.filter((p) => p.id !== heroPet.id) : PETS;
    const byCategory =
      homeCategory === 'all' ? rest : rest.filter((p) => p.category === homeCategory);

    if (selectedCity === 'Вся Россия') return byCategory;
    const exactCity = byCategory.filter((p) => p.city === selectedCity);
    const deliverHere = byCategory.filter((p) => p.city !== selectedCity && p.hasZooDelivery);
    return exactCity.length > 0 ? [...exactCity, ...deliverHere] : byCategory;
  }, [heroPet, homeCategory, selectedCity]);

  if (!heroPet || !heroNursery) return null;

  return (
    <div className="px-4 pt-3 pb-28 flex flex-col gap-4">
      {/* Row 1: Location Pill & Notification Bell */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            haptic.selection();
            setIsCityOpen(true);
          }}
          className="h-10 px-3.5 rounded-full bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.1] flex items-center gap-1.5 text-[14px] font-semibold text-lapki-ink active:scale-95 transition-transform"
        >
          <MapPin className="w-4 h-4 text-lapki-accent shrink-0" strokeWidth={2.2} />
          <span>{selectedCity}</span>
          <ChevronDown className="w-4 h-4 text-lapki-muted" />
        </button>

        <button
          type="button"
          onClick={() => {
            haptic.selection();
            setIsNotifOpen(true);
          }}
          aria-label="Уведомления"
          className="relative w-10 h-10 rounded-full bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.1] flex items-center justify-center text-lapki-ink active:scale-95 transition-transform"
        >
          <Bell className="w-[19px] h-[19px]" strokeWidth={2} />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-lapki-accent ring-2 ring-lapki-card" />
          )}
        </button>
      </div>

      {/* Row 2: Featured Editorial Hero Card (Выбор недели) */}
      <section
        onClick={() => {
          haptic.impact('light');
          openPetDetail(heroPet.id);
        }}
        className="relative aspect-[16/11] w-full rounded-[30px] overflow-hidden bg-lapki-elevated shadow-glass-card cursor-pointer active:scale-[0.99] transition-transform"
      >
        <SmartImage
          src={heroPet.image}
          alt={heroPet.name}
          category={heroPet.category}
          eager
          className="w-full h-full"
        />

        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/45 via-black/10 to-transparent pointer-events-none" />

        <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-white/90 dark:bg-black/65 shadow-sm flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 text-lapki-accent fill-lapki-accent" />
          <span className="text-[11px] font-bold tracking-wider uppercase text-lapki-ink">
            Выбор недели
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            haptic.selection();
            toggleFavoritePet(heroPet.id);
          }}
          aria-label="В избранное"
          className="absolute top-3.5 right-3.5 w-10 h-10 rounded-full bg-white/90 dark:bg-black/65 shadow-sm flex items-center justify-center active:scale-90 transition-transform"
        >
          <Heart
            className={cn(
              'w-[19px] h-[19px]',
              isHeroFav ? 'text-[#FF453A] fill-[#FF453A]' : 'text-lapki-ink',
            )}
            strokeWidth={2.2}
          />
        </button>

        {/* Bottom Glass Summary Bar */}
        <div className="absolute bottom-3 inset-x-3 rounded-[24px] glass-capsule p-3 pl-4 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h1 className="text-[19px] font-bold text-lapki-ink leading-tight truncate">
              {heroPet.name}
            </h1>
            <p className="text-[12.5px] text-lapki-muted truncate mt-0.5">
              {heroPet.breed} • {heroPet.ageLabel} • Питомник «{heroNursery.name}»
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-lapki-accent text-white shrink-0 flex items-center justify-center shadow-cta-orange">
            <ArrowRight className="w-5 h-5" strokeWidth={2.4} />
          </div>
        </div>
      </section>

      {/* Row 3: Category Filter Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 py-0.5">
        {CATEGORY_TABS.map((cat) => {
          const Icon = cat.icon;
          const active = homeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                haptic.selection();
                setHomeCategory(cat.id);
              }}
              className={cn(
                'shrink-0 h-10 px-4 rounded-full flex items-center gap-1.5 text-[13.5px] font-semibold transition-all active:scale-95',
                active
                  ? 'bg-lapki-accent text-white shadow-cta-orange'
                  : 'bg-lapki-card text-lapki-ink border border-black/[0.04] dark:border-white/[0.1] shadow-sm',
              )}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={2.1} />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Row 4: RKF & Nursery Verification Trust Strip */}
      <button
        type="button"
        onClick={() => {
          haptic.selection();
          openSearchWithQuery({
            onlyVetPassport: true,
            onlyPedigree: true,
            nurseryId: null,
          });
        }}
        className="w-full text-left rounded-[22px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] shadow-glass-card p-3 flex items-center gap-3 active:scale-[0.99] transition-transform"
      >
        <div className="w-10 h-10 rounded-full bg-lapki-emeraldSoft text-lapki-emerald shrink-0 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-bold text-lapki-ink leading-tight">
            100% проверенные питомники
          </div>
          <div className="text-[12px] text-lapki-muted truncate mt-0.5">
            Чипирование, прививки и ветпаспорт РКФ / WCF
          </div>
        </div>
      </button>

      {/* Row 5: New Profiles Header */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <h2 className="text-[19px] font-bold tracking-tight text-lapki-ink">Новые анкеты</h2>
          <span className="px-2.5 py-0.5 rounded-full bg-lapki-elevated text-[12px] font-semibold text-lapki-muted price-numeral">
            {gridPets.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            haptic.selection();
            openSearchWithQuery({
              categoryGroup:
                homeCategory === 'cats'
                  ? 'cats'
                  : homeCategory === 'dogs' || homeCategory === 'all'
                    ? 'dogs'
                    : 'other',
            });
          }}
          className="text-[14px] font-semibold text-lapki-accent active:opacity-70"
        >
          Все
        </button>
      </div>

      {/* Row 6: 2-column Portrait Grid */}
      {gridPets.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {gridPets.map((pet) => (
            <HomePetCard
              key={pet.id}
              pet={pet}
              isFavorite={favoritePetIds.includes(pet.id)}
              onToggleFavorite={(id) => {
                haptic.selection();
                toggleFavoritePet(id);
              }}
              onOpen={(id) => {
                haptic.impact('light');
                openPetDetail(id);
              }}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-[24px] bg-lapki-card p-6 text-center shadow-glass-card">
          <p className="text-[15px] font-semibold text-lapki-ink">
            В выбранной категории пока нет анкет
          </p>
          <p className="text-[13px] text-lapki-muted mt-1">
            Попробуйте переключить фильтр или город поиска
          </p>
          <button
            type="button"
            onClick={() => {
              setHomeCategory('all');
              setSelectedCity('Вся Россия');
            }}
            className="mt-4 px-5 py-2.5 rounded-full bg-lapki-accent text-white text-[14px] font-semibold"
          >
            Показать по всей России
          </button>
        </div>
      )}

      <CitySelectorSheet open={isCityOpen} onClose={() => setIsCityOpen(false)} />
      <NotificationsSheet open={isNotifOpen} onClose={() => setIsNotifOpen(false)} />
    </div>
  );
}
