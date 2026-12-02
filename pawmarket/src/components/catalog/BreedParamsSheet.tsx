import { Check, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { computeMatchScore, useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import SmartImage from '../common/SmartImage';
import type { CoatLength, PetSize } from '../../types';
import { cn } from '../../utils/cn';
import { pluralizePets } from '../../utils/format';

const POPULAR_BREEDS = [
  {
    key: 'Во все тяжкие',
    title: 'Во все тяжкие (Breaking Bad)',
    care: 'Авторские костюмы + стандартный уход за питомцем',
    difficulty: 'Подходит новичкам',
    group: 'all' as const,
    collection: 'breaking_bad' as const,
    image: './pets/bb-walter.jpg',
  },
  {
    key: 'FNAF',
    title: 'Пять ночей с Фредди (FNAF)',
    care: 'Плюшево-механические образы + стандартный уход',
    difficulty: 'Подходит новичкам',
    group: 'all' as const,
    collection: 'fnaf' as const,
    image: './pets/fnaf-freddy.jpg',
  },
  {
    key: 'Магическая битва',
    title: 'Магическая битва (JJK)',
    care: 'Авторский костюм + стандартный уход за питомцем',
    difficulty: 'Подходит новичкам',
    group: 'all' as const,
    collection: 'jjk' as const,
    image: './pets/cat-gojo.jpg',
  },
  {
    key: 'Сирийский хомяк',
    title: 'Хомячки «Семёрка»',
    care: 'Минимальный, домик + тихое колесо',
    difficulty: 'Идеален для новичков',
    group: 'other' as const,
    image: './pets/hamster-homelander.jpg',
  },
  {
    key: 'Био-огурец',
    title: 'Огурчик Рик C-137',
    care: 'Террариум с подсветкой, без выгула',
    difficulty: 'Для опытных',
    group: 'other' as const,
    image: './pets/exotic-picklerick.jpg',
  },
  {
    key: 'Стиль Бутчера',
    title: 'Кот «Бутчер»',
    care: 'Короткая шерсть, минимум ухода',
    difficulty: 'Комфортен и для новичков',
    group: 'cats' as const,
    image: './pets/cat-butcher.jpg',
  },
  {
    key: 'Вельш-корги',
    title: 'Вельш-корги пемброк',
    care: 'Средний, вычёсывание 2 раза в неделю',
    difficulty: 'Подходит новичкам',
    group: 'dogs' as const,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDrb5fBcE0GPgE0WeJERe_y25n19K-q7_cT3r0US-iv1stvcEev4KsN_Gstxzbvw4mM4bTYhMvVkwMyK92AbimpZXxVJs3ujPkR--e477CGE1V0ZCQVntDANmPcvGm6vr4vE9yd8y7jc4tUuwQyaLWWVuucVqV2IOe2gu0-7qG7b7F-CBdjtfZkHNweeIZ4ji429sXnrMkx7frB9uzKgoChVswiqpuMJPbUHlBLsDg',
  },
  {
    key: 'Французский бульдог',
    title: 'Французский бульдог',
    care: 'Уход за складочками, без запаха',
    difficulty: 'Подходит новичкам',
    group: 'dogs' as const,
    image: './pets/dog-frenchie.jpg',
  },
  {
    key: 'Бенгальский',
    title: 'Бенгальский леопард',
    care: 'Шёлковая шерсть без линьки',
    difficulty: 'Активный интеллектуал',
    group: 'cats' as const,
    image: './pets/cat-bengal.jpg',
  },
  {
    key: 'Аксолотль',
    title: 'Аксолотль леуцист',
    care: 'Аквариум 18–20°C, без запаха и аллергии',
    difficulty: 'Подходит новичкам',
    group: 'other' as const,
    image: './pets/exotic-axolotl.jpg',
  },
];

export default function BreedParamsSheet() {
  const open = useAppStore((s) => s.isBreedParamsOpen);
  const setOpen = useAppStore((s) => s.setBreedParamsOpen);
  const catalogItems = useAppStore((s) => s.catalogItems);
  const filters = useAppStore((s) => s.filters);
  const updateFilters = useAppStore((s) => s.updateFilters);
  const profile = useAppStore((s) => s.profile);
  const setEditProfileOpen = useAppStore((s) => s.setEditProfileOpen);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const { haptic } = useTelegram();

  useBackButton(open, () => setOpen(false));

  if (!open) return null;

  const visibleCount = catalogItems.filter((p) => p.status !== 'hidden').length;

  const activeBreed = POPULAR_BREEDS.find((b) => filters.selectedBreed === b.key) ?? null;

  const matchedPets = catalogItems.filter((p) => {
    if (p.status === 'hidden') return false;
    if (filters.selectedBreed === 'Во все тяжкие') {
      if (p.collection !== 'breaking_bad') return false;
    } else if (filters.selectedBreed === 'FNAF') {
      if (p.collection !== 'fnaf') return false;
    } else if (filters.selectedBreed === 'Магическая битва') {
      if (p.collection !== 'jjk') return false;
    } else if (
      filters.selectedBreed &&
      !p.breed.toLowerCase().includes(filters.selectedBreed.toLowerCase())
    ) {
      return false;
    }
    if (filters.size !== 'any' && p.size !== filters.size) return false;
    if (filters.coat !== 'any' && p.coat !== filters.coat) return false;
    if (filters.features.includes('Дружит с детьми') && !p.kidFriendly) return false;
    if (filters.features.includes('Для квартиры') && !p.housingFit.includes('apartment')) return false;
    return true;
  });

  const samplePet = matchedPets[0] ?? catalogItems[0];
  const matchPercent = samplePet ? computeMatchScore(samplePet, profile) : 88;

  const toggleFeature = (feat: string) => {
    haptic.selection();
    const exists = filters.features.includes(feat);
    updateFilters({
      features: exists
        ? filters.features.filter((f) => f !== feat)
        : [...filters.features, feat],
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      {/* Header */}
      <header className="h-14 px-4 glass-bar flex items-center justify-between shrink-0 pt-safe">
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Закрыть"
          className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center text-lapki-muted hover:text-lapki-ink"
        >
          <X className="w-6 h-6" />
        </button>
        <h1 className="text-[16px] font-bold text-lapki-ink truncate">Параметры породы</h1>
        <button
          type="button"
          onClick={() => {
            haptic.selection();
            updateFilters({ selectedBreed: null, size: 'any', coat: 'any', features: [] });
          }}
          className="text-[13.5px] font-semibold text-lapki-accent px-1"
        >
          Сбросить
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-28 flex flex-col gap-5 no-scrollbar">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold text-lapki-ink">Выбор породы</h2>
          <span className="px-3 py-1 rounded-full bg-lapki-card border border-black/[0.05] dark:border-white/[0.1] text-[11.5px] font-semibold text-lapki-muted">
            {POPULAR_BREEDS.length} трендов
          </span>
        </div>

        {/* Popular Breeds Carousel */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[16px] font-bold text-lapki-ink">Популярные направления</span>
            <button
              type="button"
              onClick={() =>
                updateFilters({ selectedBreed: null, categoryGroup: 'all', collection: 'all' })
              }
              className="text-[13px] font-semibold text-lapki-accent"
            >
              Все ({visibleCount})
            </button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-4 px-4 py-1">
            {POPULAR_BREEDS.map((b) => {
              const selected = filters.selectedBreed === b.key;
              return (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => {
                    haptic.selection();
                    if ('collection' in b && b.collection) {
                      updateFilters({
                        selectedBreed: selected ? null : b.key,
                        categoryGroup: 'all',
                        collection: selected ? 'all' : b.collection,
                      });
                    } else {
                      updateFilters({
                        selectedBreed: selected ? null : b.key,
                        categoryGroup: selected ? 'all' : b.group,
                        collection: 'all',
                      });
                    }
                  }}
                  className={cn(
                    'shrink-0 w-32 rounded-[22px] p-1.5 flex flex-col gap-2 text-left transition-all active:scale-95',
                    selected
                      ? 'bg-lapki-accentSoft ring-2 ring-lapki-accent shadow-sm'
                      : 'bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] shadow-sm',
                  )}
                >
                  <div className="relative aspect-[4/5] w-full rounded-[16px] overflow-hidden bg-lapki-elevated">
                    <SmartImage src={b.image} alt={b.title} className="w-full h-full" />
                    {selected && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-lapki-accent text-white flex items-center justify-center shadow">
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </div>
                    )}
                  </div>
                  <p className="px-1.5 pb-1 text-[12.5px] font-bold text-lapki-ink leading-tight line-clamp-2">
                    {b.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Compatibility Card linked to Edit Profile Answers */}
        <section className="rounded-[24px] p-4 bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] shadow-glass-card flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-lapki-accentSoft text-lapki-accent shrink-0 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-lapki-ink truncate">
                  Подобрано для вас
                </div>
                <div className="text-[12.5px] text-lapki-muted">По вашим ответам в профиле</div>
              </div>
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded-full bg-lapki-emerald text-white text-[11px] font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Совпадение {matchPercent}%
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-black/[0.05] dark:border-white/[0.08]">
            <span className="text-[12.5px] text-lapki-muted">
              Учтены{' '}
              {profile.housing === 'apartment'
                ? 'квартира'
                : profile.housing === 'house'
                  ? 'частный дом'
                  : 'участок'}{' '}
              и {profile.hasKids ? 'наличие детей' : 'ритм жизни'}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setEditProfileOpen(true);
              }}
              className="shrink-0 text-[13px] font-bold text-lapki-accent"
            >
              Изменить ответы
            </button>
          </div>
        </section>

        {/* Size Chips */}
        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-bold text-lapki-ink">Размер</span>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'any', label: 'Любой' },
                { id: 'small', label: 'Маленький' },
                { id: 'medium', label: 'Средний' },
                { id: 'large', label: 'Крупный' },
              ] as { id: PetSize | 'any'; label: string }[]
            ).map((opt) => {
              const selected = filters.size === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    haptic.selection();
                    updateFilters({ size: opt.id });
                  }}
                  className={cn(
                    'px-4 py-2 rounded-full text-[13.5px] font-semibold flex items-center gap-1.5 transition-all active:scale-95',
                    selected
                      ? 'bg-lapki-accentSoft text-lapki-accent ring-2 ring-lapki-accent'
                      : 'bg-lapki-card text-lapki-ink border border-black/[0.05] dark:border-white/[0.12]',
                  )}
                >
                  {selected && <CheckCircle2 className="w-4 h-4 text-lapki-accent" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Coat Length Chips */}
        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-bold text-lapki-ink">Шерсть</span>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'any', label: 'Любая' },
                { id: 'short', label: 'Короткая' },
                { id: 'medium', label: 'Средняя' },
                { id: 'long', label: 'Длинная' },
              ] as { id: CoatLength | 'any'; label: string }[]
            ).map((opt) => {
              const selected = filters.coat === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    haptic.selection();
                    updateFilters({ coat: opt.id });
                  }}
                  className={cn(
                    'px-4 py-2 rounded-full text-[13.5px] font-semibold flex items-center gap-1.5 transition-all active:scale-95',
                    selected
                      ? 'bg-lapki-accentSoft text-lapki-accent ring-2 ring-lapki-accent'
                      : 'bg-lapki-card text-lapki-ink border border-black/[0.05] dark:border-white/[0.12]',
                  )}
                >
                  {selected && <CheckCircle2 className="w-4 h-4 text-lapki-accent" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Features Multi-Select */}
        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-bold text-lapki-ink">Особенности</span>
          <div className="flex flex-wrap gap-2">
            {['Дружит с детьми', 'Для квартиры'].map((feat) => {
              const selected = filters.features.includes(feat);
              return (
                <button
                  key={feat}
                  type="button"
                  onClick={() => toggleFeature(feat)}
                  className={cn(
                    'px-4 py-2 rounded-full text-[13.5px] font-semibold flex items-center gap-1.5 transition-all active:scale-95',
                    selected
                      ? 'bg-lapki-accentSoft text-lapki-accent ring-2 ring-lapki-accent'
                      : 'bg-lapki-card text-lapki-ink border border-black/[0.05] dark:border-white/[0.12]',
                  )}
                >
                  {selected && <CheckCircle2 className="w-4 h-4 text-lapki-accent" />}
                  <span>{feat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* About Breed Card */}
        {activeBreed && (
          <section className="rounded-[24px] p-4 bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] shadow-glass-card flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Info className="w-5 h-5 text-lapki-accent shrink-0" />
              <h3 className="text-[15px] font-bold text-lapki-ink">О выборе: {activeBreed.title}</h3>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[18px] p-3 bg-lapki-elevated flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-lapki-muted">Уход</span>
                <span className="text-[13px] font-medium text-lapki-ink leading-snug">
                  {activeBreed.care}
                </span>
              </div>
              <div className="rounded-[18px] p-3 bg-lapki-elevated flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-lapki-muted">
                  Сложность содержания
                </span>
                <span className="text-[13px] font-medium text-lapki-ink leading-snug">
                  {activeBreed.difficulty}
                </span>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Bottom Sticky Apply Bar */}
      <aside className="p-4 pb-safe glass-bar border-t border-black/[0.06] dark:border-white/[0.1]">
        <button
          type="button"
          onClick={() => {
            haptic.impact('medium');
            setOpen(false);
            setActiveTab('catalog');
          }}
          className="w-full h-[52px] py-3.5 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-bold text-[15px] shadow-cta-orange flex items-center justify-between px-6 active:scale-[0.98] transition-transform"
        >
          <span>Показать: {pluralizePets(matchedPets.length)}</span>
          <span className="px-2.5 py-0.5 rounded-full bg-black/25 text-[13px] price-numeral">
            {matchedPets.length}
          </span>
        </button>
      </aside>
    </div>
  );
}
