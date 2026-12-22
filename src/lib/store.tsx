import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification,
  Channel,
  Customer,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Settings,
  ShippingMethod,
  TeamMember,
  TeamRole,
  TimelineKind,
} from '../types';
import { DEFAULT_SETTINGS, generateSeed, type SeedData, uid } from '../data/seed';
import { useToast } from '../components/toast';
import { round2 } from './format';

const KEY = 'maison-ocre-console-v1';

function loadInitial(): SeedData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { version: number; data: SeedData };
      if (parsed?.version === 1 && Array.isArray(parsed.data?.orders) && parsed.data.orders.length > 0) {
        return { ...parsed.data, settings: { ...DEFAULT_SETTINGS, ...parsed.data.settings } };
      }
    }
  } catch {
    // données corrompues : on régénère
  }
  return generateSeed();
}

export interface NewOrderInput {
  customerId: string;
  channel: Channel;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  items: { productId: string; qty: number }[];
  discount: number;
  note?: string;
}

interface StoreValue {
  data: SeedData;
  updateOrderStatus: (id: string, status: OrderStatus, opts?: { tracking?: string; carrier?: string; reason?: string }) => void;
  addOrderNote: (id: string, note: string) => void;
  setTracking: (id: string, tracking: string) => void;
  createOrder: (input: NewOrderInput) => Order | null;
  saveProduct: (product: Product) => void;
  deleteProducts: (ids: string[]) => void;
  adjustStock: (id: string, delta: number) => void;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  addCustomerNote: (id: string, note: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  markNotification: (id: string) => void;
  markAllRead: () => void;
  inviteMember: (name: string, email: string, role: TeamRole) => void;
  removeMember: (id: string) => void;
  updateMemberRole: (id: string, role: TeamRole) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

const STATUS_EVENT: Record<OrderStatus, { label: string; kind: TimelineKind }> = {
  pending: { label: 'Commande remise en attente', kind: 'order' },
  processing: { label: 'Prise en charge par l’atelier', kind: 'process' },
  shipped: { label: 'Colis expédié', kind: 'ship' },
  delivered: { label: 'Colis livré', kind: 'deliver' },
  cancelled: { label: 'Commande annulée', kind: 'cancel' },
  refunded: { label: 'Remboursement effectué', kind: 'refund' },
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<SeedData>(loadInitial);
  const { toast } = useToast();

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: 1, data }));
    } catch {
      // quota dépassé : on conserve les données en mémoire
    }
  }, [data]);

  const updateOrderStatus = useCallback(
    (id: string, status: OrderStatus, opts?: { tracking?: string; carrier?: string; reason?: string }) => {
      setData((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => {
          if (o.id !== id) return o;
          const ev = STATUS_EVENT[status];
          const detail =
            status === 'shipped'
              ? [opts?.carrier ?? o.carrier ?? 'Colissimo', opts?.tracking ?? o.tracking].filter(Boolean).join(' · ')
              : status === 'refunded'
                ? `${o.total.toFixed(2).replace('.', ',')} € recrédités`
                : opts?.reason;
          return {
            ...o,
            status,
            carrier: opts?.carrier ?? o.carrier,
            tracking: opts?.tracking ?? o.tracking,
            paymentStatus:
              status === 'refunded'
                ? 'refunded'
                : status === 'cancelled'
                  ? o.paymentStatus === 'paid'
                    ? 'refunded'
                    : o.paymentStatus
                  : o.paymentStatus,
            timeline: [
              ...o.timeline,
              { id: uid(), at: new Date().toISOString(), label: ev.label, detail, kind: ev.kind },
            ],
          };
        }),
      }));
    },
    []
  );

  const addOrderNote = useCallback((id: string, note: string) => {
    const text = note.trim();
    if (!text) return;
    setData((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === id
          ? {
              ...o,
              timeline: [
                ...o.timeline,
                { id: uid(), at: new Date().toISOString(), label: 'Note interne', detail: text, kind: 'note' },
              ],
            }
          : o
      ),
    }));
  }, []);

  const setTracking = useCallback((id: string, tracking: string) => {
    setData((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === id ? { ...o, tracking: tracking.trim() } : o)),
    }));
  }, []);

  const createOrder = useCallback(
    (input: NewOrderInput): Order | null => {
      const customer = data.customers.find((c) => c.id === input.customerId);
      if (!customer || input.items.length === 0) return null;

      const items = input.items
        .map((line) => {
          const p = data.products.find((x) => x.id === line.productId);
          return p ? { productId: p.id, name: p.name, sku: p.sku, price: p.price, qty: line.qty, image: p.image } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      if (items.length === 0) return null;

      const subtotal = round2(items.reduce((s, it) => s + it.price * it.qty, 0));
      const s = data.settings;
      const shipping =
        input.shippingMethod === 'Retrait en boutique'
          ? 0
          : input.shippingMethod === 'Express'
            ? s.expressPrice
            : subtotal >= s.freeShippingThreshold
              ? 0
              : s.standardPrice;
      const discount = Math.min(subtotal, Math.max(0, input.discount));
      const total = round2(subtotal - discount + shipping);
      const tax = round2(total - total / (1 + s.vatRate / 100));
      const maxNumber = data.orders.reduce((m, o) => Math.max(m, Number(o.number.replace(/\D/g, '')) || 0), 10000);
      const now = new Date().toISOString();

      const order: Order = {
        id: `ord-${uid()}`,
        number: `OC-${maxNumber + 1}`,
        createdAt: now,
        customerId: customer.id,
        customerName: customer.name,
        customerEmail: customer.email,
        items,
        subtotal,
        shipping,
        discount,
        tax,
        total,
        status: 'pending',
        paymentStatus: input.paymentMethod === 'Virement' ? 'pending' : 'paid',
        paymentMethod: input.paymentMethod,
        channel: input.channel,
        shippingMethod: input.shippingMethod,
        address: `${customer.postal} ${customer.city}`,
        timeline: [
          { id: uid(), at: now, label: 'Commande créée manuellement', detail: `Via ${input.channel}`, kind: 'order' },
          {
            id: uid(),
            at: now,
            label: input.paymentMethod === 'Virement' ? 'En attente de paiement' : 'Paiement confirmé',
            detail: input.paymentMethod,
            kind: 'payment',
          },
          ...(input.note?.trim()
            ? [{ id: uid(), at: now, label: 'Note interne', detail: input.note.trim(), kind: 'note' as const }]
            : []),
        ],
      };

      setData((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        products: prev.products.map((p) => {
          const line = input.items.find((l) => l.productId === p.id);
          return line ? { ...p, stock: Math.max(0, p.stock - line.qty) } : p;
        }),
        notifications: [
          {
            id: `notif-${uid()}`,
            title: `Nouvelle commande ${order.number}`,
            body: `${order.customerName} · ${order.total.toFixed(2).replace('.', ',')} €`,
            at: now,
            read: false,
            kind: 'order',
            orderId: order.id,
          },
          ...prev.notifications,
        ],
      }));
      return order;
    },
    [data.customers, data.orders, data.products, data.settings]
  );

  const saveProduct = useCallback((product: Product) => {
    setData((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === product.id ? product : p))
          : [{ ...product }, ...prev.products],
      };
    });
  }, []);

  const deleteProducts = useCallback((ids: string[]) => {
    setData((prev) => ({ ...prev, products: prev.products.filter((p) => !ids.includes(p.id)) }));
  }, []);

  const adjustStock = useCallback((id: string, delta: number) => {
    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p)),
    }));
  }, []);

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    setData((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const addCustomerNote = useCallback((id: string, note: string) => {
    const text = note.trim();
    if (!text) return;
    const stamp = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    setData((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === id ? { ...c, notes: `${c.notes ? `${c.notes}\n` : ''}[${stamp}] ${text}` } : c
      ),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const markNotification = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllRead = useCallback(() => {
    setData((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }));
  }, []);

  const inviteMember = useCallback(
    (name: string, email: string, role: TeamRole) => {
      const member: TeamMember = { id: `team-${uid()}`, name, email, role, lastActive: new Date().toISOString() };
      setData((prev) => ({ ...prev, team: [...prev.team, member] }));
    },
    []
  );

  const removeMember = useCallback((id: string) => {
    setData((prev) => ({ ...prev, team: prev.team.filter((m) => m.id !== id) }));
  }, []);

  const updateMemberRole = useCallback((id: string, role: TeamRole) => {
    setData((prev) => ({ ...prev, team: prev.team.map((m) => (m.id === id ? { ...m, role } : m)) }));
  }, []);

  const resetDemo = useCallback(() => {
    const fresh = generateSeed();
    setData(fresh);
    try {
      localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
    toast('Données de démonstration réinitialisées', { tone: 'info' });
  }, [toast]);

  const value = useMemo<StoreValue>(
    () => ({
      data,
      updateOrderStatus,
      addOrderNote,
      setTracking,
      createOrder,
      saveProduct,
      deleteProducts,
      adjustStock,
      updateCustomer,
      addCustomerNote,
      updateSettings,
      markNotification,
      markAllRead,
      inviteMember,
      removeMember,
      updateMemberRole,
      resetDemo,
    }),
    [
      data,
      updateOrderStatus,
      addOrderNote,
      setTracking,
      createOrder,
      saveProduct,
      deleteProducts,
      adjustStock,
      updateCustomer,
      addCustomerNote,
      updateSettings,
      markNotification,
      markAllRead,
      inviteMember,
      removeMember,
      updateMemberRole,
      resetDemo,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore doit être utilisé dans un StoreProvider');
  return ctx;
}

export type { AppNotification };