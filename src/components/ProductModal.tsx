import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { useUI } from '../lib/nav';
import { CATEGORIES } from '../data/seed';
import { formatEUR } from '../lib/format';
import { uid } from '../lib/cn';
import { useToast } from './toast';
import { Button, Field, Input, Modal, Select, Textarea } from './ui';
import type { Product, ProductStatus } from '../types';

interface FormState {
  name: string;
  sku: string;
  category: string;
  price: string;
  cost: string;
  stock: string;
  status: ProductStatus;
  image: string;
  description: string;
}

const EMPTY: FormState = {
  name: '',
  sku: '',
  category: CATEGORIES[0],
  price: '',
  cost: '',
  stock: '0',
  status: 'active',
  image: '',
  description: '',
};

const suggestSku = (): string => `OCR-${Math.floor(100 + Math.random() * 900)}`;

export function ProductModal() {
  const { productModal, closeProductModal } = useUI();
  const { data, saveProduct } = useStore();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState('');

  const product = productModal.product;

  const gallery = useMemo(() => [...new Set(data.products.map((p) => p.image))], [data.products]);

  useEffect(() => {
    if (!productModal.open) return;
    setError('');
    if (product) {
      setForm({
        name: product.name,
        sku: product.sku,
        category: product.category,
        price: String(product.price),
        cost: String(product.cost),
        stock: String(product.stock),
        status: product.status,
        image: product.image,
        description: product.description,
      });
    } else {
      setForm({ ...EMPTY, sku: suggestSku(), image: gallery[0] ?? '' });
    }
  }, [productModal.open, product, gallery]);

  const price = Number(form.price.replace(',', '.')) || 0;
  const cost = Number(form.cost.replace(',', '.')) || 0;
  const margin = price > 0 ? ((price - cost) / price) * 100 : 0;

  const submit = () => {
    if (!form.name.trim() || !form.sku.trim()) {
      setError('Le nom et la référence (SKU) sont obligatoires.');
      return;
    }
    if (price <= 0) {
      setError('Le prix doit être supérieur à 0 €.');
      return;
    }
    const saved: Product = {
      id: product?.id ?? `prod-${uid()}`,
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      category: form.category,
      price,
      cost: Math.max(0, cost),
      stock: Math.max(0, Math.round(Number(form.stock) || 0)),
      status: form.status,
      image: form.image.trim() || gallery[0] || '',
      description: form.description.trim(),
      createdAt: product?.createdAt ?? new Date().toISOString(),
    };
    saveProduct(saved);
    closeProductModal();
    toast(product ? 'Produit mis à jour' : 'Produit créé', { description: saved.name });
  };

  return (
    <Modal
      open={productModal.open}
      onClose={closeProductModal}
      title={product ? 'Modifier le produit' : 'Nouveau produit'}
      description={product ? `${product.sku} · créé le ${new Date(product.createdAt).toLocaleDateString('fr-FR')}` : 'Ajoutez une référence au catalogue.'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={closeProductModal}>
            Annuler
          </Button>
          <Button onClick={submit}>{product ? 'Enregistrer' : 'Créer le produit'}</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom du produit" className="sm:col-span-2">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex. Vase « Solstice »"
            />
          </Field>
          <Field label="Référence (SKU)">
            <Input
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="font-mono uppercase"
            />
          </Field>
          <Field label="Catégorie">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Prix TTC (€)">
            <Input
              type="number"
              min={0}
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </Field>
          <Field label="Coût d’achat (€)" hint={`Marge brute : ${margin.toFixed(0)} %`}>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={form.cost}
              onChange={(e) => setForm({ ...form, cost: e.target.value })}
            />
          </Field>
          <Field label="Stock disponible">
            <Input
              type="number"
              min={0}
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
            />
          </Field>
          <Field label="Statut">
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
            >
              <option value="active">Actif</option>
              <option value="draft">Brouillon</option>
              <option value="archived">Archivé</option>
            </Select>
          </Field>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-ink-2">Visuel</span>
          <div className="flex flex-col gap-3 sm:flex-row">
            <img
              src={form.image || gallery[0]}
              alt=""
              className="h-24 w-24 shrink-0 rounded-lg border border-line bg-surface-3 object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto pr-1">
                {gallery.map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setForm({ ...form, image: src })}
                    aria-label="Choisir ce visuel"
                    className={`h-11 w-11 overflow-hidden rounded-md border transition-all ${
                      form.image === src ? 'border-accent ring-2 ring-accent/30' : 'border-line hover:border-line-strong'
                    }`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
              <Input
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="Ou collez l’URL d’une image…"
                className="mt-2 h-8 text-xs"
              />
            </div>
          </div>
        </div>

        <Field label="Description">
          <Textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Matières, dimensions, entretien…"
          />
        </Field>

        {price > 0 && (
          <div className="flex items-center justify-between rounded-lg border border-line bg-surface-2 px-4 py-3 text-sm">
            <span className="text-ink-2">Marge unitaire</span>
            <span className="font-medium tabular-nums text-ink">
              {formatEUR(price - cost)} · {margin.toFixed(0)} %
            </span>
          </div>
        )}

        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </Modal>
  );
}