import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  CornerDownLeft,
  LayoutDashboard,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { useUI, type PageId } from '../../lib/nav';
import { formatEUR, norm } from '../../lib/format';
import { cn } from '../../lib/cn';

interface Result {
  id: string;
  group: string;
  label: string;
  sub?: string;
  icon: LucideIcon;
  onSelect: () => void;
}

const PAGES: { id: PageId; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'orders', label: 'Commandes', icon: ShoppingBag },
  { id: 'products', label: 'Produits', icon: Package },
  { id: 'customers', label: 'Clients', icon: Users },
  { id: 'analytics', label: 'Analyses', icon: BarChart3 },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen, navigate, openOrder, openCustomer, openProductModal } = useUI();
  const { data } = useStore();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteOpen, setPaletteOpen]);

  useEffect(() => {
    if (paletteOpen) {
      setQuery('');
      setActive(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [paletteOpen]);

  const results = useMemo<Result[]>(() => {
    const q = norm(query);
    const out: Result[] = [];

    const pages = PAGES.filter((p) => !q || norm(p.label).includes(q)).map((p) => ({
      id: `page-${p.id}`,
      group: 'Navigation',
      label: p.label,
      sub: 'Aller à la page',
      icon: p.icon,
      onSelect: () => navigate(p.id),
    }));
    out.push(...pages);

    const orders = data.orders
      .filter((o) => !q || norm(`${o.number} ${o.customerName} ${o.customerEmail}`).includes(q))
      .slice(0, q ? 6 : 4);
    out.push(
      ...orders.map((o) => ({
        id: `order-${o.id}`,
        group: 'Commandes',
        label: `${o.number} · ${o.customerName}`,
        sub: formatEUR(o.total),
        icon: ShoppingBag,
        onSelect: () => openOrder(o.id),
      }))
    );

    const products = data.products
      .filter((p) => !q || norm(`${p.name} ${p.sku} ${p.category}`).includes(q))
      .slice(0, q ? 6 : 3);
    out.push(
      ...products.map((p) => ({
        id: `product-${p.id}`,
        group: 'Produits',
        label: p.name,
        sub: `${p.sku} · ${formatEUR(p.price)}`,
        icon: Package,
        onSelect: () => openProductModal(p),
      }))
    );

    if (q) {
      const customers = data.customers
        .filter((c) => norm(`${c.name} ${c.email} ${c.city}`).includes(q))
        .slice(0, 5);
      out.push(
        ...customers.map((c) => ({
          id: `customer-${c.id}`,
          group: 'Clients',
          label: c.name,
          sub: `${c.email} · ${c.city}`,
          icon: Users,
          onSelect: () => openCustomer(c.id),
        }))
      );
    }

    return out;
  }, [query, data.orders, data.products, data.customers, navigate, openOrder, openCustomer, openProductModal]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  const groups = useMemo(() => {
    const map = new Map<string, Result[]>();
    for (const r of results) {
      const list = map.get(r.group) ?? [];
      list.push(r);
      map.set(r.group, list);
    }
    return [...map.entries()];
  }, [results]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (results.length ? (a + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const r = results[active];
      if (r) {
        setPaletteOpen(false);
        r.onSelect();
      }
    } else if (e.key === 'Escape') {
      setPaletteOpen(false);
    }
  };

  let flatIndex = -1;

  return createPortal(
    <AnimatePresence>
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            onClick={() => setPaletteOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Recherche rapide"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-line bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-4 w-4 shrink-0 text-ink-3" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Rechercher une commande, un produit, un client…"
                className="h-12 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-3 focus:outline-none"
              />
              <span className="hidden text-[11px] text-ink-3 sm:inline">Échap pour fermer</span>
            </div>

            <div className="max-h-[56vh] overflow-y-auto py-2">
              {results.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-ink-3">
                  Aucun résultat pour « {query} »
                </p>
              ) : (
                groups.map(([group, items]) => (
                  <div key={group} className="mb-1">
                    <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                      {group}
                    </p>
                    {items.map((r) => {
                      flatIndex += 1;
                      const idx = flatIndex;
                      const Icon = r.icon;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onMouseEnter={() => setActive(idx)}
                          onClick={() => {
                            setPaletteOpen(false);
                            r.onSelect();
                          }}
                          className={cn(
                            'flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors',
                            active === idx ? 'bg-surface-3 text-ink' : 'text-ink-2'
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0 text-ink-3" />
                          <span className="min-w-0 flex-1 truncate">{r.label}</span>
                          {r.sub && (
                            <span className="shrink-0 truncate text-xs tabular-nums text-ink-3">{r.sub}</span>
                          )}
                          {active === idx && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-ink-3" />}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}