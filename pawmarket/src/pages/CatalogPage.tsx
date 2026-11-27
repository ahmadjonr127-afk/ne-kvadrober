import { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X, SlidersHorizontal, ChevronDown, Scale, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import PetCard from '../components/common/PetCard';
import CompareModal from '../components/common/CompareModal';
import ThemeToggle from '../components/common/ThemeToggle';
import { useAppStore } from '../store/useAppStore';
import { useTelegram } from '../hooks/useTelegram';
import { pets } from '../data/pets';
import { cn } from '../utils/cn';
import type { CategoryId } from '../types';

const categoryChips: { id: CategoryId; label: string; keywords: string }[] = [
  { id: 'all', label: 'Все', keywords: '' },
  { id: 'dogs', label: 'Собаки', keywords: 'собака щенок пес' },
  { id: 'cats', label: 'Кошки', keywords: 'кошка кот котенок' },
  { id: 'birds', label: 'Птицы', keywords: 'птица попугай' },
  { id: 'rodents', label: 'Грызуны', keywords: 'грызун кролик шиншилла' },
  { id: 'reptiles', label: 'Рептилии', keywords: 'рептилия геккон ящерица игуана' },
  { id: 'accessories', label: 'Аксессуары', keywords: 'аксессуар переноска лежанка миска' },
];

type SortOption = 'popular' | 'price_asc' | 'price_desc' | 'new';
type GenderFilter = 'all' | 'male' | 'female';
type AgeFilter = 'all' | 'under3' | '3to6';
type PriceFilter = 'all' | 'under15k' | '15to55k' | 'over55k';
type CareFilter = 'all' | 'Лёгкий' | 'Средний';

const sortLabels: Record<SortOption, string> = {
  popular: 'По популярности',
  price_asc: 'Сначала дешевле',
  price_desc: 'Сначала дороже',
  new: 'Новинки',
};

export default function CatalogPage() {
  const catalogCategory = useAppStore((s) => s.catalogCategory);
  const catalogSearch = useAppStore((s) => s.catalogSearch);
  const focusCatalogSearch = useAppStore((s) => s.focusCatalogSearch);
  const compareIds = useAppStore((s) => s.compareIds);
  const setCatalogCategory = useAppStore((s) => s.setCatalogCategory);
  const setCatalogSearch = useAppStore((s) => s.setCatalogSearch);
  const setFocusCatalogSearch = useAppStore((s) => s.setFocusCatalogSearch);
  const setMatchmakerOpen = useAppStore((s) => s.setMatchmakerOpen);
  const { haptic } = useTelegram();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  const [sort, setSort] = useState<SortOption>('popular');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('all');
  const [ageFilter, setAgeFilter] = useState<AgeFilter>('all');
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');
  const [careFilter, setCareFilter] = useState<CareFilter>('all');
  const [onlyDiscount, setOnlyDiscount] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);

  useEffect(() => {
    if (focusCatalogSearch && searchInputRef.current) {
      const input = searchInputRef.current;
      input.focus();
      const len = input.value.length;
      input.setSelectionRange(len, len);
      setFocusCatalogSearch(false);
    }
  }, [focusCatalogSearch, setFocusCatalogSearch]);

  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setShowSort(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, []);

  const activeFiltersCount =
    (genderFilter !== 'all' ? 1 : 0) +
    (ageFilter !== 'all' ? 1 : 0) +
    (priceFilter !== 'all' ? 1 : 0) +
    (careFilter !== 'all' ? 1 : 0) +
    (onlyDiscount ? 1 : 0);

  const filteredPets = useMemo(() => {
    let result = [...pets];

    if (catalogCategory !== 'all') {
      result = result.filter((p) => p.category === catalogCategory);
    }

    if (catalogSearch.trim()) {
      const q = catalogSearch.trim().toLowerCase();
      result = result.filter((p) => {
        const catObj = categoryChips.find((c) => c.id === p.category);
        const catText = catObj ? `${catObj.label} ${catObj.keywords}` : '';
        return (
          p.name.toLowerCase().includes(q) ||
          p.breed.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          catText.toLowerCase().includes(q) ||
          p.badges.some((b) => b.toLowerCase().includes(q)) ||
          p.compatibility.some((c) => c.toLowerCase().includes(q))
        );
      });
    }

    if (genderFilter !== 'all') {
      result = result.filter((p) => p.gender === genderFilter);
    }

    if (ageFilter === 'under3') {
      result = result.filter((p) => p.ageMonths > 0 && p.ageMonths <= 3);
    } else if (ageFilter === '3to6') {
      result = result.filter((p) => p.ageMonths > 3 && p.ageMonths <= 6);
    }

    if (priceFilter === 'under15k') {
      result = result.filter((p) => p.price <= 15000);
    } else if (priceFilter === '15to55k') {
      result = result.filter((p) => p.price > 15000 && p.price <= 55000);
    } else if (priceFilter === 'over55k') {
      result = result.filter((p) => p.price > 55000);
    }

    if (careFilter !== 'all') {
      result = result.filter((p) => p.careLevel === careFilter);
    }

    if (onlyDiscount) {
      result = result.filter((p) => Boolean(p.oldPrice));
    }

    switch (sort) {
      case 'price_asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'new':
        result.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
        break;
      case 'popular':
      default:
        result.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
        break;
    }

    return result;
  }, [catalogCategory, catalogSearch, genderFilter, ageFilter, priceFilter, careFilter, onlyDiscount, sort]);

  const resetFilters = () => {
    setCatalogCategory('all');
    setCatalogSearch('');
    setGenderFilter('all');
    setAgeFilter('all');
    setPriceFilter('all');
    setCareFilter('all');
    setOnlyDiscount(false);
    setSort('popular');
  };

  return (
    <div className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] w-full min-w-0">
      {/* Sticky Telegram Header */}
      <div className="sticky top-0 z-30 gpu-layer bg-surface-light/95 dark:bg-surface-dark/95 backdrop-blur-sm border-b border-black/[0.04] dark:border-white/[0.06] px-4 pt-3.5 pb-3 space-y-2.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Поиск по породе, кличке..."
              className="w-full bg-white dark:bg-card-dark border border-black/[0.06] dark:border-white/10 rounded-2xl pl-10 pr-10 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:ring-2 focus:ring-brand/25 min-h-[44px]"
            />
            {catalogSearch && (
              <button
                onClick={() => setCatalogSearch('')}
                aria-label="Очистить поиск"
                className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <button
            onClick={() => setMatchmakerOpen(true)}
            className="px-3 rounded-2xl bg-brand/10 text-brand font-bold text-xs flex items-center gap-1 shrink-0 min-h-[44px]"
          >
            <Sparkles size={14} />
            Подбор
          </button>

          <ThemeToggle className="w-11 h-11 rounded-2xl shrink-0" />
        </div>

        {/* Category chips */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none -mx-4 px-4">
          {categoryChips.map((chip) => {
            const count =
              chip.id === 'all'
                ? pets.length
                : pets.filter((p) => p.category === chip.id).length;
            return (
              <button
                key={chip.id}
                onClick={() => {
                  haptic.selection();
                  setCatalogCategory(chip.id);
                }}
                className={cn(
                  'shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all min-h-[38px] flex items-center gap-1.5',
                  catalogCategory === chip.id
                    ? 'bg-brand text-white shadow-sm'
                    : 'bg-white dark:bg-card-dark text-gray-600 dark:text-gray-300 border border-black/[0.05] dark:border-white/10',
                )}
              >
                <span>{chip.label}</span>
                <span
                  className={cn(
                    'text-[10px] px-1.5 py-0.5 rounded-full',
                    catalogCategory === chip.id
                      ? 'bg-white/20 text-white'
                      : 'bg-gray-100 dark:bg-white/[0.08] text-gray-500 dark:text-gray-300',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filters & Sort */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                haptic.selection();
                setShowFilters(!showFilters);
              }}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors min-h-[38px]',
                showFilters || activeFiltersCount > 0
                  ? 'bg-brand text-white'
                  : 'bg-white dark:bg-card-dark text-gray-700 dark:text-gray-300 border border-black/[0.05] dark:border-white/10',
              )}
            >
              <SlidersHorizontal size={13} />
              <span>Фильтры</span>
              {activeFiltersCount > 0 && (
                <span className="bg-white/25 text-white text-[10px] font-bold px-1.5 rounded-full">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {compareIds.length > 0 && (
              <button
                onClick={() => setShowCompareModal(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-bold min-h-[38px]"
              >
                <Scale size={13} />
                <span>({compareIds.length})</span>
              </button>
            )}
          </div>

          <div className="relative" ref={sortRef}>
            <button
              onClick={() => setShowSort(!showSort)}
              className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300 font-semibold min-h-[38px]"
            >
              {sortLabels[sort]}
              <ChevronDown
                size={13}
                className={cn('transition-transform', showSort && 'rotate-180')}
              />
            </button>

            <AnimatePresence>
              {showSort && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="absolute right-0 top-full mt-1 bg-white dark:bg-card-dark rounded-2xl shadow-xl border border-black/[0.06] dark:border-white/10 py-1 min-w-[180px] z-40"
                >
                  {(Object.entries(sortLabels) as [SortOption, string][]).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => {
                        haptic.selection();
                        setSort(key);
                        setShowSort(false);
                      }}
                      className={cn(
                        'w-full text-left px-4 py-2.5 text-xs transition-colors min-h-[40px]',
                        sort === key
                          ? 'text-brand font-bold bg-brand/5'
                          : 'text-gray-700 dark:text-gray-300',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Vertical Filter Drawer */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="space-y-3 pt-1 pb-1">
                <div>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold">
                    Пол
                  </span>
                  <div className="flex gap-1.5 mt-1">
                    {([
                      ['all', 'Все'],
                      ['male', 'Мальчик'],
                      ['female', 'Девочка'],
                    ] as [GenderFilter, string][]).map(([val, label]) => (
                      <button
                        key={val}
                        onClick={() => {
                          haptic.selection();
                          setGenderFilter(val);
                        }}
                        className={cn(
                          'flex-1 py-2 rounded-xl text-xs font-semibold transition-colors',
                          genderFilter === val
                            ? 'bg-brand text-white'
                            : 'bg-white dark:bg-card-dark text-gray-600 dark:text-gray-300 border border-black/[0.05] dark:border-white/10',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold">
                    Возраст
                  </span>
                  <div className="flex gap-1.5 mt-1">
                    {([
                      ['all', 'Любой'],
                      ['under3', 'До 3 мес.'],
                      ['3to6', '3–6 мес.'],
                    ] as [AgeFilter, string][]).map(([val, label]) => (
                      <button
                        key={val}
                        onClick={() => {
                          haptic.selection();
                          setAgeFilter(val);
                        }}
                        className={cn(
                          'flex-1 py-2 rounded-xl text-xs font-semibold transition-colors',
                          ageFilter === val
                            ? 'bg-brand text-white'
                            : 'bg-white dark:bg-card-dark text-gray-600 dark:text-gray-300 border border-black/[0.05] dark:border-white/10',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold">
                    Бюджет
                  </span>
                  <div className="grid grid-cols-4 gap-1.5 mt-1">
                    {([
                      ['all', 'Все'],
                      ['under15k', 'До 15к'],
                      ['15to55k', '15–55к'],
                      ['over55k', '55к+'],
                    ] as [PriceFilter, string][]).map(([val, label]) => (
                      <button
                        key={val}
                        onClick={() => {
                          haptic.selection();
                          setPriceFilter(val);
                        }}
                        className={cn(
                          'py-2 rounded-xl text-xs font-semibold transition-colors',
                          priceFilter === val
                            ? 'bg-brand text-white'
                            : 'bg-white dark:bg-card-dark text-gray-600 dark:text-gray-300 border border-black/[0.05] dark:border-white/10',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold">
                    Уход и скидки
                  </span>
                  <div className="flex gap-1.5 mt-1">
                    {([
                      ['all', 'Любой'],
                      ['Лёгкий', 'Лёгкий'],
                      ['Средний', 'Средний'],
                    ] as [CareFilter, string][]).map(([val, label]) => (
                      <button
                        key={val}
                        onClick={() => {
                          haptic.selection();
                          setCareFilter(val);
                        }}
                        className={cn(
                          'flex-1 py-2 rounded-xl text-xs font-semibold transition-colors',
                          careFilter === val
                            ? 'bg-brand text-white'
                            : 'bg-white dark:bg-card-dark text-gray-600 dark:text-gray-300 border border-black/[0.05] dark:border-white/10',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        haptic.selection();
                        setOnlyDiscount(!onlyDiscount);
                      }}
                      className={cn(
                        'px-3 py-2 rounded-xl text-xs font-bold transition-colors shrink-0',
                        onlyDiscount
                          ? 'bg-rose-500 text-white'
                          : 'bg-white dark:bg-card-dark text-gray-600 dark:text-gray-300 border border-black/[0.05] dark:border-white/10',
                      )}
                    >
                      %
                    </button>
                  </div>
                </div>

                {activeFiltersCount > 0 && (
                  <button onClick={resetFilters} className="text-xs font-bold text-brand">
                    Сбросить все фильтры
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 2-Column Grid */}
      <div className="px-4 mt-3.5">
        {filteredPets.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {filteredPets.map((pet) => (
              <PetCard key={pet.id} pet={pet} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <span className="text-5xl mb-3">🔍</span>
            <h3 className="font-display text-lg font-bold text-gray-900 dark:text-white">
              Никого не нашли
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-[260px]">
              Попробуйте изменить запрос или сбросить активные фильтры
            </p>
            <button
              onClick={resetFilters}
              className="mt-4 bg-brand text-white font-bold px-6 py-3 rounded-2xl min-h-[46px] text-sm shadow-glow"
            >
              Сбросить фильтры
            </button>
          </div>
        )}
      </div>

      <CompareModal isOpen={showCompareModal} onClose={() => setShowCompareModal(false)} />
    </div>
  );
}
