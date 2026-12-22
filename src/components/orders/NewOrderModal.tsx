import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../lib/store';
import { useUI } from '../../lib/nav';
import { formatEUR, norm, round2 } from '../../lib/format';
import { CHANNELS, PAYMENT_METHODS, SHIPPING_METHODS } from '../../lib/status';
import { useToast } from '../toast';
import { Button, Field, Input, Modal, Select, Textarea } from '../ui';
import type { Channel, PaymentMethod, ShippingMethod } from '../../types';

interface Line {
  key: string;
  productId: string;
  qty: number;
}

export function NewOrderModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, createOrder } = useStore();
  const { openOrder } = useUI();
  const { toast } = useToast();

  const [customerQuery, setCustomerQuery] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [channel, setChannel] = useState<Channel>('Téléphone');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('Standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Carte bancaire');
  const [discount, setDiscount] = useState('0');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState('');

  const sellable = useMemo(
    () =>
      data.products
        .filter((p) => p.status === 'active')
        .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    [data.products]
  );

  useEffect(() => {
    if (open) {
      setCustomerQuery('');
      setCustomerId('');
      setChannel('Téléphone');
      setShippingMethod('Standard');
      setPaymentMethod('Carte bancaire');
      setDiscount('0');
      setNote('');
      setError('');
      setLines(sellable[0] ? [{ key: 'l1', productId: sellable[0].id, qty: 1 }] : []);
    }
  }, [open, sellable]);

  const customer = data.customers.find((c) => c.id === customerId) ?? null;

  const matchedCustomer = useMemo(() => {
    if (customer) return customer;
    const q = norm(customerQuery);
    if (!q) return null;
    return data.customers.find((c) => norm(c.name) === q || norm(c.email) === q) ?? null;
  }, [customer, customerQuery, data.customers]);

  const totals = useMemo(() => {
    const s = data.settings;
    const subtotal = round2(
      lines.reduce((sum, l) => {
        const p = data.products.find((x) => x.id === l.productId);
        return sum + (p ? p.price * l.qty : 0);
      }, 0)
    );
    const shipping =
      shippingMethod === 'Retrait en boutique'
        ? 0
        : shippingMethod === 'Express'
          ? s.expressPrice
          : subtotal >= s.freeShippingThreshold
            ? 0
            : s.standardPrice;
    const disc = Math.min(subtotal, Math.max(0, Number(discount.replace(',', '.')) || 0));
    const total = round2(subtotal - disc + shipping);
    return { subtotal, shipping, discount: disc, total };
  }, [lines, data.products, data.settings, shippingMethod, discount]);

  const addLine = () => {
    const used = new Set(lines.map((l) => l.productId));
    const next = sellable.find((p) => !used.has(p.id)) ?? sellable[0];
    if (next) setLines((prev) => [...prev, { key: `${Date.now()}-${prev.length}`, productId: next.id, qty: 1 }]);
  };

  const submit = () => {
    if (!matchedCustomer) {
      setError('Sélectionnez un client dans la liste.');
      return;
    }
    if (lines.length === 0) {
      setError('Ajoutez au moins un article.');
      return;
    }
    const order = createOrder({
      customerId: matchedCustomer.id,
      channel,
      shippingMethod,
      paymentMethod,
      items: lines.map((l) => ({ productId: l.productId, qty: Math.max(1, l.qty) })),
      discount: totals.discount,
      note,
    });
    if (!order) {
      setError('Impossible de créer la commande.');
      return;
    }
    onClose();
    toast(`Commande ${order.number} créée`, { description: `${order.customerName} · ${formatEUR(order.total)}` });
    openOrder(order.id);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nouvelle commande"
      description="Saisie manuelle d’une commande téléphone ou boutique."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={submit}>Créer la commande · {formatEUR(totals.total)}</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Client"
            hint={matchedCustomer ? `${matchedCustomer.email} · ${matchedCustomer.city}` : 'Tapez un nom ou un e-mail puis choisissez dans la liste'}
            className="sm:col-span-2"
          >
            <Input
              list="customers-list"
              value={customerQuery}
              onChange={(e) => {
                setCustomerQuery(e.target.value);
                setCustomerId('');
                setError('');
              }}
              placeholder="Ex. Léa Martin"
            />
            <datalist id="customers-list">
              {data.customers.slice(0, 200).map((c) => (
                <option key={c.id} value={c.name}>
                  {c.email}
                </option>
              ))}
            </datalist>
          </Field>

          <Field label="Canal de vente">
            <Select value={channel} onChange={(e) => setChannel(e.target.value as Channel)}>
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Moyen de paiement">
            <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
              {PAYMENT_METHODS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-ink-2">Articles</span>
            <Button size="sm" variant="ghost" icon={Plus} onClick={addLine}>
              Ajouter
            </Button>
          </div>
          <div className="space-y-2">
            {lines.map((l) => {
              const p = data.products.find((x) => x.id === l.productId);
              return (
                <div key={l.key} className="flex items-center gap-2">
                  <Select
                    value={l.productId}
                    onChange={(e) =>
                      setLines((prev) => prev.map((x) => (x.key === l.key ? { ...x, productId: e.target.value } : x)))
                    }
                    wrapperClassName="min-w-0 flex-1"
                    aria-label="Produit"
                  >
                    {sellable.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.name} — {formatEUR(prod.price)} ({prod.stock} en stock)
                      </option>
                    ))}
                  </Select>
                  <div className="w-20 shrink-0">
                    <Input
                      type="number"
                      min={1}
                      max={99}
                      value={l.qty}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((x) => (x.key === l.key ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x))
                        )
                      }
                      className="text-center"
                      aria-label="Quantité"
                    />
                  </div>
                  <span className="w-24 shrink-0 text-right text-sm tabular-nums text-ink-2">
                    {formatEUR((p?.price ?? 0) * l.qty)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLines((prev) => prev.filter((x) => x.key !== l.key))}
                    aria-label="Retirer l’article"
                    className="rounded-lg p-2 text-ink-3 transition-colors hover:bg-surface-3 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
            {lines.length === 0 && (
              <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-xs text-ink-3">
                Aucun article. Cliquez sur « Ajouter ».
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Livraison">
            <Select value={shippingMethod} onChange={(e) => setShippingMethod(e.target.value as ShippingMethod)}>
              {SHIPPING_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Remise (€)" hint={`Franco de port dès ${formatEUR(data.settings.freeShippingThreshold)}`}>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </Field>
          <Field label="Note interne" className="sm:col-span-2">
            <Textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Instructions de livraison, remarque…"
            />
          </Field>
        </div>

        <div className="space-y-1.5 rounded-lg border border-line bg-surface-2 p-4 text-sm">
          <div className="flex justify-between text-ink-2">
            <span>Sous-total</span>
            <span className="tabular-nums">{formatEUR(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-2">
            <span>Livraison</span>
            <span className="tabular-nums">{totals.shipping === 0 ? 'Offerte' : formatEUR(totals.shipping)}</span>
          </div>
          {totals.discount > 0 && (
            <div className="flex justify-between text-success">
              <span>Remise</span>
              <span className="tabular-nums">− {formatEUR(totals.discount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-2 font-semibold text-ink">
            <span>Total TTC</span>
            <span className="tabular-nums">{formatEUR(totals.total)}</span>
          </div>
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </Modal>
  );
}