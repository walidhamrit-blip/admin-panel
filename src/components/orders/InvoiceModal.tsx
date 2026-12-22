import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import { useStore } from '../../lib/store';
import { formatDate, formatEUR } from '../../lib/format';
import { Button, Modal } from '../ui';
import type { Order } from '../../types';

function InvoiceBody({ order }: { order: Order }) {
  const { data } = useStore();
  const s = data.settings;
  return (
    <div className="space-y-6 text-sm text-[#1b1916]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-display text-xl font-semibold">{s.storeName}</p>
          <p className="mt-1 text-xs text-[#4a453e]">
            {s.address}, {s.postal} {s.city}
          </p>
          <p className="text-xs text-[#4a453e]">
            {s.email} · {s.phone}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#7c756a]">Facture</p>
          <p className="font-mono text-base font-semibold">{order.number}</p>
          <p className="mt-0.5 text-xs text-[#4a453e]">Émise le {formatDate(order.createdAt)}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7c756a]">Facturé à</p>
          <p className="mt-1 font-medium">{order.customerName}</p>
          <p className="text-xs text-[#4a453e]">{order.customerEmail}</p>
          <p className="text-xs text-[#4a453e]">{order.address}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7c756a]">Livraison</p>
          <p className="mt-1 font-medium">{order.shippingMethod}</p>
          {order.tracking && (
            <p className="text-xs text-[#4a453e]">
              {order.carrier} · {order.tracking}
            </p>
          )}
          <p className="mt-1 text-xs text-[#4a453e]">Paiement : {order.paymentMethod}</p>
        </div>
      </div>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-[#d1c9ba] text-left text-[11px] font-semibold uppercase tracking-wider text-[#7c756a]">
            <th className="py-2">Désignation</th>
            <th className="py-2 text-center">Qté</th>
            <th className="py-2 text-right">Prix unitaire</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#e5e0d6]">
          {order.items.map((it) => (
            <tr key={it.productId}>
              <td className="py-2.5 pr-3">
                <span className="font-medium">{it.name}</span>
                <span className="ml-2 font-mono text-[11px] text-[#7c756a]">{it.sku}</span>
              </td>
              <td className="py-2.5 text-center tabular-nums">{it.qty}</td>
              <td className="py-2.5 text-right tabular-nums">{formatEUR(it.price)}</td>
              <td className="py-2.5 text-right font-medium tabular-nums">{formatEUR(it.price * it.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ml-auto w-full max-w-xs space-y-1.5">
        <div className="flex justify-between text-[#4a453e]">
          <span>Sous-total</span>
          <span className="tabular-nums">{formatEUR(order.subtotal)}</span>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between text-[#2e7d5b]">
            <span>Remise {order.discountCode ? `(${order.discountCode})` : ''}</span>
            <span className="tabular-nums">− {formatEUR(order.discount)}</span>
          </div>
        )}
        <div className="flex justify-between text-[#4a453e]">
          <span>Livraison</span>
          <span className="tabular-nums">{order.shipping === 0 ? 'Offerte' : formatEUR(order.shipping)}</span>
        </div>
        <div className="flex justify-between border-t border-[#d1c9ba] pt-2 text-base font-semibold">
          <span>Total TTC</span>
          <span className="tabular-nums">{formatEUR(order.total)}</span>
        </div>
        <div className="flex justify-between text-xs text-[#7c756a]">
          <span>Dont TVA ({s.vatRate} %)</span>
          <span className="tabular-nums">{formatEUR(order.tax)}</span>
        </div>
      </div>

      <p className="border-t border-[#e5e0d6] pt-4 text-center text-[11px] text-[#7c756a]">
        {s.storeName} — {s.tagline}. Merci pour votre commande.
      </p>
    </div>
  );
}

export function InvoiceModal({
  order,
  open,
  onClose,
}: {
  order: Order;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={`Facture ${order.number}`}
        description="Aperçu avant impression ou enregistrement en PDF."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Fermer
            </Button>
            <Button icon={Printer} onClick={() => window.print()}>
              Imprimer / PDF
            </Button>
          </>
        }
      >
        <div className="rounded-lg border border-line bg-white p-6">
          <InvoiceBody order={order} />
        </div>
      </Modal>
      {open &&
        createPortal(
          <div id="invoice-print" className="hidden">
            <InvoiceBody order={order} />
          </div>,
          document.body
        )}
    </>
  );
}