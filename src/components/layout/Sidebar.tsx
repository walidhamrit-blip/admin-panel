import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingBag,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { useUI, type PageId } from '../../lib/nav';
import { monthToDateRevenue } from '../../lib/analytics';
import { formatEURInt, formatMonthLong } from '../../lib/format';
import { cn } from '../../lib/cn';
import { Avatar } from '../ui';

const NAV: { id: PageId; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'orders', label: 'Commandes', icon: ShoppingBag },
  { id: 'products', label: 'Produits', icon: Package },
  { id: 'customers', label: 'Clients', icon: Users },
  { id: 'analytics', label: 'Analyses', icon: BarChart3 },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#2c2924" />
      <circle cx="16" cy="16" r="7.5" fill="none" stroke="#E2865A" strokeWidth="3.2" />
      <circle cx="16" cy="16" r="2.2" fill="#F5F3EE" />
    </svg>
  );
}

function SidebarContent({ onNavigate }: { onNavigate: (p: PageId) => void }) {
  const { data } = useStore();
  const { page } = useUI();

  const toProcess = useMemo(
    () => data.orders.filter((o) => o.status === 'pending' || o.status === 'processing').length,
    [data.orders]
  );
  const lowStock = useMemo(
    () =>
      data.products.filter(
        (p) => p.status === 'active' && p.stock <= data.settings.lowStockThreshold
      ).length,
    [data.products, data.settings.lowStockThreshold]
  );
  const mtd = useMemo(() => monthToDateRevenue(data.orders), [data.orders]);
  const goal = data.settings.monthlyGoal || 1;
  const pctRaw = (mtd / goal) * 100;
  const pct = Math.min(100, pctRaw);
  const month = useMemo(() => {
    const s = formatMonthLong(new Date());
    return s.charAt(0).toUpperCase() + s.slice(1);
  }, []);

  const badgeFor = (id: PageId): number | null => {
    if (id === 'orders' && toProcess > 0) return toProcess;
    if (id === 'products' && lowStock > 0) return lowStock;
    return null;
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-text">
      <div className="flex h-16 shrink-0 items-center gap-3 px-5">
        <Logo />
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-semibold leading-tight">
            {data.settings.storeName}
          </p>
          <p className="truncate text-[11px] text-sidebar-muted">Console boutique</p>
        </div>
      </div>

      <div className="px-3">
        <div className="flex items-center gap-2.5 rounded-lg border border-sidebar-line bg-sidebar-2 px-3 py-2">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">Boutique Paris 10e</p>
            <p className="truncate text-[11px] text-sidebar-muted">En ligne · 27 visiteurs</p>
          </div>
        </div>
      </div>

      <nav className="mt-5 flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Navigation principale">
        <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
          Boutique
        </p>
        {NAV.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          const badge = badgeFor(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                active
                  ? 'bg-sidebar-2 font-medium text-sidebar-text'
                  : 'text-sidebar-muted hover:bg-sidebar-2/60 hover:text-sidebar-text'
              )}
            >
              {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#E2865A]" />}
              <Icon className={cn('h-4 w-4 shrink-0', active && 'text-[#E2865A]')} />
              <span className="truncate">{item.label}</span>
              {badge !== null && (
                <span className="ml-auto rounded-full bg-[#E2865A] px-1.5 py-0.5 text-[11px] font-semibold leading-none tabular-nums text-[#1b1916]">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
        <p className="px-3 pt-5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
          Administration
        </p>
        {NAV.slice(5).map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                active
                  ? 'bg-sidebar-2 font-medium text-sidebar-text'
                  : 'text-sidebar-muted hover:bg-sidebar-2/60 hover:text-sidebar-text'
              )}
            >
              {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#E2865A]" />}
              <Icon className={cn('h-4 w-4 shrink-0', active && 'text-[#E2865A]')} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="shrink-0 space-y-3 p-3">
        <div className="rounded-lg border border-sidebar-line bg-sidebar-2 p-3">
          <div className="flex items-center justify-between text-[11px] text-sidebar-muted">
            <span>Objectif · {month}</span>
            <span className="tabular-nums text-sidebar-text">{Math.round(pctRaw)} %</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#E2865A] transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs tabular-nums">
            <span className="font-medium text-sidebar-text">{formatEURInt(mtd)}</span>{' '}
            <span className="text-sidebar-muted">sur {formatEURInt(goal)}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 px-1 py-1">
          <Avatar name="Camille Roussel" size="md" className="bg-[#3a352e] text-[#f3efe8]" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">Camille Roussel</p>
            <p className="truncate text-[11px] text-sidebar-muted">Propriétaire</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { mobileNavOpen, setMobileNavOpen, navigate } = useUI();

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent onNavigate={navigate} />
        </div>
      </aside>

      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-black/50"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}
              className="relative z-10 h-full w-72 max-w-[85vw]"
            >
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Fermer le menu"
                className="absolute top-4 right-3 z-10 rounded-lg p-1.5 text-sidebar-muted hover:bg-sidebar-2 hover:text-sidebar-text"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent onNavigate={navigate} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}