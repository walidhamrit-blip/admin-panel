import { Badge } from '../ui';
import { ORDER_STATUS, PAYMENT_STATUS, PRODUCT_STATUS } from '../../lib/status';
import type { OrderStatus, PaymentStatus, ProductStatus } from '../../types';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const s = ORDER_STATUS[status];
  return (
    <Badge tone={s.tone} dot>
      {s.label}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const s = PAYMENT_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const s = PRODUCT_STATUS[status];
  return (
    <Badge tone={s.tone} dot>
      {s.label}
    </Badge>
  );
}

export const genTracking = (): string => `6A${Math.floor(100000000 + Math.random() * 900000000)}`;