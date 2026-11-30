import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Flame,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { NURSERIES } from '../../data/nurseries';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import { SUPER_ADMIN_TG_ID } from '../../services/accountStorage';
import SmartImage from '../common/SmartImage';
import { formatPrice } from '../../utils/format';
import type { ItemStatus, PetCategory, PetItem } from '../../types';
import { cn } from '../../utils/cn';

const IMAGE_PRESETS = [
  { label: 'Хомяк Хоумлендер', src: './pets/hamster-homelander.jpg' },
  { label: 'Хомяк Старлайт', src: './pets/hamster-starlight.jpg' },
  { label: 'Хомяк Эй-Трейн', src: './pets/hamster-atrain.jpg' },
  { label: 'Хомяк Чёрный Нуар', src: './pets/hamster-blacknoir.jpg' },
  { label: 'Кот Бутчер', src: './pets/cat-butcher.jpg' },
  { label: 'Франц. бульдог', src: './pets/dog-frenchie.jpg' },
  { label: 'Шпиц Зефир', src: './pets/dog-spitz.jpg' },
  { label: 'Бенгал Симба', src: './pets/cat-bengal.jpg' },
  { label: 'Сфинкс', src: './pets/cat-sphynx.jpg' },
  { label: 'Аксолотль', src: './pets/exotic-axolotl.jpg' },
  { label: 'Стартовый бокс', src: './products/starter-box.jpg' },
];

