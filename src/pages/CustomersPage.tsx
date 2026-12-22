import { useEffect, useMemo, useState } from 'react';
import { Download, MoreHorizontal, Search, Users, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { useUI } from '../lib/nav';
import { customerStatsMap, type CustomerStats } from '../lib/analytics';
import { downloadCSV } from '../lib/csv';
import { formatDate, formatEUR, formatRelative, norm } from '../lib/format';
import { useToast } from '../components/toast';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Menu,
  Pagination,
  Select,
} from '../components/ui';
import type { CustomerSegment } from '../types';

type SegmentFilter = 'all' | CustomerSegment;
type SortKey = 'ltv-desc' | 'orders-desc' | 'recent' | 'name';

const SEGMENTS: CustomerSegment[] = ['VIP', 'Fidèle', 'Nouveau', 'À risque'];

const SEGMENT_TONE: Record<CustomerSegment, 'accent' | 'success' | 'info' | 'warning'> = {
  VIP: 'accent',
  Fidèle: 'success',
  Nouveau: 'info',
  'À risque': 'warning',
};

const SORT_LABELS: Record<SortKey, string> = {
  'ltv-desc': 'Valeur décroissante',
  'orders-desc': 'Nombre de commandes',
  recent: 'Commande récente',
  name: 'Nom (A–Z)',
};

export function SegmentBadge({ segment }: { segment: CustomerSegment }) {
  return <Badge tone={SEGMENT_TONE[segment]}>{segment}</Badge>;
}

