import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  CreditCard,
  MapPin,
  MessageSquare,
  Package,
  PackageCheck,
  Printer,
  ShoppingBag,
  Truck,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { useUI } from '../../lib/nav';
import { formatDateTime, formatEUR, formatRelative } from '../../lib/format';
import { ORDER_STATUS } from '../../lib/status';
import { useToast } from '../toast';
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  Field,
  Input,
  Modal,
  ProductImage,
  Select,
  Textarea,
} from '../ui';
import { OrderStatusBadge, PaymentStatusBadge } from '../shared/badges';
import { ConfirmDialog } from '../confirm';
import { InvoiceModal } from './InvoiceModal';
import type { Order, OrderStatus, TimelineKind } from '../../types';

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'pending', label: 'Reçue' },
  { key: 'processing', label: 'Préparation' },
  { key: 'shipped', label: 'Expédiée' },
  { key: 'delivered', label: 'Livrée' },
];

const TIMELINE_ICON: Record<TimelineKind, LucideIcon> = {
  order: ShoppingBag,
  payment: CreditCard,
  process: Package,
  ship: Truck,
  deliver: CheckCircle2,
  cancel: Ban,
  refund: Undo2,
  note: MessageSquare,
};

export function OrderDrawer() {
  const { orderId, openOrder, openCustomer } = useUI();
  const { data, updateOrderStatus, addOrderNote, setTracking } = useStore();
  const { toast } = useToast();

  const order: Order | null = useMemo(
    () => data.orders.find((o) => o.id === orderId) ?? null,
    [data.orders, orderId]
  );

  const [note, setNote] = useState('');
  const [shipOpen, setShipOpen] = useState(false);
  const [carrier, setCarrier] = useState('Colissimo');
  const [tracking, setTrackingInput] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  useEffect(() => {
    setNote('');
    setShipOpen(false);
    setInvoiceOpen(false);
    if (order) {
      setCarrier(order.carrier ?? 'Colissimo');
      setTrackingInput(order.tracking ?? '');
    }
  }, [orderId, order]);

  const customer = order ? data.customers.find((c) => c.id === order.customerId) ?? null : null;

  const change = (next: OrderStatus, opts?: { tracking?: string; carrier?: string; reason?: string }) => {
    if (!order) return;
    updateOrderStatus(order.id, next, opts);
    toast(`Commande ${order.number} · ${ORDER_STATUS[next].label}`);
  };

  const stepIndex = order ? STEPS.findIndex((s) => s.key === order.status) : -1;
  const closed = order?.status === 'cancelled' || order?.status === 'refunded';

  const primaryAction = () => {
    if (!order) return null;
    if (order.status === 'pending') {
      return (
        <Button icon={PackageCheck} onClick={() => change('processing')}>
          Accepter la commande
        </Button>
      );
    }
    if (order.status === 'processing') {
      return (
        <Button icon={Truck} onClick={() => setShipOpen(true)}>
          Marquer comme expédiée
        </Button>
      );
    }
    if (order.status === 'shipped') {
      return (
        <Button icon={CheckCircle2} onClick={() => change('delivered')}>
          Marquer comme livrée
        </Button>
      );
    }
    return null;
  };

  return (
    <>
      <Drawer
        open={Boolean(order)}
        onClose={() => openOrder(null)}
        width="max-w-xl"
        title={
          order ? (
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-mono text-lg font-semibold text-ink">{order.number}</h2>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="mt-1 text-xs text-ink-3">
                {formatDateTime(order.createdAt)} · {order.channel}
              </p>
            </div>
          ) : (
            ''
          )
        }
        footer={
          order ? (
            <>
              <Button variant="secondary" icon={Printer} onClick={() => setInvoiceOpen(true)}>
                Facture
              </Button>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {!closed && order.status !== 'delivered' && (
                  <Button variant="ghost" onClick={() => setCancelOpen(true)}>
                    Annuler
                  </Button>
                )}
                {order.status === 'delivered' && (
                  <Button variant="danger" icon={Undo2} onClick={() => setRefundOpen(true)}>
                    Rembourser
                  </Button>
                )}
                {primaryAction()}
              </div>
            </>
          ) : null
        }
      >
        {order && (
          <div className="divide-y divide-line">
            {/* Progression */}
            <div className="px-5 py-4">
              {closed ? (
                <div className="rounded-lg border border-line bg-surface-2 px-3.5 py-3 text-sm text-ink-2">
                  {order.status === 'cancelled'
                    ? 'Cette commande a été annulée.'
                    : `Cette commande a été remboursée à hauteur de ${formatEUR(order.total)}.`}
                </div>
              ) : (
                <ol className="flex items-center">
                  {STEPS.map((s, i) => {
                    const done = i <= stepIndex;
                    const current = i === stepIndex;
                    return (
                      <li key={s.key} className="flex flex-1 items-center last:flex-none">
                        <div className="flex flex-col items-center gap-1.5">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
                              done
                                ? 'bg-accent text-white'
                                : 'border border-line-strong bg-surface text-ink-3'
                            } ${current ? 'ring-4 ring-accent/15' : ''}`}
                          >
                            {done ? '✓' : i + 1}
                          </span>
                          <span className={`text-[11px] ${done ? 'font-medium text-ink' : 'text-ink-3'}`}>
                            {s.label}
                          </span>
                        </div>
                        {i < STEPS.length - 1 && (
                          <div
                            className={`mx-2 mb-4 h-0.5 flex-1 rounded-full ${
                              i < stepIndex ? 'bg-accent' : 'bg-line'
                            }`}
                          />
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* Client */}
            <section className="px-5 py-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Client</h3>
              <div className="mt-3 flex items-center gap-3">
                <Avatar name={order.customerName} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{order.customerName}</p>
                  <p className="truncate text-xs text-ink-3">{order.customerEmail}</p>
                  {customer && <p className="mt-0.5 text-xs text-ink-3">{customer.phone}</p>}
                </div>
                {customer && (
                  <Button variant="secondary" size="sm" onClick={() => openCustomer(customer.id)}>
                    Voir le client
                  </Button>
                )}
              </div>
              <div className="mt-3 flex items-start gap-2 text-xs text-ink-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-3" />
                <span>{order.address}</span>
              </div>
            </section>

            {/* Articles */}
            <section className="px-5 py-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                Articles ({order.items.reduce((s, i) => s + i.qty, 0)})
              </h3>
              <ul className="mt-3 space-y-3">
                {order.items.map((it) => (
                  <li key={it.productId} className="flex items-center gap-3">
                    <ProductImage src={it.image} alt={it.name} className="h-12 w-12 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{it.name}</p>
                      <p className="mt-0.5 text-xs text-ink-3">
                        <span className="font-mono">{it.sku}</span> · {it.qty} × {formatEUR(it.price)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-medium tabular-nums text-ink">
                      {formatEUR(it.price * it.qty)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
                <div className="flex justify-between text-ink-2">
                  <dt>Sous-total</dt>
                  <dd className="tabular-nums">{formatEUR(order.subtotal)}</dd>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-success">
                    <dt>
                      Remise{' '}
                      {order.discountCode && <Badge tone="neutral">{order.discountCode}</Badge>}
                    </dt>
                    <dd className="tabular-nums">− {formatEUR(order.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-ink-2">
                  <dt>Livraison ({order.shippingMethod})</dt>
                  <dd className="tabular-nums">
                    {order.shipping === 0 ? 'Offerte' : formatEUR(order.shipping)}
                  </dd>
                </div>
                <div className="flex justify-between text-ink-2">
                  <dt>Dont TVA ({data.settings.vatRate} %)</dt>
                  <dd className="tabular-nums">{formatEUR(order.tax)}</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-semibold text-ink">
                  <dt>Total TTC</dt>
                  <dd className="tabular-nums">{formatEUR(order.total)}</dd>
                </div>
              </dl>
            </section>

            {/* Livraison & paiement */}
            <section className="grid gap-5 px-5 py-4 sm:grid-cols-2">
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Expédition</h3>
                <p className="mt-2 text-sm text-ink">{order.shippingMethod}</p>
                {order.carrier && <p className="mt-0.5 text-xs text-ink-3">{order.carrier}</p>}
                {order.status === 'shipped' || order.status === 'delivered' ? (
                  <div className="mt-2 flex items-center gap-1.5">
                    <Input
                      value={tracking}
                      onChange={(e) => setTrackingInput(e.target.value)}
                      placeholder="Numéro de suivi"
                      className="h-8 font-mono text-xs"
                      aria-label="Numéro de suivi"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setTracking(order.id, tracking);
                        toast('Numéro de suivi enregistré', { tone: 'info' });
                      }}
                    >
                      OK
                    </Button>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-ink-3">Numéro de suivi à renseigner à l’expédition</p>
                )}
              </div>
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Paiement</h3>
                <p className="mt-2 text-sm text-ink">{order.paymentMethod}</p>
                <div className="mt-1.5">
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              </div>
            </section>

            {/* Chronologie */}
            <section className="px-5 py-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Chronologie</h3>
              <ol className="mt-3 space-y-3">
                {[...order.timeline].reverse().map((ev) => {
                  const Icon = TIMELINE_ICON[ev.kind];
                  return (
                    <li key={ev.id} className="flex gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-3 text-ink-2">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">{ev.label}</p>
                        {ev.detail && <p className="mt-0.5 text-xs text-ink-2">{ev.detail}</p>}
                        <p className="mt-0.5 text-[11px] text-ink-3">
                          {formatDateTime(ev.at)} · {formatRelative(ev.at)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-4">
                <Textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ajouter une note interne…"
                  aria-label="Note interne"
                />
                <div className="mt-2 flex justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!note.trim()}
                    onClick={() => {
                      addOrderNote(order.id, note);
                      setNote('');
                      toast('Note ajoutée à la commande', { tone: 'info' });
                    }}
                  >
                    Ajouter la note
                  </Button>
                </div>
              </div>
            </section>
          </div>
        )}
      </Drawer>

      {order && (
        <>
          <Modal
            open={shipOpen}
            onClose={() => setShipOpen(false)}
            title="Expédier la commande"
            description={`Renseignez le transporteur et le numéro de suivi pour ${order.number}.`}
            size="sm"
            footer={
              <>
                <Button variant="secondary" onClick={() => setShipOpen(false)}>
                  Annuler
                </Button>
                <Button
                  icon={Truck}
                  onClick={() => {
                    change('shipped', { carrier, tracking: tracking.trim() || undefined });
                    setShipOpen(false);
                  }}
                >
                  Confirmer l’expédition
                </Button>
              </>
            }
          >
            <div className="space-y-4">
              <Field label="Transporteur">
                <Select value={carrier} onChange={(e) => setCarrier(e.target.value)}>
                  {['Colissimo', 'Chronopost', 'Mondial Relay', 'DHL'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Numéro de suivi" hint="Le client recevra ce numéro par e-mail.">
                <Input
                  value={tracking}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  placeholder="Ex. 6A123456789"
                  className="font-mono"
                />
              </Field>
            </div>
          </Modal>

          <ConfirmDialog
            open={cancelOpen}
            onClose={() => setCancelOpen(false)}
            onConfirm={() => change('cancelled', { reason: 'Annulation depuis la console' })}
            title="Annuler cette commande ?"
            description={`La commande ${order.number} sera marquée comme annulée et le client sera informé.`}
            confirmLabel="Annuler la commande"
            tone="danger"
          />

          <ConfirmDialog
            open={refundOpen}
            onClose={() => setRefundOpen(false)}
            onConfirm={() => change('refunded')}
            title="Confirmer le remboursement"
            description={`Un remboursement de ${formatEUR(order.total)} sera émis sur le moyen de paiement initial.`}
            confirmLabel="Rembourser"
            tone="danger"
          />

          <InvoiceModal order={order} open={invoiceOpen} onClose={() => setInvoiceOpen(false)} />
        </>
      )}
    </>
  );
}