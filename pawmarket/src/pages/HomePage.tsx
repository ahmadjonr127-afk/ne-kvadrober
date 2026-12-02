import { useMemo, useState } from 'react';
import {
  Bell,
  Bird,
  Cat,
  ChevronDown,
  Dog,
  MapPin,
  Megaphone,
  Package,
  PawPrint,
  Rabbit,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useTelegram } from '../hooks/useTelegram';
import HomePetCard from '../components/common/HomePetCard';
import HeroCatalogCarousel from '../components/home/HeroCatalogCarousel';
import CitySelectorSheet from '../components/layout/CitySelectorSheet';
import NotificationsSheet from '../components/layout/NotificationsSheet';
import type { PetCategory } from '../types';
import { cn } from '../utils/cn';

const CATEGORY_TABS: { id: PetCategory; label: string; icon: typeof PawPrint }[] = [
  { id: 'all', label: 'Все', icon: PawPrint },
  { id: 'dogs', label: 'Щенки', icon: Dog },
  { id: 'cats', label: 'Котята', icon: Cat },
  { id: 'rodents', label: 'Грызуны', icon: Rabbit },
  { id: 'birds', label: 'Птицы', icon: Bird },
  { id: 'exotics', label: 'Экзотика', icon: Sparkles },
  { id: 'accessories', label: 'Зоотовары', icon: Package },
];

