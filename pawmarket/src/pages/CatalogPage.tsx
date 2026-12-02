import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUpDown,
  Award,
  Cat,
  Check,
  ChevronRight,
  Dog,
  Flame,
  HeartPulse,
  MapPin,
  Package,
  PawPrint,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { getNurseryById } from '../data/nurseries';
import { computeMatchScore, useAppStore } from '../store/useAppStore';
import { useTelegram } from '../hooks/useTelegram';
import HomePetCard from '../components/common/HomePetCard';
import CitySelectorSheet from '../components/layout/CitySelectorSheet';
import { formatPrice, pluralizePets } from '../utils/format';
import { cn } from '../utils/cn';
import type { SearchCategoryGroup, SortOption } from '../types';

const QUICK_TAGS: {
  label: string;
  apply: {
    query: string;
    group?: SearchCategoryGroup;
    collection?: 'all' | 'the_boys' | 'jjk' | 'rick_morty' | 'fnaf' | 'breaking_bad';
    maxPrice?: number;
  };
}[] = [
  { label: '#ВоВсеТяжкие', apply: { query: '', group: 'all', collection: 'breaking_bad' } },
    { label: '#FNAF', apply: { query: '', group: 'all', collection: 'fnaf' } },
    { label: '#МагическаяБитва', apply: { query: '', group: 'all', collection: 'jjk' } },
    { label: '#ОгурчикРик', apply: { query: '', group: 'all', collection: 'rick_morty' } },
    { label: '#Пацаны', apply: { query: '', group: 'all', collection: 'the_boys' } },
    { label: '#До 15 000 ₽', apply: { query: '', group: 'all', collection: 'all', maxPrice: 15000 } },
    { label: '#Гипоаллергенные', apply: { query: 'Гипоаллергенный', group: 'all', collection: 'all' } },
    { label: '#Корги', apply: { query: 'Корги', group: 'dogs', collection: 'all' } },
    { label: '#Мейн-кун', apply: { query: 'Мейн-кун', group: 'cats', collection: 'all' } },
  ];

const HISTOGRAM_EDGES = [
  5000, 10000, 15000, 25000, 35000, 45000, 55000, 65000, 75000, 85000, 100000, 150000,
];

const MIN_LIMIT = 4000;
const MAX_LIMIT = 150000;