export function CustomersPage() {
  const { data } = useStore();
  const { openCustomer } = useUI();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState<SegmentFilter>('all');
  const [sort, setSort] = useState<SortKey>('ltv-desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const stats = useMemo(
    () => customerStatsMap(data.customers, data.orders),
    [data.customers, data.orders]
  );

  const summary = useMemo(() => {
    const now = Date.now();
    const all = [...stats.values()];
    const buyers = all.filter((s) => s.count > 0);
    const repeat = buyers.filter((s) => s.count >= 2).length;
    const new30 = all.filter(
      (s) => s.firstOrderAt && now - new Date(s.firstOrderAt).getTime() <= 30 * 86400000
    ).length;
    const totalLtv = buyers.reduce((s, c) => s + c.ltv, 0);
    return {
      total: data.customers.length,
      new30,
      repeatRate: buyers.length ? (repeat / buyers.length) * 100 : 0,
      avgLtv: buyers.length ? totalLtv / buyers.length : 0,
      counts: SEGMENTS.reduce(
        (acc, seg) => ({ ...acc, [seg]: all.filter((s) => s.segment === seg).length }),
        {} as Record<CustomerSegment, number>
      ),
    };
  }, [stats, data.customers.length]);

  const filtered = useMemo(() => {
    const q = norm(search);
    return data.customers
      .map((c) => ({ c, s: stats.get(c.id) as CustomerStats }))
      .filter(({ c, s }) => {
        if (segment !== 'all' && s.segment !== segment) return false;
        if (q && !norm(`${c.name} ${c.email} ${c.city}`).includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        switch (sort) {
          case 'ltv-desc':
            return b.s.ltv - a.s.ltv;
          case 'orders-desc':
            return b.s.count - a.s.count;
          case 'recent':
            return (
              new Date(b.s.lastOrderAt ?? 0).getTime() - new Date(a.s.lastOrderAt ?? 0).getTime()
            );
          default:
            return a.c.name.localeCompare(b.c.name, 'fr');
        }
      });
  }, [data.customers, stats, search, segment, sort]);

  useEffect(() => {
    setPage(1);
  }, [search, segment, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportCsv = () => {
    downloadCSV(
      `clients-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Nom', 'E-mail', 'Téléphone', 'Ville', 'Pays', 'Segment', 'Commandes', 'Valeur vie (€)', 'Dernière commande'],
      filtered.map(({ c, s }) => [
        c.name,
        c.email,
        c.phone,
        c.city,
        c.country,
        s.segment,
        s.count,
        s.ltv.toFixed(2),
        s.lastOrderAt ? formatDate(s.lastOrderAt) : '',
      ])
    );
    toast('Export CSV téléchargé', { description: `${filtered.length} clients exportés` });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">Clients</h1>
          <p className="mt-1 text-sm text-ink-3">
            Historique d’achat, fidélité et valeur client.
          </p>
        </div>
        <Button variant="secondary" icon={Download} onClick={exportCsv}>
          Exporter
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-ink-3">Clients</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">{summary.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-3">Nouveaux (30 jours)</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">{summary.new30}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-3">Taux de réachat</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">
            {summary.repeatRate.toFixed(0)} %
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-3">Valeur moyenne</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">
            {formatEUR(summary.avgLtv)}
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 sm:px-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nom, e-mail, ville…"
              className="pl-9"
              aria-label="Rechercher un client"
            />
          </div>
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="w-full sm:w-52"
            aria-label="Trier les clients"
          >
            {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
              <option key={k} value={k}>
                {SORT_LABELS[k]}
              </option>
            ))}
          </Select>
          {(search !== '' || segment !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              icon={X}
              onClick={() => {
                setSearch('');
                setSegment('all');
              }}
            >
              Réinitialiser
            </Button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto border-b border-line px-3 py-2.5 sm:px-4">
          <button
            type="button"
            onClick={() => setSegment('all')}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              segment === 'all'
                ? 'border-ink bg-ink text-canvas'
                : 'border-line text-ink-2 hover:bg-surface-3'
            }`}
          >
            Tous · {summary.total}
          </button>
          {SEGMENTS.map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setSegment(seg)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                segment === seg
                  ? 'border-ink bg-ink text-canvas'
                  : 'border-line text-ink-2 hover:bg-surface-3'
              }`}
            >
              {seg} · {summary.counts[seg]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Aucun client trouvé"
            description="Aucun client ne correspond à votre recherche."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                    <th className="px-4 py-2.5 text-left sm:px-5">Client</th>
                    <th className="px-3 py-2.5 text-left">Ville</th>
                    <th className="px-3 py-2.5 text-left">Segment</th>
                    <th className="px-3 py-2.5 text-right">Commandes</th>
                    <th className="px-3 py-2.5 text-right">Panier moyen</th>
                    <th className="px-3 py-2.5 text-right">Valeur</th>
                    <th className="px-3 py-2.5 text-left">Dernière commande</th>
                    <th className="w-12 py-2.5 pr-4 pl-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map(({ c, s }) => (
                    <tr
                      key={c.id}
                      onClick={() => openCustomer(c.id)}
                      className="cursor-pointer transition-colors hover:bg-surface-2"
                    >
                      <td className="px-4 py-3 sm:px-5">
                        <div className="flex items-center gap-3">
                          <Avatar name={c.name} />
                          <div className="min-w-0">
                            <span className="block truncate font-medium text-ink">{c.name}</span>
                            <span className="mt-0.5 block truncate text-xs text-ink-3">{c.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[13px] text-ink-2">
                        {c.city}
                        <span className="block text-xs text-ink-3">{c.country}</span>
                      </td>
                      <td className="px-3 py-3">
                        <SegmentBadge segment={s.segment} />
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink">{s.count}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-2">{formatEUR(s.aov)}</td>
                      <td className="px-3 py-3 text-right font-medium tabular-nums text-ink">
                        {formatEUR(s.ltv)}
                      </td>
                      <td className="px-3 py-3 text-xs text-ink-3">
                        {s.lastOrderAt ? formatRelative(s.lastOrderAt) : '—'}
                      </td>
                      <td className="py-3 pr-4 pl-2 text-right" onClick={(e) => e.stopPropagation()}>
                        <Menu
                          trigger={({ toggle }) => (
                            <button
                              type="button"
                              onClick={toggle}
                              aria-label={`Actions pour ${c.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          )}
                          items={[
                            { label: 'Voir la fiche', onClick: () => openCustomer(c.id) },
                            {
                              label: 'Copier l’e-mail',
                              onClick: () => {
                                navigator.clipboard?.writeText(c.email);
                                toast('Adresse e-mail copiée', { tone: 'info' });
                              },
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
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
    </div>
  );
}