import type {
  AppNotification,
  Channel,
  Customer,
  DailyTraffic,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductStatus,
  Settings,
  ShippingMethod,
  TeamMember,
  TimelineEvent,
} from '../types';
import { dayKey, norm } from '../lib/format';

export const CATEGORIES = [
  'Luminaires',
  'Céramique',
  'Textile',
  'Arts de la table',
  'Mobilier',
  'Papeterie',
  'Senteurs',
] as const;

export type Category = (typeof CATEGORIES)[number];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);

interface ProductDef {
  slug: string;
  name: string;
  sku: string;
  category: Category;
  price: number;
  cost: number;
  stock: number;
  pop: number;
  status: ProductStatus;
  description: string;
}

const PRODUCT_DEFS: ProductDef[] = [
  {
    slug: 'halo',
    name: 'Lampe à poser « Halo »',
    sku: 'LUM-001',
    category: 'Luminaires',
    price: 149,
    cost: 62,
    stock: 24,
    pop: 1.3,
    status: 'active',
    description:
      'Lampe en céramique émaillée avec abat-jour en lin lavé. Variateur tactile et lumière chaude 2700 K.',
  },
  {
    slug: 'dome',
    name: 'Suspension « Dôme »',
    sku: 'LUM-002',
    category: 'Luminaires',
    price: 219,
    cost: 95,
    stock: 8,
    pop: 0.9,
    status: 'active',
    description:
      'Suspension en rotin tressé à la main, câble textile torsadé de 2 m et douille en laiton brossé.',
  },
  {
    slug: 'arcade',
    name: 'Applique murale « Arcade »',
    sku: 'LUM-003',
    category: 'Luminaires',
    price: 119,
    cost: 48,
    stock: 15,
    pop: 0.8,
    status: 'active',
    description:
      'Applique en laiton avec globe opalin. Compatible variateur, idéale en tête de lit.',
  },
  {
    slug: 'solstice',
    name: 'Vase « Solstice »',
    sku: 'CER-001',
    category: 'Céramique',
    price: 64,
    cost: 22,
    stock: 42,
    pop: 1.8,
    status: 'active',
    description:
      'Vase tourné à la main en grès chamotté, finition brute à l’extérieur et émail satiné à l’intérieur.',
  },
  {
    slug: 'brume',
    name: 'Bol en grès « Brume »',
    sku: 'CER-002',
    category: 'Céramique',
    price: 28,
    cost: 9,
    stock: 4,
    pop: 2.0,
    status: 'active',
    description:
      'Bol individuel émaillé blanc cassé, bords irréguliers. Compatible lave-vaisselle.',
  },
  {
    slug: 'ondee',
    name: 'Pichet « Ondée »',
    sku: 'CER-003',
    category: 'Céramique',
    price: 42,
    cost: 14,
    stock: 31,
    pop: 1.4,
    status: 'active',
    description: 'Pichet de 1,2 L en grès émaillé, bec verseur pincé à la main.',
  },
  {
    slug: 'ecorce',
    name: 'Assiettes « Écorce » (lot de 4)',
    sku: 'ART-001',
    category: 'Arts de la table',
    price: 96,
    cost: 38,
    stock: 19,
    pop: 1.5,
    status: 'active',
    description:
      'Quatre assiettes plates de 27 cm en grès réactif. Chaque pièce présente un émaillage unique.',
  },
  {
    slug: 'givre',
    name: 'Verres « Givre » (lot de 6)',
    sku: 'ART-002',
    category: 'Arts de la table',
    price: 54,
    cost: 20,
    stock: 0,
    pop: 1.2,
    status: 'active',
    description: 'Six verres à eau soufflés bouche, 30 cl, base épaisse.',
  },
  {
    slug: 'lumen',
    name: 'Carafe « Lumen »',
    sku: 'ART-003',
    category: 'Arts de la table',
    price: 38,
    cost: 13,
    stock: 27,
    pop: 1.6,
    status: 'active',
    description: 'Carafe en verre borosilicate de 1 L avec bouchon en liège naturel.',
  },
  {
    slug: 'etain',
    name: 'Couverts « Étain » (16 pièces)',
    sku: 'ART-004',
    category: 'Arts de la table',
    price: 72,
    cost: 30,
    stock: 12,
    pop: 0.7,
    status: 'active',
    description: 'Ménagère en acier inoxydable finition étain brossé, pour quatre convives.',
  },
  {
    slug: 'dune',
    name: 'Jeté de lit en lin « Dune »',
    sku: 'TEX-001',
    category: 'Textile',
    price: 129,
    cost: 52,
    stock: 17,
    pop: 1.1,
    status: 'active',
    description: 'Jeté 240 × 260 cm en lin lavé 100 % européen, coloris sable.',
  },
  {
    slug: 'mousse',
    name: 'Coussin « Mousse »',
    sku: 'TEX-002',
    category: 'Textile',
    price: 45,
    cost: 16,
    stock: 53,
    pop: 2.1,
    status: 'active',
    description: 'Coussin 45 × 45 cm en lin lavé, garnissage plumes recyclées. Housse amovible.',
  },
  {
    slug: 'tresse',
    name: 'Tapis « Tressé »',
    sku: 'TEX-003',
    category: 'Textile',
    price: 189,
    cost: 78,
    stock: 6,
    pop: 0.6,
    status: 'active',
    description: 'Tapis 170 × 240 cm en jute tressé main, épaisseur 12 mm.',
  },
  {
    slug: 'laine',
    name: 'Plaid en laine « Laine »',
    sku: 'TEX-004',
    category: 'Textile',
    price: 98,
    cost: 41,
    stock: 22,
    pop: 1.0,
    status: 'active',
    description: 'Plaid 130 × 190 cm en laine mérinos, tissage chevrons, franges nouées.',
  },
  {
    slug: 'ocre',
    name: 'Fauteuil « Ocre »',
    sku: 'MOB-001',
    category: 'Mobilier',
    price: 549,
    cost: 260,
    stock: 3,
    pop: 0.35,
    status: 'active',
    description: 'Fauteuil bas en bouclé terracotta, structure en chêne massif, pieds fuselés.',
  },
  {
    slug: 'chene',
    name: 'Tabouret « Chêne »',
    sku: 'MOB-002',
    category: 'Mobilier',
    price: 179,
    cost: 74,
    stock: 9,
    pop: 0.6,
    status: 'active',
    description: 'Tabouret tripode en chêne massif huilé, hauteur d’assise 45 cm.',
  },
  {
    slug: 'galet',
    name: 'Table basse « Galet »',
    sku: 'MOB-003',
    category: 'Mobilier',
    price: 399,
    cost: 185,
    stock: 2,
    pop: 0.3,
    status: 'active',
    description: 'Table basse galet en chêne clair, plateau de 90 × 68 cm, finition mate.',
  },
  {
    slug: 'grille',
    name: 'Carnet « Grille »',
    sku: 'PAP-001',
    category: 'Papeterie',
    price: 19,
    cost: 5,
    stock: 120,
    pop: 2.4,
    status: 'active',
    description: 'Carnet relié toile, 192 pages pointillées 90 g, format A5.',
  },
  {
    slug: 'cedre',
    name: 'Bougie « Cèdre blanc »',
    sku: 'SEN-001',
    category: 'Senteurs',
    price: 34,
    cost: 11,
    stock: 64,
    pop: 2.6,
    status: 'active',
    description: 'Bougie 200 g en cire de soja, mèche coton, 55 heures de diffusion.',
  },
  {
    slug: 'diffuseur',
    name: 'Diffuseur « Brume »',
    sku: 'SEN-002',
    category: 'Senteurs',
    price: 58,
    cost: 21,
    stock: 5,
    pop: 1.3,
    status: 'active',
    description: 'Diffuseur à tiges 200 ml, notes de figuier, de lin et de bois blanc.',
  },
  {
    slug: 'brume',
    name: 'Tasse « Aube »',
    sku: 'CER-004',
    category: 'Céramique',
    price: 24,
    cost: 8,
    stock: 0,
    pop: 0,
    status: 'draft',
    description: 'Tasse 25 cl en grès émaillé, en cours de validation pour la collection de printemps.',
  },
  {
    slug: 'chene',
    name: 'Chaise « Sable »',
    sku: 'MOB-004',
    category: 'Mobilier',
    price: 329,
    cost: 150,
    stock: 0,
    pop: 0,
    status: 'archived',
    description: 'Chaise en hêtre et assise en papier tressé. Références arrêtées.',
  },
];

