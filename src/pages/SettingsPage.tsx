import { useEffect, useState } from 'react';
import { Download, Mail, RefreshCw, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatRelative } from '../lib/format';
import { useToast } from '../components/toast';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  Input,
  Select,
  Switch,
  Tabs,
} from '../components/ui';
import { ConfirmDialog } from '../components/confirm';
import type { Settings, TeamRole } from '../types';

type Tab = 'store' | 'shipping' | 'payments' | 'notifications' | 'team' | 'data';

const ROLES: TeamRole[] = ['Propriétaire', 'Gestionnaire', 'Analyste', 'Service client'];

function useSettingsForm(): [Settings, React.Dispatch<React.SetStateAction<Settings>>] {
  const { data } = useStore();
  const [form, setForm] = useState<Settings>(data.settings);
  useEffect(() => {
    setForm(data.settings);
  }, [data.settings]);
  return [form, setForm];
}

function SaveBar({ onSave }: { onSave: () => void }) {
  return (
    <div className="flex justify-end border-t border-line pt-4">
      <Button onClick={onSave}>Enregistrer les modifications</Button>
    </div>
  );
}

function StoreTab() {
  const { updateSettings } = useStore();
  const { toast } = useToast();
  const [form, setForm] = useSettingsForm();

  return (
    <Card className="p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom de la boutique">
          <Input value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
        </Field>
        <Field label="Accroche">
          <Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        </Field>
        <Field label="E-mail de contact">
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Téléphone">
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <Field label="Adresse" className="sm:col-span-2">
          <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </Field>
        <Field label="Code postal">
          <Input value={form.postal} onChange={(e) => setForm({ ...form, postal: e.target.value })} />
        </Field>
        <Field label="Ville">
          <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </Field>
        <Field label="Taux de TVA (%)" hint="Appliqué aux prix TTC">
          <Input
            type="number"
            min={0}
            max={30}
            step="0.1"
            value={form.vatRate}
            onChange={(e) => setForm({ ...form, vatRate: Number(e.target.value) || 0 })}
          />
        </Field>
        <Field label="Fuseau horaire">
          <Select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>
            <option value="Europe/Paris">Europe/Paris</option>
            <option value="Europe/Brussels">Europe/Bruxelles</option>
            <option value="Europe/Zurich">Europe/Zurich</option>
            <option value="America/Montreal">America/Montréal</option>
          </Select>
        </Field>
      </div>
      <div className="mt-5">
        <SaveBar
          onSave={() => {
            updateSettings(form);
            toast('Paramètres de la boutique enregistrés');
          }}
        />
      </div>
    </Card>
  );
}

function ShippingTab() {
  const { updateSettings } = useStore();
  const { toast } = useToast();
  const [form, setForm] = useSettingsForm();

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Franco de port (€)" hint="Livraison standard offerte au-delà de ce montant">
            <Input
              type="number"
              min={0}
              value={form.freeShippingThreshold}
              onChange={(e) =>
                setForm({ ...form, freeShippingThreshold: Number(e.target.value) || 0 })
              }
            />
          </Field>
          <Field label="Objectif mensuel (€)" hint="Affiché dans la barre latérale">
            <Input
              type="number"
              min={0}
              step="100"
              value={form.monthlyGoal}
              onChange={(e) => setForm({ ...form, monthlyGoal: Number(e.target.value) || 0 })}
            />
          </Field>
          <Field label="Livraison standard (€)">
            <Input
              type="number"
              min={0}
              step="0.1"
              value={form.standardPrice}
              onChange={(e) => setForm({ ...form, standardPrice: Number(e.target.value) || 0 })}
            />
          </Field>
          <Field label="Livraison express (€)">
            <Input
              type="number"
              min={0}
              step="0.1"
              value={form.expressPrice}
              onChange={(e) => setForm({ ...form, expressPrice: Number(e.target.value) || 0 })}
            />
          </Field>
          <Field label="Seuil d’alerte de stock" hint="En dessous de ce seuil, une alerte est affichée">
            <Input
              type="number"
              min={0}
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) || 0 })}
            />
          </Field>
        </div>
        <div className="mt-5">
          <SaveBar
            onSave={() => {
              updateSettings(form);
              toast('Paramètres de livraison enregistrés');
            }}
          />
        </div>
      </Card>

      <Card className="divide-y divide-line p-4 sm:px-6 sm:py-2">
        <Switch
          checked={form.shipping.standard}
          onChange={(v) => setForm({ ...form, shipping: { ...form.shipping, standard: v } })}
          label="Livraison standard"
          description="Colissimo, 3 à 5 jours ouvrés"
        />
        <Switch
          checked={form.shipping.express}
          onChange={(v) => setForm({ ...form, shipping: { ...form.shipping, express: v } })}
          label="Livraison express"
          description="Chronopost, livraison en 24 h"
        />
        <Switch
          checked={form.shipping.pickup}
          onChange={(v) => setForm({ ...form, shipping: { ...form.shipping, pickup: v } })}
          label="Retrait en boutique"
          description="Gratuit, disponible sous 2 h"
        />
      </Card>
    </div>
  );
}

