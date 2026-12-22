const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const eurInt = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});
const int = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const one = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const dateShortFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const dateTimeFmt = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const monthShortFmt = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
const monthLongFmt = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

export const formatEUR = (v: number): string => eur.format(v);
export const formatEURInt = (v: number): string => eurInt.format(v);

export function formatEURCompact(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `${one.format(v / 1_000_000)} M€`;
  if (abs >= 10_000) return `${int.format(Math.round(v / 1000))} k€`;
  return eurInt.format(v);
}

export const formatNumber = (v: number): string => int.format(Math.round(v));

export function formatCompact(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `${one.format(v / 1_000_000)} M`;
  if (abs >= 10_000) return `${int.format(Math.round(v / 1000))} k`;
  return int.format(v);
}

export function formatPercent(v: number, digits = 1): string {
  return `${v.toLocaleString('fr-FR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} %`;
}

export const formatDate = (iso: string): string => dateFmt.format(new Date(iso));
export const formatDateShort = (iso: string | Date): string =>
  dateShortFmt.format(typeof iso === 'string' ? new Date(iso) : iso);
export const formatDateTime = (iso: string): string => dateTimeFmt.format(new Date(iso));
export const formatMonthShort = (d: Date): string => monthShortFmt.format(d);
export const formatMonthLong = (d: Date): string => monthLongFmt.format(d);

export function formatRelative(iso: string, now: number = Date.now()): string {
  const diff = now - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  if (d === 1) return 'hier';
  if (d < 31) return `il y a ${d} j`;
  const months = Math.round(d / 30);
  if (months < 12) return `il y a ${months} mois`;
  return `il y a ${Math.round(d / 365)} an${Math.round(d / 365) > 1 ? 's' : ''}`;
}

export const norm = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function dayKey(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}