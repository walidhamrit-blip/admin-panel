import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Info,
  Menu as MenuIcon,
  Moon,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Star,
  Sun,
  Package,
  ShoppingBag,
  Globe2,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { PAGE_TITLES, useUI } from '../../lib/nav';
import { useTheme } from '../../lib/theme';
import { useLocale, type Language } from '../../lib/locale';
import { formatRelative } from '../../lib/format';
import { cn } from '../../lib/cn';
import { Avatar, IconButton, Kbd, Menu, Select } from '../ui';
import type { NotificationKind } from '../../types';

const KIND_ICON: Record<NotificationKind, typeof Bell> = {
  order: ShoppingBag,
  stock: Package,
  refund: RotateCcw,
  review: Star,
  info: Info,
};

export function Topbar() {
  const { page, navigate, setPaletteOpen, setMobileNavOpen, openOrder } = useUI();
  const { data, markNotification, markAllRead, resetDemo } = useStore();
  const { dark, toggle } = useTheme();
  const { language, setLanguage } = useLocale();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unread = data.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!notifOpen) return;
    const onDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [notifOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <IconButton
        icon={MenuIcon}
        label="Ouvrir le menu"
        onClick={() => setMobileNavOpen(true)}
        className="lg:hidden"
      />

      <nav aria-label="Fil d’Ariane" className="flex min-w-0 items-center gap-2 text-sm">
        <span className="hidden text-ink-3 sm:inline">{data.settings.storeName}</span>
        <span className="hidden text-ink-3 sm:inline">/</span>
        <span className="truncate font-medium text-ink">{PAGE_TITLES[page]}</span>
      </nav>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-sm text-ink-3 transition-colors hover:border-line-strong hover:text-ink sm:w-64 sm:px-3"
          aria-label="Rechercher"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="hidden flex-1 text-left sm:inline">Rechercher…</span>
          <span className="hidden sm:inline-flex">
            <Kbd>⌘K</Kbd>
          </span>
        </button>

        <div className="relative flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-2">
          <Globe2 className="h-4 w-4 shrink-0 text-ink-3" />
          <Select
            value={language}
            onChange={(event) => setLanguage(event.target.value as Language)}
            aria-label="Language / اللغة"
            className="h-8 min-w-[80px] border-0 bg-transparent py-0 pl-1 pr-5 text-xs font-medium focus:ring-0"
          >
            <option value="fr">Français</option>
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </Select>
        </div>

        <IconButton
          icon={dark ? Sun : Moon}
          label={dark ? 'Passer au thème clair' : 'Passer au thème sombre'}
          onClick={toggle}
        />

        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-surface-3 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-white">
                {unread}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 z-40 mt-2 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-surface shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <p className="text-sm font-semibold text-ink">Notifications</p>
                  {unread > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Tout marquer comme lu
                    </button>
                  )}
                </div>
                <ul className="max-h-[380px] divide-y divide-line overflow-y-auto">
                  {data.notifications.map((n) => {
                    const Icon = KIND_ICON[n.kind];
                    return (
                      <li key={n.id}>
                        <button
                          type="button"
                          onClick={() => {
                            markNotification(n.id);
                            setNotifOpen(false);
                            if (n.orderId) openOrder(n.orderId);
                            else if (n.productId) navigate('products');
                          }}
                          className={cn(
                            'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2',
                            !n.read && 'bg-accent-soft/35'
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                              n.read ? 'bg-surface-3 text-ink-3' : 'bg-accent-soft text-accent'
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-sm font-medium text-ink">{n.title}</span>
                              {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-ink-3">{n.body}</span>
                            <span className="mt-1 block text-[11px] text-ink-3">{formatRelative(n.at)}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Menu
          trigger={({ toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-label="Menu du compte"
              className="ml-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              <Avatar name="Camille Roussel" />
            </button>
          )}
          items={[
            { label: 'Paramètres de la boutique', icon: Settings, onClick: () => navigate('settings') },
            { label: 'Réinitialiser la démo', icon: RefreshCw, onClick: resetDemo },
          ]}
        />
      </div>
    </header>
  );
}
