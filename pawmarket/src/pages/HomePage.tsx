import { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Truck,
  Award,
  Sun,
  Moon,
  Monitor,
  MessageCircle,
  Star,
  BadgeCheck,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import BannerCarousel from '../components/home/BannerCarousel';
import StoryRail from '../components/home/StoryRail';
import PetCard from '../components/common/PetCard';
import SmartImage from '../components/common/SmartImage';
import { useAppStore } from '../store/useAppStore';
import { useTelegram } from '../hooks/useTelegram';
import { pets } from '../data/pets';
import { formatPrice } from '../utils/format';
import type { CategoryId, ThemeMode } from '../types';

const categories: {
  id: Exclude<CategoryId, 'all'>;
  label: string;
  emoji: string;
  tileBg: string;
}[] = [
  { id: 'dogs', label: 'Собаки', emoji: '🐕', tileBg: 'from-orange-400 to-amber-500' },
  { id: 'cats', label: 'Кошки', emoji: '🐈', tileBg: 'from-violet-400 to-fuchsia-500' },
  { id: 'birds', label: 'Птицы', emoji: '🦜', tileBg: 'from-emerald-400 to-teal-500' },
  { id: 'rodents', label: 'Грызуны', emoji: '🐹', tileBg: 'from-amber-400 to-yellow-500' },
  { id: 'reptiles', label: 'Рептилии', emoji: '🦎', tileBg: 'from-teal-400 to-cyan-500' },
  { id: 'accessories', label: 'Аксессуары', emoji: '🎒', tileBg: 'from-sky-400 to-indigo-500' },
];

const nextTheme: Record<ThemeMode, ThemeMode> = {
  auto: 'light',
  light: 'dark',
  dark: 'auto',
};

const testimonials = [
  {
    id: 't1',
    author: 'Алина Романова',
    pet: 'Белый самоед Норд',
    text: 'Привезли малыша на спецмашине в идеальной чистоте, с паспортом и кормом на первые дни!',
  },
  {
    id: 't2',
    author: 'Игорь Демидов',
    pet: 'Корги Оливер',
    text: 'Понравился видеозвонок с заводчиком перед заказом и точный трекинг доставки.',
  },
  {
    id: 't3',
    author: 'София Ким',
    pet: 'Британская Луна',
    text: 'Применила промокод PAW15 и оплатила в Stars — кэшбэка хватило на лежанку!',
  },
];

export default function HomePage() {
  const { user, haptic, openTelegramLink } = useTelegram();
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setCatalogCategory = useAppStore((s) => s.setCatalogCategory);
  const setCatalogSearch = useAppStore((s) => s.setCatalogSearch);
  const setFocusCatalogSearch = useAppStore((s) => s.setFocusCatalogSearch);
  const setSelectedPetId = useAppStore((s) => s.setSelectedPetId);
  const setMatchmakerOpen = useAppStore((s) => s.setMatchmakerOpen);
  const bonusPoints = useAppStore((s) => s.bonusPoints);
  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const recentSearches = useAppStore((s) => s.recentSearches);
  const addRecentSearch = useAppStore((s) => s.addRecentSearch);

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const popularPets = useMemo(
    () => pets.filter((p) => p.isPopular && p.category !== 'accessories').slice(0, 6),
    [],
  );

  const dealAndNewPets = useMemo(
    () => pets.filter((p) => (p.oldPrice || p.isNew) && p.category !== 'accessories').slice(0, 4),
    [],
  );

  const accessoryItems = useMemo(
    () => pets.filter((p) => p.category === 'accessories').slice(0, 4),
    [],
  );

  const instantResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return pets
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.breed.toLowerCase().includes(q) ||
          p.compatibility.some((c) => c.toLowerCase().includes(q)),
      )
      .slice(0, 5);
  }, [query]);

  const handleCategoryClick = (catId: Exclude<CategoryId, 'all'>) => {
    haptic.selection();
    setCatalogSearch('');
    setCatalogCategory(catId);
    setActiveTab('catalog');
  };

  const submitSearch = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    addRecentSearch(clean);
    setCatalogCategory('all');
    setCatalogSearch(clean);
    setFocusCatalogSearch(false);
    setSearchOpen(false);
    setActiveTab('catalog');
  };

  const initials = `${(user.first_name?.[0] ?? '').toUpperCase()}${(user.last_name?.[0] ?? '').toUpperCase()}`;
  const ThemeIcon = themeMode === 'light' ? Sun : themeMode === 'dark' ? Moon : Monitor;

  return (
    <div className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] w-full min-w-0">
      {/* Sticky Telegram Header (lightweight blur + GPU layer for zero scroll lag) */}
      <div className="sticky top-0 z-30 gpu-layer bg-surface-light/95 dark:bg-surface-dark/95 backdrop-blur-sm border-b border-black/[0.04] dark:border-white/[0.06] px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {user.photo_url ? (
              <img
                src={user.photo_url}
                alt={user.first_name}
                className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-brand/25"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand to-brand-light flex items-center justify-center text-white font-bold text-xs relative shrink-0 shadow-sm">
                {initials}
                {user.is_premium && (
                  <span className="absolute -top-1 -right-1 text-[10px]">👑</span>
                )}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h1 className="font-display font-extrabold text-[15px] text-gray-900 dark:text-white truncate">
                  PawMarket
                </h1>
                <BadgeCheck size={14} className="text-tg-blue shrink-0" />
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                Привет, {user.first_name} • Питомцы и уход
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                haptic.selection();
                setThemeMode(nextTheme[themeMode]);
              }}
              aria-label="Переключить тему"
              className="w-9 h-9 rounded-full bg-white dark:bg-card-dark border border-black/[0.06] dark:border-white/10 flex items-center justify-center text-gray-600 dark:text-gray-300 shadow-sm active:scale-90 transition-transform"
            >
              <ThemeIcon size={15} />
            </button>
            <button
              onClick={() => {
                haptic.impact('light');
                setActiveTab('profile');
              }}
              className="flex items-center gap-1 bg-amber-50 dark:bg-amber-900/30 border border-amber-200/60 dark:border-amber-700/30 text-amber-700 dark:text-amber-300 px-3 py-1.5 rounded-full text-xs font-bold min-h-[36px] active:scale-95 transition-transform"
            >
              <Sparkles size={12} />
              {bonusPoints.toLocaleString('ru-RU')} Б
            </button>
          </div>
        </div>
      </div>

      {/* Vertical Content Stack */}
      <div className="px-4 pt-3.5 space-y-5 w-full min-w-0">
        <StoryRail />

        {/* Search with Live Dropdown */}
        <div ref={searchBoxRef} className="relative z-20">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  submitSearch(query);
                }
              }}
              placeholder="Найти породу, кличку, корм..."
              className="w-full bg-white dark:bg-card-dark border border-black/[0.06] dark:border-white/10 rounded-2xl pl-10 pr-20 py-3 text-sm text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:ring-2 focus:ring-brand/25 shadow-soft dark:shadow-none min-h-[46px]"
            />
            {query ? (
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button
                  onClick={() => setQuery('')}
                  aria-label="Очистить"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400"
                >
                  <X size={15} />
                </button>
                <button
                  onClick={() => submitSearch(query)}
                  className="px-2.5 py-1.5 rounded-xl bg-brand text-white text-xs font-bold"
                >
                  Найти
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  haptic.selection();
                  setMatchmakerOpen(true);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-brand/10 text-brand text-xs font-bold active:scale-95 transition-transform"
              >
                <Sparkles size={12} />
                Подбор
              </button>
            )}
          </div>

          <AnimatePresence>
            {searchOpen && (query.trim().length > 0 || recentSearches.length > 0) && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.14 }}
                className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-card-dark rounded-2xl shadow-2xl border border-black/[0.06] dark:border-white/10 overflow-hidden p-3 space-y-2"
              >
                {query.trim().length > 0 ? (
                  instantResults.length > 0 ? (
                    <div className="space-y-1">
                      {instantResults.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            addRecentSearch(item.name);
                            setSearchOpen(false);
                            setSelectedPetId(item.id);
                          }}
                          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-surface-dark text-left"
                        >
                          <SmartImage
                            src={item.image}
                            alt={item.name}
                            category={item.category}
                            className="w-10 h-10 rounded-xl shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {item.breed}
                            </p>
                          </div>
                          <span className="font-bold text-xs text-brand shrink-0">
                            {formatPrice(item.price)}
                          </span>
                        </button>
                      ))}
                      <button
                        onClick={() => submitSearch(query)}
                        className="w-full py-2 text-xs font-bold text-brand"
                      >
                        Все результаты в каталоге →
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 dark:text-gray-400 py-2 text-center">
                      По запросу «{query}» ничего не найдено
                    </p>
                  )
                ) : (
                  <div>
                    <p className="text-[11px] font-semibold text-gray-400 px-1 mb-2">
                      Часто ищут
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          onClick={() => submitSearch(term)}
                          className="px-3 py-1.5 rounded-full bg-gray-100 dark:bg-surface-dark text-xs font-medium text-gray-700 dark:text-gray-300"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <BannerCarousel />

        {/* Trust Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white dark:bg-card-dark rounded-2xl p-2.5 text-center border border-black/[0.04] dark:border-white/[0.06]">
            <ShieldCheck size={16} className="text-emerald-500 mx-auto" />
            <p className="text-[11px] font-bold text-gray-800 dark:text-gray-200 mt-1">
              Ветпаспорт
            </p>
          </div>
          <div className="bg-white dark:bg-card-dark rounded-2xl p-2.5 text-center border border-black/[0.04] dark:border-white/[0.06]">
            <Truck size={16} className="text-brand mx-auto" />
            <p className="text-[11px] font-bold text-gray-800 dark:text-gray-200 mt-1">
              Спецдоставка
            </p>
          </div>
          <div className="bg-white dark:bg-card-dark rounded-2xl p-2.5 text-center border border-black/[0.04] dark:border-white/[0.06]">
            <Award size={16} className="text-amber-500 mx-auto" />
            <p className="text-[11px] font-bold text-gray-800 dark:text-gray-200 mt-1">
              Гарантия 30д
            </p>
          </div>
        </div>

        {/* Smart Matchmaker Banner */}
        <button
          onClick={() => {
            haptic.impact('medium');
            setMatchmakerOpen(true);
          }}
          className="relative overflow-hidden w-full text-left bg-gradient-to-r from-violet-600/12 via-brand/12 to-amber-500/12 dark:from-violet-500/20 dark:via-brand/20 dark:to-amber-500/15 rounded-2xl p-3.5 border border-brand/25 flex items-center justify-between gap-3 active:scale-[0.985] transition-transform"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-brand text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles size={18} />
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm text-gray-900 dark:text-white truncate">
                Умный подбор за 30 секунд
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                4 вопроса → идеальный питомец для вас
              </p>
            </div>
          </div>
          <span className="shrink-0 text-xs font-bold text-white bg-brand px-3 py-1.5 rounded-xl shadow-sm">
            Начать
          </span>
        </button>

        {/* Glossy 3D-Style Category Grid (3x2) */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-display font-extrabold text-base text-gray-900 dark:text-white">
              Категории
            </h2>
            <button
              onClick={() => {
                setCatalogSearch('');
                setCatalogCategory('all');
                setActiveTab('catalog');
              }}
              className="text-xs font-bold text-brand flex items-center gap-0.5"
            >
              Все
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {categories.map((cat) => {
              const count = pets.filter((p) => p.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryClick(cat.id)}
                  className="group flex flex-col items-center gap-1.5 p-2.5 rounded-2xl bg-white dark:bg-card-dark border border-black/[0.05] dark:border-white/[0.08] shadow-soft dark:shadow-none active:scale-95 transition-transform"
                >
                  <div
                    className={`relative w-12 h-12 rounded-2xl bg-gradient-to-br ${cat.tileBg} flex items-center justify-center text-2xl shadow-sm overflow-hidden`}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-1 top-0.5 h-4 rounded-full bg-white/30 pointer-events-none"
                    />
                    <span className="relative drop-shadow-sm transition-transform duration-150 group-hover:scale-110">
                      {cat.emoji}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-gray-800 dark:text-gray-200 leading-tight">
                    {cat.label}
                  </span>
                  <span className="text-[10px] text-gray-400 leading-none">{count} шт.</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Popular Pets */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-display font-extrabold text-base text-gray-900 dark:text-white">
              Популярные питомцы
            </h2>
            <button
              onClick={() => {
                haptic.impact('light');
                setCatalogSearch('');
                setCatalogCategory('all');
                setActiveTab('catalog');
              }}
              className="flex items-center gap-0.5 text-brand text-xs font-bold min-h-[36px]"
            >
              Весь каталог
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {popularPets.map((pet) => (
              <PetCard key={pet.id} pet={pet} />
            ))}
          </div>
        </div>

        {/* Deals & New Arrivals */}
        <div>
          <h2 className="font-display font-extrabold text-base text-gray-900 dark:text-white mb-2.5">
            Новинки и спеццены ✨
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {dealAndNewPets.map((pet) => (
              <PetCard key={pet.id} pet={pet} />
            ))}
          </div>
        </div>

        {/* Accessories */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-display font-extrabold text-base text-gray-900 dark:text-white">
              К переезду готовы 🎒
            </h2>
            <button
              onClick={() => handleCategoryClick('accessories')}
              className="flex items-center gap-0.5 text-brand text-xs font-bold min-h-[36px]"
            >
              Все
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {accessoryItems.map((pet) => (
              <PetCard key={pet.id} pet={pet} showCompare={false} />
            ))}
          </div>
        </div>

        {/* Testimonials */}
        <div className="space-y-2.5">
          <h2 className="font-display font-extrabold text-base text-gray-900 dark:text-white">
            Отзывы владельцев 💬
          </h2>
          <div className="flex gap-2.5 overflow-x-auto scrollbar-none -mx-4 px-4 pb-1">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="shrink-0 w-[265px] bg-white dark:bg-card-dark rounded-2xl p-3.5 border border-black/[0.05] dark:border-white/[0.08] shadow-soft dark:shadow-none flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center gap-0.5 mb-1.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={11} className="fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    «{t.text}»
                  </p>
                </div>
                <div className="pt-2 border-t border-gray-100 dark:border-white/[0.06] flex items-center justify-between text-[11px]">
                  <span className="font-bold text-gray-900 dark:text-white">{t.author}</span>
                  <span className="text-brand font-medium truncate ml-2">{t.pet}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Support Card */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 dark:from-card-dark dark:to-[#1B2230] rounded-3xl p-4 text-white space-y-3 border border-white/10">
          <div>
            <h3 className="font-display font-bold text-sm">
              Нужна помощь ветеринара или заводчика?
            </h3>
            <p className="text-xs text-gray-300 mt-0.5">
              Ответим в Telegram за 5 минут и проведём видеознакомство.
            </p>
          </div>
          <button
            onClick={() => openTelegramLink('https://t.me/pawmarket_support')}
            className="w-full inline-flex items-center justify-center gap-2 bg-tg-blue hover:brightness-110 text-white font-bold text-xs py-3 rounded-xl transition-all active:scale-[0.98]"
          >
            <MessageCircle size={15} />
            Написать в Telegram
          </button>
        </div>
      </div>
    </div>
  );
}