const FIRST = [
  'Camille', 'Léa', 'Manon', 'Chloé', 'Inès', 'Jade', 'Louise', 'Sarah', 'Emma', 'Alice',
  'Juliette', 'Clara', 'Jeanne', 'Margaux', 'Anaïs', 'Élise', 'Pauline', 'Océane', 'Marie', 'Julie',
  'Thomas', 'Nicolas', 'Julien', 'Maxime', 'Alexandre', 'Antoine', 'Lucas', 'Hugo', 'Romain', 'Sébastien',
  'Mathieu', 'Guillaume', 'Pierre', 'Jean', 'Benoît', 'Florian', 'Quentin', 'Adrien', 'Théo', 'Raphaël',
  'Damien', 'Arnaud', 'Vincent', 'Yann', 'Élodie', 'Céline', 'Aurélie', 'Sophie', 'Charlotte', 'Amandine',
  'Noémie', 'Laura', 'Mylène', 'Maëlys', 'Léna', 'Zoé', 'Agathe', 'Salomé', 'Capucine', 'Garance',
];

const LAST = [
  'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau',
  'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier',
  'Morel', 'Girard', 'André', 'Mercier', 'Dupont', 'Lambert', 'Bonnet', 'François', 'Martinez', 'Legrand',
  'Garnier', 'Faure', 'Rousseau', 'Blanc', 'Guérin', 'Muller', 'Henry', 'Roussel', 'Nicolas', 'Perrin',
  'Morin', 'Mathieu', 'Clément', 'Gauthier', 'Dumont', 'Lopez', 'Fontaine', 'Chevalier', 'Robin', 'Masson',
  'Sanchez', 'Nguyen', 'Lefèvre', 'Marchand', 'Renard', 'Lemaire', 'Collet', 'Prévost', 'Poirier', 'Brunet',
  'Lebrun', 'Dufour', 'Carpentier', 'Vasseur', 'Charpentier', 'Moulin', 'Deschamps', 'Baron', 'Leclerc', 'Picard',
  'Gaillard', 'Renault', 'Caron', 'Meunier', 'Haddad', 'Benali', 'Da Silva', 'Rossi', 'Ferreira', 'Kowalski',
  'Sissoko', 'Diallo', 'Traoré', 'Ouali', 'Boucher', 'Hervé', 'Lemoine', 'Maillard', 'Pelletier', 'Schmitt',
];

