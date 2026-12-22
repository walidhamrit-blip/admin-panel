import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  MoreHorizontal,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { useUI } from '../lib/nav';
import { downloadCSV } from '../lib/csv';
import { formatDate, formatEUR, formatRelative, norm } from '../lib/format';
import { CHANNELS, ORDER_STATUS, ORDER_STATUS_ORDER, PAYMENT_METHODS } from '../lib/status';
import { useToast } from '../components/toast';
import {
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  Menu,
  Pagination,
  Select,
  Tabs,
  type MenuItem,
} from '../components/ui';
import { OrderStatusBadge, PaymentStatusBadge, genTracking } from '../components/shared/badges';
import { NewOrderModal } from '../components/orders/NewOrderModal';
import type { Order, OrderStatus } from '../types';

type StatusFilter = 'all' | OrderStatus;
type DatePreset = 'all' | 'today' | '7d' | '30d' | '90d';
type SortKey = 'date-desc' | 'date-asc' | 'total-desc' | 'total-asc' | 'customer';

const DAY = 86400000;

const SORT_LABELS: Record<SortKey, string> = {
  'date-desc': 'Plus récentes',
  'date-asc': 'Plus anciennes',
  'total-desc': 'Montant décroissant',
  'total-asc': 'Montant croissant',
  customer: 'Client (A–Z)',
};