export default function CatalogPage() {
  const catalogItems = useAppStore((s) => s.catalogItems);
  const filters = useAppStore((s) => s.filters);
  const updateFilters = useAppStore((s) => s.updateFilters);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const favoritePetIds = useAppStore((s) => s.favoritePetIds);
  const toggleFavoritePet = useAppStore((s) => s.toggleFavoritePet);
  const cartItems = useAppStore((s) => s.cartItems);
  const addToCart = useAppStore((s) => s.addToCart);
  const openPetDetail = useAppStore((s) => s.openPetDetail);
  const setBreedParamsOpen = useAppStore((s) => s.setBreedParamsOpen);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const profile = useAppStore((s) => s.profile);
  const { haptic } = useTelegram();

  const [isCityOpen, setIsCityOpen] = useState(false);
  const [resultsVisible, setResultsVisible] = useState(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const cityExactOnly = Boolean(filters.cityExactOnly);

  useEffect(() => {
    const el = resultsRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setResultsVisible(entries[0].isIntersecting);
      },
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cartPetIds = useMemo(() => cartItems.map((c) => c.petId), [cartItems]);

  const histogramCounts = useMemo(() => {
    const visible = catalogItems.filter((p) => p.status !== 'hidden');
    return HISTOGRAM_EDGES.map((edge, idx) => {
      const prev = idx === 0 ? 0 : HISTOGRAM_EDGES[idx - 1]!;
      return visible.filter((p) => p.price > prev && p.price <= edge).length;
    });
  }, [catalogItems]);

  const histogramHeights = useMemo(() => {
    const maxCount = Math.max(1, ...histogramCounts);
    return histogramCounts.map((c) => Math.max(14, Math.round((c / maxCount) * 100)));
  }, [histogramCounts]);

  const filteredPets = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = catalogItems.filter((pet) => {
      if (pet.status === 'hidden') return false;
      if (filters.nurseryId && pet.nurseryId !== filters.nurseryId) return false;
      if (filters.collection !== 'all' && pet.collection !== filters.collection) return false;

      if (filters.categoryGroup === 'dogs' && pet.category !== 'dogs') return false;
      if (filters.categoryGroup === 'cats' && pet.category !== 'cats') return false;
      if (
        filters.categoryGroup === 'other' &&
        !['birds', 'rodents', 'exotics'].includes(pet.category)
      ) {
        return false;
      }
      if (filters.categoryGroup === 'accessories' && pet.category !== 'accessories') return false;

      if (cityExactOnly && selectedCity !== 'Вся Россия' && pet.city !== selectedCity) {
        return false;
      }

      if (q) {
        const nursery = getNurseryById(pet.nurseryId);
        const hay =
          `${pet.name} ${pet.breed} ${pet.color} ${pet.city} ${pet.homeStatus} ${pet.badge} ${pet.traits.join(' ')} ${nursery.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (filters.selectedBreed) {
        if (!pet.breed.toLowerCase().includes(filters.selectedBreed.toLowerCase())) return false;
      }

      if (pet.price < filters.minPrice || pet.price > filters.maxPrice) return false;
      if (filters.onlyVetPassport && !pet.hasVetPassport) return false;
      if (filters.onlyPedigree && !pet.hasPedigree) return false;
      if (filters.onlyVetChecked && !pet.vetChecked) return false;
      if (filters.onlyKidFriendly && !pet.kidFriendly) return false;
      if (filters.onlyDelivery && !pet.hasZooDelivery) return false;
      if (filters.size !== 'any' && pet.size !== filters.size) return false;
      if (filters.coat !== 'any' && pet.coat !== filters.coat) return false;
      if (
        filters.features.includes('Дружит с детьми') &&
        !pet.kidFriendly
      ) {
        return false;
      }
      if (
        filters.features.includes('Для квартиры') &&
        !pet.housingFit.includes('apartment')
      ) {
        return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === 'price_asc') return a.price - b.price;
      if (filters.sortBy === 'price_desc') return b.price - a.price;
      if (filters.sortBy === 'rating') return b.rating - a.rating;
      if (filters.sortBy === 'newest') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
      return computeMatchScore(b, profile) - computeMatchScore(a, profile);
    });
  }, [catalogItems, filters, cityExactOnly, selectedCity, profile]);

  const minPct = ((filters.minPrice - MIN_LIMIT) / (MAX_LIMIT - MIN_LIMIT)) * 100;
  const maxPct = ((filters.maxPrice - MIN_LIMIT) / (MAX_LIMIT - MIN_LIMIT)) * 100;
  const bestMatch = useMemo(() => {
    if (filteredPets.length === 0) return 86;
    return Math.max(...filteredPets.map((p) => computeMatchScore(p, profile)));
  }, [filteredPets, profile]);
  const activeNursery = filters.nurseryId ? getNurseryById(filters.nurseryId) : null;

  const scrollToResults = () => {
    haptic.impact('light');
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="px-4 pt-3 pb-36 flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-[20px] font-bold tracking-tight text-lapki-ink">Умный поиск</h1>
          <span className="px-2.5 py-0.5 rounded-full bg-lapki-azureSoft text-lapki-azure text-[11px] font-bold">
            AI фильтры
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            haptic.selection();
            resetFilters();
          }}
          className="h-8 px-3 rounded-full bg-lapki-card border border-black/[0.05] dark:border-white/[0.1] shadow-sm text-lapki-accent text-[12.5px] font-semibold flex items-center gap-1 active:scale-95 transition-transform"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Сбросить</span>
        </button>
      </div>

      {/* Active Nursery Filter Pill */}
      {activeNursery && (
        <div className="px-3.5 py-2.5 rounded-[18px] bg-lapki-accent/10 border border-lapki-accent/25 flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-lapki-ink truncate">
            Питомник «{activeNursery.name}»
          </span>
          <button
            type="button"
            onClick={() => updateFilters({ nurseryId: null })}
            className="text-[12px] font-bold text-lapki-accent shrink-0"
          >
            Показать все
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative rounded-[24px] bg-lapki-card border border-black/[0.05] dark:border-white/[0.1] shadow-glass-card flex items-center px-4 py-3 gap-2.5">
        <Search className="w-5 h-5 text-lapki-muted shrink-0" />
        <input
          type="text"
          value={filters.query}
          onChange={(e) => updateFilters({ query: e.target.value, activeTag: null })}
          placeholder="Порода, Хоумлендер, Бутчер, город..."
          className="w-full bg-transparent border-0 outline-none text-[15px] text-lapki-ink placeholder:text-lapki-subtle"
        />
        {filters.query && (
          <button
            type="button"
            onClick={() => updateFilters({ query: '', activeTag: null })}
            className="w-7 h-7 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-muted shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick #Tags */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-lapki-muted">
            Часто ищут сейчас
          </span>
          <Sparkles className="w-4 h-4 text-lapki-muted" />
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 py-0.5">
          {QUICK_TAGS.map((item) => {
            const isActive =
              filters.activeTag === item.label ||
              (item.apply.collection &&
                item.apply.collection !== 'all' &&
                filters.collection === item.apply.collection);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  haptic.selection();
                  if (isActive) {
                    updateFilters({
                      activeTag: null,
                      query: '',
                      collection: 'all',
                      categoryGroup: 'all',
                      minPrice: MIN_LIMIT,
                      maxPrice: MAX_LIMIT,
                    });
                  } else {
                    updateFilters({
                      activeTag: item.label,
                      query: item.apply.query,
                      categoryGroup: item.apply.group ?? 'all',
                      collection: item.apply.collection ?? 'all',
                      ...(item.apply.maxPrice
                        ? { maxPrice: item.apply.maxPrice, minPrice: MIN_LIMIT }
                        : { maxPrice: MAX_LIMIT }),
                    });
                  }
                }}
                className={cn(
                  'shrink-0 px-3.5 py-1.5 rounded-full text-[13px] font-semibold flex items-center gap-1 transition-all active:scale-95',
                  isActive
                    ? 'bg-lapki-accent text-white shadow-cta-orange'
                    : 'bg-lapki-card text-lapki-ink border border-black/[0.04] dark:border-white/[0.1] shadow-sm',
                )}
              >
                {item.label === '#Пацаны' && <Flame className="w-3.5 h-3.5" />}
                {(item.label === '#МагическаяБитва' ||
                  item.label === '#ОгурчикРик' ||
                  item.label === '#FNAF' ||
                  item.label === '#ВоВсеТяжкие') && <Sparkles className="w-3.5 h-3.5" />}
                <span>{item.label}</span>
                {isActive && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Segmented Category Pill: Все / Собаки / Кошки / Другие / Товары */}
      <div className="p-1.5 rounded-[22px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] shadow-glass-card flex items-center gap-1 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'all', label: 'Все', icon: PawPrint },
            { id: 'dogs', label: 'Собаки', icon: Dog },
            { id: 'cats', label: 'Кошки', icon: Cat },
            { id: 'other', label: 'Грыз./Птицы', icon: Sparkles },
            { id: 'accessories', label: 'Товары', icon: Package },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = filters.categoryGroup === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                haptic.selection();
                updateFilters({ categoryGroup: tab.id, selectedBreed: null, nurseryId: null });
              }}
              className={cn(
                'flex-1 min-w-[66px] py-2 px-2 rounded-[16px] text-[12px] font-semibold flex items-center justify-center gap-1 transition-all whitespace-nowrap',
                active
                  ? 'bg-lapki-accent text-white shadow-cta-orange'
                  : 'text-lapki-muted hover:text-lapki-ink',
              )}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Breed & AI Matchmaker Parameters Trigger Card */}
      <button
        type="button"
        onClick={() => {
          haptic.impact('light');
          setBreedParamsOpen(true);
        }}
        className="w-full p-4 rounded-[24px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] shadow-glass-card flex items-center justify-between gap-3 active:scale-[0.99] transition-transform"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-lapki-accentSoft text-lapki-accent shrink-0 flex items-center justify-center">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div className="text-left min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-bold text-lapki-ink truncate">
                {filters.selectedBreed || 'Порода и параметры ИИ'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-lapki-emeraldSoft text-lapki-emerald text-[10.5px] font-bold shrink-0">
                {bestMatch}% fit
              </span>
            </div>
            <p className="text-[12.5px] text-lapki-muted truncate mt-0.5">
              Размер, длина шерсти и совместимость с семьёй
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-lapki-muted shrink-0" />
      </button>

      {/* Budget Histogram & Dual Slider Card */}
      <div className="p-4 rounded-[26px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] shadow-glass-card flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[12.5px] font-semibold text-lapki-muted">Бюджет покупки</span>
            <div className="text-[19px] font-bold text-lapki-ink price-numeral mt-0.5">
              {formatPrice(filters.minPrice)} — {formatPrice(filters.maxPrice)}
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-lapki-elevated text-lapki-muted text-[11px] font-semibold">
            Live-цены
          </span>
        </div>

        {/* Live Distribution Histogram Bars */}
        <div className="h-16 w-full flex items-end gap-1.5 px-1 pt-2 bg-lapki-elevated/45 rounded-2xl pb-1.5">
          {HISTOGRAM_EDGES.map((bucketPrice, i) => {
            const inRange = bucketPrice >= filters.minPrice && bucketPrice <= filters.maxPrice;
            const count = histogramCounts[i] ?? 0;
            return (
              <div
                key={bucketPrice}
                title={`До ${formatPrice(bucketPrice)}: ${count} анкет`}
                className="flex-1 h-full flex flex-col justify-end items-center gap-0.5"
              >
                <div
                  style={{ height: `${histogramHeights[i]}%` }}
                  className={cn(
                    'w-full rounded-t-[5px] rounded-b-[2px] transition-all duration-200',
                    inRange
                      ? 'bg-gradient-to-t from-lapki-accentDeep to-lapki-accent shadow-xs'
                      : 'bg-lapki-accent/20 dark:bg-white/10',
                  )}
                />
              </div>
            );
          })}
        </div>

        {/* Interactive Dual Range Slider */}
        <div className="relative h-7 flex items-center select-none">
          <div className="w-full h-2 rounded-full bg-lapki-elevated overflow-hidden relative">
            <div
              className="absolute h-full bg-gradient-to-r from-lapki-accentDeep to-lapki-accent rounded-full"
              style={{ left: `${minPct}%`, right: `${100 - maxPct}%` }}
            />
          </div>
          <input
            type="range"
            min={MIN_LIMIT}
            max={MAX_LIMIT}
            step={1000}
            value={filters.minPrice}
            onChange={(e) => {
              const val = Math.min(Number(e.target.value), filters.maxPrice - 5000);
              updateFilters({ minPrice: val });
            }}
            aria-label="Минимальный бюджет"
            className={cn(
              'lapki-range absolute inset-0 w-full h-full',
              filters.minPrice > MAX_LIMIT - 20000 ? 'z-20' : 'z-10',
            )}
          />
          <input
            type="range"
            min={MIN_LIMIT}
            max={MAX_LIMIT}
            step={1000}
            value={filters.maxPrice}
            onChange={(e) => {
              const val = Math.max(Number(e.target.value), filters.minPrice + 5000);
              updateFilters({ maxPrice: val });
            }}
            aria-label="Максимальный бюджет"
            className="lapki-range absolute inset-0 w-full h-full z-10"
          />
        </div>

        <div className="flex items-center justify-between text-[12px] text-lapki-subtle price-numeral">
          <span>от {formatPrice(MIN_LIMIT)}</span>
          <span>до {formatPrice(MAX_LIMIT)}</span>
        </div>
      </div>

      {/* Health & Verification Switches */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[13px] font-bold text-lapki-ink">
            Стандарты здоровья и документы
          </span>
          <span className="text-[11.5px] font-semibold text-lapki-emerald flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Гарантия РКФ
          </span>
        </div>

        {(
          [
            {
              key: 'onlyVetPassport',
              title: 'Только с ветпаспортом и чипом',
              desc: 'Вакцинация по возрасту, паспорт ЕС/РФ',
              icon: HeartPulse,
              iconBg: 'bg-lapki-azureSoft text-lapki-azure',
            },
            {
              key: 'onlyPedigree',
              title: 'Родословная РКФ / СКОР / Vought',
              desc: 'Официальная метрика питомника',
              icon: Award,
              iconBg: 'bg-lapki-emeraldSoft text-lapki-emerald',
            },
            {
              key: 'onlyVetChecked',
              title: 'Проверен ветеринаром Лапок',
              desc: 'Очный выездной чек-ап экспертом сервиса',
              icon: ShieldCheck,
              iconBg: 'bg-lapki-elevated text-lapki-ink',
            },
            {
              key: 'onlyKidFriendly',
              title: 'Подходит для семей с детьми',
              desc: 'Тестированная психика, дружелюбие',
              icon: Users,
              iconBg: 'bg-lapki-elevated text-lapki-ink',
            },
            {
              key: 'onlyDelivery',
              title: 'Бережная зоо-доставка',
              desc: 'Спецтранспорт с куратором в пути',
              icon: Truck,
              iconBg: 'bg-lapki-elevated text-lapki-ink',
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const on = filters[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                haptic.selection();
                updateFilters({ [item.key]: !on });
              }}
              className="w-full p-3.5 rounded-[22px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] shadow-glass-card flex items-center justify-between gap-3 active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    'w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center',
                    item.iconBg,
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-left min-w-0">
                  <div className="text-[14.5px] font-bold text-lapki-ink truncate">{item.title}</div>
                  <div className="text-[12px] text-lapki-muted truncate">{item.desc}</div>
                </div>
              </div>

              <div
                className={cn(
                  'w-12 h-7 rounded-full p-0.5 transition-colors flex items-center shrink-0',
                  on ? 'bg-lapki-accent justify-end' : 'bg-lapki-elevated justify-start',
                )}
              >
                <div className="w-6 h-6 rounded-full bg-white shadow-sm flex items-center justify-center">
                  {on && <Check className="w-3.5 h-3.5 text-lapki-accent" strokeWidth={3} />}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search Region Card + Exact City Toggle */}
      <div className="rounded-[24px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] shadow-glass-card overflow-hidden divide-y divide-black/[0.05] dark:divide-white/[0.08]">
        <button
          type="button"
          onClick={() => {
            haptic.selection();
            setIsCityOpen(true);
          }}
          className="w-full p-4 flex items-center justify-between gap-3 active:bg-lapki-elevated/40"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-lapki-accentSoft text-lapki-accent shrink-0 flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="text-left min-w-0">
              <div className="text-[11.5px] font-medium text-lapki-muted">Регион поиска</div>
              <div className="text-[15px] font-bold text-lapki-ink truncate">
                {selectedCity === 'Москва' ? filters.cityScope : selectedCity}
              </div>
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-muted shrink-0">
            <ChevronRight className="w-4 h-4" />
          </div>
        </button>

        {selectedCity !== 'Вся Россия' && (
          <button
            type="button"
            onClick={() => {
              haptic.selection();
              updateFilters({ cityExactOnly: !cityExactOnly });
            }}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-[13px] font-semibold text-lapki-ink">
              Только в г. {selectedCity} (без доставки из других городов)
            </span>
            <div
              className={cn(
                'w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0',
                cityExactOnly ? 'bg-lapki-accent justify-end' : 'bg-lapki-elevated justify-start',
              )}
            >
              <div className="w-5 h-5 rounded-full bg-white shadow" />
            </div>
          </button>
        )}
      </div>

      {/* Matched Results Section + Sort Selector */}
      <div ref={resultsRef} className="flex flex-col gap-3 pt-1">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-[12px] font-bold uppercase tracking-wider text-lapki-muted">
            Совпадения ({filteredPets.length})
          </span>

          <div className="flex items-center gap-1.5 bg-lapki-card border border-black/[0.05] dark:border-white/[0.1] rounded-full px-3 py-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-lapki-accent shrink-0" />
            <select
              value={filters.sortBy}
              onChange={(e) => updateFilters({ sortBy: e.target.value as SortOption })}
              aria-label="Сортировка"
              className="bg-transparent text-[12px] font-semibold text-lapki-ink outline-none"
            >
              <option value="ai_match">Совпадение ИИ</option>
              <option value="price_asc">Сначала дешевле</option>
              <option value="price_desc">Сначала дороже</option>
              <option value="rating">Высший рейтинг</option>
              <option value="newest">Сначала новинки</option>
            </select>
          </div>
        </div>

        {filteredPets.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {filteredPets.map((pet) => (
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
            <p className="text-[15px] font-bold text-lapki-ink">Никого не нашлось</p>
            <p className="text-[13px] text-lapki-muted mt-1">
              Смягчите бюджет или сбросьте фильтры документов
            </p>
            <button
              type="button"
              onClick={() => {
                resetFilters();
              }}
              className="mt-4 px-5 py-2.5 rounded-full bg-lapki-accent text-white text-[13.5px] font-semibold"
            >
              Сбросить все фильтры
            </button>
          </div>
        )}
      </div>

      {/* Floating Show CTA Bar above Dock — hides cleanly once results are in viewport */}
      {!resultsVisible && (
        <div className="sticky bottom-24 z-30 pt-1">
          <button
            type="button"
            onClick={scrollToResults}
            className="w-full h-14 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-bold text-[15px] shadow-cta-orange flex items-center justify-between px-5 active:scale-[0.98] transition-transform"
          >
            <span className="flex items-center gap-2">
              <PawPrint className="w-5 h-5" />
              <span>Показать {pluralizePets(filteredPets.length)}</span>
            </span>
            <span className="px-3 py-1 rounded-full bg-white/20 text-[12px] font-bold flex items-center gap-1">
              Смотреть <ArrowDown className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      )}

      <CitySelectorSheet open={isCityOpen} onClose={() => setIsCityOpen(false)} />
    </div>
  );
}
