import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Clock,
  CreditCard,
  Gem,
  Home,
  Lock,
  MapPin,
  MessageSquare,
  PackagePlus,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
  Video,
} from 'lucide-react';
import { ADDON_KITS } from '../../data/pets';
import { getNurseryById } from '../../data/nurseries';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import SmartImage from '../common/SmartImage';
import Avatar from '../common/Avatar';
import {
  formatPhone,
  formatPrice,
  formatStars,
  formatTon,
  isValidAddress,
  isValidPhone,
} from '../../utils/format';
import type { BookingFormat, BookingPaymentMethod } from '../../types';
import { cn } from '../../utils/cn';

function buildDynamicDates() {
  const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
  const dayFmt = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' });
  return [0, 1, 2, 3].map((offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const rawTop = offset === 0 ? 'Сегодня' : offset === 1 ? 'Завтра' : dayFmt.format(d).replace('.', '');
    return {
      top: rawTop.charAt(0).toUpperCase() + rawTop.slice(1),
      main: dateFmt.format(d).replace('.', ''),
    };
  });
}

const TIME_SLOTS = ['14:00 – 16:00', '16:00 – 18:00', '18:00 – 20:00'];

export default function BookingSheet() {
  const bookingPetId = useAppStore((s) => s.bookingPetId);
  const closeBooking = useAppStore((s) => s.closeBooking);
  useBackButton(Boolean(bookingPetId), closeBooking);

  if (!bookingPetId) return null;
  return <BookingSheetInner key={bookingPetId} bookingPetId={bookingPetId} />;
}

