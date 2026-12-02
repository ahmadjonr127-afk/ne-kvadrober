import { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Flame,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { NURSERIES } from '../../data/nurseries';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import SmartImage from '../common/SmartImage';
import { formatPrice } from '../../utils/format';
import type { ItemStatus, PetCategory, PetCollection, PetItem } from '../../types';
import { cn } from '../../utils/cn';

const IMAGE_PRESETS = [
  { label: 'Хайзенберг (BB)', src: './pets/bb-walter.jpg' },
  { label: 'Пинкман (BB)', src: './pets/bb-jesse.jpg' },
  { label: 'Сол Гудман (BB)', src: './pets/bb-saul.jpg' },
  { label: 'Фредди (FNAF)', src: './pets/fnaf-freddy.jpg' },
  { label: 'Фокси (FNAF)', src: './pets/fnaf-foxy.jpg' },
  { label: 'Бонни (FNAF)', src: './pets/fnaf-bonnie.jpg' },
  { label: 'Годзё (JJK)', src: './pets/cat-gojo.jpg' },
  { label: 'Сукуна (JJK)', src: './pets/dog-sukuna.jpg' },
  { label: 'Нанами (JJK)', src: './pets/dog-nanami.jpg' },
  { label: 'Огурчик Рик', src: './pets/exotic-picklerick.jpg' },
  { label: 'Хоумлендер', src: './pets/hamster-homelander.jpg' },
  { label: 'Эй-Трейн', src: './pets/hamster-atrain.jpg' },
  { label: 'Чёрный Нуар', src: './pets/hamster-blacknoir.jpg' },
  { label: 'Старлайт', src: './pets/hamster-starlight.jpg' },
  { label: 'Королева Мэйв', src: './pets/hamster-maeve.jpg' },
  { label: 'Глубокий', src: './pets/hamster-deep.jpg' },
  { label: 'Прозрачный', src: './pets/hamster-translucent.jpg' },
  { label: 'Кот Бутчер', src: './pets/cat-butcher.jpg' },
  { label: 'Бульдог Бруно', src: './pets/dog-frenchie.jpg' },
  { label: 'Шпиц Зефир', src: './pets/dog-spitz.jpg' },
  { label: 'Бенгал Симба', src: './pets/cat-bengal.jpg' },
  { label: 'Сфинкс', src: './pets/cat-sphynx.jpg' },
  { label: 'Аксолотль', src: './pets/exotic-axolotl.jpg' },
  { label: 'Бокс «Первый дом»', src: './products/starter-box.jpg' },
  { label: 'Переноска AeroPro', src: './products/aero-carrier.jpg' },
  { label: 'Лежанка Nordic', src: './products/nordic-nest.jpg' },
  { label: 'Био-террариум', src: './products/bioterrarium.jpg' },
];

type CatalogFilter = 'all' | 'available' | 'reserved' | 'hidden' | 'featured' | 'modified';

const COLLECTION_OPTIONS: { id: PetCollection; label: string }[] = [
  { id: 'standard', label: 'Обычная' },
  { id: 'breaking_bad', label: 'Во все тяжкие' },
  { id: 'fnaf', label: 'FNAF' },
  { id: 'the_boys', label: 'Пацаны' },
  { id: 'jjk', label: 'Магическая битва' },
  { id: 'rick_morty', label: 'Рик и Морти' },
];

const COLLECTION_BADGES: Record<PetCollection, string> = {
  standard: 'Стандарт',
  breaking_bad: 'BB',
  fnaf: 'FNAF',
  the_boys: 'Пацаны',
  jjk: 'JJK',
  rick_morty: 'C-137',
};

export default function CatalogModerationView() {
  const catalogItems = useAppStore((s) => s.catalogItems);
  const rtCustomItems = useAppStore((s) => s.rtCustomItems);
  const rtOverrides = useAppStore((s) => s.rtOverrides);
  const modUpdateItem = useAppStore((s) => s.modUpdateItem);
  const modAddOrEditCustomItem = useAppStore((s) => s.modAddOrEditCustomItem);
  const modDeleteCustomItem = useAppStore((s) => s.modDeleteCustomItem);
  const modResetOverride = useAppStore((s) => s.modResetOverride);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic } = useTelegram();

  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [search, setSearch] = useState('');

  // Inline quick price/status editor
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [oldPriceDraft, setOldPriceDraft] = useState('');
  const [depositDraft, setDepositDraft] = useState('');
  const [homeStatusDraft, setHomeStatusDraft] = useState('');

  // Custom item create/edit form state
  const [editingCustomItem, setEditingCustomItem] = useState<PetItem | null>(null);
  const [newName, setNewName] = useState('');
  const [newBreed, setNewBreed] = useState('');
  const [newCategory, setNewCategory] = useState<Exclude<PetCategory, 'all'>>('cats');
  const [newCollection, setNewCollection] = useState<PetCollection>('jjk');
  const [newPrice, setNewPrice] = useState('14900');
  const [newOldPrice, setNewOldPrice] = useState('');
  const [newDeposit, setNewDeposit] = useState('2500');
  const [newCity, setNewCity] = useState('Москва');
  const [newNurseryId, setNewNurseryId] = useState('nursery-jujutsu');
  const [newColor, setNewColor] = useState('Эксклюзивный окрас');
  const [newAge, setNewAge] = useState('3 мес.');
  const [newImage, setNewImage] = useState('./pets/cat-gojo.jpg');
  const [newDesc, setNewDesc] = useState('');
  const [newFeatured, setNewFeatured] = useState(true);

  const customIds = useMemo(() => new Set(rtCustomItems.map((c) => c.id)), [rtCustomItems]);

  const counts = useMemo(() => {
    let available = 0;
    let reserved = 0;
    let hidden = 0;
    let featured = 0;
    let modified = 0;
    for (const item of catalogItems) {
      const st = item.status ?? 'available';
      if (st === 'available') available += 1;
      else if (st === 'reserved') reserved += 1;
      else if (st === 'hidden') hidden += 1;
      if (item.isFeatured) featured += 1;
      if (customIds.has(item.id) || Boolean(rtOverrides[item.id])) modified += 1;
    }
    return { all: catalogItems.length, available, reserved, hidden, featured, modified };
  }, [catalogItems, customIds, rtOverrides]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogItems.filter((p) => {
      const st = p.status ?? 'available';
      if (filter === 'available' && st !== 'available') return false;
      if (filter === 'reserved' && st !== 'reserved') return false;
      if (filter === 'hidden' && st !== 'hidden') return false;
      if (filter === 'featured' && !p.isFeatured) return false;
      if (filter === 'modified' && !customIds.has(p.id) && !rtOverrides[p.id]) return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.breed.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [catalogItems, filter, search, customIds, rtOverrides]);

  const resetForm = () => {
    setEditingCustomItem(null);
    setNewName('');
    setNewBreed('');
    setNewCategory('cats');
    setNewCollection('jjk');
    setNewPrice('14900');
    setNewOldPrice('');
    setNewDeposit('2500');
    setNewCity('Москва');
    setNewNurseryId('nursery-jujutsu');
    setNewColor('Эксклюзивный окрас');
    setNewAge('3 мес.');
    setNewImage('./pets/cat-gojo.jpg');
    setNewDesc('');
    setNewFeatured(true);
  };

  const openEditCustomForm = (item: PetItem) => {
    setEditingCustomItem(item);
    setNewName(item.name);
    setNewBreed(item.breed);
    setNewCategory(item.category);
    setNewCollection(item.collection ?? 'standard');
    setNewPrice(String(item.price));
    setNewOldPrice(item.oldPrice ? String(item.oldPrice) : '');
    setNewDeposit(String(item.depositAmount));
    setNewCity(item.city);
    setNewNurseryId(item.nurseryId);
    setNewColor(item.color);
    setNewAge(item.ageLabel);
    setNewImage(item.image);
    setNewDesc(item.description);
    setNewFeatured(Boolean(item.isFeatured));
    setMode('form');
  };

  const startPriceEdit = (item: PetItem) => {
    setEditingId(item.id);
    setPriceDraft(String(item.price));
    setOldPriceDraft(item.oldPrice ? String(item.oldPrice) : '');
    setDepositDraft(String(item.depositAmount));
    setHomeStatusDraft(item.homeStatus);
  };

  const savePriceEdit = async (id: string) => {
    const price = Math.round(Number(priceDraft));
    if (!Number.isFinite(price) || price <= 0) {
      showToast('Укажите корректную цену больше 0 ₽', 'warning');
      return;
    }
    const parsedOld = oldPriceDraft.trim() ? Math.round(Number(oldPriceDraft)) : null;
    if (parsedOld !== null && (!Number.isFinite(parsedOld) || parsedOld <= price)) {
      showToast('Старая цена должна быть выше новой цены (или оставьте пустой)', 'warning');
      return;
    }
    const depositAmount = depositDraft.trim()
      ? Math.round(Number(depositDraft))
      : Math.round(price * 0.12);
    if (!Number.isFinite(depositAmount) || depositAmount < 0 || depositAmount > price) {
      showToast('Задаток не может быть меньше 0 или больше цены', 'warning');
      return;
    }

    haptic.notification('success');
    await modUpdateItem({
      id,
      price,
      oldPrice: parsedOld,
      depositAmount,
      ...(homeStatusDraft.trim() ? { homeStatus: homeStatusDraft.trim() } : {}),
    });
    setEditingId(null);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Math.round(Number(newPrice));
    if (!Number.isFinite(price) || price <= 0) {
      showToast('Введите корректную цену больше 0 ₽', 'warning');
      return;
    }
    const oldPrice = newOldPrice.trim() ? Math.round(Number(newOldPrice)) : undefined;
    if (oldPrice !== undefined && oldPrice <= price) {
      showToast('Старая цена для скидки должна быть больше основной цены', 'warning');
      return;
    }
    const deposit = Math.round(Number(newDeposit) || Math.round(price * 0.15));
    if (deposit < 0 || deposit > price) {
      showToast('Задаток должен быть от 0 до цены товара', 'warning');
      return;
    }

    const categoryLabelMap: Record<Exclude<PetCategory, 'all'>, string> = {
      dogs: 'Щенки',
      cats: 'Котята',
      birds: 'Птицы',
      rodents: 'Грызуны',
      exotics: 'Экзотика',
      accessories: 'Зоотовары',
    };

    const badgeByCollection: Record<PetCollection, string> = {
      standard: 'Новинка',
      breaking_bad: 'Во все тяжкие',
      fnaf: 'FNAF Edition',
      the_boys: 'Пацаны Live',
      jjk: 'Магическая битва',
      rick_morty: 'Рик и Морти',
    };

    const img = newImage.trim() || './pets/cat-gojo.jpg';
    const base = editingCustomItem;

    const item: PetItem = {
      ...(base ?? {}),
      id: base?.id ?? `custom-${Date.now()}`,
      name: newName.trim() || 'Новый питомец',
      breed: newBreed.trim() || 'Редкая линия',
      category: newCategory,
      categoryLabel: categoryLabelMap[newCategory],
      kind: newCategory === 'accessories' ? 'accessory' : 'pet',
      collection: newCollection,
      status: base?.status ?? 'available',
      ageLabel: newAge.trim() || '2.5 мес.',
      ageMonths: base?.ageMonths ?? 2.5,
      gender: newCategory === 'accessories' ? 'unisex' : (base?.gender ?? 'boy'),
      color: newColor.trim() || 'Дизайнерский окрас',
      price,
      oldPrice,
      depositAmount: deposit,
      rating: base?.rating ?? 5.0,
      reviewCount: base?.reviewCount ?? 1,
      city: newCity,
      district: base?.district ?? 'Доставка по РФ',
      nurseryId: newNurseryId,
      image: img,
      photos: [img],
      badge: badgeByCollection[newCollection],
      badgeVariant: newCollection === 'jjk' ? 'azure' : newCollection === 'rick_morty' ? 'emerald' : 'amber',
      homeStatus: base?.homeStatus ?? 'Новое поступление',
      homeStatusHighlight: true,
      favStatus: base?.favStatus ?? 'Доступен в каталоге',
      favStatusTone: 'emerald',
      size: base?.size ?? 'small',
      coat: base?.coat ?? 'short',
      traits: base?.traits ?? ['Новинка', 'Проверен', 'Для квартиры'],
      description:
        newDesc.trim() ||
        'Опубликовано через панель управления в реальном времени с полной проверкой питомника.',
      hasVetPassport: newCategory !== 'accessories',
      hasPedigree: newCategory !== 'accessories',
      vetChecked: true,
      vetCheckDate: 'Сегодня',
      hasZooDelivery: true,
      kidFriendly: base?.kidFriendly ?? true,
      otherPetsFriendly: base?.otherPetsFriendly ?? true,
      housingFit: base?.housingFit ?? ['apartment', 'house'],
      difficulty: base?.difficulty ?? 'Подходит новичкам',
      careHint: base?.careHint ?? 'Бережный уход по рекомендациям питомника',
      vaccinesInfo: base?.vaccinesInfo ?? 'Осмотр пройден сегодня',
      chipId: base?.chipId ?? `LIVE-${String(Date.now()).slice(-6)}`,
      registrySystem: newCategory === 'accessories' ? 'Лапки Live' : 'РКФ / Live',
      isFeatured: newFeatured,
      isNew: true,
      createdAt: base?.createdAt ?? Date.now(),
      pedigreeFather: base?.pedigreeFather ?? 'Линия Live Edition',
      pedigreeTree: base?.pedigreeTree ?? [
        { relation: 'Линия', name: 'Live Release', title: 'Эксклюзив', club: 'Лапки' },
      ],
      recommendedKitId:
        newCategory === 'rodents' || newCategory === 'exotics' ? 'kit-terrarium' : 'kit-starter',
    };

    haptic.notification('success');
    await modAddOrEditCustomItem(item);
    resetForm();
    setMode('list');
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Sub-navigation Pill */}
      <div className="p-1 rounded-full bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] flex gap-1">
        <button
          type="button"
          onClick={() => setMode('list')}
          className={cn(
            'flex-1 py-2 rounded-full text-[12.5px] font-bold transition-all',
            mode === 'list' ? 'bg-lapki-accent text-white shadow-sm' : 'text-lapki-muted',
          )}
        >
          Каталог и цены ({catalogItems.length})
        </button>
        <button
          type="button"
          onClick={() => {
            if (mode === 'form' && editingCustomItem) {
              resetForm();
            }
            setMode('form');
          }}
          className={cn(
            'flex-1 py-2 rounded-full text-[12.5px] font-bold flex items-center justify-center gap-1 transition-all',
            mode === 'form' ? 'bg-lapki-accent text-white shadow-sm' : 'text-lapki-muted',
          )}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{editingCustomItem ? 'Редактирование' : 'Добавить товар'}</span>
        </button>
      </div>

      {mode === 'list' ? (
        <>
          {/* Search */}
          <div className="rounded-[20px] bg-lapki-card px-3.5 py-2.5 border border-black/[0.05] dark:border-white/[0.1] flex items-center gap-2">
            <Search className="w-4 h-4 text-lapki-muted shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Найти по имени, породе, ID..."
              className="w-full bg-transparent text-[13.5px] text-lapki-ink outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="w-6 h-6 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-muted shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter Chips */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {(
              [
                { id: 'all', label: `Все (${counts.all})` },
                { id: 'available', label: `В наличии (${counts.available})` },
                { id: 'featured', label: `В карусели (${counts.featured})` },
                { id: 'reserved', label: `Резерв (${counts.reserved})` },
                { id: 'hidden', label: `Скрытые (${counts.hidden})` },
                { id: 'modified', label: `Правки (${counts.modified})` },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={cn(
                  'shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-bold transition-all',
                  filter === chip.id
                    ? 'bg-lapki-ink text-lapki-card dark:bg-white dark:text-black'
                    : 'bg-lapki-card text-lapki-muted border border-black/[0.04] dark:border-white/[0.08]',
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Items List */}
          {filteredItems.length === 0 ? (
            <div className="rounded-[22px] bg-lapki-card p-6 text-center text-[13px] text-lapki-muted border border-black/[0.04] dark:border-white/[0.08]">
              Нет позиций по выбранному фильтру
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredItems.map((item) => {
                const isEditing = editingId === item.id;
                const isCustom = customIds.has(item.id);
                const hasOverride = Boolean(rtOverrides[item.id]);
                const status: ItemStatus = item.status ?? 'available';

                return (
                  <div
                    key={item.id}
                    className={cn(
                      'rounded-[22px] bg-lapki-card p-3 border shadow-sm flex flex-col gap-2.5',
                      status === 'hidden'
                        ? 'opacity-65 border-black/[0.08] dark:border-white/[0.14]'
                        : status === 'reserved'
                          ? 'border-amber-500/35'
                          : 'border-black/[0.04] dark:border-white/[0.08]',
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-lapki-elevated">
                        <SmartImage
                          src={item.image}
                          alt={item.name}
                          category={item.category}
                          className="w-full h-full"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[14px] font-bold text-lapki-ink truncate">
                            {item.name}
                          </span>
                          {item.isFeatured && (
                            <Star className="w-3.5 h-3.5 text-lapki-accent fill-lapki-accent shrink-0" />
                          )}
                          {item.collection && item.collection !== 'standard' && (
                            <span className="px-1.5 py-0.5 rounded bg-lapki-azureSoft text-lapki-azure text-[9.5px] font-bold">
                              {COLLECTION_BADGES[item.collection]}
                            </span>
                          )}
                          {isCustom && (
                            <span className="px-1.5 py-0.5 rounded bg-lapki-emeraldSoft text-lapki-emerald text-[9.5px] font-bold">
                              СВОЙ
                            </span>
                          )}
                          {!isCustom && hasOverride && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[9.5px] font-bold">
                              ПРАВКА
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-lapki-muted truncate">{item.breed}</div>
                        <div className="flex items-baseline gap-1.5 mt-0.5 flex-wrap">
                          <span className="text-[14px] font-extrabold text-lapki-accent price-numeral">
                            {formatPrice(item.price)}
                          </span>
                          {item.oldPrice && item.oldPrice > item.price && (
                            <span className="text-[11px] text-lapki-subtle line-through price-numeral">
                              {formatPrice(item.oldPrice)}
                            </span>
                          )}
                          <span className="text-[11px] text-lapki-muted price-numeral">
                            • задаток {formatPrice(item.depositAmount)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingId(null) : startPriceEdit(item))}
                        className={cn(
                          'px-3 py-1.5 rounded-full text-[12px] font-bold shrink-0',
                          isEditing
                            ? 'bg-lapki-elevated text-lapki-ink'
                            : 'bg-lapki-accentSoft text-lapki-accent',
                        )}
                      >
                        {isEditing ? 'Отмена' : 'Цена'}
                      </button>
                    </div>

                    {/* Quick Status & Carousel Controls */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() =>
                          void modUpdateItem({ id: item.id, isFeatured: !item.isFeatured })
                        }
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1',
                          item.isFeatured
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            : 'bg-lapki-elevated text-lapki-muted',
                        )}
                      >
                        <Star className="w-3 h-3" />
                        <span>{item.isFeatured ? 'В карусели' : 'В карусель'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void modUpdateItem({
                            id: item.id,
                            status: status === 'available' ? 'reserved' : 'available',
                          })
                        }
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-bold',
                          status === 'reserved'
                            ? 'bg-amber-500 text-white'
                            : 'bg-lapki-emeraldSoft text-lapki-emerald',
                        )}
                      >
                        {status === 'reserved' ? 'В резерве' : 'В наличии'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void modUpdateItem({
                            id: item.id,
                            status: status === 'hidden' ? 'available' : 'hidden',
                          })
                        }
                        className="px-2.5 py-1 rounded-full bg-lapki-elevated text-[11px] font-semibold text-lapki-muted flex items-center gap-1"
                      >
                        {status === 'hidden' ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                        <span>{status === 'hidden' ? 'Показать' : 'Скрыть'}</span>
                      </button>

                      {!isCustom && hasOverride && (
                        <button
                          type="button"
                          onClick={() => void modResetOverride(item.id)}
                          className="ml-auto px-2.5 py-1 rounded-full bg-lapki-elevated text-lapki-ink text-[11px] font-semibold flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Сброс</span>
                        </button>
                      )}

                      {isCustom && (
                        <div className="ml-auto flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCustomForm(item)}
                            className="px-2.5 py-1 rounded-full bg-lapki-azureSoft text-lapki-azure text-[11px] font-bold flex items-center gap-1"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Карточка</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void modDeleteCustomItem(item.id)}
                            className="px-2.5 py-1 rounded-full bg-red-500/12 text-red-500 text-[11px] font-bold flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Удалить</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Inline Price & Label Editor */}
                    {isEditing && (
                      <div className="p-3 rounded-2xl bg-lapki-elevated flex flex-col gap-2.5">
                        <div className="grid grid-cols-3 gap-2">
                          <label className="text-[11px] text-lapki-muted font-semibold">
                            Цена ₽
                            <input
                              type="number"
                              value={priceDraft}
                              onChange={(e) => setPriceDraft(e.target.value)}
                              className="mt-1 w-full px-2.5 py-2 rounded-xl bg-lapki-card text-[13px] font-bold text-lapki-ink price-numeral outline-none"
                            />
                          </label>
                          <label className="text-[11px] text-lapki-muted font-semibold">
                            Старая ₽
                            <input
                              type="number"
                              value={oldPriceDraft}
                              placeholder="Без скидки"
                              onChange={(e) => setOldPriceDraft(e.target.value)}
                              className="mt-1 w-full px-2.5 py-2 rounded-xl bg-lapki-card text-[13px] text-lapki-ink price-numeral outline-none"
                            />
                          </label>
                          <label className="text-[11px] text-lapki-muted font-semibold">
                            Задаток ₽
                            <input
                              type="number"
                              value={depositDraft}
                              onChange={(e) => setDepositDraft(e.target.value)}
                              className="mt-1 w-full px-2.5 py-2 rounded-xl bg-lapki-card text-[13px] text-lapki-ink price-numeral outline-none"
                            />
                          </label>
                        </div>

                        <label className="text-[11px] text-lapki-muted font-semibold">
                          Короткий статус на карточке
                          <input
                            type="text"
                            value={homeStatusDraft}
                            onChange={(e) => setHomeStatusDraft(e.target.value)}
                            placeholder="Например: Хит недели"
                            className="mt-1 w-full px-2.5 py-2 rounded-xl bg-lapki-card text-[12.5px] font-medium text-lapki-ink outline-none"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => void savePriceEdit(item.id)}
                          className="w-full py-2.5 rounded-full bg-lapki-accent text-white text-[13px] font-bold flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>Применить в реальном времени</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Add / Edit Custom Product Form */
        <form
          onSubmit={handleSubmitForm}
          className="rounded-[24px] bg-lapki-card p-4 border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16.5px] font-bold text-lapki-ink">
              {editingCustomItem
                ? `Редактирование: ${editingCustomItem.name}`
                : 'Новый товар в реальном времени'}
            </h2>
            {editingCustomItem && (
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setMode('list');
                }}
                className="text-[12px] font-semibold text-lapki-muted"
              >
                Отмена
              </button>
            )}
          </div>

          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Название (напр. Тогэ Инумаки JJK)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-lapki-elevated text-[13.5px] text-lapki-ink outline-none"
          />

          <input
            type="text"
            required
            value={newBreed}
            onChange={(e) => setNewBreed(e.target.value)}
            placeholder="Порода и костюм (напр. Сиба-ину • Магическая битва)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-lapki-elevated text-[13.5px] text-lapki-ink outline-none"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as Exclude<PetCategory, 'all'>)}
              className="px-3 py-2.5 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none"
            >
              <option value="cats">Котята / Кошки</option>
              <option value="dogs">Щенки / Собаки</option>
              <option value="rodents">Грызуны</option>
              <option value="birds">Птицы</option>
              <option value="exotics">Экзотика</option>
              <option value="accessories">Зоотовар</option>
            </select>

            <select
              value={newCollection}
              onChange={(e) => setNewCollection(e.target.value as PetCollection)}
              className="px-3 py-2.5 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none"
            >
              {COLLECTION_OPTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  Серия: {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="text-[11px] font-semibold text-lapki-muted">
              Цена ₽
              <input
                type="number"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-lapki-elevated text-[13.5px] font-bold text-lapki-ink price-numeral outline-none"
              />
            </label>
            <label className="text-[11px] font-semibold text-lapki-muted">
              Старая ₽
              <input
                type="number"
                value={newOldPrice}
                placeholder="Опц."
                onChange={(e) => setNewOldPrice(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-lapki-elevated text-[13.5px] text-lapki-ink price-numeral outline-none"
              />
            </label>
            <label className="text-[11px] font-semibold text-lapki-muted">
              Задаток ₽
              <input
                type="number"
                value={newDeposit}
                onChange={(e) => setNewDeposit(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-lapki-elevated text-[13.5px] text-lapki-ink price-numeral outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none"
            >
              <option value="Москва">Москва</option>
              <option value="Санкт-Петербург">Санкт-Петербург</option>
              <option value="Казань">Казань</option>
              <option value="Екатеринбург">Екатеринбург</option>
            </select>

            <select
              value={newNurseryId}
              onChange={(e) => setNewNurseryId(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none"
            >
              {NURSERIES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={newAge}
              onChange={(e) => setNewAge(e.target.value)}
              placeholder="Возраст (2.5 мес.)"
              className="px-3 py-2.5 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none"
            />
            <input
              type="text"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              placeholder="Окрас / стиль"
              className="px-3 py-2.5 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none"
            />
          </div>

          {/* Photo Picker with Visual Thumbnails */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-semibold text-lapki-muted">
                Фото (URL или выбор пресета)
              </span>
              <span className="text-[11px] font-semibold text-lapki-accent flex items-center gap-1">
                {newCollection === 'the_boys' ? (
                  <Flame className="w-3 h-3" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                Превью
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-lapki-elevated shrink-0 border border-black/[0.06] dark:border-white/[0.12]">
                <SmartImage
                  src={newImage}
                  alt="Предпросмотр"
                  category={newCategory}
                  className="w-full h-full"
                />
              </div>
              <input
                type="text"
                value={newImage}
                onChange={(e) => setNewImage(e.target.value)}
                placeholder="./pets/cat-gojo.jpg или https://..."
                className="flex-1 px-3 py-2.5 rounded-xl bg-lapki-elevated text-[12.5px] text-lapki-ink outline-none"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
              {IMAGE_PRESETS.map((p) => {
                const selected = newImage === p.src;
                return (
                  <button
                    key={p.src}
                    type="button"
                    onClick={() => setNewImage(p.src)}
                    className={cn(
                      'shrink-0 w-16 rounded-2xl p-1 flex flex-col items-center gap-1 border transition-all',
                      selected
                        ? 'bg-lapki-accentSoft border-lapki-accent'
                        : 'bg-lapki-elevated border-transparent',
                    )}
                  >
                    <div className="w-14 h-12 rounded-xl overflow-hidden bg-lapki-card">
                      <SmartImage src={p.src} alt={p.label} className="w-full h-full" />
                    </div>
                    <span className="text-[9.5px] font-bold text-lapki-ink truncate w-full text-center">
                      {p.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Описание питомца и комплектации костюма..."
            className="w-full p-3 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none resize-none"
          />

          <button
            type="button"
            onClick={() => setNewFeatured((v) => !v)}
            className="flex items-center justify-between p-3 rounded-xl bg-lapki-elevated text-left"
          >
            <span className="text-[13px] font-semibold text-lapki-ink">
              Закрепить в начале бесконечной карусели
            </span>
            <span
              className={cn(
                'w-10 h-6 rounded-full p-0.5 flex items-center transition-colors',
                newFeatured ? 'bg-lapki-accent justify-end' : 'bg-lapki-card justify-start',
              )}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </span>
          </button>

          <button
            type="submit"
            className="w-full h-12 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-bold text-[14.5px] shadow-cta-orange flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Check className="w-4 h-4" />
            <span>
              {editingCustomItem
                ? 'Сохранить изменения карточки'
                : 'Опубликовать в реальном времени'}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}