const CITIES: [string, string][] = [
  ['Paris', '75011'], ['Paris', '75003'], ['Lyon', '69006'], ['Bordeaux', '33000'], ['Marseille', '13008'],
  ['Nantes', '44000'], ['Lille', '59000'], ['Toulouse', '31000'], ['Strasbourg', '67000'], ['Rennes', '35000'],
  ['Nice', '06000'], ['Montpellier', '34000'], ['Annecy', '74000'], ['Biarritz', '64200'], ['Reims', '51100'],
  ['Rouen', '76000'], ['Brest', '29200'], ['Aix-en-Provence', '13100'], ['La Rochelle', '17000'], ['Avignon', '84000'],
  ['Dijon', '21000'], ['Tours', '37000'], ['Orléans', '45000'], ['Clermont-Ferrand', '63000'], ['Grenoble', '38000'],
  ['Metz', '57000'], ['Nancy', '54000'], ['Caen', '14000'], ['Le Havre', '76600'], ['Limoges', '87000'],
  ['Perpignan', '66000'], ['Bayonne', '64100'], ['Chambéry', '73000'], ['Poitiers', '86000'], ['Valence', '26000'],
  ['Bruxelles', '1000'], ['Genève', '1204'], ['Liège', '4000'], ['Montréal', 'H2X'], ['Luxembourg', '1009'],
];

const DOMAINS = ['gmail.com', 'orange.fr', 'wanadoo.fr', 'outlook.fr', 'icloud.com', 'free.fr', 'laposte.net', 'hotmail.fr'];