function PaymentsTab() {
  const { updateSettings } = useStore();
  const { toast } = useToast();
  const [form, setForm] = useSettingsForm();

  return (
    <Card className="p-4 sm:px-6 sm:py-2">
      <Switch
        checked={form.payments.card}
        onChange={(v) => setForm({ ...form, payments: { ...form.payments, card: v } })}
        label="Carte bancaire"
        description="Visa, Mastercard, CB — frais 1,4 % + 0,20 €"
      />
      <Switch
        checked={form.payments.paypal}
        onChange={(v) => setForm({ ...form, payments: { ...form.payments, paypal: v } })}
        label="PayPal"
        description="Frais 2,0 % + 0,25 €"
      />
      <Switch
        checked={form.payments.applePay}
        onChange={(v) => setForm({ ...form, payments: { ...form.payments, applePay: v } })}
        label="Apple Pay"
        description="Sur Safari et iOS"
      />
      <Switch
        checked={form.payments.transfer}
        onChange={(v) => setForm({ ...form, payments: { ...form.payments, transfer: v } })}
        label="Virement bancaire"
        description="Validation manuelle à réception"
      />
      <div className="pt-2 pb-4">
        <SaveBar
          onSave={() => {
            updateSettings(form);
            toast('Moyens de paiement mis à jour');
          }}
        />
      </div>
    </Card>
  );
}

function NotificationsTab() {
  const { updateSettings } = useStore();
  const { toast } = useToast();
  const [form, setForm] = useSettingsForm();

  return (
    <Card className="p-4 sm:px-6 sm:py-2">
      <Switch
        checked={form.notifications.newOrder}
        onChange={(v) => setForm({ ...form, notifications: { ...form.notifications, newOrder: v } })}
        label="Nouvelle commande"
        description="E-mail immédiat à chaque commande"
      />
      <Switch
        checked={form.notifications.lowStock}
        onChange={(v) => setForm({ ...form, notifications: { ...form.notifications, lowStock: v } })}
        label="Stock faible"
        description="Alerte quotidienne sur les produits sous le seuil"
      />
      <Switch
        checked={form.notifications.refund}
        onChange={(v) => setForm({ ...form, notifications: { ...form.notifications, refund: v } })}
        label="Demande de remboursement"
        description="Notification lors d’une demande client"
      />
      <Switch
        checked={form.notifications.weeklyReport}
        onChange={(v) => setForm({ ...form, notifications: { ...form.notifications, weeklyReport: v } })}
        label="Rapport hebdomadaire"
        description="Récapitulatif des ventes chaque lundi matin"
      />
      <Switch
        checked={form.notifications.review}
        onChange={(v) => setForm({ ...form, notifications: { ...form.notifications, review: v } })}
        label="Nouvel avis client"
        description="Pour chaque avis publié sur la boutique"
      />
      <div className="pt-2 pb-4">
        <SaveBar
          onSave={() => {
            updateSettings(form);
            toast('Préférences de notification enregistrées');
          }}
        />
      </div>
    </Card>
  );
}