export default function ModeratorPanelSheet() {
  const open = useAppStore((s) => s.isModPanelOpen);
  const setOpen = useAppStore((s) => s.setModPanelOpen);
  const setAdminPanelOpen = useAppStore((s) => s.setAdminPanelOpen);
  const activeTgId = useAppStore((s) => s.activeTgId);
  const rtRoles = useAppStore((s) => s.rtRoles);
  const catalogItems = useAppStore((s) => s.catalogItems);
  const rtCustomItems = useAppStore((s) => s.rtCustomItems);
  const modUpdateItem = useAppStore((s) => s.modUpdateItem);
  const modAddOrEditCustomItem = useAppStore((s) => s.modAddOrEditCustomItem);
  const modDeleteCustomItem = useAppStore((s) => s.modDeleteCustomItem);
  const { haptic } = useTelegram();

  const [tab, setTab] = useState<'edit' | 'add'>('edit');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [oldPriceDraft, setOldPriceDraft] = useState('');
  const [depositDraft, setDepositDraft] = useState('');

  // New item form state
  const [newName, setNewName] = useState('');
  const [newBreed, setNewBreed] = useState('');
  const [newCategory, setNewCategory] = useState<Exclude<PetCategory, 'all'>>('rodents');
  const [newCollection, setNewCollection] = useState<'standard' | 'the_boys'>('standard');
  const [newPrice, setNewPrice] = useState('9500');
  const [newOldPrice, setNewOldPrice] = useState('');
  const [newDeposit, setNewDeposit] = useState('1500');
  const [newCity, setNewCity] = useState('Москва');
  const [newNurseryId, setNewNurseryId] = useState('nursery-vought');
  const [newColor, setNewColor] = useState('Золотистый');
  const [newAge, setNewAge] = useState('2 мес.');
  const [newImage, setNewImage] = useState('./pets/hamster-homelander.jpg');
  const [newDesc, setNewDesc] = useState('');
  const [newFeatured, setNewFeatured] = useState(true);

  useBackButton(open, () => setOpen(false));

  const isAdmin = activeTgId === SUPER_ADMIN_TG_ID || rtRoles[activeTgId] === 'admin';
  const isMod = isAdmin || rtRoles[activeTgId] === 'moderator';

  const customIds = useMemo(() => new Set(rtCustomItems.map((c) => c.id)), [rtCustomItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogItems.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.breed.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [catalogItems, search]);

  if (!open || !isMod) return null;

  const startPriceEdit = (item: PetItem) => {
    setEditingId(item.id);
    setPriceDraft(String(item.price));
    setOldPriceDraft(item.oldPrice ? String(item.oldPrice) : '');
    setDepositDraft(String(item.depositAmount));
  };

  const savePriceEdit = async (id: string) => {
    const price = Number(priceDraft);
    if (!price || price < 0) return;
    const oldPrice = oldPriceDraft.trim() ? Number(oldPriceDraft) : null;
    const depositAmount = depositDraft.trim() ? Number(depositDraft) : Math.round(price * 0.12);
    haptic.notification('success');
    await modUpdateItem({ id, price, oldPrice, depositAmount });
    setEditingId(null);
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(newPrice) || 5000;
    const oldPrice = newOldPrice.trim() ? Number(newOldPrice) : undefined;
    const deposit = Number(newDeposit) || Math.round(price * 0.15);
    const categoryLabelMap: Record<Exclude<PetCategory, 'all'>, string> = {
      dogs: 'Щенки',
      cats: 'Котята',
      birds: 'Птицы',
      rodents: 'Грызуны',
      exotics: 'Экзотика',
      accessories: 'Зоотовары',
    };

    const item: PetItem = {
      id: `custom-${Date.now()}`,
      name: newName.trim() || 'Новый питомец',
      breed: newBreed.trim() || 'Редкая линия',
      category: newCategory,
      categoryLabel: categoryLabelMap[newCategory],
      kind: newCategory === 'accessories' ? 'accessory' : 'pet',
      collection: newCollection,
      status: 'available',
      ageLabel: newAge.trim() || '2.5 мес.',
      ageMonths: 2.5,
      gender: newCategory === 'accessories' ? 'unisex' : 'boy',
      color: newColor.trim() || 'Дизайнерский окрас',
      price,
      ...(oldPrice && oldPrice > price ? { oldPrice } : {}),
      depositAmount: deposit,
      rating: 5.0,
      reviewCount: 1,
      city: newCity,
      district: 'Доставка по РФ',
      nurseryId: newNurseryId,
      image: newImage.trim() || './pets/hamster-homelander.jpg',
      photos: [newImage.trim() || './pets/hamster-homelander.jpg'],
      badge: newCollection === 'the_boys' ? 'Пацаны Live' : 'Новинка',
      badgeVariant: 'amber',
      homeStatus: 'Добавлен модером',
      homeStatusHighlight: true,
      favStatus: 'Новое поступление',
      favStatusTone: 'emerald',
      size: 'small',
      coat: 'short',
      traits: ['Новинка', 'Проверен', 'Для квартиры'],
      description:
        newDesc.trim() || 'Добавлено модератором в реальном времени с полной проверкой питомника.',
      hasVetPassport: newCategory !== 'accessories',
      hasPedigree: newCategory !== 'accessories',
      vetChecked: true,
      vetCheckDate: 'Сегодня',
      hasZooDelivery: true,
      kidFriendly: true,
      otherPetsFriendly: true,
      housingFit: ['apartment', 'house'],
      difficulty: 'Подходит новичкам',
      careHint: 'Базовый бережный уход по рекомендациям питомника',
      vaccinesInfo: 'Осмотр пройден сегодня',
      chipId: `LIVE-${String(Date.now()).slice(-6)}`,
      registrySystem: newCategory === 'accessories' ? 'Лапки Live' : 'РКФ / Vought',
      isFeatured: newFeatured,
      isNew: true,
      createdAt: Date.now(),
      pedigreeFather: 'Линия Live Edition',
      pedigreeTree: [{ relation: 'Линия', name: 'Live Release', title: 'Эксклюзив', club: 'Лапки' }],
      recommendedKitId: newCategory === 'rodents' ? 'kit-terrarium' : 'kit-starter',
    };

    haptic.notification('success');
    await modAddOrEditCustomItem(item);
    setNewName('');
    setNewBreed('');
    setNewDesc('');
    setTab('edit');
  };

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      {/* Header */}
      <header className="h-14 px-4 glass-bar flex items-center justify-between gap-2 shrink-0 pt-safe">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex items-center gap-0.5 text-[15px] font-medium text-lapki-azure -ml-1"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Назад</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-4 h-4 text-lapki-accent shrink-0" />
          <span className="text-[15.5px] font-bold text-lapki-ink truncate">
            Панель Модератора
          </span>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setAdminPanelOpen(true);
            }}
            className="px-2.5 py-1 rounded-full bg-red-500/12 text-red-500 text-[11.5px] font-bold flex items-center gap-1 shrink-0"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Админ</span>
          </button>
        ) : (
          <div className="w-12" />
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-12 flex flex-col gap-4 no-scrollbar">
        {/* Tabs */}
        <div className="p-1 rounded-full bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] flex gap-1">
          <button
            type="button"
            onClick={() => setTab('edit')}
            className={cn(
              'flex-1 py-2.5 rounded-full text-[13px] font-bold transition-all',
              tab === 'edit' ? 'bg-lapki-accent text-white shadow-sm' : 'text-lapki-muted',
            )}
          >
            Цены и товары ({catalogItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('add')}
            className={cn(
              'flex-1 py-2.5 rounded-full text-[13px] font-bold flex items-center justify-center gap-1 transition-all',
              tab === 'add' ? 'bg-lapki-accent text-white shadow-sm' : 'text-lapki-muted',
            )}
          >
            <Plus className="w-4 h-4" />
            <span>Добавить товар</span>
          </button>
        </div>

        {tab === 'edit' ? (
          <>
            <div className="rounded-[20px] bg-lapki-card px-3.5 py-2.5 border border-black/[0.05] dark:border-white/[0.1] flex items-center gap-2">
              <Search className="w-4 h-4 text-lapki-muted shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Найти товар для изменения цены..."
                className="w-full bg-transparent text-[13.5px] text-lapki-ink outline-none"
              />
            </div>

            <div className="flex flex-col gap-2.5">
              {filteredItems.map((item) => {
                const isEditing = editingId === item.id;
                const isCustom = customIds.has(item.id);
                const status: ItemStatus = item.status ?? 'available';

                return (
                  <div
                    key={item.id}
                    className="rounded-[22px] bg-lapki-card p-3 border border-black/[0.04] dark:border-white/[0.08] shadow-sm flex flex-col gap-2.5"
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
                        <div className="flex items-center gap-1.5">
                          <span className="text-[14.5px] font-bold text-lapki-ink truncate">
                            {item.name}
                          </span>
                          {item.isFeatured && (
                            <Star className="w-3.5 h-3.5 text-lapki-accent fill-lapki-accent shrink-0" />
                          )}
                        </div>
                        <div className="text-[12px] text-lapki-muted truncate">{item.breed}</div>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span className="text-[14.5px] font-extrabold text-lapki-accent price-numeral">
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
                        className="px-3 py-1.5 rounded-full bg-lapki-accentSoft text-lapki-accent text-[12px] font-bold shrink-0"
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
                        <span>{item.isFeatured ? 'В начале карусели' : 'В карусель'}</span>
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

                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => void modDeleteCustomItem(item.id)}
                          className="ml-auto px-2.5 py-1 rounded-full bg-red-500/12 text-red-500 text-[11px] font-bold flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Удалить</span>
                        </button>
                      )}
                    </div>

                    {/* Inline Price Editor */}
                    {isEditing && (
                      <div className="p-3 rounded-2xl bg-lapki-elevated flex flex-col gap-2">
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
                              placeholder="Нет"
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
                        <button
                          type="button"
                          onClick={() => void savePriceEdit(item.id)}
                          className="w-full py-2.5 rounded-full bg-lapki-accent text-white text-[13px] font-bold flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>Применить цену в реальном времени</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          /* Add New Product Form */
          <form
            onSubmit={handleAddItem}
            className="rounded-[24px] bg-lapki-card p-4 border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3"
          >
            <h2 className="text-[17px] font-bold text-lapki-ink">Новый товар в реальном времени</h2>

            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Название (напр. Солдатик-Хамстер)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-lapki-elevated text-[14px] text-lapki-ink outline-none"
            />

            <input
              type="text"
              required
              value={newBreed}
              onChange={(e) => setNewBreed(e.target.value)}
              placeholder="Порода или подзаголовок"
              className="w-full px-3.5 py-2.5 rounded-xl bg-lapki-elevated text-[14px] text-lapki-ink outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as Exclude<PetCategory, 'all'>)
                }
                className="px-3 py-2.5 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none"
              >
                <option value="rodents">Грызуны</option>
                <option value="cats">Котята / Кошки</option>
                <option value="dogs">Щенки / Собаки</option>
                <option value="birds">Птицы</option>
                <option value="exotics">Экзотика</option>
                <option value="accessories">Зоотовар</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  setNewCollection((c) => (c === 'the_boys' ? 'standard' : 'the_boys'))
                }
                className={cn(
                  'px-3 py-2.5 rounded-xl text-[13px] font-bold flex items-center justify-center gap-1',
                  newCollection === 'the_boys'
                    ? 'bg-lapki-accent text-white'
                    : 'bg-lapki-elevated text-lapki-muted',
                )}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{newCollection === 'the_boys' ? 'Серия Пацаны' : 'Обычная серия'}</span>
              </button>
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
                placeholder="Возраст (2 мес.)"
                className="px-3 py-2.5 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none"
              />
              <input
                type="text"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                placeholder="Окрас / цвет"
                className="px-3 py-2.5 rounded-xl bg-lapki-elevated text-[13px] text-lapki-ink outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11.5px] font-semibold text-lapki-muted">
                Фото (URL или быстрый пресет)
              </span>
              <input
                type="text"
                value={newImage}
                onChange={(e) => setNewImage(e.target.value)}
                placeholder="./pets/hamster-homelander.jpg или https://..."
                className="w-full px-3 py-2 rounded-xl bg-lapki-elevated text-[12.5px] text-lapki-ink outline-none"
              />
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
                {IMAGE_PRESETS.map((p) => (
                  <button
                    key={p.src}
                    type="button"
                    onClick={() => setNewImage(p.src)}
                    className={cn(
                      'shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border',
                      newImage === p.src
                        ? 'bg-lapki-accent text-white border-lapki-accent'
                        : 'bg-lapki-elevated text-lapki-muted border-transparent',
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Краткое описание..."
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
                  'w-10 h-6 rounded-full p-0.5 flex items-center',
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
              <Plus className="w-4 h-4" />
              <span>Опубликовать в реальном времени</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
