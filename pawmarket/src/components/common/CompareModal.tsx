import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Filter,
  MapPin,
  MessageSquare,
  PawPrint,
  Scale,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { getNurseryById } from '../../data/nurseries';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import SmartImage from './SmartImage';
import { formatPrice, pluralizePets } from '../../utils/format';
import { cn } from '../../utils/cn';

export default function CompareModal() {
  const open = useAppStore((s) => s.isCompareOpen);
  const setOpen = useAppStore((s) => s.setCompareOpen);
  const catalogItems = useAppStore((s) => s.catalogItems);
  const compareIds = useAppStore((s) => s.compareIds);
  const removeCompare = useAppStore((s) => s.removeCompare);
  const openBooking = useAppStore((s) => s.openBooking);
  const openBreederChat = useAppStore((s) => s.openBreederChat);
  const { haptic } = useTelegram();

  const [onlyDiff, setOnlyDiff] = useState(false);

  useBackButton(open, () => setOpen(false));

  if (!open) return null;

  const pets = catalogItems.filter((p) => compareIds.includes(p.id) && p.status !== 'hidden');
  if (pets.length === 0) return null;

  const rows: { label: string; values: (string | React.ReactNode)[]; isSame: boolean }[] = [
    {
      label: 'Цена',
      values: pets.map((p, idx) => (
        <span
          key={p.id}
          className={cn(
            'font-bold price-numeral',
            idx === 0 ? 'text-lapki-accent' : 'text-lapki-ink',
          )}
        >
          {formatPrice(p.price)}
        </span>
      )),
      isSame: new Set(pets.map((p) => p.price)).size === 1,
    },
    {
      label: 'Задаток',
      values: pets.map((p) => (
        <span key={p.id} className="price-numeral">
          {formatPrice(p.depositAmount)}
        </span>
      )),
      isSame: new Set(pets.map((p) => p.depositAmount)).size === 1,
    },
    {
      label: 'Возраст',
      values: pets.map((p) => p.ageLabel),
      isSame: new Set(pets.map((p) => p.ageLabel)).size === 1,
    },
    {
      label: 'Пол',
      values: pets.map((p) => (
        <span
          key={p.id}
          className={cn(
            'font-semibold',
            p.gender === 'boy' ? 'text-lapki-azure' : 'text-lapki-accent',
          )}
        >
          {p.gender === 'boy' ? 'Мальчик' : p.gender === 'girl' ? 'Девочка' : 'Универсал'}
        </span>
      )),
      isSame: new Set(pets.map((p) => p.gender)).size === 1,
    },
    {
      label: 'Окрас',
      values: pets.map((p) => p.color),
      isSame: new Set(pets.map((p) => p.color)).size === 1,
    },
    {
      label: 'Метрика',
      values: pets.map((p) => (
        <span key={p.id} className="inline-flex items-center gap-1 font-semibold text-lapki-emerald">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          {p.registrySystem}
        </span>
      )),
      isSame: new Set(pets.map((p) => p.registrySystem)).size === 1,
    },
    {
      label: 'Прививки',
      values: pets.map((p) => p.vaccinesInfo),
      isSame: new Set(pets.map((p) => p.vaccinesInfo)).size === 1,
    },
    {
      label: 'Ветпаспорт',
      values: pets.map((p) => (
        <span
          key={p.id}
          className={cn(
            'inline-flex items-center gap-1 font-semibold',
            p.hasVetPassport ? 'text-lapki-emerald' : 'text-lapki-muted',
          )}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {p.hasVetPassport ? 'Есть' : 'Справка'}
        </span>
      )),
      isSame: new Set(pets.map((p) => p.hasVetPassport)).size === 1,
    },
    {
      label: 'Заводчик',
      values: pets.map((p) => {
        const n = getNurseryById(p.nurseryId);
        return (
          <div key={p.id} className="leading-tight">
            <div className="font-semibold text-lapki-ink">{n.ownerName}</div>
            <div className="text-[11px] text-lapki-muted">«{n.name}»</div>
          </div>
        );
      }),
      isSame: new Set(pets.map((p) => p.nurseryId)).size === 1,
    },
    {
      label: 'Рейтинг',
      values: pets.map((p) => {
        const n = getNurseryById(p.nurseryId);
        return (
          <span key={p.id} className="inline-flex items-center gap-1 font-semibold">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
            {n.rating} ({n.reviewCount})
          </span>
        );
      }),
      isSame: new Set(pets.map((p) => getNurseryById(p.nurseryId).rating)).size === 1,
    },
    {
      label: 'Город',
      values: pets.map((p) => (
        <span key={p.id} className="inline-flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-lapki-muted shrink-0" />
          {p.city}
        </span>
      )),
      isSame: new Set(pets.map((p) => p.city)).size === 1,
    },
  ];

  const leadPet = pets[0];
  if (!leadPet) return null;
  const visibleRows = onlyDiff ? rows.filter((r) => !r.isSame) : rows;
  const colTemplate =
    pets.length === 3
      ? '100px repeat(3, minmax(125px, 1fr))'
      : pets.length === 1
        ? '104px 1fr'
        : '104px repeat(2, 1fr)';

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      <header className="h-14 px-4 glass-bar flex items-center justify-between shrink-0 pt-safe">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex items-center gap-0.5 text-[15px] font-medium text-lapki-azure -ml-1"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Назад</span>
        </button>
        <span className="text-[16px] font-bold text-lapki-ink">Сравнение</span>
        <div className="w-9 h-9 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-accent">
          <Scale className="w-4 h-4" />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-36 flex flex-col gap-4 no-scrollbar">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-lapki-ink">
            Сравнение позиций
          </h1>
          <p className="text-[13px] text-lapki-muted mt-0.5">
            {pluralizePets(pets.length)} с проверкой
          </p>
        </div>

        {/* Toggle Only Differences */}
        <button
          type="button"
          onClick={() => {
            haptic.selection();
            setOnlyDiff((v) => !v);
          }}
          className="w-full px-3.5 py-2.5 rounded-2xl bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] shadow-sm flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-lapki-azure" />
            <span className="text-[13.5px] font-semibold text-lapki-ink">Только различия</span>
          </div>
          <div
            className={cn(
              'w-11 h-6 rounded-full p-0.5 transition-colors flex items-center',
              onlyDiff ? 'bg-lapki-accent justify-end' : 'bg-lapki-elevated justify-start',
            )}
          >
            <div className="w-5 h-5 rounded-full bg-white shadow" />
          </div>
        </button>

        {/* Matrix Container */}
        <div className="w-full overflow-x-auto no-scrollbar rounded-[24px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] shadow-glass-card p-2.5">
          <div className="min-w-[360px] flex flex-col gap-1.5">
            {/* Cards Row */}
            <div style={{ display: 'grid', gridTemplateColumns: colTemplate, gap: '8px' }} className="pb-2">
              <div className="p-2.5 rounded-2xl bg-lapki-elevated/70 flex flex-col justify-end">
                <span className="text-[10px] font-bold uppercase tracking-wider text-lapki-muted">
                  Кандидаты
                </span>
                <span className="text-[13px] font-bold text-lapki-ink mt-0.5">В подборке</span>
              </div>

              {pets.map((p) => (
                <div
                  key={p.id}
                  className="relative p-2 rounded-2xl bg-lapki-elevated/70 flex flex-col gap-1.5"
                >
                  {pets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        removeCompare(p.id);
                        if (pets.length <= 2) setOpen(false);
                      }}
                      aria-label={`Убрать ${p.name}`}
                      className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full bg-lapki-card shadow flex items-center justify-center text-lapki-muted hover:text-red-500"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="relative aspect-square rounded-xl overflow-hidden bg-lapki-card">
                    <SmartImage src={p.image} alt={p.name} category={p.category} className="w-full h-full" />
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-full bg-white/92 dark:bg-black/75 text-[10px] font-bold text-lapki-ink">
                      {p.badge}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[14.5px] font-bold text-lapki-ink truncate">{p.name}</span>
                    <span className="text-[11px] font-bold text-lapki-accent shrink-0 flex items-center gap-0.5">
                      ★ {p.rating}
                    </span>
                  </div>
                  <span className="text-[11.5px] text-lapki-muted truncate">{p.breed}</span>
                  <span className="text-[14.5px] font-bold text-lapki-accent price-numeral">
                    {formatPrice(p.price)}
                  </span>
                </div>
              ))}
            </div>

            {/* Parameter Rows */}
            {visibleRows.map((row, idx) => (
              <div
                key={row.label}
                style={{ display: 'grid', gridTemplateColumns: colTemplate, gap: '8px' }}
                className={cn(
                  'items-center p-2.5 rounded-xl text-[12.5px]',
                  idx % 2 === 0 ? 'bg-lapki-elevated/60' : 'bg-transparent',
                )}
              >
                <div className="font-semibold text-lapki-muted">{row.label}</div>
                {row.values.map((val, vi) => (
                  <div key={vi} className="text-lapki-ink leading-snug">
                    {val}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Expert Advice Box */}
        <div className="rounded-[22px] bg-lapki-card border border-black/[0.04] dark:border-white/[0.08] p-3.5 flex items-start gap-3 shadow-sm">
          <div className="w-9 h-9 rounded-full bg-lapki-accentSoft text-lapki-accent shrink-0 flex items-center justify-center">
            <PawPrint className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[14px] font-bold text-lapki-ink">Совет эксперта Лапок</div>
            <p className="text-[12.5px] text-lapki-muted mt-0.5 leading-snug">
              {leadPet.name} полностью прошёл плановую проверку ({leadPet.vetCheckDate}) и готов к
              знакомству или бережной передаче уже на этой неделе.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Sticky Actions */}
      <div className="fixed bottom-0 inset-x-0 z-30 pb-safe px-4 py-3 glass-bar border-t border-black/[0.06] dark:border-white/[0.1] max-w-[440px] mx-auto flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            haptic.impact('medium');
            setOpen(false);
            openBooking(leadPet.id);
          }}
          className="w-full h-12 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-bold text-[14.5px] shadow-cta-orange flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <span>Перейти к бронированию: {leadPet.name}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            setOpen(false);
            openBreederChat(leadPet.nurseryId, leadPet.name);
          }}
          className="w-full h-11 rounded-full bg-lapki-elevated text-lapki-ink font-semibold text-[13.5px] flex items-center justify-center gap-2"
        >
          <MessageSquare className="w-4 h-4 text-lapki-azure" />
          <span>Написать заводчику</span>
        </button>
      </div>
    </div>
  );
}