function BookingSheetInner({ bookingPetId }: { bookingPetId: string }) {
  const catalogItems = useAppStore((s) => s.catalogItems);
  const closeBooking = useAppStore((s) => s.closeBooking);
  const createBooking = useAppStore((s) => s.createBooking);
  const profile = useAppStore((s) => s.profile);
  const tgIdentity = useAppStore((s) => s.tgIdentity);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic } = useTelegram();

  const displayName = tgIdentity?.name || profile.name;
  const displayUsername = tgIdentity?.username || profile.username;
  const displayAvatar = tgIdentity?.avatarUrl || profile.avatarUrl;

  const pet = useMemo(
    () => catalogItems.find((p) => p.id === bookingPetId),
    [catalogItems, bookingPetId],
  );
  const nursery = pet ? getNurseryById(pet.nurseryId) : null;
  const recommendedKit = pet
    ? ADDON_KITS.find((k) => k.id === pet.recommendedKitId) ?? ADDON_KITS[0]
    : ADDON_KITS[0];

  const dateOptions = useMemo(() => buildDynamicDates(), []);

  const [format, setFormat] = useState<BookingFormat>('delivery');
  const [dateIdx, setDateIdx] = useState(1);
  const [timeSlot, setTimeSlot] = useState('16:00 – 18:00');
  const [includeKit, setIncludeKit] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<BookingPaymentMethod>('tg_pay');
  const [address, setAddress] = useState(profile.address || '');
  const [phone, setPhone] = useState(
    profile.phone === '+7 (999) 000-00-00' ? '' : (profile.phone || ''),
  );
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!pet || !nursery || !recommendedKit) return null;

  const isAccessory = pet.kind === 'accessory';
  const selectedDate = dateOptions[dateIdx] ?? dateOptions[1]!;
  const deliveryFee = format === 'delivery' ? 2500 : 0;
  const kitPrice = includeKit && !isAccessory ? recommendedKit.price : 0;
  const dueNow = pet.depositAmount + deliveryFee;
  const remainder = Math.max(0, pet.price - pet.depositAmount + kitPrice);

  const isAddressOk = isValidAddress(address);
  const isPhoneOk = isValidPhone(phone);
  const isFormComplete = isAddressOk && isPhoneOk;

  const handleConfirm = () => {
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
    haptic.impact('medium');
    setIsSubmitting(true);
    timerRef.current = setTimeout(() => {
      const bookingId = `LK-${Math.floor(1000 + Math.random() * 8999)}`;
      createBooking({
        id: bookingId,
        petId: pet.id,
        petName: pet.name,
        petBreed: pet.breed,
        petAge: pet.ageLabel,
        petImage: pet.image,
        nurseryId: nursery.id,
        nurseryName: `Питомник «${nursery.name}»`,
        breederName: nursery.ownerName,
        city: pet.city,
        address: nursery.address,
        deliveryAddress: address.trim(),
        metro: nursery.metro,
        driveTimeMin: nursery.driveTimeMin,
        mapPreviewImage: nursery.mapPreviewImage,
        format,
        dateLabel: `${selectedDate.top}, ${selectedDate.main}`,
        timeSlot,
        applicantName: displayName,
        applicantHandle: displayUsername,
        applicantPhone: phone.trim(),
        comment: comment.trim(),
        depositAmount: dueNow,
        deliveryFee,
        addOnKitTitle: kitPrice > 0 ? recommendedKit.title : undefined,
        addOnKitPrice: kitPrice,
        remainderAmount: remainder,
        paymentMethod,
        status: 'active',
        createdAt: 'Только что',
        addedToCalendar: false,
      });
      haptic.notification('success');
      setIsSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 350);
  };

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      <header className="h-14 px-4 glass-bar flex items-center justify-between shrink-0 pt-safe">
        <button
          type="button"
          onClick={closeBooking}
          className="flex items-center gap-0.5 text-[15px] font-medium text-lapki-azure -ml-1"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Назад</span>
        </button>
        <h1 className="text-[16px] font-bold text-lapki-ink">Бронирование встречи</h1>
        <Avatar src={displayAvatar} name={displayName} className="w-8 h-8" textClassName="text-[13px]" />
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-44 flex flex-col gap-5 no-scrollbar">
        {/* Pet Quick Escrow Summary */}
        <section className="rounded-[24px] bg-lapki-card p-3.5 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="relative w-20 h-20 rounded-[18px] overflow-hidden bg-lapki-elevated shrink-0">
              <SmartImage src={pet.image} alt={pet.name} category={pet.category} className="w-full h-full" />
              <span className="absolute bottom-1 inset-x-1 py-0.5 rounded-full bg-lapki-emerald text-white text-[10px] font-bold text-center truncate px-1">
                {pet.badge}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[18px] font-bold text-lapki-ink truncate">{pet.name}</h2>
                <span className="px-2 py-0.5 rounded-full bg-lapki-elevated text-[11px] font-semibold text-lapki-muted shrink-0">
                  {pet.ageLabel}
                </span>
              </div>
              <p className="text-[12.5px] text-lapki-muted truncate flex items-center gap-1 mt-0.5">
                <Building2 className="w-3.5 h-3.5 text-lapki-accent shrink-0" />
                <span>Питомник «{nursery.name}»</span>
              </p>
              <div className="flex items-baseline gap-2 mt-1.5 flex-wrap">
                <span className="text-[20px] font-bold text-lapki-accent price-numeral">
                  {formatPrice(pet.depositAmount)}
                </span>
                <span className="text-[12.5px] font-medium text-lapki-muted">
                  {isAccessory ? 'полная оплата' : 'задаток'}
                </span>
                {!isAccessory && (
                  <span className="text-[12.5px] text-lapki-subtle line-through price-numeral">
                    {formatPrice(pet.price)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-2.5 border-t border-black/[0.05] dark:border-white/[0.08] flex items-center justify-between text-[12px]">
            <span className="font-semibold text-lapki-emerald flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" />
              Защита сделки через эскроу
            </span>
            <span className="text-lapki-muted truncate">
              {pet.city}, {pet.district}
            </span>
          </div>
        </section>

        {/* Step 1: Mandatory Address & Phone */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[17px] font-bold text-lapki-ink">Адрес и телефон</h3>
            <span className="text-[12px] font-semibold text-lapki-accent">Шаг 1 из 3 • Обязательно</span>
          </div>

          <div className="rounded-[24px] bg-lapki-card p-3.5 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar src={displayAvatar} name={displayName} className="w-9 h-9" textClassName="text-[14px]" />
                <div className="min-w-0">
                  <div className="text-[14px] font-bold text-lapki-ink truncate">{displayName}</div>
                  <div className="text-[12px] text-lapki-azure truncate">{displayUsername}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold shrink-0">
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

            <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-lapki-elevated focus-within:ring-2 focus-within:ring-lapki-accent">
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
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Адрес (город, улица, дом, кв.) *"
                className="w-full bg-transparent text-[13.5px] text-lapki-ink outline-none"
              />
            </label>

            <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-lapki-elevated focus-within:ring-2 focus-within:ring-lapki-accent">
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
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                placeholder="Номер телефона (+7 999 123-45-67) *"
                className="w-full bg-transparent text-[13.5px] text-lapki-ink price-numeral outline-none"
              />
            </label>

            <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-lapki-elevated focus-within:ring-2 focus-within:ring-lapki-accent">
              <MessageSquare className="w-4 h-4 text-lapki-muted shrink-0" />
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Приписка к заказу (домофон, пожелания...)"
                className="w-full bg-transparent text-[13.5px] text-lapki-ink outline-none"
              />
            </label>
          </div>
        </section>

        {/* Step 2: Meeting Format */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[17px] font-bold text-lapki-ink">Формат знакомства</h3>
            <span className="text-[12px] text-lapki-muted">Шаг 2 из 3</span>
          </div>

          {(
            [
              {
                id: 'meeting' as const,
                title: 'Личная встреча',
                badge: 'Бесплатно',
                badgeTone: 'emerald',
                subtitle: `${nursery.city}, ${nursery.metro} • Питомник`,
                note: 'Осмотр, сверка документов и передача',
                icon: Home,
                iconTone: 'accent',
              },
              {
                id: 'delivery' as const,
                title: 'Зоо-доставка',
                badge: '+ 2 500 ₽',
                badgeTone: 'azure',
                subtitle: 'Привезём до двери в переноске',
                note: 'Климат-контроль и куратор в пути',
                icon: Truck,
                iconTone: 'azure',
              },
              {
                id: 'video' as const,
                title: 'Видеознакомство в Telegram',
                badge: 'Бесплатно',
                badgeTone: 'emerald',
                subtitle: 'Онлайн-показ по видеозвонку',
                note: 'Покажем малыша и оригиналы документов',
                icon: Video,
                iconTone: 'accent',
              },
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
                  'w-full text-left p-3.5 rounded-[22px] bg-lapki-card flex items-start justify-between gap-3 transition-all',
                  active
                    ? 'ring-2 ring-lapki-accent shadow-glass-card'
                    : 'border border-black/[0.04] dark:border-white/[0.08] shadow-sm',
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-full shrink-0 flex items-center justify-center mt-0.5',
                      opt.iconTone === 'azure'
                        ? 'bg-lapki-azureSoft text-lapki-azure'
                        : 'bg-lapki-accentSoft text-lapki-accent',
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[15px] font-bold text-lapki-ink">{opt.title}</span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[11px] font-bold',
                          opt.badgeTone === 'emerald'
                            ? 'bg-lapki-emeraldSoft text-lapki-emerald'
                            : 'bg-lapki-azureSoft text-lapki-azure',
                        )}
                      >
                        {opt.badge}
                      </span>
                    </div>
                    <div className="text-[12.5px] text-lapki-muted mt-0.5">{opt.subtitle}</div>
                    <div className="text-[11.5px] font-medium text-lapki-emerald flex items-center gap-1 mt-1">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{opt.note}</span>
                    </div>
                  </div>
                </div>

                <div
                  className={cn(
                    'w-6 h-6 rounded-full border-2 shrink-0 mt-1 flex items-center justify-center',
                    active
                      ? 'border-lapki-accent bg-lapki-accent'
                      : 'border-lapki-subtle/50 bg-transparent',
                  )}
                >
                  {active && <div className="w-2.5 h-2.5 rounded-full bg-white" />}
                </div>
              </button>
            );
          })}
        </section>

        {/* Step 3: Date & Time */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[17px] font-bold text-lapki-ink">Дата и время</h3>
            <span className="text-[12px] text-lapki-muted flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Шаг 3 из 3 • МСК
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {dateOptions.map((d, idx) => {
              const selected = dateIdx === idx;
              return (
                <button
                  key={d.main}
                  type="button"
                  onClick={() => {
                    haptic.selection();
                    setDateIdx(idx);
                  }}
                  className={cn(
                    'py-2.5 px-2 rounded-2xl flex flex-col items-center justify-center transition-all active:scale-95',
                    selected
                      ? 'bg-lapki-accent text-white shadow-cta-orange'
                      : 'bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] text-lapki-ink',
                  )}
                >
                  <span
                    className={cn(
                      'text-[11px]',
                      selected ? 'text-white/85 font-medium' : 'text-lapki-muted',
                    )}
                  >
                    {d.top}
                  </span>
                  <span className="text-[14px] font-bold price-numeral mt-0.5">{d.main}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {TIME_SLOTS.map((slot) => {
              const selected = timeSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    haptic.selection();
                    setTimeSlot(slot);
                  }}
                  className={cn(
                    'py-2.5 px-2 rounded-full text-[12.5px] font-semibold price-numeral transition-all active:scale-95',
                    selected
                      ? 'bg-lapki-ink text-lapki-card dark:bg-white dark:text-black'
                      : 'bg-lapki-card border border-black/[0.04] dark:border-white/[0.1] text-lapki-ink',
                  )}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </section>

        {/* Optional Add-on Starter Kit */}
        {pet.kind !== 'accessory' && (
          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setIncludeKit((v) => !v);
            }}
            className={cn(
              'w-full text-left p-3 rounded-[22px] bg-lapki-card flex items-center justify-between gap-3 transition-all',
              includeKit
                ? 'ring-2 ring-lapki-accent shadow-glass-card'
                : 'border border-black/[0.04] dark:border-white/[0.08] shadow-sm',
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl overflow-hidden bg-lapki-elevated shrink-0">
                <SmartImage src={recommendedKit.image} alt={recommendedKit.title} className="w-full h-full" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <PackagePlus className="w-3.5 h-3.5 text-lapki-accent shrink-0" />
                  <span className="text-[13.5px] font-bold text-lapki-ink truncate">
                    {recommendedKit.title}
                  </span>
                </div>
                <div className="text-[11.5px] text-lapki-muted truncate">{recommendedKit.subtitle}</div>
                <div className="text-[12px] font-bold text-lapki-accent price-numeral mt-0.5">
                  + {formatPrice(recommendedKit.price)} при передаче
                </div>
              </div>
            </div>
            <div
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center shrink-0',
                includeKit
                  ? 'bg-lapki-accent text-white'
                  : 'border-2 border-lapki-subtle/40 bg-transparent',
              )}
            >
              {includeKit && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
            </div>
          </button>
        )}

        {/* Payment Method Selector */}
        <section className="flex flex-col gap-2">
          <span className="text-[13px] font-bold text-lapki-muted px-1">Способ заморозки задатка</span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'tg_pay', label: 'Telegram Pay', sub: formatStars(dueNow), icon: Sparkles },
                { id: 'card', label: profile.verifiedCardMask.split(' ')[0] || 'Карта', sub: formatPrice(dueNow), icon: CreditCard },
                { id: 'ton', label: 'TON Wallet', sub: formatTon(dueNow), icon: Gem },
              ] as const
            ).map((pm) => {
              const Icon = pm.icon;
              const selected = paymentMethod === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => {
                    haptic.selection();
                    setPaymentMethod(pm.id);
                  }}
                  className={cn(
                    'p-2.5 rounded-2xl text-left flex flex-col gap-1 transition-all',
                    selected
                      ? 'bg-lapki-accentSoft ring-2 ring-lapki-accent'
                      : 'bg-lapki-card border border-black/[0.04] dark:border-white/[0.08]',
                  )}
                >
                  <Icon className="w-4 h-4 text-lapki-accent" />
                  <div className="text-[12px] font-bold text-lapki-ink truncate">{pm.label}</div>
                  <div className="text-[11px] font-medium text-lapki-muted price-numeral">
                    {pm.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Escrow Guarantee Notice */}
        <div className="rounded-[22px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-lapki-emeraldSoft text-lapki-emerald shrink-0 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[14px] font-bold text-lapki-emerald">Безопасная сделка Лапок</div>
            <p className="text-[12.5px] text-lapki-muted mt-0.5 leading-relaxed">
              Заморозка оплаты: средства переходят питомнику только после личного осмотра малыша,
              сверки чипа и подписания акта передачи.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Sticky Escrow Pay Capsule */}
      <div className="fixed bottom-0 inset-x-0 z-30 pb-safe px-4 pb-3 pt-2 pointer-events-none max-w-[440px] mx-auto">
        <div className="pointer-events-auto rounded-[28px] glass-capsule p-3 flex flex-col gap-2.5 shadow-glass-dock">
          <div className="flex items-center justify-between px-1">
            <div>
              <div className="text-[11.5px] text-lapki-muted">
                {isAccessory ? 'К оплате сейчас:' : 'К оплате сейчас (задаток):'}
                {deliveryFee > 0 ? ' (вкл. доставку)' : ''}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-[20px] font-bold text-lapki-ink price-numeral">
                  {formatPrice(dueNow)}
                </span>
                {!isAccessory && (
                  <span className="text-[12px] text-lapki-muted price-numeral">
                    из {formatPrice(pet.price + deliveryFee)}
                  </span>
                )}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-lapki-emeraldSoft text-lapki-emerald text-[11.5px] font-bold flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" />
              Эскроу-счёт
            </span>
          </div>

          {isFormComplete ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirm}
              className="w-full h-12 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-bold text-[15px] shadow-cta-orange flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-75"
            >
              <span>{isSubmitting ? 'Регистрируем заказ…' : 'Продолжить'}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
            </button>
          ) : (
            <div className="w-full py-2.5 px-3 rounded-2xl bg-amber-500/12 border border-amber-500/25 text-center text-[12px] font-semibold text-amber-700 dark:text-amber-300">
              Заполните обязательные поля ({!isAddressOk && !isPhoneOk ? 'адрес и номер' : !isAddressOk ? 'адрес' : 'номер телефона'}), чтобы продолжить
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
