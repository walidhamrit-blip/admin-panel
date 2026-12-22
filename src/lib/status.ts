import type { OrderStatus, PaymentStatus, ProductStatus } from '../types';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  pending: { label: 'En attente', tone: 'warning' },
  processing: { label: 'En préparation', tone: 'info' },
  shipped: { label: 'Expédiée', tone: 'accent' },
  delivered: { label: 'Livrée', tone: 'success' },
  cancelled: { label: 'Annulée', tone: 'neutral' },
  refunded: { label: 'Remboursée', tone: 'danger' },
};

export const ORDER_STATUS_ORDER: OrderStatus[] = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  paid: { label: 'Payée', tone: 'success' },
  pending: { label: 'En attente', tone: 'warning' },
  refunded: { label: 'Remboursée', tone: 'neutral' },
};

export const PRODUCT_STATUS: Record<ProductStatus, { label: string; tone: Tone }> = {
  active: { label: 'Actif', tone: 'success' },
  draft: { label: 'Brouillon', tone: 'neutral' },
  archived: { label: 'Archivé', tone: 'warning' },
};

export const CHANNELS = [
  'Boutique en ligne',
  'Instagram',
  'Marketplace',
  'Boutique physique',
  'Téléphone',
] as const;

export const PAYMENT_METHODS = ['Carte bancaire', 'PayPal', 'Apple Pay', 'Virement'] as const;

export const SHIPPING_METHODS = ['Standard', 'Express', 'Retrait en boutique'] as const;