import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Copy,
  LayoutGrid,
  List,
  Minus,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  X,
  Package,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { useUI } from '../lib/nav';
import { isRevenueOrder } from '../lib/analytics';
import { CATEGORIES } from '../data/seed';
import { formatEUR, formatEURInt, formatNumber, norm } from '../lib/format';
import { PRODUCT_STATUS } from '../lib/status';
import { uid } from '../lib/cn';
import { useToast } from '../components/toast';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  Menu,
  Pagination,
  ProductImage,
  Select,
  type MenuItem,
} from '../components/ui';
import { ProductStatusBadge } from '../components/shared/badges';
import { ConfirmDialog } from '../components/confirm';
import type { Product, ProductStatus } from '../types';

type StockFilter = 'all' | 'in' | 'low' | 'out';
type SortKey = 'name' | 'price-asc' | 'price-desc' | 'stock-asc' | 'sales-desc';

const SORT_LABELS: Record<SortKey, string> = {
  name: 'Nom (A–Z)',
  'price-asc': 'Prix croissant',
  'price-desc': 'Prix décroissant',
  'stock-asc': 'Stock croissant',
  'sales-desc': 'Meilleures ventes',
};

const DAY = 86400000;

export function ProductsPage() {
  const { data, adjustStock, saveProduct, deleteProducts } = useStore();
  const { openProductModal } = useUI();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState<'all' | ProductStatus>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [sort, setSort] = useState<SortKey>('sales-desc');
  const [view, setView] = useState<'table' | 'grid'>('table');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toDelete, setToDelete] = useState<string[]>([]);

  const threshold = data.settings.lowStockThreshold;

  const sales = useMemo(() => {
    const map = new Map<string, number>();
    const since = Date.now() - 30 * DAY;
    for (const o of data.orders) {
      if (new Date(o.createdAt).getTime() < since || !isRevenueOrder(o)) continue;
      for (const it of o.items) map.set(it.productId, (map.get(it.productId) ?? 0) + it.qty);
    }
    return map;
  }, [data.orders]);

  const stats = useMemo(() => {
    const active = data.products.filter((p) => p.status === 'active');
    return {
      active: active.length,
      total: data.products.length,
      value: active.reduce((s, p) => s + p.price * p.stock, 0),
      units: active.reduce((s, p) => s + p.stock, 0),
      low: active.filter((p) => p.stock > 0 && p.stock <= threshold).length,
      out: active.filter((p) => p.stock === 0).length,
    };
  }, [data.products, threshold]);

  const filtered = useMemo(() => {
    const q = norm(search);
    return data.products
      .filter((p) => {
        if (category !== 'all' && p.category !== category) return false;
        if (status !== 'all' && p.status !== status) return false;
        if (stockFilter === 'low' && !(p.stock > 0 && p.stock <= threshold)) return false;
        if (stockFilter === 'out' && p.stock !== 0) return false;
        if (stockFilter === 'in' && p.stock <= threshold) return false;
        if (q && !norm(`${p.name} ${p.sku} ${p.category}`).includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        switch (sort) {
          case 'name':
            return a.name.localeCompare(b.name, 'fr');
          case 'price-asc':
            return a.price - b.price;
          case 'price-desc':
            return b.price - a.price;
          case 'stock-asc':
            return a.stock - b.stock;
          default:
            return (sales.get(b.id) ?? 0) - (sales.get(a.id) ?? 0);
        }
      });
  }, [data.products, search, category, status, stockFilter, sort, threshold, sales]);

  useEffect(() => {
    setPage(1);
  }, [search, category, status, stockFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hasFilters =
    search !== '' || category !== 'all' || status !== 'all' || stockFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setStatus('all');
    setStockFilter('all');
  };

  const setProductStatus = (p: Product, next: ProductStatus) => {
    saveProduct({ ...p, status: next });
    toast(`${p.name} · ${PRODUCT_STATUS[next].label}`);
  };

  const duplicate = (p: Product) => {
    saveProduct({
      ...p,
      id: `prod-${uid()}`,
      name: `${p.name} (copie)`,
      sku: `${p.sku}-BIS`,
      status: 'draft',
      createdAt: new Date().toISOString(),
    });
    toast('Produit dupliqué', { description: 'La copie est enregistrée en brouillon.' });
  };

  const rowMenu = (p: Product): MenuItem[] => [
    { label: 'Modifier', icon: Pencil, onClick: () => openProductModal(p) },
    { label: 'Dupliquer', icon: Copy, onClick: () => duplicate(p) },
    {
      label: p.status === 'active' ? 'Passer en brouillon' : 'Activer',
      icon: Power,
      onClick: () => setProductStatus(p, p.status === 'active' ? 'draft' : 'active'),
    },
    {
      label: 'Archiver',
      icon: Archive,
      disabled: p.status === 'archived',
      onClick: () => setProductStatus(p, 'archived'),
    },
    {
      label: 'Supprimer',
      icon: Trash2,
      danger: true,
      dividerBefore: true,
      onClick: () => setToDelete([p.id]),
    },
  ];

  const pageIds = rows.map((p) => p.id);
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

  const bulkStatus = (next: ProductStatus) => {
    const targets = data.products.filter((p) => selected.has(p.id));
    for (const p of targets) saveProduct({ ...p, status: next });
    toast(`${targets.length} produit${targets.length > 1 ? 's' : ''} mis à jour`, {
      description: `Nouveau statut : ${PRODUCT_STATUS[next].label}`,
    });
    setSelected(new Set());
  };

  const stockTone = (p: Product) => (p.stock === 0 ? 'danger' : p.stock <= threshold ? 'warning' : 'neutral');

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">Produits</h1>
          <p className="mt-1 text-sm text-ink-3">
            Gérez le catalogue, les prix et les niveaux de stock.
          </p>
        </div>
        <Button icon={Plus} onClick={() => openProductModal(null)}>
          Ajouter un produit
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-ink-3">Produits actifs</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">
            {stats.active}
            <span className="ml-1 text-sm font-normal text-ink-3">/ {stats.total}</span>
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-3">Valeur du stock</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">{formatEURInt(stats.value)}</p>
          <p className="mt-0.5 text-xs text-ink-3">{formatNumber(stats.units)} unités</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-3">Stock faible</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-warning">{stats.low}</p>
          <p className="mt-0.5 text-xs text-ink-3">Seuil : {threshold} unités</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-3">Ruptures</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-danger">{stats.out}</p>
          <p className="mt-0.5 text-xs text-ink-3">À réapprovisionner</p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 sm:px-4">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nom, SKU, catégorie…"
              className="pl-9"
              aria-label="Rechercher un produit"
            />
          </div>
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full sm:w-44"
            aria-label="Filtrer par catégorie"
          >
            <option value="all">Toutes les catégories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'all' | ProductStatus)}
            className="w-full sm:w-36"
            aria-label="Filtrer par statut"
          >
            <option value="all">Tous les statuts</option>
            <option value="active">Actif</option>
            <option value="draft">Brouillon</option>
            <option value="archived">Archivé</option>
          </Select>
          <Select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as StockFilter)}
            className="w-full sm:w-40"
            aria-label="Filtrer par stock"
          >
            <option value="all">Tous les stocks</option>
            <option value="in">En stock</option>
            <option value="low">Stock faible</option>
            <option value="out">Rupture</option>
          </Select>
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="w-full sm:w-44"
            aria-label="Trier les produits"
          >
            {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
              <option key={k} value={k}>
                {SORT_LABELS[k]}
              </option>
            ))}
          </Select>
          <div className="flex rounded-lg border border-line p-0.5">
            <button
              type="button"
              onClick={() => setView('table')}
              aria-label="Vue liste"
              className={`rounded-md p-1.5 transition-colors ${
                view === 'table' ? 'bg-surface-3 text-ink' : 'text-ink-3 hover:text-ink'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView('grid')}
              aria-label="Vue grille"
              className={`rounded-md p-1.5 transition-colors ${
                view === 'grid' ? 'bg-surface-3 text-ink' : 'text-ink-3 hover:text-ink'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
          {hasFilters && (
            <Button variant="ghost" size="sm" icon={X} onClick={resetFilters}>
              Réinitialiser
            </Button>
          )}
        </div>

        {selected.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-accent-soft/50 px-4 py-2.5">
            <span className="text-sm font-medium text-ink">
              {selected.size} sélectionné{selected.size > 1 ? 's' : ''}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" icon={Power} onClick={() => bulkStatus('active')}>
                Activer
              </Button>
              <Button size="sm" variant="secondary" icon={Archive} onClick={() => bulkStatus('archived')}>
                Archiver
              </Button>
              <Button size="sm" variant="danger" icon={Trash2} onClick={() => setToDelete([...selected])}>
                Supprimer
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                Désélectionner
              </Button>
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Aucun produit trouvé"
            description="Aucun produit ne correspond aux critères sélectionnés."
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={resetFilters}>
                  Réinitialiser les filtres
                </Button>
              ) : undefined
            }
          />
        ) : view === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-sm">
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
                  <th className="px-3 py-2.5 text-left">Produit</th>
                  <th className="px-3 py-2.5 text-left">Catégorie</th>
                  <th className="px-3 py-2.5 text-right">Prix</th>
                  <th className="px-3 py-2.5 text-right">Marge</th>
                  <th className="px-3 py-2.5 text-left">Stock</th>
                  <th className="px-3 py-2.5 text-right">Ventes 30 j</th>
                  <th className="px-3 py-2.5 text-left">Statut</th>
                  <th className="w-12 py-2.5 pr-4 pl-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => {
                  const margin = p.price > 0 ? ((p.price - p.cost) / p.price) * 100 : 0;
                  const sold = sales.get(p.id) ?? 0;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => openProductModal(p)}
                      className={`cursor-pointer transition-colors hover:bg-surface-2 ${
                        selected.has(p.id) ? 'bg-accent-soft/30' : ''
                      }`}
                    >
                      <td className="py-3 pr-2 pl-4" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selected.has(p.id)}
                          onChange={() => toggleOne(p.id)}
                          label={`Sélectionner ${p.name}`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <ProductImage src={p.image} alt={p.name} className="h-10 w-10 shrink-0 rounded-lg" />
                          <div className="min-w-0">
                            <span className="block max-w-[240px] truncate font-medium text-ink">{p.name}</span>
                            <span className="mt-0.5 block font-mono text-xs text-ink-3">{p.sku}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[13px] text-ink-2">{p.category}</td>
                      <td className="px-3 py-3 text-right font-medium tabular-nums text-ink">
                        {formatEUR(p.price)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-2">
                        {margin.toFixed(0)} %
                      </td>
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustStock(p.id, -1)}
                            disabled={p.stock === 0}
                            aria-label={`Retirer une unité de ${p.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-ink-2 transition-colors hover:bg-surface-3 disabled:opacity-40"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <Badge tone={stockTone(p)} className="min-w-12 justify-center tabular-nums">
                            {p.stock}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => adjustStock(p.id, 1)}
                            aria-label={`Ajouter une unité de ${p.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-ink-2 transition-colors hover:bg-surface-3"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-2">{sold}</td>
                      <td className="px-3 py-3">
                        <ProductStatusBadge status={p.status} />
                      </td>
                      <td className="py-3 pr-4 pl-2 text-right" onClick={(e) => e.stopPropagation()}>
                        <Menu
                          trigger={({ toggle }) => (
                            <button
                              type="button"
                              onClick={toggle}
                              aria-label={`Actions pour ${p.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          )}
                          items={rowMenu(p)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => openProductModal(p)}
                className="group overflow-hidden rounded-xl border border-line bg-surface text-left transition-colors hover:border-line-strong"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-surface-3">
                  <ProductImage
                    src={p.image}
                    alt={p.name}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute top-2 left-2">
                    <ProductStatusBadge status={p.status} />
                  </div>
                </div>
                <div className="p-3.5">
                  <p className="truncate text-sm font-medium text-ink">{p.name}</p>
                  <p className="mt-0.5 text-xs text-ink-3">{p.category}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-medium tabular-nums text-ink">{formatEUR(p.price)}</span>
                    <Badge tone={stockTone(p)} className="tabular-nums">
                      {p.stock === 0 ? 'Rupture' : `${p.stock} en stock`}
                    </Badge>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {filtered.length > 0 && (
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
        )}
      </Card>

      <ConfirmDialog
        open={toDelete.length > 0}
        onClose={() => setToDelete([])}
        onConfirm={() => {
          const n = toDelete.length;
          deleteProducts(toDelete);
          setSelected(new Set());
          toast(`${n} produit${n > 1 ? 's' : ''} supprimé${n > 1 ? 's' : ''}`, { tone: 'danger' });
        }}
        title={toDelete.length > 1 ? `Supprimer ${toDelete.length} produits ?` : 'Supprimer ce produit ?'}
        description="Cette action est irréversible. Les commandes existantes conservent leur historique."
        confirmLabel="Supprimer"
        tone="danger"
      />
    </div>
  );
}