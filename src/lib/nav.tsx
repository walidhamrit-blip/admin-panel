import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Product } from '../types';

export type PageId = 'dashboard' | 'orders' | 'products' | 'customers' | 'analytics' | 'settings';

export const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Tableau de bord',
  orders: 'Commandes',
  products: 'Produits',
  customers: 'Clients',
  analytics: 'Analyses',
  settings: 'Paramètres',
};

const VALID: PageId[] = ['dashboard', 'orders', 'products', 'customers', 'analytics', 'settings'];

function pageFromHash(): PageId {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return (VALID as string[]).includes(raw) ? (raw as PageId) : 'dashboard';
}

interface UIValue {
  page: PageId;
  navigate: (p: PageId) => void;
  orderId: string | null;
  openOrder: (id: string | null) => void;
  customerId: string | null;
  openCustomer: (id: string | null) => void;
  productModal: { open: boolean; product: Product | null };
  openProductModal: (p?: Product | null) => void;
  closeProductModal: () => void;
  newOrderOpen: boolean;
  setNewOrderOpen: (v: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (v: boolean) => void;
}

const UIContext = createContext<UIValue | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [page, setPage] = useState<PageId>(pageFromHash);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [productModal, setProductModal] = useState<{ open: boolean; product: Product | null }>({
    open: false,
    product: null,
  });
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((p: PageId) => {
    setPage(p);
    setMobileNavOpen(false);
    window.history.replaceState(null, '', `#/${p}`);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openOrder = useCallback((id: string | null) => {
    setCustomerId(null);
    setOrderId(id);
  }, []);

  const openCustomer = useCallback((id: string | null) => {
    setOrderId(null);
    setCustomerId(id);
  }, []);

  const openProductModal = useCallback((p?: Product | null) => {
    setProductModal({ open: true, product: p ?? null });
  }, []);

  const closeProductModal = useCallback(() => {
    setProductModal({ open: false, product: null });
  }, []);

  return (
    <UIContext.Provider
      value={{
        page,
        navigate,
        orderId,
        openOrder,
        customerId,
        openCustomer,
        productModal,
        openProductModal,
        closeProductModal,
        newOrderOpen,
        setNewOrderOpen,
        paletteOpen,
        setPaletteOpen,
        mobileNavOpen,
        setMobileNavOpen,
      }}
    >
      {children}
    </UIContext.Provider>
  );
}

export function useUI(): UIValue {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI doit être utilisé dans un UIProvider');
  return ctx;
}