import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  PackageCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { useUI } from '../lib/nav';
import {
  PERIODS,
  computeMetrics,
  delta,
  splitBy,
  topProducts,
  type Period,
} from '../lib/analytics';
import { trafficSeries } from '../lib/traffic';
import { downloadCSV } from '../lib/csv';
import { formatEUR, formatEURInt, formatNumber, formatRelative, formatPercent } from '../lib/format';
import { ORDER_STATUS } from '../lib/status';
import { useToast } from '../components/toast';
import { AreaChart, Donut, Sparkline } from '../components/charts';
import { Badge, Button, Card, Checkbox, Delta, ProductImage, Segmented } from '../components/ui';
import { OrderStatusBadge, genTracking } from '../components/shared/badges';
import type { Order, OrderStatus } from '../types';

function KpiCard({
  label,
  value,
  deltaValue,
  previous,
  spark,
}: {
  label: string;
  value: string;
  deltaValue: number | null;
  previous: string;
  spark: number[];
}) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-3">{label}</span>
        <Delta value={deltaValue} />
      </div>
      <div className="mt-2.5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl font-semibold tracking-tight tabular-nums sm:text-[28px]">
            {value}
          </p>
          <p className="mt-1 truncate text-xs tabular-nums text-ink-3">{previous}</p>
        </div>
        <Sparkline data={spark} />
      </div>
    </Card>
  );
}

