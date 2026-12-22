export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export type PaymentStatus = 'paid' | 'pending' | 'refunded';
export type Channel =
  | 'Boutique en ligne'
  | 'Instagram'
  | 'Marketplace'
  | 'Boutique physique'
  | 'Téléphone';
export type PaymentMethod = 'Carte bancaire' | 'PayPal' | 'Apple Pay' | 'Virement';
export type ShippingMethod = 'Standard' | 'Express' | 'Retrait en boutique';
export type ProductStatus = 'active' | 'draft' | 'archived';
export type CustomerSegment = 'Nouveau' | 'Fidèle' | 'VIP' | 'À risque';

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  status: ProductStatus;
  image: string;
  description: string;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  qty: number;
  image: string;
}

export type TimelineKind =
  | 'order'
  | 'payment'
  | 'process'
  | 'ship'
  | 'deliver'
  | 'cancel'
  | 'refund'
  | 'note';

export interface TimelineEvent {
  id: string;
  at: string;
  label: string;
  detail?: string;
  kind: TimelineKind;
}

export interface Order {
  id: string;
  number: string;
  createdAt: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  discountCode?: string;
  tax: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  channel: Channel;
  shippingMethod: ShippingMethod;
  address: string;
  carrier?: string;
  tracking?: string;
  timeline: TimelineEvent[];
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  postal: string;
  country: string;
  createdAt: string;
  notes: string;
  tags: string[];
}

export interface DailyTraffic {
  date: string; // YYYY-MM-DD
  sessions: number;
  carts: number;
  checkouts: number;
}

export interface Settings {
  storeName: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
  postal: string;
  city: string;
  country: string;
  vatRate: number;
  timezone: string;
  freeShippingThreshold: number;
  standardPrice: number;
  expressPrice: number;
  lowStockThreshold: number;
  monthlyGoal: number;
  shipping: { standard: boolean; express: boolean; pickup: boolean };
  payments: { card: boolean; paypal: boolean; applePay: boolean; transfer: boolean };
  notifications: {
    newOrder: boolean;
    lowStock: boolean;
    refund: boolean;
    weeklyReport: boolean;
    review: boolean;
  };
}

export type NotificationKind = 'order' | 'stock' | 'refund' | 'review' | 'info';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  kind: NotificationKind;
  orderId?: string;
  productId?: string;
}

export type TeamRole = 'Propriétaire' | 'Gestionnaire' | 'Analyste' | 'Service client';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  lastActive: string;
}