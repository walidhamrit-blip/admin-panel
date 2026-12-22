import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import {
  PERIODS,
  categorySplit,
  computeMetrics,
  delta,
  funnel,
  heatmap,
  monthlyRevenue,
  splitBy,
  trafficSources,
  type Period,
} from '../lib/analytics';
import {
  formatCompact,
  formatEUR,
  formatEURInt,
  formatNumber,
  formatPercent,
} from '../lib/format';
import { BarChart, Donut, Funnel, Heatmap, HorizontalBars } from '../components/charts';
import { Card, Delta, Segmented } from '../components/ui';

export function AnalyticsPage() {
  const { data } = useStore();
  const [period, setPeriod] = useState<Period>('30d');

  const m = useMemo(
    () => computeMetrics(data.orders, data.traffic, period),
    [data.orders, data.traffic, period]
  );
  const monthly = useMemo(() => monthlyRevenue(data.orders, 24), [data.orders]);
  const steps = useMemo(() => funnel(data.orders, data.traffic, m.range), [data.orders, data.traffic, m.range]);
  const sources = useMemo(() => trafficSources(m.sessions, m.range), [m.sessions, m.range]);
  const categories = useMemo(
    () => categorySplit(data.orders, data.products, m.range),
    [data.orders, data.products, m.range]
  );
  const channels = useMemo(() => splitBy(data.orders, m.range, (o) => o.channel), [data.orders, m.range]);
  const matrix = useMemo(() => heatmap(data.orders, m.range), [data.orders, m.range]);

  const yearCur = monthly.slice(-12).reduce((s, p) => s + p.value, 0);
  const yearPrev = monthly.slice(-24, -12).reduce((s, p) => s + p.value, 0);
  const channelTotal = channels.reduce((s, c) => s + c.value, 0) || 1;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">Analyses</h1>
          <p className="mt-1 text-sm text-ink-3">
            Performance des ventes, acquisition et comportement d’achat.
          </p>
        </div>
        <Segmented options={PERIODS} value={period} onChange={setPeriod} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-ink-3">Chiffre d’affaires</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">
            {formatEURInt(m.revenue)}
          </p>
          <div className="mt-1">
            <Delta value={delta(m.revenue, m.revenuePrev)} />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-3">Commandes</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">
            {formatNumber(m.orders)}
          </p>
          <div className="mt-1">
            <Delta value={delta(m.orders, m.ordersPrev)} />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-3">Sessions</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">
            {formatCompact(m.sessions)}
          </p>
          <div className="mt-1">
            <Delta value={delta(m.sessions, m.sessionsPrev)} />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-3">Taux de conversion</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">
            {formatPercent(m.conversion, 2)}
          </p>
          <div className="mt-1">
            <Delta value={delta(m.conversion, m.conversionPrev)} />
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              Chiffre d’affaires mensuel
            </h2>
            <p className="mt-0.5 text-xs text-ink-3">24 derniers mois, avec comparaison à l’année précédente</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="font-display text-lg font-semibold tabular-nums text-ink">
              {formatEURInt(yearCur)}
            </p>
            <p className="text-xs text-ink-3">
              12 derniers mois · <Delta value={delta(yearCur, yearPrev)} />
            </p>
          </div>
        </div>
        <div className="mt-4">
          <BarChart
            data={monthly}
            height={300}
            showPrev
            valueFormat={(v) => formatEURInt(v)}
            curLabel="Cette année"
            prevLabel="Année précédente"
          />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4 sm:p-5">
          <h2 className="font-display text-base font-semibold text-ink">Entonnoir de conversion</h2>
          <p className="mt-0.5 mb-4 text-xs text-ink-3">Du visiteur à la commande payée</p>
          <Funnel steps={steps} />
          <p className="mt-4 border-t border-line pt-3 text-xs text-ink-3">
            Taux de conversion global :{' '}
            <span className="font-medium tabular-nums text-ink">{formatPercent(m.conversion, 2)}</span>
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <h2 className="font-display text-base font-semibold text-ink">Sources de trafic</h2>
          <p className="mt-0.5 mb-4 text-xs text-ink-3">Sessions par canal d’acquisition</p>
          <HorizontalBars
            data={sources.map((s) => ({
              label: s.label,
              value: s.sessions,
              hint: formatPercent(s.conversion, 1),
            }))}
            valueFormat={(v) => formatNumber(v)}
          />
          <p className="mt-4 border-t border-line pt-3 text-xs text-ink-3">
            Le taux affiché correspond à la conversion de chaque source.
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <h2 className="font-display text-base font-semibold text-ink">Ventes par catégorie</h2>
          <p className="mt-0.5 mb-5 text-xs text-ink-3">Répartition du chiffre d’affaires</p>
          <Donut
            data={categories.map((c) => ({ label: c.label, value: c.value }))}
            valueFormat={(v) => formatEURInt(v)}
            centerLabel="Total"
          />
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        <h2 className="font-display text-base font-semibold text-ink">Moments de commande</h2>
        <p className="mt-0.5 mb-4 text-xs text-ink-3">
          Nombre de commandes par jour de la semaine et tranche horaire
        </p>
        <Heatmap matrix={matrix} />
      </Card>

      <Card className="overflow-hidden">
        <div className="px-4 py-4 sm:px-5">
          <h2 className="font-display text-base font-semibold text-ink">Performance par canal</h2>
          <p className="mt-0.5 text-xs text-ink-3">Chiffre d’affaires, volume et panier moyen</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-y border-line bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                <th className="px-4 py-2.5 text-left sm:px-5">Canal</th>
                <th className="px-3 py-2.5 text-right">Commandes</th>
                <th className="px-3 py-2.5 text-right">Chiffre d’affaires</th>
                <th className="px-3 py-2.5 text-right">Panier moyen</th>
                <th className="px-4 py-2.5 text-right">Part</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {channels.map((c) => (
                <tr key={c.label} className="transition-colors hover:bg-surface-2">
                  <td className="px-4 py-3 font-medium text-ink sm:px-5">{c.label}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-ink-2">{formatNumber(c.count)}</td>
                  <td className="px-3 py-3 text-right font-medium tabular-nums text-ink">
                    {formatEUR(c.value)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-ink-2">
                    {formatEUR(c.count ? c.value / c.count : 0)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-ink-3">
                    {((c.value / channelTotal) * 100).toFixed(1).replace('.', ',')} %
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}