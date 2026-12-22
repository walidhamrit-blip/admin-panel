import type { Customer, DailyTraffic, Order, Product } from '../types';
import type { CustomerSegment } from '../types';
import { dayKey, formatMonthShort } from './format';

export type Period = '7d' | '30d' | '90d' | '12m';

export const PERIODS: { value: Period; label: string }[] = [
  { value: '7d', label: '7 jours' },
  { value: '30d', label: '30 jours' },
  { value: '90d', label: '90 jours' },
  { value: '12m', label: '12 mois' },
];

export interface Range {
  start: Date;
  end: Date;
  prevStart: Date;
  prevEnd: Date;
  days: number;
}

export function getRange(period: Period, now: Date = new Date()): Range {
  const end = new Date(now);
  if (period === '12m') {
    const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const prevStart = new Date(start.getFullYear() - 1, start.getMonth(), 1);
    const prevEnd = new Date(start.getTime() - 1);
    const days = Math.round((end.getTime() - start.getTime()) / 86400000);
    return { start, end, prevStart, prevEnd, days };
  }
  const n = period === '7d' ? 7 : period === '30d' ? 30 : 90;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (n - 1));
  const prevStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (2 * n - 1));
  const prevEnd = new Date(start.getTime() - 1);
  return { start, end, prevStart, prevEnd, days: n };
}

export const isRevenueOrder = (o: Order): boolean =>
  o.status !== 'cancelled' && o.status !== 'refunded';

const ts = (iso: string): number => new Date(iso).getTime();

export const inRange = (o: Order, a: Date, b: Date): boolean => {
  const t = ts(o.createdAt);
  return t >= a.getTime() && t <= b.getTime();
};

export interface SeriesPoint {
  label: string;
  fullLabel: string;
  value: number;
  prev: number;
  count: number;
  prevCount: number;
}

export interface Metrics {
  revenue: number;
  revenuePrev: number;
  orders: number;
  ordersPrev: number;
  aov: number;
  aovPrev: number;
  sessions: number;
  sessionsPrev: number;
  conversion: number;
  conversionPrev: number;
  units: number;
  unitsPrev: number;
  series: SeriesPoint[];
  range: Range;
}

function sumTraffic(traffic: DailyTraffic[], a: Date, b: Date, field: keyof DailyTraffic): number {
  const ka = dayKey(a);
  const kb = dayKey(b);
  let total = 0;
  for (const t of traffic) {
    if (t.date >= ka && t.date <= kb) total += t[field] as number;
  }
  return total;
}

function bucket(
  orders: Order[],
  start: Date,
  end: Date
): { revenue: number; count: number; units: number } {
  let revenue = 0;
  let count = 0;
  let units = 0;
  for (const o of orders) {
    if (!inRange(o, start, end)) continue;
    count += 1;
    if (isRevenueOrder(o)) {
      revenue += o.total;
      units += o.items.reduce((s, i) => s + i.qty, 0);
    }
  }
  return { revenue, count, units };
}

function buildSeries(cur: Order[], prev: Order[], period: Period, r: Range): SeriesPoint[] {
  const pts: SeriesPoint[] = [];
  if (period === '12m') {
    for (let i = 0; i < 12; i++) {
      const m = new Date(r.start.getFullYear(), r.start.getMonth() + i, 1);
      const mEnd = new Date(m.getFullYear(), m.getMonth() + 1, 0, 23, 59, 59, 999);
      const pm = new Date(m.getFullYear() - 1, m.getMonth(), 1);
      const pmEnd = new Date(pm.getFullYear(), pm.getMonth() + 1, 0, 23, 59, 59, 999);
      const c = bucket(cur, m, mEnd);
      const p = bucket(prev, pm, pmEnd);
      const cap = formatMonthShort(m);
      pts.push({
        label: cap.charAt(0).toUpperCase() + cap.slice(1),
        fullLabel: `${cap.charAt(0).toUpperCase() + cap.slice(1)} ${m.getFullYear()}`,
        value: c.revenue,
        prev: p.revenue,
        count: c.count,
        prevCount: p.count,
      });
    }
    return pts;
  }
  for (let i = 0; i < r.days; i++) {
    const d = new Date(r.start.getFullYear(), r.start.getMonth(), r.start.getDate() + i);
    const dEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
    const pd = new Date(r.prevStart.getFullYear(), r.prevStart.getMonth(), r.prevStart.getDate() + i);
    const pdEnd = new Date(pd.getFullYear(), pd.getMonth(), pd.getDate(), 23, 59, 59, 999);
    const c = bucket(cur, d, dEnd);
    const p = bucket(prev, pd, pdEnd);
    const cap = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
    pts.push({
      label: `${d.getDate()} ${d.toLocaleDateString('fr-FR', { month: 'short' })}`,
      fullLabel: cap.charAt(0).toUpperCase() + cap.slice(1),
      value: c.revenue,
      prev: p.revenue,
      count: c.count,
      prevCount: p.count,
    });
  }
  return pts;
}

