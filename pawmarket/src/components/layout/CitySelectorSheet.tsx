import { Check, MapPin, X } from 'lucide-react';
import { CITIES } from '../../data/nurseries';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import { pluralizePets } from '../../utils/format';

interface CitySelectorSheetProps {
  open: boolean;
  onClose: () => void;
}

export default function CitySelectorSheet({ open, onClose }: CitySelectorSheetProps) {
  const catalogItems = useAppStore((s) => s.catalogItems);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const setSelectedCity = useAppStore((s) => s.setSelectedCity);
  const updateFilters = useAppStore((s) => s.updateFilters);
  const { haptic } = useTelegram();

  useBackButton(open, onClose);

  if (!open) return null;

  const visibleItems = catalogItems.filter((p) => p.status !== 'hidden');
  const getCityCount = (city: string) =>
    city === 'Вся Россия' ? visibleItems.length : visibleItems.filter((p) => p.city === city).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] rounded-t-[32px] bg-lapki-card border-t border-white/20 p-5 pb-8 shadow-2xl"
      >
        <div className="w-11 h-1.5 rounded-full bg-lapki-subtle/30 mx-auto mb-4" />
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[19px] font-bold text-lapki-ink">Выберите город</h2>
            <p className="text-[13px] text-lapki-muted">
              Покажем питомников рядом и доступную доставку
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

        <div className="flex flex-col gap-2">
          {CITIES.map((city) => {
            const active = selectedCity === city;
            const count = getCityCount(city);
            return (
              <button
                key={city}
                type="button"
                onClick={() => {
                  haptic.selection();
                  setSelectedCity(city);
                  updateFilters({
                    cityScope:
                      city === 'Москва'
                        ? 'Москва (в пределах МКАД + 30 км)'
                        : city === 'Вся Россия'
                          ? 'Вся Россия (зоо-доставка по РФ)'
                          : `${city} + доставка по области`,
                  });
                  onClose();
                }}
                className={`w-full px-4 py-3.5 rounded-[20px] flex items-center justify-between transition-all ${
                  active
                    ? 'bg-lapki-accent/12 border-2 border-lapki-accent text-lapki-ink'
                    : 'bg-lapki-elevated border-2 border-transparent text-lapki-ink'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center ${
                      active ? 'bg-lapki-accent text-white' : 'bg-lapki-card text-lapki-muted'
                    }`}
                  >
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="text-[15px] font-semibold">{city}</div>
                    <div className="text-[12px] text-lapki-muted">{pluralizePets(count)}</div>
                  </div>
                </div>
                {active && (
                  <div className="w-6 h-6 rounded-full bg-lapki-accent text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
