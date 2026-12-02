import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CreditCard,
  Flame,
  Gem,
  Lock,
  MapPin,
  MessageSquare,
  Minus,
  PackagePlus,
  Phone,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Truck,
} from 'lucide-react';
import { ADDON_KITS } from '../data/pets';
import { getNurseryById } from '../data/nurseries';
import { useAppStore } from '../store/useAppStore';
import { useTelegram } from '../hooks/useTelegram';
import SmartImage from '../components/common/SmartImage';
import {
  formatPhone,
  formatPrice,
  formatStars,
  formatTon,
  isValidAddress,
  isValidPhone,
  pluralizeItems,
} from '../utils/format';
import type { BookingFormat, BookingPaymentMethod } from '../types';
import { cn } from '../utils/cn';

function buildDynamicDateOptions() {
  const formatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
  const weekdayFmt = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' });
  return [0, 1, 2, 3].map((offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const top =
      offset === 0
        ? 'Сегодня'
        : offset === 1
          ? 'Завтра'
          : weekdayFmt.format(d).replace('.', '');
    const main = formatter.format(d).replace('.', '');
    return { top: top.charAt(0).toUpperCase() + top.slice(1), main };
  });
}

const TIME_SLOTS = ['14:00 – 16:00', '16:00 – 18:00', '18:00 – 20:00'];

