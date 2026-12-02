import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CreditCard,
  Package,
  ShoppingBag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import type { ActivityLogEntry, PetItem, RealtimeOrderRecord, RealtimeUserRecord } from '../../types';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';

interface AdminAnalyticsChartProps {
  orders: RealtimeOrderRecord[];
  logs: ActivityLogEntry[];
  catalogItems: PetItem[];
  users: RealtimeUserRecord[];
  nowMs: number;
}

type MetricMode = 'revenue' | 'orders' | 'activity';
type RangeMode = '7d' | '14d' | '24h';

interface ChartBucket {
  key: string;
  shortLabel: string;
  fullLabel: string;
  ordersCount: number;
  revenue: number;
  escrow: number;
  activityCount: number;
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`;
  let d = `M ${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]!;
    const p1 = points[i + 1]!;
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export default function AdminAnalyticsChart({
  orders,
  logs,
  catalogItems,
  users,
  nowMs,
}: AdminAnalyticsChartProps) {
  const [metric, setMetric] = useState<MetricMode>('revenue');
  const [range, setRange] = useState<RangeMode>('7d');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [breakdownSource, setBreakdownSource] = useState<'orders' | 'catalog'>('orders');

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled'),
    [orders],
  );

  const buckets: ChartBucket[] = useMemo(() => {
    const now = new Date(nowMs);

    if (range === '24h') {
      const slotCount = 8; // 8 x 3h = 24h
      const slotMs = 3 * 60 * 60 * 1000;
      const endMs = nowMs;
      return Array.from({ length: slotCount }, (_, idx) => {
        const from = endMs - (slotCount - idx) * slotMs;
        const to = from + slotMs;
        const fromDate = new Date(from);
        const toDate = new Date(to);
        const hh1 = String(fromDate.getHours()).padStart(2, '0');
        const hh2 = String(toDate.getHours()).padStart(2, '0');

        const bucketOrders = activeOrders.filter((o) => o.createdAt >= from && o.createdAt < to);
        const bucketLogs = logs.filter((l) => l.createdAt >= from && l.createdAt < to);

        return {
          key: `24h-${idx}`,
          shortLabel: `${hh2}:00`,
          fullLabel: `${hh1}:00 – ${hh2}:00`,
          ordersCount: bucketOrders.length,
          revenue: bucketOrders.reduce((s, o) => s + (o.orderTotal || 0), 0),
          escrow: bucketOrders.reduce((s, o) => s + (o.depositTotal || 0), 0),
          activityCount: bucketLogs.length,
        };
      });
    }

    const daysCount = range === '14d' ? 14 : 7;
    const dayFmt = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit' });
    const weekdayFmt = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' });

    return Array.from({ length: daysCount }, (_, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (daysCount - 1 - idx));
      const startMs = d.getTime();
      const endMs = startMs + 24 * 60 * 60 * 1000;

      const dayOrders = activeOrders.filter((o) => o.createdAt >= startMs && o.createdAt < endMs);
      const dayLogs = logs.filter((l) => l.createdAt >= startMs && l.createdAt < endMs);

      const isToday = idx === daysCount - 1;
      const dateStr = dayFmt.format(d);
      const wd = weekdayFmt.format(d).replace('.', '');

      return {
        key: `day-${startMs}`,
        shortLabel: daysCount === 7 ? (isToday ? 'Сег.' : wd) : idx % 2 === 0 || isToday ? dateStr.slice(0, 5) : '',
        fullLabel: isToday ? `Сегодня (${dateStr})` : `${wd.toUpperCase()}, ${dateStr}`,
        ordersCount: dayOrders.length,
        revenue: dayOrders.reduce((s, o) => s + (o.orderTotal || 0), 0),
        escrow: dayOrders.reduce((s, o) => s + (o.depositTotal || 0), 0),
        activityCount: dayLogs.length,
      };
    });
  }, [activeOrders, logs, range, nowMs]);

  const values = useMemo(
    () =>
      buckets.map((b) =>
        metric === 'revenue'
          ? b.revenue
          : metric === 'orders'
            ? b.ordersCount
            : b.activityCount,
      ),
    [buckets, metric],
  );

  const maxVal = Math.max(1, ...values);
  const peakIdx = values.reduce((best, val, idx) => (val >= (values[best] ?? 0) ? idx : best), values.length - 1);
  const activeIdx =
    selectedIdx !== null && selectedIdx >= 0 && selectedIdx < buckets.length
      ? selectedIdx
      : peakIdx;
  const activeBucket = buckets[activeIdx] ?? buckets[buckets.length - 1]!;

  // SVG layout coordinates
  const svgW = 340;
  const svgH = 166;
  const padL = 12;
  const padR = 12;
  const padT = 18;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const points = useMemo(() => {
    const n = Math.max(1, buckets.length);
    return values.map((val, idx) => {
      const x = n === 1 ? padL + plotW / 2 : padL + (idx / (n - 1)) * plotW;
      const ratio = val / maxVal;
      const y = padT + plotH - ratio * plotH;
      return { x, y, val };
    });
  }, [buckets.length, values, maxVal, plotW, plotH]);

  const linePath = useMemo(() => buildSmoothPath(points), [points]);
  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    const first = points[0]!;
    const last = points[points.length - 1]!;
    const base = padT + plotH;
    return `${linePath} L ${last.x.toFixed(1)} ${base} L ${first.x.toFixed(1)} ${base} Z`;
  }, [linePath, points, plotH]);

  const strokeColor =
    metric === 'revenue' ? '#FF6B35' : metric === 'orders' ? '#00873E' : '#0058BC';
  const gradientId = `chart-grad-${metric}`;

  // KPIs
  const totalRevenue = activeOrders.reduce((s, o) => s + (o.orderTotal || 0), 0);
  const totalEscrow = activeOrders.reduce((s, o) => s + (o.depositTotal || 0), 0);
  const avgOrder = activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;
  const totalCatalogGmv = users.reduce((s, u) => s + (u.totalSpent || 0), 0);

  // Breakdown data
  const collectionStats = useMemo(() => {
    const meta = [
      { id: 'breaking_bad', label: 'Во все тяжкие', barClass: 'bg-lime-600' },
      { id: 'fnaf', label: 'Пять ночей с Фредди', barClass: 'bg-amber-600' },
      { id: 'the_boys', label: 'Пацаны', barClass: 'bg-lapki-accent' },
      { id: 'jjk', label: 'Магическая битва', barClass: 'bg-lapki-azure' },
      { id: 'rick_morty', label: 'Рик и Морти', barClass: 'bg-lapki-emerald' },
      { id: 'standard', label: 'Классика и товары', barClass: 'bg-amber-500' },
    ] as const;

    const itemMap = new Map(catalogItems.map((p) => [p.id, p]));
    const counts = new Map<string, number>();

    if (breakdownSource === 'orders' && activeOrders.length > 0) {
      for (const ord of activeOrders) {
        for (const it of ord.items) {
          const pet = itemMap.get(it.petId);
          const col = pet?.collection || 'standard';
          counts.set(col, (counts.get(col) || 0) + it.quantity);
        }
      }
    } else {
      for (const pet of catalogItems) {
        if (pet.status === 'hidden') continue;
        const col = pet.collection || 'standard';
        counts.set(col, (counts.get(col) || 0) + 1);
      }
    }

    const total = Math.max(
      1,
      Array.from(counts.values()).reduce((a, b) => a + b, 0),
    );
    return meta.map((m) => {
      const count = counts.get(m.id) || 0;
      return {
        ...m,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [activeOrders, catalogItems, breakdownSource]);

  const formatBreakdown = useMemo(() => {
    const delivery = activeOrders.filter((o) => o.format === 'delivery').length;
    const meeting = activeOrders.filter((o) => o.format === 'meeting').length;
    const video = activeOrders.filter((o) => o.format === 'video').length;
    const total = Math.max(1, delivery + meeting + video);
    return [
      { label: 'Зоо-доставка', count: delivery, pct: Math.round((delivery / total) * 100), color: 'bg-lapki-accent' },
      { label: 'В питомнике', count: meeting, pct: Math.round((meeting / total) * 100), color: 'bg-lapki-emerald' },
      { label: 'Видео-показ', count: video, pct: Math.round((video / total) * 100), color: 'bg-lapki-azure' },
    ];
  }, [activeOrders]);

  const paymentBreakdown = useMemo(() => {
    const tg = activeOrders.filter((o) => o.paymentMethod === 'tg_pay').length;
    const card = activeOrders.filter((o) => o.paymentMethod === 'card').length;
    const ton = activeOrders.filter((o) => o.paymentMethod === 'ton').length;
    const total = Math.max(1, tg + card + ton);
    return [
      { label: 'Telegram Pay', count: tg, pct: Math.round((tg / total) * 100) },
      { label: 'Карта', count: card, pct: Math.round((card / total) * 100) },
      { label: 'TON Wallet', count: ton, pct: Math.round((ton / total) * 100) },
    ];
  }, [activeOrders]);

  const formatBucketValue = (b: ChartBucket) =>
    metric === 'revenue'
      ? formatPrice(b.revenue)
      : metric === 'orders'
        ? `${b.ordersCount} зак.`
        : `${b.activityCount} соб.`;

  const midGridLabel =
    metric === 'revenue'
      ? formatPrice(maxVal / 2)
      : String(Math.round((maxVal / 2) * 10) / 10);
  const topGridLabel = metric === 'revenue' ? formatPrice(maxVal) : String(maxVal);

  return (
    <div className="flex flex-col gap-3.5">
      {/* Main Interactive Chart Card */}
      <section className="rounded-[24px] bg-lapki-card p-4 border border-black/[0.04] dark:border-white/[0.08] shadow-sm flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-lapki-accentSoft text-lapki-accent flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15.5px] font-bold text-lapki-ink leading-tight">
                График динамики
              </h2>
              <p className="text-[11px] text-lapki-muted">
                Нажмите на любую точку графика для деталей
              </p>
            </div>
          </div>

          <div className="p-0.5 rounded-full bg-lapki-elevated flex gap-0.5">
            {(
              [
                { id: '7d', label: '7д' },
                { id: '14d', label: '14д' },
                { id: '24h', label: '24ч' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRange(r.id);
                  setSelectedIdx(null);
                }}
                className={cn(
                  'px-2.5 py-1 rounded-full text-[11px] font-bold transition-all',
                  range === r.id ? 'bg-lapki-card text-lapki-ink shadow-xs' : 'text-lapki-muted',
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Metric Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-lapki-elevated">
          {(
            [
              { id: 'revenue', label: 'Выручка', icon: BarChart3 },
              { id: 'orders', label: 'Заказы', icon: ShoppingBag },
              { id: 'activity', label: 'События', icon: Activity },
            ] as const
          ).map((m) => {
            const Icon = m.icon;
            const active = metric === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={cn(
                  'py-1.5 px-2 rounded-xl text-[11.5px] font-bold flex items-center justify-center gap-1 transition-all',
                  active ? 'bg-lapki-card text-lapki-ink shadow-xs' : 'text-lapki-muted',
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Point Tooltip Strip */}
        <div className="px-3 py-2 rounded-2xl bg-lapki-elevated/80 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10.5px] font-semibold text-lapki-muted uppercase tracking-wider">
              {activeBucket.fullLabel}
            </div>
            <div className="text-[17px] font-extrabold text-lapki-ink price-numeral leading-tight mt-0.5">
              {formatBucketValue(activeBucket)}
            </div>
          </div>
          <div className="text-right text-[11px] text-lapki-muted price-numeral shrink-0">
            <div>Заказов: <strong className="text-lapki-ink">{activeBucket.ordersCount}</strong></div>
            <div>Эскроу: <strong className="text-lapki-emerald">{formatPrice(activeBucket.escrow)}</strong></div>
          </div>
        </div>

        {/* Interactive SVG Hybrid Area + Bar + Line Chart */}
        <div className="relative w-full select-none">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-[176px] overflow-visible"
            role="img"
            aria-label="Интерактивный график заказов и активности"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal dashed gridlines */}
            {[0, 0.5, 1].map((frac) => {
              const y = padT + plotH * frac;
              const label = frac === 0 ? topGridLabel : frac === 0.5 ? midGridLabel : '0';
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.1"
                    strokeDasharray="3 4"
                  />
                  <text
                    x={svgW - padR}
                    y={y - 3}
                    textAnchor="end"
                    className="fill-lapki-subtle text-[9px] font-semibold price-numeral"
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            {/* Subtle background bars per bucket */}
            {points.map((pt, idx) => {
              const barW = Math.max(8, Math.min(20, plotW / Math.max(1, buckets.length) - 6));
              const barH = Math.max(3, padT + plotH - pt.y);
              const isSelected = idx === activeIdx;
              return (
                <rect
                  key={buckets[idx]!.key}
                  x={pt.x - barW / 2}
                  y={padT + plotH - barH}
                  width={barW}
                  height={barH}
                  rx={4}
                  fill={strokeColor}
                  fillOpacity={isSelected ? 0.28 : 0.1}
                  className="transition-all duration-200"
                />
              );
            })}

            {/* Area Fill */}
            {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

            {/* Smooth Line */}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}

            {/* Selected vertical guideline */}
            {points[activeIdx] && (
              <line
                x1={points[activeIdx]!.x}
                x2={points[activeIdx]!.x}
                y1={padT}
                y2={padT + plotH}
                stroke={strokeColor}
                strokeOpacity="0.4"
                strokeDasharray="2 3"
              />
            )}

            {/* Data Points + Interactive Tap Targets + X Labels */}
            {points.map((pt, idx) => {
              const b = buckets[idx]!;
              const isSelected = idx === activeIdx;
              const hitW = plotW / Math.max(1, buckets.length);
              return (
                <g
                  key={b.key}
                  onClick={() => setSelectedIdx(idx)}
                  className="cursor-pointer"
                >
                  <rect
                    x={pt.x - hitW / 2}
                    y={0}
                    width={hitW}
                    height={svgH}
                    fill="transparent"
                  />
                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={7}
                      fill={strokeColor}
                      fillOpacity="0.22"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 4 : 2.6}
                    fill={isSelected ? strokeColor : 'var(--bg-card)'}
                    stroke={strokeColor}
                    strokeWidth={isSelected ? 2 : 1.8}
                  />
                  {b.shortLabel && (
                    <text
                      x={pt.x}
                      y={svgH - 6}
                      textAnchor="middle"
                      className={cn(
                        'text-[9.5px] font-semibold price-numeral',
                        isSelected ? 'fill-lapki-ink font-bold' : 'fill-lapki-muted',
                      )}
                    >
                      {b.shortLabel}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-black/[0.05] dark:border-white/[0.08]">
          <div className="p-2.5 rounded-2xl bg-lapki-elevated text-center">
            <div className="text-[13.5px] font-extrabold text-lapki-ink price-numeral truncate">
              {formatPrice(totalRevenue || totalCatalogGmv)}
            </div>
            <div className="text-[10px] text-lapki-muted mt-0.5">Объём заказов</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-lapki-elevated text-center">
            <div className="text-[13.5px] font-extrabold text-lapki-emerald price-numeral truncate">
              {formatPrice(totalEscrow)}
            </div>
            <div className="text-[10px] text-lapki-muted mt-0.5">На эскроу</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-lapki-elevated text-center">
            <div className="text-[13.5px] font-extrabold text-lapki-accent price-numeral truncate">
              {formatPrice(avgOrder)}
            </div>
            <div className="text-[10px] text-lapki-muted mt-0.5">Средний чек</div>
          </div>
        </div>
      </section>

      {/* Collection Breakdown Bars */}
      <section className="rounded-[24px] bg-lapki-card p-4 border border-black/[0.04] dark:border-white/[0.08] shadow-sm flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-lapki-azure" />
            <h3 className="text-[14.5px] font-bold text-lapki-ink">Доля по коллекциям</h3>
          </div>
          <div className="p-0.5 rounded-full bg-lapki-elevated flex gap-0.5">
            <button
              type="button"
              onClick={() => setBreakdownSource('orders')}
              className={cn(
                'px-2.5 py-1 rounded-full text-[10.5px] font-bold',
                breakdownSource === 'orders' ? 'bg-lapki-card text-lapki-ink shadow-xs' : 'text-lapki-muted',
              )}
            >
              Заказы
            </button>
            <button
              type="button"
              onClick={() => setBreakdownSource('catalog')}
              className={cn(
                'px-2.5 py-1 rounded-full text-[10.5px] font-bold',
                breakdownSource === 'catalog' ? 'bg-lapki-card text-lapki-ink shadow-xs' : 'text-lapki-muted',
              )}
            >
              Витрина
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {collectionStats.map((row) => (
            <div key={row.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-lapki-ink">{row.label}</span>
                <span className="text-lapki-muted font-bold price-numeral">
                  {row.count} шт • {row.pct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-lapki-elevated overflow-hidden">
                <div
                  className={cn('h-full rounded-full transition-all duration-300', row.barClass)}
                  style={{ width: `${Math.max(row.count > 0 ? 6 : 0, row.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Delivery Formats & Payment Methods */}
      <div className="grid grid-cols-2 gap-2.5">
        <section className="rounded-[22px] bg-lapki-card p-3.5 border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-lapki-ink">
            <Truck className="w-4 h-4 text-lapki-accent shrink-0" />
            <span className="truncate">Получение</span>
          </div>
          <div className="flex flex-col gap-2">
            {formatBreakdown.map((f) => (
              <div key={f.label} className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-lapki-muted truncate">{f.label}</span>
                  <span className="font-bold text-lapki-ink price-numeral">{f.count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-lapki-elevated overflow-hidden">
                  <div
                    className={cn('h-full rounded-full', f.color)}
                    style={{ width: `${f.count > 0 ? Math.max(10, f.pct) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[22px] bg-lapki-card p-3.5 border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-lapki-ink">
            <CreditCard className="w-4 h-4 text-lapki-azure shrink-0" />
            <span className="truncate">Оплата</span>
          </div>
          <div className="flex flex-col gap-2">
            {paymentBreakdown.map((p) => (
              <div key={p.label} className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-lapki-muted truncate">{p.label}</span>
                  <span className="font-bold text-lapki-ink price-numeral">{p.count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-lapki-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full bg-lapki-azure"
                    style={{ width: `${p.count > 0 ? Math.max(10, p.pct) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