export function computeMetrics(
  orders: Order[],
  traffic: DailyTraffic[],
  period: Period,
  now: Date = new Date()
): Metrics {
  const r = getRange(period, now);
  const cur = orders.filter((o) => inRange(o, r.start, r.end));
  const prev = orders.filter((o) => inRange(o, r.prevStart, r.prevEnd));
  const c = bucket(cur, r.start, r.end);
  const p = bucket(prev, r.prevStart, r.prevEnd);
  const sessions = sumTraffic(traffic, r.start, r.end, 'sessions');
  const sessionsPrev = sumTraffic(traffic, r.prevStart, r.prevEnd, 'sessions');
  return {
    revenue: c.revenue,
    revenuePrev: p.revenue,
    orders: c.count,
    ordersPrev: p.count,
    aov: c.count ? c.revenue / c.count : 0,
    aovPrev: p.count ? p.revenue / p.count : 0,
    sessions,
    sessionsPrev,
    conversion: sessions ? (c.count / sessions) * 100 : 0,
    conversionPrev: sessionsPrev ? (p.count / sessionsPrev) * 100 : 0,
    units: c.units,
    unitsPrev: p.units,
    series: buildSeries(cur, prev, period, r),
    range: r,
  };
}

export const delta = (cur: number, prev: number): number | null =>
  prev > 0 ? ((cur - prev) / prev) * 100 : null;

export interface ProductPerformance {
  product: Product;
  units: number;
  revenue: number;
}

export function topProducts(
  orders: Order[],
  products: Product[],
  r: Range,
  limit = 5
): ProductPerformance[] {
  const map = new Map<string, { units: number; revenue: number }>();
  for (const o of orders) {
    if (!inRange(o, r.start, r.end) || !isRevenueOrder(o)) continue;
    for (const it of o.items) {
      const e = map.get(it.productId) ?? { units: 0, revenue: 0 };
      e.units += it.qty;
      e.revenue += it.price * it.qty;
      map.set(it.productId, e);
    }
  }
  const out: ProductPerformance[] = [];
  for (const [id, v] of map) {
    const product = products.find((p) => p.id === id);
    if (product) out.push({ product, ...v });
  }
  return out.sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

export function unitsSold(orders: Order[], productId: string, days = 30): number {
  const since = Date.now() - days * 86400000;
  let units = 0;
  for (const o of orders) {
    if (ts(o.createdAt) < since || !isRevenueOrder(o)) continue;
    for (const it of o.items) if (it.productId === productId) units += it.qty;
  }
  return units;
}

export function splitBy(
  orders: Order[],
  r: Range,
  key: (o: Order) => string
): { label: string; value: number; count: number }[] {
  const map = new Map<string, { value: number; count: number }>();
  for (const o of orders) {
    if (!inRange(o, r.start, r.end) || !isRevenueOrder(o)) continue;
    const k = key(o);
    const e = map.get(k) ?? { value: 0, count: 0 };
    e.value += o.total;
    e.count += 1;
    map.set(k, e);
  }
  return [...map.entries()]
    .map(([label, v]) => ({ label, ...v }))
    .sort((a, b) => b.value - a.value);
}

export function categorySplit(
  orders: Order[],
  products: Product[],
  r: Range
): { label: string; value: number; count: number }[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return splitBy(orders, r, (o) => {
    const first = o.items[0];
    return byId.get(first?.productId ?? '')?.category ?? 'Autres';
  });
}

export function heatmap(orders: Order[], r: Range): number[][] {
  const matrix: number[][] = Array.from({ length: 7 }, () => Array.from({ length: 12 }, () => 0));
  for (const o of orders) {
    if (!inRange(o, r.start, r.end)) continue;
    const d = new Date(o.createdAt);
    const row = (d.getDay() + 6) % 7; // lundi = 0
    const col = Math.floor(d.getHours() / 2);
    matrix[row][col] += 1;
  }
  return matrix;
}

export interface FunnelStep {
  label: string;
  value: number;
}

export function funnel(orders: Order[], traffic: DailyTraffic[], r: Range): FunnelStep[] {
  const sessions = sumTraffic(traffic, r.start, r.end, 'sessions');
  const carts = sumTraffic(traffic, r.start, r.end, 'carts');
  const checkouts = sumTraffic(traffic, r.start, r.end, 'checkouts');
  let paid = 0;
  for (const o of orders) {
    if (inRange(o, r.start, r.end) && o.paymentStatus === 'paid') paid += 1;
  }
  return [
    { label: 'Visites', value: sessions },
    { label: 'Paniers créés', value: carts },
    { label: 'Passage en caisse', value: checkouts },
    { label: 'Commandes payées', value: paid },
  ];
}

export interface TrafficSource {
  label: string;
  sessions: number;
  share: number;
  conversion: number;
}

const SOURCES: { label: string; share: number; conv: number }[] = [
  { label: 'Recherche Google', share: 0.36, conv: 2.9 },
  { label: 'Instagram', share: 0.22, conv: 2.3 },
  { label: 'Accès direct', share: 0.17, conv: 3.4 },
  { label: 'E-mail', share: 0.12, conv: 4.6 },
  { label: 'Marketplace', share: 0.08, conv: 2.1 },
  { label: 'TikTok', share: 0.05, conv: 1.4 },
];

export function trafficSources(totalSessions: number, r: Range): TrafficSource[] {
  // légère variation déterministe selon la période
  const seed = r.days;
  return SOURCES.map((s, i) => {
    const jitter = 1 + (((seed * (i + 3)) % 11) - 5) / 100;
    const sessions = Math.round(totalSessions * s.share * jitter);
    return {
      label: s.label,
      sessions,
      share: totalSessions ? (sessions / totalSessions) * 100 : 0,
      conversion: s.conv,
    };
  }).sort((a, b) => b.sessions - a.sessions);
}

export function monthlyRevenue(orders: Order[], months = 24, now: Date = new Date()): SeriesPoint[] {
  const pts: SeriesPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mEnd = new Date(m.getFullYear(), m.getMonth() + 1, 0, 23, 59, 59, 999);
    const pm = new Date(m.getFullYear() - 1, m.getMonth(), 1);
    const pmEnd = new Date(pm.getFullYear(), pm.getMonth() + 1, 0, 23, 59, 59, 999);
    const c = bucket(orders, m, mEnd);
    const p = bucket(orders, pm, pmEnd);
    const cap = formatMonthShort(m);
    const label = cap.charAt(0).toUpperCase() + cap.slice(1);
    pts.push({
      label,
      fullLabel: `${label} ${m.getFullYear()}`,
      value: c.revenue,
      prev: p.revenue,
      count: c.count,
      prevCount: p.count,
    });
  }
  return pts;
}

