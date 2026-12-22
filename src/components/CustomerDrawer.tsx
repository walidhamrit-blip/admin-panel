import { useMemo, useState } from 'react';
import { Mail, MapPin, Phone, Plus, ShoppingBag, Tag, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { useUI } from '../lib/nav';
import { customerStatsMap } from '../lib/analytics';
import { formatDate, formatEUR, formatRelative } from '../lib/format';
import { useToast } from './toast';
import { Avatar, Button, Drawer, Input, Textarea } from './ui';
import { OrderStatusBadge } from './shared/badges';
import { SegmentBadge } from '../pages/CustomersPage';

export function CustomerDrawer() {
  const { customerId, openCustomer, openOrder } = useUI();
  const { data, addCustomerNote, updateCustomer } = useStore();
  const { toast } = useToast();
  const [note, setNote] = useState('');
  const [tag, setTag] = useState('');

  const customer = useMemo(
    () => data.customers.find((c) => c.id === customerId) ?? null,
    [data.customers, customerId]
  );

  const stats = useMemo(() => {
    if (!customer) return null;
    return customerStatsMap([customer], data.orders).get(customer.id) ?? null;
  }, [customer, data.orders]);

  const history = useMemo(
    () => (customer ? data.orders.filter((o) => o.customerId === customer.id) : []),
    [data.orders, customer]
  );

  const addTag = () => {
    if (!customer) return;
    const t = tag.trim();
    if (!t || customer.tags.includes(t)) return;
    updateCustomer(customer.id, { tags: [...customer.tags, t] });
    setTag('');
  };

  return (
    <Drawer
      open={Boolean(customer)}
      onClose={() => openCustomer(null)}
      width="max-w-lg"
      title={
        customer ? (
          <div className="flex items-center gap-3">
            <Avatar name={customer.name} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-display text-lg font-semibold text-ink">{customer.name}</h2>
                {stats && <SegmentBadge segment={stats.segment} />}
              </div>
              <p className="mt-0.5 text-xs text-ink-3">Client depuis le {formatDate(customer.createdAt)}</p>
            </div>
          </div>
        ) : (
          ''
        )
      }
    >
      {customer && stats && (
        <div className="divide-y divide-line">
          <section className="space-y-2 px-5 py-4 text-sm">
            <div className="flex items-center gap-2.5 text-ink-2">
              <Mail className="h-4 w-4 shrink-0 text-ink-3" />
              <span className="truncate">{customer.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-ink-2">
              <Phone className="h-4 w-4 shrink-0 text-ink-3" />
              <span>{customer.phone}</span>
            </div>
            <div className="flex items-center gap-2.5 text-ink-2">
              <MapPin className="h-4 w-4 shrink-0 text-ink-3" />
              <span>
                {customer.postal} {customer.city}, {customer.country}
              </span>
            </div>
          </section>

          <section className="grid grid-cols-3 divide-x divide-line">
            <div className="px-4 py-3.5 text-center">
              <p className="font-display text-xl font-semibold tabular-nums text-ink">{stats.count}</p>
              <p className="mt-0.5 text-[11px] text-ink-3">Commandes</p>
            </div>
            <div className="px-4 py-3.5 text-center">
              <p className="font-display text-xl font-semibold tabular-nums text-ink">
                {formatEUR(stats.aov)}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-3">Panier moyen</p>
            </div>
            <div className="px-4 py-3.5 text-center">
              <p className="font-display text-xl font-semibold tabular-nums text-ink">
                {formatEUR(stats.ltv)}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-3">Valeur totale</p>
            </div>
          </section>

          <section className="px-5 py-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Étiquettes</h3>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {customer.tags.length === 0 && (
                <span className="text-xs text-ink-3">Aucune étiquette</span>
              )}
              {customer.tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-3 px-2.5 py-0.5 text-xs text-ink-2"
                >
                  <Tag className="h-3 w-3 text-ink-3" />
                  {t}
                  <button
                    type="button"
                    onClick={() =>
                      updateCustomer(customer.id, { tags: customer.tags.filter((x) => x !== t) })
                    }
                    aria-label={`Retirer ${t}`}
                    className="text-ink-3 hover:text-danger"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <Input
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Ajouter une étiquette…"
                className="h-8 text-xs"
              />
              <Button size="sm" variant="secondary" icon={Plus} onClick={addTag}>
                Ajouter
              </Button>
            </div>
          </section>

          <section className="px-5 py-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
              Historique des commandes
            </h3>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-ink-3">Aucune commande pour ce client.</p>
            ) : (
              <ul className="mt-2.5 divide-y divide-line">
                {history.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => openOrder(o.id)}
                      className="flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-surface-2"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-3 text-ink-3">
                        <ShoppingBag className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-[13px] font-medium text-ink">{o.number}</span>
                        <span className="mt-0.5 block text-xs text-ink-3">
                          {formatDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.qty, 0)} article
                          {o.items.reduce((s, i) => s + i.qty, 0) > 1 ? 's' : ''}
                        </span>
                      </span>
                      <OrderStatusBadge status={o.status} />
                      <span className="w-20 shrink-0 text-right text-sm font-medium tabular-nums text-ink">
                        {formatEUR(o.total)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="px-5 py-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Notes</h3>
            {customer.notes ? (
              <pre className="mt-2.5 whitespace-pre-wrap rounded-lg border border-line bg-surface-2 p-3 font-sans text-xs leading-relaxed text-ink-2">
                {customer.notes}
              </pre>
            ) : (
              <p className="mt-2 text-xs text-ink-3">Aucune note pour ce client.</p>
            )}
            <Textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ajouter une note (préférences, livraison…)"
              className="mt-3"
            />
            <div className="mt-2 flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                disabled={!note.trim()}
                onClick={() => {
                  addCustomerNote(customer.id, note);
                  setNote('');
                  toast('Note enregistrée', { tone: 'info' });
                }}
              >
                Enregistrer la note
              </Button>
            </div>
            {stats.lastOrderAt && (
              <p className="mt-3 text-[11px] text-ink-3">
                Dernière commande {formatRelative(stats.lastOrderAt)}.
              </p>
            )}
          </section>
        </div>
      )}
    </Drawer>
  );
}