const SORTERS: Record<SortKey, (a: Order, b: Order) => number> = {
  'date-desc': (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  'date-asc': (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  'total-desc': (a, b) => b.total - a.total,
  'total-asc': (a, b) => a.total - b.total,
  customer: (a, b) => a.customerName.localeCompare(b.customerName, 'fr'),
};

export function OrdersPage() {
  const { data, updateOrderStatus } = useStore();
  const { openOrder, newOrderOpen, setNewOrderOpen } = useUI();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [channel, setChannel] = useState('all');
  const [payment, setPayment] = useState('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [sort, setSort] = useState<SortKey>('date-desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: data.orders.length };
    for (const o of data.orders) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [data.orders]);

  const filtered = useMemo(() => {
    const q = norm(search);
    const now = Date.now();
    let since = 0;
    if (datePreset === 'today') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      since = d.getTime();
    } else if (datePreset === '7d') since = now - 7 * DAY;
    else if (datePreset === '30d') since = now - 30 * DAY;
    else if (datePreset === '90d') since = now - 90 * DAY;

    return data.orders
      .filter((o) => {
        if (status !== 'all' && o.status !== status) return false;
        if (channel !== 'all' && o.channel !== channel) return false;
        if (payment !== 'all' && o.paymentMethod !== payment) return false;
        if (since && new Date(o.createdAt).getTime() < since) return false;
        if (q) {
          const hay = norm(`${o.number} ${o.customerName} ${o.customerEmail} ${o.items.map((i) => i.name).join(' ')}`);
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(SORTERS[sort]);
  }, [data.orders, search, status, channel, payment, datePreset, sort]);

  useEffect(() => {
    setPage(1);
  }, [search, status, channel, payment, datePreset, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const sum = useMemo(() => filtered.reduce((s, o) => s + o.total, 0), [filtered]);

  const hasFilters =
    search !== '' || status !== 'all' || channel !== 'all' || payment !== 'all' || datePreset !== 'all';

  const resetFilters = () => {
    setSearch('');
    setStatus('all');
    setChannel('all');
    setPayment('all');
    setDatePreset('all');
  };

  const act = (o: Order, next: OrderStatus) => {
    updateOrderStatus(
      o.id,
      next,
      next === 'shipped' ? { carrier: o.carrier ?? 'Colissimo', tracking: o.tracking ?? genTracking() } : undefined
    );
    toast(`Commande ${o.number} · ${ORDER_STATUS[next].label}`);
  };

  const bulkStatus = (next: OrderStatus) => {
    const targets = data.orders.filter((o) => selected.has(o.id));
    for (const o of targets) {
      updateOrderStatus(
        o.id,
        next,
        next === 'shipped' ? { carrier: o.carrier ?? 'Colissimo', tracking: o.tracking ?? genTracking() } : undefined
      );
    }
    toast(`${targets.length} commande${targets.length > 1 ? 's' : ''} mise${targets.length > 1 ? 's' : ''} à jour`, {
      description: `Nouveau statut : ${ORDER_STATUS[next].label}`,
    });
    setSelected(new Set());
  };

  const exportOrders = (orders: Order[]) => {
    downloadCSV(
      `commandes-${new Date().toISOString().slice(0, 10)}.csv`,
      ['N° commande', 'Date', 'Client', 'E-mail', 'Articles', 'Statut', 'Paiement', 'Canal', 'Total TTC (€)'],
      orders.map((o) => [
        o.number,
        formatDate(o.createdAt),
        o.customerName,
        o.customerEmail,
        o.items.reduce((s, i) => s + i.qty, 0),
        ORDER_STATUS[o.status].label,
        o.paymentMethod,
        o.channel,
        o.total.toFixed(2),
      ])
    );
    toast('Export CSV téléchargé', { description: `${orders.length} commandes exportées` });
  };

  const pageIds = rows.map((o) => o.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const somePageSelected = pageIds.some((id) => selected.has(id));

  const toggleAllPage = () => {
    const next = new Set(selected);
    if (allPageSelected) pageIds.forEach((id) => next.delete(id));
    else pageIds.forEach((id) => next.add(id));
    setSelected(next);
  };

  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const rowMenu = (o: Order): MenuItem[] => {
    const items: MenuItem[] = [{ label: 'Voir la commande', icon: Eye, onClick: () => openOrder(o.id) }];
    if (o.status === 'pending') {
      items.push({ label: 'Accepter la commande', icon: PackageCheck, onClick: () => act(o, 'processing') });
    }
    if (o.status === 'processing') {
      items.push({ label: 'Marquer comme expédiée', icon: Truck, onClick: () => act(o, 'shipped') });
    }
    if (o.status === 'shipped') {
      items.push({ label: 'Marquer comme livrée', icon: CheckCircle2, onClick: () => act(o, 'delivered') });
    }
    if (o.status === 'pending' || o.status === 'processing' || o.status === 'shipped') {
      items.push({
        label: 'Annuler la commande',
        icon: Ban,
        danger: true,
        dividerBefore: true,
        onClick: () => act(o, 'cancelled'),
      });
    }
    if (o.status === 'delivered') {
      items.push({
        label: 'Rembourser',
        icon: RotateCcw,
        danger: true,
        dividerBefore: true,
        onClick: () => act(o, 'refunded'),
      });
    }
    items.push({
      label: 'Copier le numéro',
      icon: Copy,
      dividerBefore: true,
      onClick: () => {
        navigator.clipboard?.writeText(o.number);
        toast(`Numéro ${o.number} copié`, { tone: 'info' });
      },
    });
    return items;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">Commandes</h1>
          <p className="mt-1 text-sm text-ink-3">
            Suivez, préparez et expédiez les commandes de la boutique.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={Download} onClick={() => exportOrders(filtered)}>
            Exporter
          </Button>
          <Button icon={Plus} onClick={() => setNewOrderOpen(true)}>
            Nouvelle commande
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <Tabs
          options={[
            { value: 'all' as StatusFilter, label: 'Toutes', count: counts.all },
            ...ORDER_STATUS_ORDER.map((s) => ({
              value: s as StatusFilter,
              label: ORDER_STATUS[s].label,
              count: counts[s] ?? 0,
            })),
          ]}
          value={status}
          onChange={setStatus}
        />

        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 sm:px-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="N° de commande, client, e-mail, produit…"
              className="pl-9"
              aria-label="Rechercher une commande"
            />
          </div>
          <Select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="w-full sm:w-44"
            aria-label="Filtrer par canal"
          >
            <option value="all">Tous les canaux</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select
            value={payment}
            onChange={(e) => setPayment(e.target.value)}
            className="w-full sm:w-40"
            aria-label="Filtrer par moyen de paiement"
          >
            <option value="all">Tous les paiements</option>
            {PAYMENT_METHODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
          <Select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as DatePreset)}
            className="w-full sm:w-36"
            aria-label="Filtrer par période"
          >
            <option value="all">Toutes les dates</option>
            <option value="today">Aujourd’hui</option>
            <option value="7d">7 derniers jours</option>
            <option value="30d">30 derniers jours</option>
            <option value="90d">90 derniers jours</option>
          </Select>
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="w-full sm:w-48"
            aria-label="Trier les commandes"
          >
            {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
              <option key={k} value={k}>
                {SORT_LABELS[k]}
              </option>
            ))}
          </Select>
          {hasFilters && (
            <Button variant="ghost" size="sm" icon={X} onClick={resetFilters}>
              Réinitialiser
            </Button>
          )}
        </div>

        {selected.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-accent-soft/50 px-4 py-2.5">
            <span className="text-sm font-medium text-ink">
              {selected.size} sélectionnée{selected.size > 1 ? 's' : ''}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" icon={PackageCheck} onClick={() => bulkStatus('processing')}>
                En préparation
              </Button>
              <Button size="sm" variant="secondary" icon={Truck} onClick={() => bulkStatus('shipped')}>
                Expédier
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={Download}
                onClick={() => exportOrders(data.orders.filter((o) => selected.has(o.id)))}
              >
                Exporter
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                Désélectionner
              </Button>
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Aucune commande trouvée"
            description="Modifiez vos filtres ou votre recherche pour afficher des commandes."
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={resetFilters}>
                  Réinitialiser les filtres
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead>
                  <tr className="bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                    <th className="w-10 py-2.5 pr-2 pl-4">
                      <Checkbox
                        checked={allPageSelected}
                        indeterminate={!allPageSelected && somePageSelected}
                        onChange={toggleAllPage}
                        label="Sélectionner la page"
                      />
                    </th>
                    <th className="px-3 py-2.5 text-left">Commande</th>
                    <th className="px-3 py-2.5 text-left">Client</th>
                    <th className="px-3 py-2.5 text-left">Articles</th>
                    <th className="px-3 py-2.5 text-left">Statut</th>
                    <th className="px-3 py-2.5 text-left">Paiement</th>
                    <th className="px-3 py-2.5 text-left">Canal</th>
                    <th className="px-3 py-2.5 text-right">Total</th>
                    <th className="w-12 py-2.5 pr-4 pl-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((o) => {
                    const units = o.items.reduce((s, i) => s + i.qty, 0);
                    const isSelected = selected.has(o.id);
                    return (
                      <tr
                        key={o.id}
                        onClick={() => openOrder(o.id)}
                        className={`cursor-pointer transition-colors hover:bg-surface-2 ${
                          isSelected ? 'bg-accent-soft/30' : ''
                        }`}
                      >
                        <td className="py-3 pr-2 pl-4" onClick={(e) => e.stopPropagation()}>
                          <Checkbox checked={isSelected} onChange={() => toggleOne(o.id)} label={`Sélectionner ${o.number}`} />
                        </td>
                        <td className="px-3 py-3">
                          <span className="font-mono text-[13px] font-medium text-ink">{o.number}</span>
                          <span className="mt-0.5 block text-xs text-ink-3" title={formatDate(o.createdAt)}>
                            {formatRelative(o.createdAt)}
                          </span>
                        </td>
                        <td className="max-w-[200px] px-3 py-3">
                          <span className="block truncate font-medium text-ink">{o.customerName}</span>
                          <span className="mt-0.5 block truncate text-xs text-ink-3">{o.customerEmail}</span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex -space-x-2">
                              {o.items.slice(0, 3).map((it) => (
                                <img
                                  key={it.productId}
                                  src={it.image}
                                  alt={it.name}
                                  className="h-7 w-7 rounded-full border-2 border-surface bg-surface-3 object-cover"
                                />
                              ))}
                            </div>
                            <span className="text-xs text-ink-3">
                              {units} article{units > 1 ? 's' : ''}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <OrderStatusBadge status={o.status} />
                        </td>
                        <td className="px-3 py-3">
                          <span className="block text-[13px] text-ink-2">{o.paymentMethod}</span>
                          <span className="mt-0.5 block">
                            <PaymentStatusBadge status={o.paymentStatus} />
                          </span>
                        </td>
                        <td className="px-3 py-3 text-[13px] text-ink-2">{o.channel}</td>
                        <td className="px-3 py-3 text-right font-medium tabular-nums text-ink">
                          {formatEUR(o.total)}
                        </td>
                        <td className="py-3 pr-4 pl-2 text-right" onClick={(e) => e.stopPropagation()}>
                          <Menu
                            trigger={({ toggle }) => (
                              <button
                                type="button"
                                onClick={toggle}
                                aria-label={`Actions pour ${o.number}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                            )}
                            items={rowMenu(o)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-line">
              <Pagination
                page={safePage}
                pageSize={pageSize}
                total={filtered.length}
                onPage={setPage}
                onPageSize={(s) => {
                  setPageSize(s);
                  setPage(1);
                }}
              />
            </div>
          </>
        )}
      </Card>

      <p className="text-xs text-ink-3">
        {filtered.length} commande{filtered.length > 1 ? 's' : ''} · {formatEUR(sum)} au total sur cette sélection
      </p>

      <NewOrderModal open={newOrderOpen} onClose={() => setNewOrderOpen(false)} />
    </div>
  );
}