export interface CustomerStats {
  count: number;
  ltv: number;
  aov: number;
  lastOrderAt: string | null;
  firstOrderAt: string | null;
  segment: CustomerSegment;
}

export function customerStatsMap(
  customers: Customer[],
  orders: Order[],
  now: number = Date.now()
): Map<string, CustomerStats> {
  const map = new Map<string, CustomerStats>();
  for (const c of customers) {
    map.set(c.id, {
      count: 0,
      ltv: 0,
      aov: 0,
      lastOrderAt: null,
      firstOrderAt: null,
      segment: 'Nouveau',
    });
  }
  for (const o of orders) {
    const s = map.get(o.customerId);
    if (!s) continue;
    s.count += 1;
    if (isRevenueOrder(o)) s.ltv += o.total;
    if (!s.lastOrderAt || ts(o.createdAt) > ts(s.lastOrderAt)) s.lastOrderAt = o.createdAt;
    if (!s.firstOrderAt || ts(o.createdAt) < ts(s.firstOrderAt)) s.firstOrderAt = o.createdAt;
  }
  for (const s of map.values()) {
    s.aov = s.count ? s.ltv / s.count : 0;
    const last = s.lastOrderAt ? ts(s.lastOrderAt) : 0;
    const first = s.firstOrderAt ? ts(s.firstOrderAt) : now;
    const daysSinceLast = (now - last) / 86400000;
    const daysSinceFirst = (now - first) / 86400000;
    if (s.count === 0) s.segment = 'Nouveau';
    else if (s.ltv >= 900 || s.count >= 5) s.segment = 'VIP';
    else if (daysSinceLast > 180) s.segment = 'À risque';
    else if (daysSinceFirst <= 60) s.segment = 'Nouveau';
    else s.segment = 'Fidèle';
  }
  return map;
}

export function monthToDateRevenue(orders: Order[], now: Date = new Date()): number {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return bucket(orders, start, now).revenue;
}