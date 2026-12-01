import { FileText, ShieldCheck, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton } from '../../hooks/useTelegram';
import SmartImage from '../common/SmartImage';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';

interface BookingsHistoryModalProps {
  mode: 'bookings' | 'docs' | null;
  onClose: () => void;
}

export default function BookingsHistoryModal({ mode, onClose }: BookingsHistoryModalProps) {
  const bookings = useAppStore((s) => s.bookings);
  const openConfirmedBooking = useAppStore((s) => s.openConfirmedBooking);
  const cancelBooking = useAppStore((s) => s.cancelBooking);
  const showToast = useAppStore((s) => s.showToast);

  useBackButton(Boolean(mode), onClose);

  if (!mode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] max-h-[82vh] rounded-t-[32px] bg-lapki-card p-5 pb-8 flex flex-col gap-4 shadow-2xl"
      >
        <div className="w-10 h-1.5 rounded-full bg-lapki-subtle/30 mx-auto shrink-0" />

        <div className="flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-[19px] font-bold text-lapki-ink">
              {mode === 'bookings' ? 'История бронирований' : 'Договоры и ветпаспорта'}
            </h2>
            <p className="text-[12.5px] text-lapki-muted">
              {mode === 'bookings'
                ? 'Все встречи и эскроу-депозиты вашего аккаунта'
                : 'Цифровые документы с печатью РКФ'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-muted"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto no-scrollbar flex flex-col gap-3">
          {bookings.length === 0 ? (
            <div className="p-6 rounded-[22px] bg-lapki-elevated text-center text-[13.5px] text-lapki-muted">
              У этого аккаунта пока нет оформленных броней или заказов.
            </div>
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-[22px] bg-lapki-elevated flex flex-col gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-lapki-card">
                    <SmartImage
                      src={b.petImage}
                      alt={b.petName}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-bold text-lapki-ink truncate">
                        {b.petName}
                      </span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0',
                          b.status === 'active'
                            ? 'bg-lapki-emeraldSoft text-lapki-emerald'
                            : b.status === 'cancelled'
                              ? 'bg-red-500/12 text-red-500'
                              : 'bg-lapki-card text-lapki-muted',
                        )}
                      >
                        {b.status === 'active'
                          ? 'Активна'
                          : b.status === 'cancelled'
                            ? 'Отменена'
                            : 'Завершена'}
                      </span>
                    </div>
                    <div className="text-[12px] text-lapki-muted truncate">{b.nurseryName}</div>
                    <div className="text-[12px] font-semibold text-lapki-ink price-numeral mt-0.5">
                      #{b.id} • Задаток {formatPrice(b.depositAmount)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {mode === 'bookings' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          openConfirmedBooking(b.id);
                        }}
                        className="flex-1 py-2 rounded-full bg-lapki-card text-[12.5px] font-bold text-lapki-ink shadow-sm"
                      >
                        Открыть талон
                      </button>
                      {b.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => cancelBooking(b.id)}
                          className="px-4 py-2 rounded-full bg-red-500/10 text-[12.5px] font-semibold text-red-500"
                        >
                          Отменить
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        showToast(`Договор купли-продажи №${b.id} и ветпаспорт готовы`, 'success')
                      }
                      className="w-full py-2.5 rounded-full bg-lapki-card text-[12.5px] font-bold text-lapki-emerald flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <FileText className="w-4 h-4" />
                      <span>Цифровой договор РКФ #{b.id}</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