const STREET_TYPES = ['rue', 'avenue', 'impasse', 'passage', 'boulevard'];
const STREETS = [
  'des Lilas', 'de la République', 'du Faubourg', 'des Artisans', 'Jean Jaurès', 'Victor Hugo', 'des Tanneurs',
  'du Marché', 'de l’Atelier', 'des Vinaigriers', 'Sainte-Catherine', 'des Rosiers', 'du Temple', 'de Turenne',
  'des Écouffes', 'Pasteur', 'Gambetta', 'du Moulin', 'des Jardins', 'de la Gare', 'des Tilleuls', 'des Acacias',
  'du Parc', 'des Artistes', 'de la Liberté', 'Jean Moulin', 'du Château', 'des Érables', 'de l’Église', 'des Peupliers',
];

const CARRIERS = ['Colissimo', 'Chronopost', 'Mondial Relay', 'DHL'];

const TAGS = ['Programme fidélité', 'Offres privées', 'B2B', 'Presse', 'Influenceur'];

const HOUR_W = [
  0.15, 0.08, 0.05, 0.04, 0.05, 0.1, 0.3, 0.6, 1.0, 1.6, 2.0, 1.9, 1.5, 1.4, 1.7, 1.8, 1.6, 1.4, 1.3, 1.5, 1.9, 2.1, 1.5, 0.6,
];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

const SEASON = [0.85, 0.8, 0.9, 0.95, 1.0, 0.95, 0.85, 0.8, 1.0, 1.1, 1.35, 1.6];
const WEEKDAY = [1.05, 0.95, 0.95, 1.0, 1.05, 1.15, 1.0]; // dim..sam

const CANCEL_REASONS = [
  'Demande du client',
  'Article indisponible',
  'Adresse incomplète',
  'Suspicion de fraude',
];

function pick<T>(arr: T[], rnd: () => number): T {
  return arr[Math.floor(rnd() * arr.length)];
}

function weightedIndex(weights: number[], rnd: () => number): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rnd() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

function pickWeighted<T>(items: T[], weights: number[], rnd: () => number): T {
  return items[weightedIndex(weights, rnd)];
}

function pickStatus(age: number, rnd: () => number): OrderStatus {
  const r = rnd();
  if (age < 1) return r < 0.45 ? 'pending' : r < 0.9 ? 'processing' : 'shipped';
  if (age < 2) return r < 0.12 ? 'pending' : r < 0.52 ? 'processing' : r < 0.97 ? 'shipped' : 'delivered';
  if (age < 4) return r < 0.1 ? 'processing' : r < 0.65 ? 'shipped' : r < 0.97 ? 'delivered' : 'cancelled';
  if (age < 10) return r < 0.25 ? 'shipped' : r < 0.96 ? 'delivered' : 'cancelled';
  return r < 0.87 ? 'delivered' : r < 0.93 ? 'cancelled' : 'refunded';
}

export interface SeedData {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  traffic: DailyTraffic[];
  settings: Settings;
  notifications: AppNotification[];
  team: TeamMember[];
}

export const DEFAULT_SETTINGS: Settings = {
  storeName: 'Maison Ocre',
  tagline: 'Objets durables pour la maison',
  email: 'bonjour@maison-ocre.fr',
  phone: '01 48 06 22 90',
  address: '14 rue des Vinaigriers',
  postal: '75010',
  city: 'Paris',
  country: 'France',
  vatRate: 20,
  timezone: 'Europe/Paris',
  freeShippingThreshold: 120,
  standardPrice: 5.9,
  expressPrice: 12.9,
  lowStockThreshold: 6,
  monthlyGoal: 16000,
  shipping: { standard: true, express: true, pickup: true },
  payments: { card: true, paypal: true, applePay: true, transfer: true },
  notifications: {
    newOrder: true,
    lowStock: true,
    refund: true,
    weeklyReport: true,
    review: false,
  },
};