export default function HomePage() {
  const catalogItems = useAppStore((s) => s.catalogItems);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const setSelectedCity = useAppStore((s) => s.setSelectedCity);
  const homeCategory = useAppStore((s) => s.homeCategory);
  const setHomeCategory = useAppStore((s) => s.setHomeCategory);
  const favoritePetIds = useAppStore((s) => s.favoritePetIds);
  const toggleFavoritePet = useAppStore((s) => s.toggleFavoritePet);
  const cartItems = useAppStore((s) => s.cartItems);
  const addToCart = useAppStore((s) => s.addToCart);
  const openPetDetail = useAppStore((s) => s.openPetDetail);
  const openSearchWithQuery = useAppStore((s) => s.openSearchWithQuery);
  const notifications = useAppStore((s) => s.notifications);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const rtAnnouncement = useAppStore((s) => s.rtAnnouncement);
  const { haptic } = useTelegram();

  const [isCityOpen, setIsCityOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const cartPetIds = useMemo(() => cartItems.map((c) => c.petId), [cartItems]);

  const theBoysCount = useMemo(
    () => catalogItems.filter((p) => p.collection === 'the_boys' && p.status !== 'hidden').length,
    [catalogItems],
  );

  const jjkCount = useMemo(
    () => catalogItems.filter((p) => p.collection === 'jjk' && p.status !== 'hidden').length,
    [catalogItems],
  );

  const rickCount = useMemo(
    () => catalogItems.filter((p) => p.collection === 'rick_morty' && p.status !== 'hidden').length,
    [catalogItems],
  );

  const fnafCount = useMemo(
    () => catalogItems.filter((p) => p.collection === 'fnaf' && p.status !== 'hidden').length,
    [catalogItems],
  );

  const bbCount = useMemo(
    () =>
      catalogItems.filter((p) => p.collection === 'breaking_bad' && p.status !== 'hidden').length,
    [catalogItems],
  );

  const announcementToneClass =
    rtAnnouncement.tone === 'emerald'
      ? 'from-[#08B146] to-[#006E28]'
      : rtAnnouncement.tone === 'dark'
        ? 'from-[#1f1c2c] to-[#3a1c1a]'
        : rtAnnouncement.tone === 'danger'
          ? 'from-red-600 to-rose-700'
          : 'from-lapki-accent to-lapki-accentDeep';

  const gridPets = useMemo(() => {
    const visible = catalogItems.filter((p) => p.status !== 'hidden');
    const byCategory =
      homeCategory === 'all' ? visible : visible.filter((p) => p.category === homeCategory);

    if (selectedCity === 'Вся Россия') return byCategory;
    const exactCity = byCategory.filter((p) => p.city === selectedCity);
    const deliverHere = byCategory.filter((p) => p.city !== selectedCity && p.hasZooDelivery);
    return exactCity.length > 0 ? [...exactCity, ...deliverHere] : byCategory;
  }, [catalogItems, homeCategory, selectedCity]);

  return (
    <div className="px-4 pt-3 pb-28 flex flex-col gap-4">
      {/* Live Admin Announcement Banner */}
      {rtAnnouncement.active && rtAnnouncement.text && (
        <div
          className={cn(
            'rounded-[20px] bg-gradient-to-r text-white px-3.5 py-2.5 shadow-cta-orange flex items-center gap-2.5',
            announcementToneClass,
          )}
        >
          <Megaphone className="w-4 h-4 shrink-0" />
          <span className="text-[12.5px] font-semibold leading-snug">{rtAnnouncement.text}</span>
        </div>
      )}

      {/* Row 1: City Pill, Personal Store Switcher & Notification Bell */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setIsCityOpen(true);
            }}
            className="h-10 px-3 rounded-full bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.1] flex items-center gap-1.5 text-[13px] font-semibold text-lapki-ink active:scale-95 transition-transform max-w-[165px] shrink-0"
          >
            <MapPin className="w-4 h-4 text-lapki-accent shrink-0" strokeWidth={2.2} />
            <span className="truncate">{selectedCity}</span>
            <ChevronDown className="w-3.5 h-3.5 text-lapki-muted shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setActiveTab('catalog');
            }}
            className="h-10 px-3 rounded-full bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.1] flex items-center gap-1.5 text-[12.5px] font-medium text-lapki-muted active:scale-95 transition-transform min-w-0 flex-1"
          >
            <Search className="w-3.5 h-3.5 text-lapki-muted shrink-0" />
            <span className="truncate">Поиск питомца…</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            haptic.selection();
            setIsNotifOpen(true);
          }}
          aria-label="Уведомления"
          className="relative w-10 h-10 rounded-full bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.1] flex items-center justify-center text-lapki-ink active:scale-95 transition-transform shrink-0"
        >
          <Bell className="w-[19px] h-[19px]" strokeWidth={2} />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-lapki-accent ring-2 ring-lapki-card" />
          )}
        </button>
      </div>

      {/* Row 2: Infinite Catalog Carousel */}
      <HeroCatalogCarousel
        items={catalogItems}
        favoritePetIds={favoritePetIds}
        cartPetIds={cartPetIds}
        onToggleFavorite={(id) => {
          haptic.selection();
          toggleFavoritePet(id);
        }}
        onAddToCart={(id) => {
          haptic.impact('light');
          addToCart(id);
        }}
        onOpenPet={(id) => {
          haptic.impact('light');
          openPetDetail(id);
        }}
      />

      {/* Row 2.5: Fan Collections Horizontal Showcase */}
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-4 px-4 py-0.5">
        <button
          type="button"
          onClick={() => {
            haptic.impact('light');
            openSearchWithQuery({
              collection: 'breaking_bad',
              categoryGroup: 'all',
              query: '',
              activeTag: null,
            });
          }}
          className="shrink-0 w-[84%] text-left rounded-[22px] bg-gradient-to-r from-[#0a2315] via-[#133a23] to-[#264718] text-white p-3.5 shadow-glass-card flex items-center justify-between gap-2.5 active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./pets/bb-walter.jpg"
              alt="Во все тяжкие"
              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-lime-400/60 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold leading-tight flex items-center gap-1.5">
                <span className="truncate">Во все тяжкие</span>
                <span className="px-1.5 py-0.5 rounded-full bg-lime-400 text-black text-[9.5px] font-extrabold uppercase shrink-0">
                  {bbCount} • 99.1%
                </span>
              </div>
              <p className="text-[11.5px] text-white/75 truncate mt-0.5">
                Хайзенберг, Пинкман и Сол Гудман уже на витрине
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/15 text-[11.5px] font-bold shrink-0">
            Открыть
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            haptic.impact('light');
            openSearchWithQuery({
              collection: 'fnaf',
              categoryGroup: 'all',
              query: '',
              activeTag: null,
            });
          }}
          className="shrink-0 w-[84%] text-left rounded-[22px] bg-gradient-to-r from-[#1c1018] via-[#2d1722] to-[#3f2014] text-white p-3.5 shadow-glass-card flex items-center justify-between gap-2.5 active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./pets/fnaf-freddy.jpg"
              alt="Пять ночей с Фредди"
              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-amber-400/60 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold leading-tight flex items-center gap-1.5">
                <span className="truncate">Пять ночей с Фредди</span>
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[9.5px] font-extrabold uppercase shrink-0">
                  {fnafCount} FNAF
                </span>
              </div>
              <p className="text-[11.5px] text-white/75 truncate mt-0.5">
                Фредди, Фокси и Бонни в плюшево-механическом стиле
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/15 text-[11.5px] font-bold shrink-0">
            Открыть
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            haptic.impact('light');
            openSearchWithQuery({
              collection: 'jjk',
              categoryGroup: 'all',
              query: '',
              activeTag: null,
            });
          }}
          className="shrink-0 w-[84%] text-left rounded-[22px] bg-gradient-to-r from-[#0f172a] via-[#1e1b4b] to-[#311042] text-white p-3.5 shadow-glass-card flex items-center justify-between gap-2.5 active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./pets/cat-gojo.jpg"
              alt="Магическая битва"
              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-sky-400/50 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold leading-tight flex items-center gap-1.5">
                <span className="truncate">Магическая битва</span>
                <span className="px-1.5 py-0.5 rounded-full bg-sky-500 text-[9.5px] font-extrabold uppercase shrink-0">
                  {jjkCount} JJK
                </span>
              </div>
              <p className="text-[11.5px] text-white/75 truncate mt-0.5">
                Годзё, Сукуна и Нанами в каноничных образах
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/15 text-[11.5px] font-bold shrink-0">
            Смотреть
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            haptic.impact('light');
            openSearchWithQuery({
              collection: 'the_boys',
              categoryGroup: 'all',
              query: '',
              activeTag: null,
            });
          }}
          className="shrink-0 w-[84%] text-left rounded-[22px] bg-gradient-to-r from-[#1f1c2c] to-[#3a1c1a] text-white p-3.5 shadow-glass-card flex items-center justify-between gap-2.5 active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./pets/hamster-homelander.jpg"
              alt="Коллекция Пацаны"
              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-lapki-accent/60 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold leading-tight flex items-center gap-1.5">
                <span className="truncate">Коллекция «Пацаны»</span>
                <span className="px-1.5 py-0.5 rounded-full bg-lapki-accent text-[9.5px] font-extrabold uppercase shrink-0">
                  {theBoysCount} героев
                </span>
              </div>
              <p className="text-[11.5px] text-white/75 truncate mt-0.5">
                Обновлённые хомячки Семёрки + кот Бутчер
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/15 text-[11.5px] font-bold shrink-0">
            Открыть
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            haptic.impact('light');
            openSearchWithQuery({
              collection: 'rick_morty',
              categoryGroup: 'all',
              query: '',
              activeTag: null,
            });
          }}
          className="shrink-0 w-[84%] text-left rounded-[22px] bg-gradient-to-r from-[#064e3b] to-[#0f766e] text-white p-3.5 shadow-glass-card flex items-center justify-between gap-2.5 active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./pets/exotic-picklerick.jpg"
              alt="Огурчик Рик"
              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-emerald-300/60 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold leading-tight flex items-center gap-1.5">
                <span className="truncate">Рик и Морти C-137</span>
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-black text-[9.5px] font-extrabold uppercase shrink-0">
                  {rickCount} хит
                </span>
              </div>
              <p className="text-[11.5px] text-white/80 truncate mt-0.5">
                Огурчик Рик в каноничном образе без костюма
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/15 text-[11.5px] font-bold shrink-0">
            Смотреть
          </span>
        </button>
      </div>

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
            collection: 'all',
            categoryGroup: 'all',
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
            Чипирование, прививки и ветпаспорт РКФ / WCF / Vought
          </div>
        </div>
      </button>

      {/* Row 5: Catalog Grid Header */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <h2 className="text-[19px] font-bold tracking-tight text-lapki-ink">Витрина каталога</h2>
          <span className="px-2.5 py-0.5 rounded-full bg-lapki-elevated text-[12px] font-semibold text-lapki-muted price-numeral">
            {gridPets.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            haptic.selection();
            openSearchWithQuery({
              collection: 'all',
              categoryGroup:
                homeCategory === 'cats'
                  ? 'cats'
                  : homeCategory === 'dogs'
                    ? 'dogs'
                    : homeCategory === 'accessories'
                      ? 'accessories'
                      : homeCategory === 'all'
                        ? 'all'
                        : 'other',
            });
          }}
          className="text-[14px] font-semibold text-lapki-accent active:opacity-70"
        >
          Все фильтры
        </button>
      </div>

      {/* Row 6: 2-column Portrait Grid */}
      {gridPets.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {gridPets.map((pet) => (
            <HomePetCard
              key={pet.id}
              pet={pet}
              selectedCity={selectedCity}
              isFavorite={favoritePetIds.includes(pet.id)}
              inCart={cartPetIds.includes(pet.id)}
              onToggleFavorite={(id) => {
                haptic.selection();
                toggleFavoritePet(id);
              }}
              onAddToCart={(id) => {
                haptic.impact('light');
                addToCart(id);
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