export function DashboardPage() {
  const { data, updateOrderStatus, adjustStock } = useStore();
  const { navigate, openOrder, openProductModal } = useUI();
  const { toast } = useToast();
  const [period, setPeriod] = useState<Period>('30d');
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');
  const [showPrev, setShowPrev] = useState(true);

  const m = useMemo(
    () => computeMetrics(data.orders, data.traffic, period),
    [data.orders, data.traffic, period]
  );
  const sessions = useMemo(
    () => trafficSeries(data.traffic, period, m.range),
    [data.traffic, period, m.range]
  );

  const series = useMemo(
    () =>
      m.series.map((s) => ({
        label: s.label,
        fullLabel: s.fullLabel,
        value: metric === 'revenue' ? s.value : s.count,
        prev: metric === 'revenue' ? s.prev : s.prevCount,
      })),
    [m.series, metric]
  );

  const aovSeries = useMemo(() => m.series.map((s) => (s.count ? s.value / s.count : 0)), [m.series]);
  const convSeries = useMemo(
    () => m.series.map((s, i) => (sessions[i] ? (s.count / sessions[i]) * 100 : 0)),
    [m.series, sessions]
  );

  const channels = useMemo(() => splitBy(data.orders, m.range, (o) => o.channel), [data.orders, m.range]);
  const top = useMemo(() => topProducts(data.orders, data.products, m.range, 5), [data.orders, data.products, m.range]);
  const toProcess = useMemo(
    () =>
      data.orders
        .filter((o) => o.status === 'pending' || o.status === 'processing')
        .slice(0, 6),
    [data.orders]
  );
  const toProcessCount = useMemo(
    () => data.orders.filter((o) => o.status === 'pending' || o.status === 'processing').length,
    [data.orders]
  );
  const recent = useMemo(() => data.orders.slice(0, 7), [data.orders]);
  const lowStock = useMemo(
    () =>
      data.products
        .filter((p) => p.status === 'active' && p.stock <= data.settings.lowStockThreshold)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 6),
    [data.products, data.settings.lowStockThreshold]
  );

  const todayLabel = useMemo(() => {
    const s = new Date().toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }, []);
  const greeting = new Date().getHours() < 18 ? 'Bonjour' : 'Bonsoir';
  const topMax = top[0]?.revenue || 1;

  const act = (o: Order, status: OrderStatus) => {
    updateOrderStatus(
      o.id,
      status,
      status === 'shipped'
        ? { carrier: o.carrier ?? 'Colissimo', tracking: o.tracking ?? genTracking() }
        : undefined
    );
    toast(`Commande ${o.number} · ${ORDER_STATUS[status].label}`);
  };

  const exportSeries = () => {
    downloadCSV(
      `tableau-de-bord-${period}.csv`,
      ['Période', 'Chiffre d’affaires (€)', 'Commandes'],
      m.series.map((s) => [s.fullLabel, s.value.toFixed(2), s.count])
    );
    toast('Export CSV téléchargé', { description: `Période : ${period}` });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-3">{todayLabel}</p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-[28px]">
            {greeting}, Camille
          </h1>
          <p className="mt-1 text-sm text-ink-3">
            {toProcessCount > 0
              ? `${toProcessCount} commande${toProcessCount > 1 ? 's' : ''} en attente de traitement aujourd’hui.`
              : 'Toutes les commandes sont à jour.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented options={PERIODS} value={period} onChange={setPeriod} />
          <Button variant="secondary" icon={Download} onClick={exportSeries}>
            Exporter
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Chiffre d’affaires"
          value={formatEURInt(m.revenue)}
          deltaValue={delta(m.revenue, m.revenuePrev)}
          previous={`contre ${formatEURInt(m.revenuePrev)}`}
          spark={m.series.map((s) => s.value)}
        />
        <KpiCard
          label="Commandes"
          value={formatNumber(m.orders)}
          deltaValue={delta(m.orders, m.ordersPrev)}
          previous={`${formatNumber(m.units)} articles vendus`}
          spark={m.series.map((s) => s.count)}
        />
        <KpiCard
          label="Panier moyen"
          value={formatEUR(m.aov)}
          deltaValue={delta(m.aov, m.aovPrev)}
          previous={`contre ${formatEUR(m.aovPrev)}`}
          spark={aovSeries}
        />
        <KpiCard
          label="Taux de conversion"
          value={formatPercent(m.conversion, 2)}
          deltaValue={delta(m.conversion, m.conversionPrev)}
          previous={`${formatNumber(m.sessions)} sessions`}
          spark={convSeries}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4 sm:p-5 lg:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                {metric === 'revenue' ? 'Chiffre d’affaires' : 'Commandes'} par{' '}
                {period === '12m' ? 'mois' : 'jour'}
              </h2>
              <p className="mt-0.5 text-xs text-ink-3">
                Comparaison avec la période précédente
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPrev((v) => !v)}
                className="flex items-center gap-2 text-xs text-ink-2"
              >
                <Checkbox checked={showPrev} onChange={setShowPrev} label="Afficher la période précédente" />
                Période précédente
              </button>
              <Segmented
                options={[
                  { value: 'revenue', label: 'CA' },
                  { value: 'orders', label: 'Commandes' },
                ]}
                value={metric}
                onChange={setMetric}
              />
            </div>
          </div>
          <div className="mt-4">
            <AreaChart
              data={series}
              showPrev={showPrev}
              height={300}
              valueFormat={(v) => (metric === 'revenue' ? formatEURInt(v) : formatNumber(v))}
              axisFormat={(v) => (metric === 'revenue' ? formatEURInt(v) : formatNumber(v))}
            />
          </div>
        </Card>

        <Card className="flex flex-col p-4 sm:p-5">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">Répartition des ventes</h2>
            <p className="mt-0.5 text-xs text-ink-3">Chiffre d’affaires par canal</p>
          </div>
          <div className="mt-5 flex flex-1 items-center">
            <Donut
              data={channels.map((c) => ({ label: c.label, value: c.value }))}
              valueFormat={(v) => formatEURInt(v)}
              centerLabel="Total"
            />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">Dernières commandes</h2>
              <p className="mt-0.5 text-xs text-ink-3">Cliquez sur une ligne pour ouvrir le détail</p>
            </div>
            <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('orders')}>
              Tout voir
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-y border-line bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                  <th className="px-4 py-2.5 text-left sm:px-5">Commande</th>
                  <th className="px-4 py-2.5 text-left">Client</th>
                  <th className="px-4 py-2.5 text-left">Statut</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recent.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => openOrder(o.id)}
                    className="cursor-pointer transition-colors hover:bg-surface-2"
                  >
                    <td className="px-4 py-3 sm:px-5">
                      <span className="font-mono text-[13px] font-medium text-ink">{o.number}</span>
                      <span className="mt-0.5 block text-xs text-ink-3">{formatRelative(o.createdAt)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block truncate text-ink">{o.customerName}</span>
                      <span className="mt-0.5 block truncate text-xs text-ink-3">
                        {o.items.reduce((s, i) => s + i.qty, 0)} article
                        {o.items.reduce((s, i) => s + i.qty, 0) > 1 ? 's' : ''} · {o.channel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-ink">
                      {formatEUR(o.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="flex flex-col">
          <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">À traiter</h2>
              <p className="mt-0.5 text-xs text-ink-3">Commandes à préparer ou à expédier</p>
            </div>
            {toProcessCount > 0 && <Badge tone="warning">{toProcessCount}</Badge>}
          </div>
          <div className="flex-1 divide-y divide-line border-t border-line">
            {toProcess.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-ink-3">
                Aucune commande en attente. Tout est à jour.
              </p>
            ) : (
              toProcess.map((o) => (
                <div key={o.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    onClick={() => openOrder(o.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[13px] font-medium text-ink">{o.number}</span>
                      <OrderStatusBadge status={o.status} />
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-ink-3">
                      {o.customerName} · {formatRelative(o.createdAt)}
                    </span>
                  </button>
                  {o.status === 'pending' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={PackageCheck}
                      onClick={() => act(o, 'processing')}
                    >
                      Accepter
                    </Button>
                  ) : (
                    <Button size="sm" variant="secondary" icon={Truck} onClick={() => act(o, 'shipped')}>
                      Expédier
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">Meilleures ventes</h2>
              <p className="mt-0.5 text-xs text-ink-3">Sur la période sélectionnée</p>
            </div>
            <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('products')}>
              Produits
            </Button>
          </div>
          <ul className="mt-4 space-y-3.5">
            {top.map((t) => (
              <li key={t.product.id}>
                <button
                  type="button"
                  onClick={() => openProductModal(t.product)}
                  className="flex w-full items-center gap-3 text-left"
                >
                  <ProductImage src={t.product.image} alt={t.product.name} className="h-11 w-11 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-sm font-medium text-ink">{t.product.name}</span>
                      <span className="shrink-0 text-sm font-medium tabular-nums text-ink">
                        {formatEURInt(t.revenue)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${Math.max(4, (t.revenue / topMax) * 100)}%` }}
                        />
                      </div>
                      <span className="w-16 shrink-0 text-right text-xs tabular-nums text-ink-3">
                        {t.units} unité{t.units > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">Alertes de stock</h2>
              <p className="mt-0.5 text-xs text-ink-3">
                Produits sous le seuil de {data.settings.lowStockThreshold} unités
              </p>
            </div>
            <AlertTriangle className="h-4 w-4 text-warning" />
          </div>
          <ul className="mt-4 divide-y divide-line">
            {lowStock.length === 0 ? (
              <li className="py-8 text-center text-sm text-ink-3">Aucun produit en stock faible.</li>
            ) : (
              lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <ProductImage src={p.image} alt={p.name} className="h-10 w-10 shrink-0 rounded-lg" />
                  <button
                    type="button"
                    onClick={() => openProductModal(p)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                    <span className="mt-0.5 block text-xs text-ink-3">{p.sku}</span>
                  </button>
                  <Badge tone={p.stock === 0 ? 'danger' : 'warning'}>
                    {p.stock === 0 ? 'Rupture' : `${p.stock} en stock`}
                  </Badge>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      adjustStock(p.id, 10);
                      toast(`+10 unités pour ${p.name}`, { description: `Nouveau stock : ${p.stock + 10}` });
                    }}
                  >
                    +10
                  </Button>
                </li>
              ))
            )}
          </ul>
        </Card>
      </div>
    </div>
  );
}