export function generateSeed(now: Date = new Date()): SeedData {
  const rnd = mulberry32(20261222);
  const DAY = 86400000;
  const DAYS = 730;
  const N = 1200;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const nowTs = now.getTime();

  const products: Product[] = PRODUCT_DEFS.map((p, i) => ({
    id: `prod-${i + 1}`,
    name: p.name,
    sku: p.sku,
    category: p.category,
    price: p.price,
    cost: p.cost,
    stock: p.stock,
    status: p.status,
    image: `/products/${p.slug}.jpg`,
    description: p.description,
    createdAt: new Date(today.getTime() - (180 + Math.floor(rnd() * 520)) * DAY).toISOString(),
  }));

  const sellable = products.filter((p) => p.status === 'active');
  const popWeights = sellable.map((p) => PRODUCT_DEFS.find((d) => d.sku === p.sku)?.pop ?? 1);

  // Pondération des jours : croissance, saisonnalité, jour de semaine
  const weights: number[] = [];
  for (let d = 0; d < DAYS; d++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (DAYS - 1 - d));
    let w = (1 + 0.55 * (d / DAYS)) * SEASON[date.getMonth()] * WEEKDAY[date.getDay()] * (0.75 + rnd() * 0.5);
    if (d === DAYS - 1) w *= Math.max(0.35, (now.getHours() + 1) / 24);
    weights.push(w);
  }
  const cum: number[] = [];
  let acc = 0;
  for (const w of weights) {
    acc += w;
    cum.push(acc);
  }
  const sampleDay = (): number => {
    const r = rnd() * acc;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  const customers: Customer[] = [];
  const usedEmails = new Set<string>();

  const makeCustomer = (ts: number): Customer => {
    const first = pick(FIRST, rnd);
    const last = pick(LAST, rnd);
    const base = `${norm(first)}.${norm(last)}`.replace(/[^a-z.]/g, '');
    let email = `${base}@${pick(DOMAINS, rnd)}`;
    let k = 2;
    while (usedEmails.has(email)) {
      email = `${base}${k++}@${pick(DOMAINS, rnd)}`;
    }
    usedEmails.add(email);
    const [city, postal] = pick(CITIES, rnd);
    const country =
      city === 'Bruxelles' || city === 'Liège'
        ? 'Belgique'
        : city === 'Genève'
          ? 'Suisse'
          : city === 'Montréal'
            ? 'Canada'
            : city === 'Luxembourg'
              ? 'Luxembourg'
              : 'France';
    const phone = `0${pick(['6', '7'], rnd)}${Array.from({ length: 8 }, () => Math.floor(rnd() * 10)).join('')}`;
    const tags = rnd() < 0.28 ? [pick(TAGS, rnd)] : [];
    return {
      id: `cust-${customers.length + 1}`,
      name: `${first} ${last}`,
      email,
      phone,
      city,
      postal,
      country,
      createdAt: new Date(ts).toISOString(),
      notes: '',
      tags,
    };
  };

  const orders: Order[] = [];

  for (let i = 0; i < N; i++) {
    const d = sampleDay();
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (DAYS - 1 - d));
    const maxHour = d === DAYS - 1 ? now.getHours() : 23;
    const hour = Math.min(maxHour, pickWeighted(HOURS, HOUR_W, rnd));
    const ts = Math.min(
      date.getTime() + hour * 3600000 + Math.floor(rnd() * 3600000),
      nowTs - (4 + rnd() * 200) * 60000
    );

    const eligible = customers.filter((c) => new Date(c.createdAt).getTime() <= ts);
    let customer: Customer;
    if (eligible.length > 12 && rnd() < 0.62) {
      customer = pick(eligible, rnd);
    } else {
      customer = makeCustomer(ts);
      customers.push(customer);
    }

    const lineCount = pickWeighted([1, 2, 3, 4, 5], [35, 35, 18, 8, 4], rnd);
    const pool = [...sellable];
    const w = [...popWeights];
    const items: OrderItem[] = [];
    for (let k = 0; k < lineCount && pool.length > 0; k++) {
      const idx = weightedIndex(w, rnd);
      const p = pool[idx];
      pool.splice(idx, 1);
      w.splice(idx, 1);
      const qty = pickWeighted([1, 2, 3, 4], [65, 25, 7, 3], rnd);
      items.push({ productId: p.id, name: p.name, sku: p.sku, price: p.price, qty, image: p.image });
    }

    const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
    let discount = 0;
    let discountCode: string | undefined;
    const dr = rnd();
    if (dr < 0.12) {
      discount = Math.round(subtotal * 0.1 * 100) / 100;
      discountCode = 'BIENVENUE10';
    } else if (dr < 0.2) {
      discount = 15;
      discountCode = 'HIVER15';
    } else if (dr < 0.22) {
      discount = Math.round(subtotal * 0.2 * 100) / 100;
      discountCode = 'VIP20';
    }

    const sm = rnd();
    const shippingMethod: ShippingMethod = sm < 0.74 ? 'Standard' : sm < 0.92 ? 'Express' : 'Retrait en boutique';
    const shipping =
      shippingMethod === 'Retrait en boutique'
        ? 0
        : shippingMethod === 'Express'
          ? 12.9
          : subtotal >= 120
            ? 0
            : 5.9;
    const total = Math.round((subtotal - discount + shipping) * 100) / 100;
    const tax = Math.round((total - total / 1.2) * 100) / 100;

    const ageDays = (nowTs - ts) / DAY;
    const status = pickStatus(ageDays, rnd);
    const paymentMethod: PaymentMethod = pickWeighted(
      ['Carte bancaire', 'PayPal', 'Apple Pay', 'Virement'],
      [62, 16, 14, 8],
      rnd
    );
    let paymentStatus: PaymentStatus = 'paid';
    if (status === 'pending' && (paymentMethod === 'Virement' || rnd() < 0.2)) paymentStatus = 'pending';
    if (status === 'refunded') paymentStatus = 'refunded';
    if (status === 'cancelled') paymentStatus = rnd() < 0.8 ? 'refunded' : 'pending';

    const channel: Channel = pickWeighted(
      ['Boutique en ligne', 'Instagram', 'Marketplace', 'Boutique physique', 'Téléphone'],
      [66, 13, 12, 6, 3],
      rnd
    );

    const shippedLike = status === 'shipped' || status === 'delivered' || status === 'refunded';
    const carrier = shippedLike ? pick(CARRIERS, rnd) : undefined;
    const tracking = shippedLike
      ? `${pick(['6A', '8R', '3L', '5K'], rnd)}${Array.from({ length: 9 }, () => Math.floor(rnd() * 10)).join('')}`
      : undefined;

    // Chronologie
    const clamp = (t: number): string => new Date(Math.min(t, nowTs - 60000)).toISOString();
    const timeline: TimelineEvent[] = [
      {
        id: `ev-${i}-0`,
        at: new Date(ts).toISOString(),
        label: 'Commande passée',
        detail: `Via ${channel}`,
        kind: 'order',
      },
    ];
    if (paymentStatus === 'pending') {
      timeline.push({
        id: `ev-${i}-1`,
        at: clamp(ts + 4 * 60000),
        label: 'En attente de paiement',
        detail: paymentMethod,
        kind: 'payment',
      });
    } else {
      timeline.push({
        id: `ev-${i}-1`,
        at: clamp(ts + (2 + rnd() * 10) * 60000),
        label: 'Paiement confirmé',
        detail: paymentMethod,
        kind: 'payment',
      });
    }
    const rank: Record<OrderStatus, number> = {
      pending: 0,
      processing: 1,
      shipped: 2,
      delivered: 3,
      cancelled: 1,
      refunded: 3,
    };
    const r = rank[status];
    if (r >= 1) {
      timeline.push({
        id: `ev-${i}-2`,
        at: clamp(ts + (2 + rnd() * 10) * 3600000),
        label: 'Prise en charge par l’atelier',
        detail: 'Préparation du colis',
        kind: 'process',
      });
    }
    if (r >= 2) {
      timeline.push({
        id: `ev-${i}-3`,
        at: clamp(ts + (18 + rnd() * 30) * 3600000),
        label: 'Colis expédié',
        detail: carrier ? `${carrier} · ${tracking}` : undefined,
        kind: 'ship',
      });
    }
    if (status === 'delivered') {
      timeline.push({
        id: `ev-${i}-4`,
        at: clamp(ts + (48 + rnd() * 72) * 3600000),
        label: 'Colis livré',
        detail: 'Remise au client',
        kind: 'deliver',
      });
    }
    if (status === 'cancelled') {
      timeline.push({
        id: `ev-${i}-5`,
        at: clamp(ts + (3 + rnd() * 20) * 3600000),
        label: 'Commande annulée',
        detail: pick(CANCEL_REASONS, rnd),
        kind: 'cancel',
      });
    }
    if (status === 'refunded') {
      timeline.push({
        id: `ev-${i}-6`,
        at: clamp(ts + (96 + rnd() * 120) * 3600000),
        label: 'Remboursement effectué',
        detail: `${total.toFixed(2).replace('.', ',')} € recrédités`,
        kind: 'refund',
      });
    }

    const [city, postal] = [customer.city, customer.postal];
    orders.push({
      id: `ord-${i + 1}`,
      number: `OC-${10001 + i}`,
      createdAt: new Date(ts).toISOString(),
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      items,
      subtotal,
      shipping,
      discount,
      discountCode,
      tax,
      total,
      status,
      paymentStatus,
      paymentMethod,
      channel,
      shippingMethod,
      address: `${1 + Math.floor(rnd() * 120)} ${pick(STREET_TYPES, rnd)} ${pick(STREETS, rnd)}, ${postal} ${city}`,
      carrier,
      tracking,
      timeline,
    });
  }

  orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Trafic journalier cohérent avec les commandes
  const perDay = new Map<string, number>();
  for (const o of orders) {
    const k = dayKey(new Date(o.createdAt));
    perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }
  const traffic: DailyTraffic[] = [];
  for (let d = 0; d < DAYS; d++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (DAYS - 1 - d));
    const key = dayKey(date);
    const count = perDay.get(key) ?? 0;
    const conv = 0.021 + rnd() * 0.012;
    const sessions = Math.round(count / conv) + 40 + Math.floor(rnd() * 60);
    const carts = Math.round(sessions * (0.07 + rnd() * 0.03));
    const checkouts = Math.max(count + 1, Math.round(carts * (0.42 + rnd() * 0.12)));
    traffic.push({ date: key, sessions, carts, checkouts });
  }

  const newestPending = orders.find((o) => o.status === 'pending') ?? orders[0];
  const iso = (minutesAgo: number): string => new Date(nowTs - minutesAgo * 60000).toISOString();

  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      title: `Nouvelle commande ${newestPending.number}`,
      body: `${newestPending.customerName} · ${newestPending.total.toFixed(2).replace('.', ',')} €`,
      at: newestPending.createdAt,
      read: false,
      kind: 'order',
      orderId: newestPending.id,
    },
    {
      id: 'notif-2',
      title: 'Stock faible',
      body: 'Bol en grès « Brume » : 4 unités restantes',
      at: iso(74),
      read: false,
      kind: 'stock',
      productId: 'prod-5',
    },
    {
      id: 'notif-3',
      title: 'Rupture de stock',
      body: 'Verres « Givre » (lot de 6) est épuisé',
      at: iso(215),
      read: false,
      kind: 'stock',
      productId: 'prod-8',
    },
    {
      id: 'notif-4',
      title: 'Remboursement à valider',
      body: 'Une demande de remboursement est en attente de traitement',
      at: iso(390),
      read: false,
      kind: 'refund',
    },
    {
      id: 'notif-5',
      title: 'Nouvel avis client',
      body: '5/5 sur Lampe à poser « Halo »',
      at: iso(1500),
      read: true,
      kind: 'review',
      productId: 'prod-1',
    },
    {
      id: 'notif-6',
      title: 'Rapport hebdomadaire disponible',
      body: 'Semaine 51 : chiffre d’affaires en hausse de 12 %',
      at: iso(2800),
      read: true,
      kind: 'info',
    },
  ];

  const team: TeamMember[] = [
    {
      id: 'team-1',
      name: 'Camille Roussel',
      email: 'camille@maison-ocre.fr',
      role: 'Propriétaire',
      lastActive: iso(3),
    },
    {
      id: 'team-2',
      name: 'Mehdi Benali',
      email: 'mehdi@maison-ocre.fr',
      role: 'Gestionnaire',
      lastActive: iso(48),
    },
    {
      id: 'team-3',
      name: 'Léonie Garnier',
      email: 'leonie@maison-ocre.fr',
      role: 'Service client',
      lastActive: iso(160),
    },
    {
      id: 'team-4',
      name: 'Paul Vasseur',
      email: 'paul@maison-ocre.fr',
      role: 'Analyste',
      lastActive: iso(1300),
    },
  ];

  return { products, orders, customers, traffic, settings: DEFAULT_SETTINGS, notifications, team };
}