function TeamTab() {
  const { data, inviteMember, removeMember, updateMemberRole } = useStore();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamRole>('Gestionnaire');

  const invite = () => {
    if (!name.trim() || !email.includes('@')) {
      toast('Renseignez un nom et une adresse e-mail valide', { tone: 'danger' });
      return;
    }
    inviteMember(name.trim(), email.trim(), role);
    toast('Invitation envoyée', { description: `${name.trim()} · ${email.trim()}` });
    setName('');
    setEmail('');
  };

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <ul className="divide-y divide-line">
          {data.team.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-6">
              <Avatar name={member.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{member.name}</p>
                <p className="truncate text-xs text-ink-3">
                  {member.email} · actif {formatRelative(member.lastActive)}
                </p>
              </div>
              <Select
                value={member.role}
                onChange={(e) => {
                  updateMemberRole(member.id, e.target.value as TeamRole);
                  toast('Rôle mis à jour', { tone: 'info' });
                }}
                className="w-40"
                aria-label={`Rôle de ${member.name}`}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
              <button
                type="button"
                onClick={() => {
                  removeMember(member.id);
                  toast(`${member.name} retiré de l’équipe`, { tone: 'danger' });
                }}
                aria-label={`Retirer ${member.name}`}
                className="rounded-lg p-2 text-ink-3 transition-colors hover:bg-surface-3 hover:text-danger"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-4 sm:p-6">
        <h3 className="text-sm font-semibold text-ink">Inviter un collaborateur</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Field label="Nom">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Prénom Nom" />
          </Field>
          <Field label="E-mail">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="prenom@maison-ocre.fr"
            />
          </Field>
          <Field label="Rôle">
            <Select value={role} onChange={(e) => setRole(e.target.value as TeamRole)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="mt-4 flex justify-end">
          <Button icon={Mail} onClick={invite}>
            Envoyer l’invitation
          </Button>
        </div>
      </Card>
    </div>
  );
}

function DataTab() {
  const { data, resetDemo } = useStore();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maison-ocre-donnees-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Export JSON téléchargé');
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-ink">Exporter les données</h3>
            <p className="mt-1 text-xs text-ink-3">
              Commandes, clients, produits et paramètres au format JSON.
            </p>
          </div>
          <Button variant="secondary" icon={Download} onClick={exportJson}>
            Exporter
          </Button>
        </div>
      </Card>

      <Card className="p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-ink">Données de démonstration</h3>
            <p className="mt-1 text-xs text-ink-3">
              Régénère le catalogue, les commandes et les clients initiaux. Les modifications locales seront perdues.
            </p>
          </div>
          <Button variant="danger" icon={RefreshCw} onClick={() => setConfirm(true)}>
            Réinitialiser
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={resetDemo}
        title="Réinitialiser les données ?"
        description="Toutes vos modifications locales seront remplacées par le jeu de données initial."
        confirmLabel="Réinitialiser"
        tone="danger"
      />
    </div>
  );
}

export function SettingsPage() {
  const { data } = useStore();
  const [tab, setTab] = useState<Tab>('store');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">Paramètres</h1>
        <p className="mt-1 text-sm text-ink-3">
          Configuration de la boutique, de la livraison et de l’équipe.
        </p>
      </div>

      <Tabs
        options={[
          { value: 'store' as Tab, label: 'Boutique', count: undefined },
          { value: 'shipping' as Tab, label: 'Livraison' },
          { value: 'payments' as Tab, label: 'Paiements' },
          { value: 'notifications' as Tab, label: 'Notifications' },
          { value: 'team' as Tab, label: 'Équipe', count: data.team.length },
          { value: 'data' as Tab, label: 'Données' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'store' && <StoreTab />}
      {tab === 'shipping' && <ShippingTab />}
      {tab === 'payments' && <PaymentsTab />}
      {tab === 'notifications' && <NotificationsTab />}
      {tab === 'team' && <TeamTab />}
      {tab === 'data' && <DataTab />}

      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
        <Badge tone="neutral">Version 1.4</Badge>
        <span>Les paramètres sont enregistrés dans votre navigateur.</span>
      </div>
    </div>
  );
}