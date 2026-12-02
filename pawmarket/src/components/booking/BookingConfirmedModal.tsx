import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  Lock,
  MapPin,
  MessageSquare,
  Navigation,
  Send,
  ShieldCheck,
  Star,
  Store,
} from 'lucide-react';
import { getNurseryById } from '../../data/nurseries';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import SmartImage from '../common/SmartImage';
import Avatar from '../common/Avatar';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';

export default function BookingConfirmedModal() {
  const confirmedBookingId = useAppStore((s) => s.confirmedBookingId);
  const closeConfirmedBooking = useAppStore((s) => s.closeConfirmedBooking);
  const bookings = useAppStore((s) => s.bookings);
  const catalogItems = useAppStore((s) => s.catalogItems);
  const toggleBookingCalendar = useAppStore((s) => s.toggleBookingCalendar);
  const openBreederChat = useAppStore((s) => s.openBreederChat);
  const showToast = useAppStore((s) => s.showToast);
  const profile = useAppStore((s) => s.profile);
  const tgIdentity = useAppStore((s) => s.tgIdentity);
  const { haptic } = useTelegram();

  useBackButton(Boolean(confirmedBookingId), closeConfirmedBooking);

  if (!confirmedBookingId) return null;

  const booking = bookings.find((b) => b.id === confirmedBookingId);
  if (!booking) return null;

  const nursery = getNurseryById(booking.nurseryId);
  const pet = catalogItems.find((p) => p.id === booking.petId);
  const displayName = tgIdentity?.name || profile.name;
  const displayAvatar = tgIdentity?.avatarUrl || profile.avatarUrl;

  const openRoute = () => {
    haptic.notification('success');
    const url = `https://yandex.ru/maps/?text=${encodeURIComponent(booking.address)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast('Маршрут построен в Яндекс Картах', 'success');
  };

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      <header className="h-14 px-4 glass-bar flex items-center justify-between shrink-0 pt-safe">
        <button
          type="button"
          onClick={closeConfirmedBooking}
          className="flex items-center gap-0.5 text-[15px] font-medium text-lapki-azure -ml-1"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Назад</span>
        </button>
        <div className="flex items-center gap-1.5">
          <span className="text-[16px] font-bold text-lapki-ink">Лапки</span>
          <ShieldCheck className="w-4 h-4 text-lapki-emerald" />
        </div>
        <Avatar src={displayAvatar} name={displayName} className="w-8 h-8" textClassName="text-[13px]" />
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-10 flex flex-col gap-4 no-scrollbar">
        {/* Success Liquid Orb */}
        <div className="flex flex-col items-center text-center py-2">
          <div className="relative flex items-center justify-center mb-4">
            <div className="w-24 h-24 rounded-full bg-lapki-card shadow-glass-dock border border-white/40 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-lapki-emeraldSoft flex items-center justify-center text-lapki-emerald">
                <ShieldCheck className="w-9 h-9" />
              </div>
            </div>
            <div className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-lapki-card shadow text-[10.5px] font-bold text-lapki-emerald flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-lapki-emerald animate-pulse" />
              Эскроу
            </div>
          </div>

          <h1 className="text-[24px] font-bold text-lapki-ink tracking-tight">
            Бронь подтверждена!
          </h1>
          <p className="text-[14px] text-lapki-muted max-w-[330px] mt-1.5 leading-relaxed">
            Задаток <strong className="text-lapki-ink price-numeral">{formatPrice(booking.depositAmount)}</strong>{' '}
            успешно захолдирован через эскроу. Заводчик ожидает вас на встрече.
          </p>
        </div>

        {/* Ticket Card */}
        <section className="relative rounded-[28px] bg-lapki-card p-4 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] overflow-hidden flex flex-col gap-3.5">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-lapki-emerald via-lapki-accent to-lapki-azure" />

          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-lapki-muted">
                Номер бронирования
              </div>
              <div className="text-[17px] font-bold text-lapki-ink price-numeral">#{booking.id}</div>
            </div>
            <span className="px-3 py-1 rounded-full bg-lapki-emeraldSoft text-lapki-emerald text-[11.5px] font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-lapki-emerald" />
              Эскроу защита
            </span>
          </div>

          {/* Pet Strip */}
          <div className="p-3 rounded-[20px] bg-lapki-elevated flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0">
              <SmartImage src={booking.petImage} alt={booking.petName} className="w-full h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="text-[15.5px] font-bold text-lapki-ink truncate">
                  {booking.petName}
                </span>
                <ShieldCheck className="w-4 h-4 text-lapki-emerald shrink-0" />
              </div>
              <div className="text-[12.5px] text-lapki-muted truncate">
                {booking.petBreed} • {booking.petAge}
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="px-2 py-0.5 rounded bg-lapki-card text-[10.5px] font-semibold text-lapki-muted">
                  {pet?.registrySystem || 'РКФ / WCF'}
                </span>
                {pet?.hasVetPassport && (
                  <span className="px-2 py-0.5 rounded bg-lapki-azureSoft text-lapki-azure text-[10.5px] font-semibold">
                    Ветпаспорт
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Details Rows */}
          <div className="flex flex-col gap-3 text-[13.5px]">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-lapki-accentSoft text-lapki-accent shrink-0 flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] text-lapki-muted">Дата и время встречи</div>
                <div className="font-bold text-lapki-ink">
                  {booking.dateLabel}, {booking.timeSlot}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-lapki-azureSoft text-lapki-azure shrink-0 flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] text-lapki-muted">Заводчик</div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-lapki-ink">{booking.breederName}</span>
                  <span className="text-lapki-muted">{booking.nurseryName}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-lapki-elevated text-[11px] font-bold inline-flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-lapki-accent text-lapki-accent" />
                    {nursery.rating}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-lapki-elevated text-lapki-ink shrink-0 flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] text-lapki-muted">
                  {booking.format === 'delivery' && booking.deliveryAddress
                    ? 'Адрес доставки'
                    : 'Адрес встречи'}
                </div>
                <div className="font-semibold text-lapki-ink">
                  {booking.format === 'delivery' && booking.deliveryAddress
                    ? booking.deliveryAddress
                    : booking.address}
                </div>
                {booking.format !== 'delivery' && (
                  <div className="text-[12px] text-lapki-muted">{booking.metro}</div>
                )}
              </div>
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="p-3.5 rounded-[18px] bg-lapki-elevated flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-lapki-muted">Задаток захолдирован</span>
              <span className="font-bold text-lapki-emerald price-numeral">
                {formatPrice(booking.depositAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-lapki-muted">Остаток при передаче</span>
              <span className="text-[16px] font-bold text-lapki-ink price-numeral">
                {formatPrice(booking.remainderAmount)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 pt-1 text-[11.5px] text-lapki-muted">
              <Lock className="w-3.5 h-3.5 text-lapki-emerald shrink-0" />
              <span>Средства перейдут заводчику только после личного осмотра</span>
            </div>
          </div>
        </section>

        {/* Interactive Map Preview */}
        <div className="relative h-32 rounded-[24px] overflow-hidden shadow-glass-card bg-lapki-elevated">
          <img
            src={booking.mapPreviewImage}
            alt={booking.address}
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-2.5 inset-x-2.5 glass-capsule rounded-full px-3.5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Navigation className="w-4 h-4 text-lapki-accent shrink-0" />
              <span className="text-[12px] font-semibold text-lapki-ink truncate">
                {booking.address} (~{booking.driveTimeMin} мин)
              </span>
            </div>
            <button
              type="button"
              onClick={openRoute}
              className="text-[12px] font-bold text-lapki-azure shrink-0"
            >
              Открыть карту
            </button>
          </div>
        </div>

        {/* Action Stack */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={openRoute}
            className="w-full h-[52px] py-3.5 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-bold text-[15px] shadow-cta-orange flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Navigation className="w-5 h-5" />
            <span>Построить маршрут</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closeConfirmedBooking();
              openBreederChat(booking.nurseryId, booking.petName);
            }}
            className="w-full h-12 rounded-full bg-lapki-card border border-black/[0.05] dark:border-white/[0.1] text-lapki-ink font-semibold text-[14.5px] flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-4 h-4 text-lapki-azure" />
            <span>Написать заводчику</span>
          </button>

          <button
            type="button"
            onClick={() => {
              haptic.notification('success');
              toggleBookingCalendar(booking.id);
              showToast('Встреча добавлена в ваш календарь', 'success');
            }}
            className={cn(
              'w-full h-11 rounded-full font-semibold text-[13.5px] flex items-center justify-center gap-2 transition-colors',
              booking.addedToCalendar
                ? 'bg-lapki-emeraldSoft text-lapki-emerald'
                : 'bg-lapki-elevated text-lapki-ink',
            )}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>
              {booking.addedToCalendar ? 'Добавлено в календарь ✓' : 'Добавить в календарь'}
            </span>
          </button>
        </div>

        {/* Receipt Note */}
        <div className="rounded-[22px] bg-lapki-card p-4 border border-black/[0.04] dark:border-white/[0.08] flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-lapki-azureSoft text-lapki-azure shrink-0 flex items-center justify-center">
            <Send className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[13.5px] font-bold text-lapki-ink">Чек и договор в Telegram</div>
            <p className="text-[12.5px] text-lapki-muted mt-0.5 leading-relaxed">
              Договор и электронный чек отправлены в ваш диалог с ботом. Бесплатная отмена с
              возвратом 100% задатка возможна до передачи питомца.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