export default function CartPage() {
  const catalogItems = useAppStore((s) => s.catalogItems);
  const cartItems = useAppStore((s) => s.cartItems);
  const removeFromCart = useAppStore((s) => s.removeFromCart);
  const setCartQuantity = useAppStore((s) => s.setCartQuantity);
  const toggleCartItemSelected = useAppStore((s) => s.toggleCartItemSelected);
  const toggleCartItemKit = useAppStore((s) => s.toggleCartItemKit);
  const clearCart = useAppStore((s) => s.clearCart);
  const checkoutCart = useAppStore((s) => s.checkoutCart);
  const openPetDetail = useAppStore((s) => s.openPetDetail);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const openSearchWithQuery = useAppStore((s) => s.openSearchWithQuery);
  const showToast = useAppStore((s) => s.showToast);
  const profile = useAppStore((s) => s.profile);
  const { haptic } = useTelegram();

  const dateOptions = useMemo(() => buildDynamicDateOptions(), []);
  const [format, setFormat] = useState<BookingFormat>('delivery');
  const [dateIdx, setDateIdx] = useState(1);
  const [timeSlot, setTimeSlot] = useState('16:00 – 18:00');
  const [paymentMethod, setPaymentMethod] = useState<BookingPaymentMethod>('tg_pay');
  const [addressDraft, setAddressDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const address = addressDraft ?? (profile.address || '');
  const rawProfilePhone =
    profile.phone === '+7 (999) 000-00-00' ? '' : (profile.phone || '');
  const phone = phoneDraft ?? rawProfilePhone;

  const resolvedRows = useMemo(
    () =>
      cartItems
        .map((ci) => {
          const pet = catalogItems.find((p) => p.id === ci.petId && p.status !== 'hidden');
          if (!pet) return null;
          const kit = ADDON_KITS.find((k) => k.id === pet.recommendedKitId) ?? ADDON_KITS[0]!;
          const nursery = getNurseryById(pet.nurseryId);
          return { ci, pet, kit, nursery };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [cartItems, catalogItems],
  );

  const selectableRows = resolvedRows.filter((r) => r.pet.status !== 'reserved');
  const selectedRows = selectableRows.filter((r) => r.ci.selected);
  const selectedQty = selectedRows.reduce((s, r) => s + r.ci.quantity, 0);
  const allSelected = selectableRows.length > 0 && selectedRows.length === selectableRows.length;

  const subtotal = selectedRows.reduce((sum, r) => {
    const kitPrice = r.ci.includeKit && r.pet.kind !== 'accessory' ? r.kit.price : 0;
    return sum + r.pet.price * r.ci.quantity + kitPrice;
  }, 0);

  const deliveryFee = selectedRows.length > 0 && format === 'delivery' ? 2500 : 0;
  const dueNow =
    selectedRows.reduce((sum, r) => sum + r.pet.depositAmount * r.ci.quantity, 0) + deliveryFee;

  const isAddressOk = isValidAddress(address);
  const isPhoneOk = isValidPhone(phone);
  const isFormComplete = selectedRows.length > 0 && isAddressOk && isPhoneOk;

  const handleCheckout = () => {
    if (selectedRows.length === 0 || isSubmitting) return;
    if (!isAddressOk) {
      haptic.notification('warning');
      showToast('Укажите полный адрес доставки или проживания', 'warning');
      return;
    }
    if (!isPhoneOk) {
      haptic.notification('warning');
      showToast('Введите корректный номер телефона (+7 ...)', 'warning');
      return;
    }
    setIsSubmitting(true);
    haptic.notification('success');
    const selectedDate = dateOptions[dateIdx] ?? dateOptions[0]!;
    checkoutCart({
      format,
      dateLabel: `${selectedDate.top}, ${selectedDate.main}`,
      timeSlot,
      address: address.trim(),
      phone: phone.trim(),
      comment: comment.trim(),
      paymentMethod,
    });
    setIsSubmitting(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleAllSelected = () => {
    haptic.selection();
    selectableRows.forEach((r) => {
      if (allSelected && r.ci.selected) {
        toggleCartItemSelected(r.pet.id);
      } else if (!allSelected && !r.ci.selected) {
        toggleCartItemSelected(r.pet.id);
      }
    });
  };

  return (
    <div className="px-4 pt-3 pb-36 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-[24px] font-bold tracking-tight text-lapki-ink">Корзина</h1>
          <div className="text-[12.5px] font-medium text-lapki-muted mt-0.5">
            {resolvedRows.length > 0
              ? `Выбрано: ${pluralizeItems(selectedQty)}`
              : 'Готовы к безопасному оформлению'}
          </div>
        </div>

        {resolvedRows.length > 0 && (
          <button
            type="button"
            onClick={() => {
              haptic.selection();
              clearCart();
            }}
            className="px-3 py-1.5 rounded-full bg-lapki-card border border-black/[0.05] dark:border-white/[0.1] text-[12.5px] font-semibold text-red-500 flex items-center gap-1 active:scale-95 transition-transform shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Очистить</span>
          </button>
        )}
      </div>

      {resolvedRows.length === 0 ? (
        <div className="rounded-[28px] bg-lapki-card p-7 text-center shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-lapki-accentSoft text-lapki-accent flex items-center justify-center mb-3">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-[18px] font-bold text-lapki-ink">Ваша корзина пока пуста</h2>
          <p className="text-[13px] text-lapki-muted mt-1 max-w-[280px]">
            Добавляйте питомцев, хомячков «Семёрки», кота Бутчера и стартовые наборы для быстрого оформления заказа.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="px-5 py-2.5 rounded-full bg-lapki-accent text-white text-[13.5px] font-bold shadow-cta-orange"
            >
              На витрину
            </button>
            <button
              type="button"
              onClick={() =>
                openSearchWithQuery({
                  collection: 'the_boys',
                  categoryGroup: 'all',
                  query: '',
                })
              }
              className="px-4 py-2.5 rounded-full bg-lapki-elevated text-lapki-ink text-[13.5px] font-semibold flex items-center gap-1.5"
            >
              <Flame className="w-4 h-4 text-lapki-accent" />
              <span>Коллекция Пацаны</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {selectableRows.length > 1 && (
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={toggleAllSelected}
                className="text-[12.5px] font-bold text-lapki-azure flex items-center gap-1.5"
              >
                <span
                  className={cn(
                    'w-4 h-4 rounded flex items-center justify-center border',
                    allSelected
                      ? 'bg-lapki-accent border-lapki-accent text-white'
                      : 'border-lapki-subtle/60',
                  )}
                >
                  {allSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
                <span>{allSelected ? 'Снять выбор со всех' : 'Выбрать все'}</span>
              </button>
              <span className="text-[12px] text-lapki-muted price-numeral">
                Выбрано: {selectedRows.length} из {selectableRows.length}
              </span>
            </div>
          )}

          {/* Cart Items */}
          <div className="flex flex-col gap-3">
            {resolvedRows.map(({ ci, pet, kit, nursery }) => {
              const isAccessory = pet.kind === 'accessory';
              const isReserved = pet.status === 'reserved';
              const hasDiscount = Boolean(pet.oldPrice && pet.oldPrice > pet.price);
              return (
                <article
                  key={pet.id}
                  className={cn(
                    'rounded-[24px] bg-lapki-card p-3 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-2.5',
                    isReserved && 'opacity-70',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      disabled={isReserved}
                      onClick={() => {
                        haptic.selection();
                        toggleCartItemSelected(pet.id);
                      }}
                      aria-label="Выбрать товар"
                      className={cn(
                        'mt-5 w-6 h-6 rounded-full flex items-center justify-center border shrink-0 transition-colors disabled:opacity-40',
                        ci.selected && !isReserved
                          ? 'bg-lapki-accent border-lapki-accent text-white'
                          : 'border-lapki-subtle/50 bg-transparent',
                      )}
                    >
                      {ci.selected && !isReserved && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </button>

                    <div
                      onClick={() => openPetDetail(pet.id)}
                      className="w-20 h-20 rounded-[18px] overflow-hidden bg-lapki-elevated shrink-0 cursor-pointer"
                    >
                      <SmartImage
                        src={pet.image}
                        alt={pet.name}
                        category={pet.category}
                        className="w-full h-full"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div
                          onClick={() => openPetDetail(pet.id)}
                          className="min-w-0 cursor-pointer"
                        >
                          <h3 className="text-[15.5px] font-bold text-lapki-ink leading-tight truncate">
                            {pet.name}
                          </h3>
                          <p className="text-[12px] text-lapki-muted truncate mt-0.5">
                            {pet.breed} • «{nursery.name}»
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(pet.id)}
                          aria-label="Удалить"
                          className="w-7 h-7 rounded-full bg-lapki-elevated text-lapki-muted hover:text-red-500 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2">
                        <div>
                          <span className="text-[16px] font-extrabold text-lapki-accent price-numeral">
                            {formatPrice(pet.price * ci.quantity)}
                          </span>
                          {hasDiscount && (
                            <span className="ml-1.5 text-[11.5px] text-lapki-subtle line-through price-numeral">
                              {formatPrice(pet.oldPrice! * ci.quantity)}
                            </span>
                          )}
                          <div className="text-[11px] font-semibold price-numeral">
                            {isReserved ? (
                              <span className="text-amber-500">Забронирован (недоступен)</span>
                            ) : isAccessory ? (
                              <span className="text-lapki-emerald">
                                Оплата: {formatPrice(pet.depositAmount * ci.quantity)}
                              </span>
                            ) : (
                              <span className="text-lapki-emerald">
                                Депозит сейчас: {formatPrice(pet.depositAmount * ci.quantity)}
                              </span>
                            )}
                          </div>
                        </div>

                        {isAccessory ? (
                          <div className="flex items-center gap-1.5 bg-lapki-elevated rounded-full p-1">
                            <button
                              type="button"
                              onClick={() => setCartQuantity(pet.id, ci.quantity - 1)}
                              className="w-7 h-7 rounded-full bg-lapki-card flex items-center justify-center text-lapki-ink"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-[13px] font-bold price-numeral">
                              {ci.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => setCartQuantity(pet.id, ci.quantity + 1)}
                              className="w-7 h-7 rounded-full bg-lapki-card flex items-center justify-center text-lapki-ink"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-lapki-elevated text-[11px] font-semibold text-lapki-muted">
                            1 питомец
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Optional Add-on Starter Kit per Pet */}
                  {!isAccessory && (
                    <button
                      type="button"
                      onClick={() => {
                        haptic.selection();
                        toggleCartItemKit(pet.id);
                      }}
                      className={cn(
                        'w-full px-3 py-2 rounded-[16px] flex items-center justify-between gap-2 text-left transition-all',
                        ci.includeKit
                          ? 'bg-lapki-accentSoft/75 ring-1 ring-lapki-accent'
                          : 'bg-lapki-elevated/70',
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PackagePlus className="w-4 h-4 text-lapki-accent shrink-0" />
                        <span className="text-[12px] font-semibold text-lapki-ink truncate">
                          + {kit.title}
                        </span>
                      </div>
                      <span className="text-[12px] font-bold text-lapki-accent price-numeral shrink-0">
                        {ci.includeKit ? 'Добавлен' : `+${formatPrice(kit.price)}`}
                      </span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          {/* Prompt when items exist but none selected */}
          {selectedRows.length === 0 && (
            <div className="rounded-[22px] bg-lapki-card p-4 text-center border border-black/[0.04] dark:border-white/[0.08] text-[13px] text-lapki-muted">
              Отметьте галочкой хотя бы одну доступную позицию, чтобы перейти к оформлению заказа.
            </div>
          )}

          {/* Order Checkout Section */}
          {selectedRows.length > 0 && (
            <section className="rounded-[24px] bg-lapki-card p-4 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-bold text-lapki-ink">Оформление заказа</h2>
                <span className="text-[11px] font-bold text-lapki-accent">
                  * Обязательные поля
                </span>
              </div>

              {/* Mandatory Step 1: Address, Phone & Order Note */}
              <div className="p-3 rounded-[20px] bg-lapki-elevated/80 border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-lapki-ink">
                    1. Адрес и номер телефона
                  </span>
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold">
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full',
                        isAddressOk
                          ? 'bg-lapki-emeraldSoft text-lapki-emerald'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                      )}
                    >
                      Адрес {isAddressOk ? '✓' : '*'}
                    </span>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full',
                        isPhoneOk
                          ? 'bg-lapki-emeraldSoft text-lapki-emerald'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                      )}
                    >
                      Номер {isPhoneOk ? '✓' : '*'}
                    </span>
                  </div>
                </div>

                <label className="relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-lapki-card border border-black/[0.06] dark:border-white/[0.1] focus-within:ring-2 focus-within:ring-lapki-accent">
                  <MapPin
                    className={cn(
                      'w-4 h-4 shrink-0',
                      isAddressOk ? 'text-lapki-emerald' : 'text-lapki-accent',
                    )}
                  />
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddressDraft(e.target.value)}
                    placeholder="Адрес (город, улица, дом, кв.) *"
                    className="w-full bg-transparent text-[13.5px] text-lapki-ink outline-none"
                  />
                </label>

                <label className="relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-lapki-card border border-black/[0.06] dark:border-white/[0.1] focus-within:ring-2 focus-within:ring-lapki-accent">
                  <Phone
                    className={cn(
                      'w-4 h-4 shrink-0',
                      isPhoneOk ? 'text-lapki-emerald' : 'text-lapki-accent',
                    )}
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhoneDraft(formatPhone(e.target.value))}
                    placeholder="Номер телефона (+7 999 123-45-67) *"
                    className="w-full bg-transparent text-[13.5px] text-lapki-ink price-numeral outline-none"
                  />
                </label>

                <label className="relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-lapki-card border border-black/[0.06] dark:border-white/[0.1] focus-within:ring-2 focus-within:ring-lapki-accent">
                  <MessageSquare className="w-4 h-4 text-lapki-muted shrink-0" />
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Приписка к заказу (подъезд, домофон, пожелания...)"
                    className="w-full bg-transparent text-[13.5px] text-lapki-ink outline-none"
                  />
                </label>
              </div>

              <div className="text-[12.5px] font-bold text-lapki-ink">
                2. Способ получения, дата и время
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'delivery', label: 'Доставка', sub: '+ 2 500 ₽', icon: Truck },
                    { id: 'meeting', label: 'В питомнике', sub: 'Бесплатно', icon: Store },
                    { id: 'video', label: 'Видео-показ', sub: 'Бесплатно', icon: Sparkles },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = format === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        haptic.selection();
                        setFormat(opt.id);
                      }}
                      className={cn(
                        'p-2.5 rounded-2xl text-left flex flex-col gap-0.5 transition-all',
                        active
                          ? 'bg-lapki-accentSoft ring-2 ring-lapki-accent'
                          : 'bg-lapki-elevated',
                      )}
                    >
                      <Icon className="w-4 h-4 text-lapki-accent" />
                      <span className="text-[12px] font-bold text-lapki-ink truncate">
                        {opt.label}
                      </span>
                      <span className="text-[10.5px] font-semibold text-lapki-muted">
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Dates */}
              <div className="grid grid-cols-4 gap-1.5">
                {dateOptions.map((d, idx) => {
                  const active = dateIdx === idx;
                  return (
                    <button
                      key={d.main}
                      type="button"
                      onClick={() => setDateIdx(idx)}
                      className={cn(
                        'py-2 rounded-xl text-center transition-all',
                        active
                          ? 'bg-lapki-accent text-white shadow-sm'
                          : 'bg-lapki-elevated text-lapki-ink',
                      )}
                    >
                      <div className="text-[10px] opacity-80">{d.top}</div>
                      <div className="text-[12.5px] font-bold price-numeral">{d.main}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={cn(
                      'py-2 rounded-full text-[11.5px] font-semibold price-numeral',
                      timeSlot === slot
                        ? 'bg-lapki-ink text-lapki-card dark:bg-white dark:text-black'
                        : 'bg-lapki-elevated text-lapki-ink',
                    )}
                  >
                    {slot}
                  </button>
                ))}
              </div>

              {/* Payment Method */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'tg_pay', label: 'Telegram Pay', sub: formatStars(dueNow), icon: Sparkles },
                    {
                      id: 'card',
                      label: profile.verifiedCardMask.split(' ')[0] || 'Карта',
                      sub: formatPrice(dueNow),
                      icon: CreditCard,
                    },
                    { id: 'ton', label: 'TON Wallet', sub: formatTon(dueNow), icon: Gem },
                  ] as const
                ).map((pm) => {
                  const Icon = pm.icon;
                  const active = paymentMethod === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={cn(
                        'p-2.5 rounded-2xl text-left flex flex-col gap-0.5',
                        active
                          ? 'bg-lapki-accentSoft ring-2 ring-lapki-accent'
                          : 'bg-lapki-elevated',
                      )}
                    >
                      <Icon className="w-4 h-4 text-lapki-accent" />
                      <span className="text-[11.5px] font-bold text-lapki-ink truncate">
                        {pm.label}
                      </span>
                      <span className="text-[10.5px] font-medium text-lapki-muted price-numeral">
                        {pm.sub}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Totals Summary */}
              <div className="p-3.5 rounded-[18px] bg-lapki-elevated flex flex-col gap-1.5 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-lapki-muted">Выбрано ({pluralizeItems(selectedQty)})</span>
                  <span className="font-bold text-lapki-ink price-numeral">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                {deliveryFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-lapki-muted">Зоо-доставка</span>
                    <span className="font-bold text-lapki-ink price-numeral">
                      +{formatPrice(deliveryFee)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-black/[0.06] dark:border-white/[0.1]">
                  <span className="font-semibold text-lapki-emerald flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" />
                    К оплате сейчас (эскроу)
                  </span>
                  <span className="text-[17px] font-extrabold text-lapki-accent price-numeral">
                    {formatPrice(dueNow)}
                  </span>
                </div>
              </div>

              {isFormComplete ? (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleCheckout}
                  className="w-full h-12 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-bold text-[15px] shadow-cta-orange flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-75"
                >
                  <span>{isSubmitting ? 'Регистрируем заказ…' : 'Продолжить'}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                </button>
              ) : (
                <div className="w-full py-3 px-4 rounded-2xl bg-amber-500/12 border border-amber-500/25 text-center text-[12.5px] font-semibold text-amber-700 dark:text-amber-300">
                  Заполните обязательные поля ({!isAddressOk && !isPhoneOk ? 'адрес и номер телефона' : !isAddressOk ? 'адрес' : 'номер телефона'}), чтобы появилась кнопка «Продолжить»
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
