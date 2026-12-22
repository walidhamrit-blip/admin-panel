import type { DailyTraffic } from '../types';
import { dayKey } from './format';
import type { Period, Range } from './analytics';

/** Sessions par seau (jour ou mois) sur la période courante. */
export function trafficSeries(traffic: DailyTraffic[], period: Period, r: Range): number[] {
  if (period === '12m') {
    const out: number[] = [];
    for (let i = 0; i < 12; i++) {
      const m = new Date(r.start.getFullYear(), r.start.getMonth() + i, 1);
      const prefix = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
      let sum = 0;
      for (const t of traffic) if (t.date.startsWith(prefix)) sum += t.sessions;
      out.push(sum);
    }
    return out;
  }
  const byKey = new Map(traffic.map((t) => [t.date, t]));
  const out: number[] = [];
  for (let i = 0; i < r.days; i++) {
    const d = new Date(r.start.getFullYear(), r.start.getMonth(), r.start.getDate() + i);
    out.push(byKey.get(dayKey(d))?.sessions ?? 0);
  }
  return out;
}