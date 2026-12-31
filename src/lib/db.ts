import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import type {
  CustomerAccount,
  InventoryItem,
  LoyaltyAccount,
  MenuItem,
  Order,
  OrderExtra,
  OrderItem,
  PaymentMethod,
  PaymentStatus,
  PromoCode,
  Reservation,
  StoreSettings,
  Topping,
} from './types';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'molino.db');

let dbInstance: Database.Database | null = null;

function safeAlter(db: Database.Database, sql: string) {
  try {
    db.exec(sql);
  } catch {
    // column already exists
  }
}

function ensureDb(): Database.Database {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      badge TEXT,
      vegetarian INTEGER NOT NULL DEFAULT 0,
      available INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      ingredients TEXT NOT NULL DEFAULT '',
      image_url TEXT
    );

    CREATE TABLE IF NOT EXISTS toppings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      price REAL NOT NULL,
      available INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS inventory_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      quantity REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'unités',
      min_threshold REAL NOT NULL DEFAULT 5,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS promo_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      discount_percent REAL NOT NULL DEFAULT 10,
      min_order REAL NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      uses_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS loyalty_accounts (
      phone TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL DEFAULT '',
      pizzas_count INTEGER NOT NULL DEFAULT 0,
      rewards_earned INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS telegram_subscribers (
      chat_id TEXT PRIMARY KEY,
      username TEXT NOT NULL DEFAULT '',
      first_name TEXT NOT NULL DEFAULT '',
      subscribed INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      default_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      order_type TEXT NOT NULL,
      delivery_address TEXT NOT NULL DEFAULT '',
      requested_time TEXT NOT NULL,
      items_json TEXT NOT NULL,
      total REAL NOT NULL,
      promo_code TEXT NOT NULL DEFAULT '',
      discount_amount REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'onsite',
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      telegram_chat_id TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reservation_code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      guests INTEGER NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Safe migrations for existing v1/v2 databases
  safeAlter(db, `ALTER TABLE menu_items ADD COLUMN ingredients TEXT NOT NULL DEFAULT ''`);
  safeAlter(db, `ALTER TABLE menu_items ADD COLUMN image_url TEXT`);
  safeAlter(db, `ALTER TABLE menu_items ADD COLUMN cost_price REAL NOT NULL DEFAULT 0`);
  safeAlter(db, `ALTER TABLE orders ADD COLUMN promo_code TEXT NOT NULL DEFAULT ''`);
  safeAlter(db, `ALTER TABLE orders ADD COLUMN discount_amount REAL NOT NULL DEFAULT 0`);
  safeAlter(db, `ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'onsite'`);
  safeAlter(db, `ALTER TABLE orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid'`);
  safeAlter(db, `ALTER TABLE orders ADD COLUMN telegram_chat_id TEXT NOT NULL DEFAULT ''`);
  safeAlter(db, `ALTER TABLE reservations ADD COLUMN table_number INTEGER`);
  safeAlter(db, `ALTER TABLE customers ADD COLUMN telegram_chat_id TEXT NOT NULL DEFAULT ''`);
  safeAlter(db, `ALTER TABLE loyalty_accounts ADD COLUMN rewards_used INTEGER NOT NULL DEFAULT 0`);

  seedMenuIfEmpty(db);
  seedFormulesIfMissing(db);
  backfillMenuMetadata(db);
  backfillCostPrices(db);
  seedToppingsIfEmpty(db);
  seedInventoryIfEmpty(db);
  seedPromoCodesIfEmpty(db);
  seedSettingsIfEmpty(db);

  dbInstance = db;
  return db;
}

function seedSettingsIfEmpty(db: Database.Database) {
  const defaults: Record<string, string> = {
    orders_enabled: 'true',
    reservations_enabled: 'true',
    banner_message: 'Code DIRECT10 : -10 % sur votre commande directe en ligne !',
    prep_time_minutes: '20',
    max_pizzas_per_slot: '8',
    hours_summary: 'Ouvert tous les soirs dès 18h30 · Lun–Mer & Dim 18h30–23h30 · Jeu–Sam 18h30–00h30',
    ntfy_topic: '',
    whatsapp_phone: '0953648754',
  };

  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  const tx = db.transaction(() => {
    for (const [k, v] of Object.entries(defaults)) {
      insert.run(k, v);
    }
  });
  tx();
}

function seedFormulesIfMissing(db: Database.Database) {
  const count = db
    .prepare("SELECT COUNT(*) as c FROM menu_items WHERE category = 'formules'")
    .get() as { c: number };
  if (count.c > 0) return;

  const formules = [
    {
      name: 'Formule Solo Molino',
      category: 'formules',
      description:
        '1 Pizza Classique au choix + 1 Boisson (33cl/50cl) + 1 Dessert maison (Tiramisu ou Cannoli). Précisez vos choix en note.',
      price: 21.9,
      badge: 'Économie',
      vegetarian: 0,
      sort_order: 0,
      image_url: '/images/hero-pizza.jpg',
    },
    {
      name: 'Formule Duo Soirée',
      category: 'formules',
      description:
        '2 Pizzas au choix (Classiques ou Signatures) + 2 Boissons + 1 Tiramisu ou Trio de Cannoli à partager. Précisez vos choix en note.',
      price: 36.9,
      badge: 'Populaire',
      vegetarian: 0,
      sort_order: 0,
      image_url: '/images/signature-burrata.jpg',
    },
    {
      name: 'Formule Famille & Amis',
      category: 'formules',
      description:
        '3 Pizzas au choix + 1 Pizza au Nutella (26 cm) + 3 Boissons fraîches. Idéal pour 3 à 4 personnes.',
      price: 54.9,
      badge: 'À partager',
      vegetarian: 0,
      sort_order: 0,
      image_url: '/images/pizza-pepperoni.jpg',
    },
  ];

  const insert = db.prepare(`
    INSERT INTO menu_items (name, category, description, price, badge, vegetarian, available, sort_order, ingredients, image_url)
    VALUES (@name, @category, @description, @price, @badge, @vegetarian, 1, @sort_order, '', @image_url)
  `);
  const tx = db.transaction(() => {
    for (const f of formules) insert.run(f);
  });
  tx();
}

function seedPromoCodesIfEmpty(db: Database.Database) {
  const count = db.prepare('SELECT COUNT(*) as c FROM promo_codes').get() as { c: number };
  if (count.c > 0) return;

  db.prepare(
    'INSERT OR IGNORE INTO promo_codes (code, discount_percent, min_order, active) VALUES (?, ?, ?, 1)'
  ).run('DIRECT10', 10, 15);
  db.prepare(
    'INSERT OR IGNORE INTO promo_codes (code, discount_percent, min_order, active) VALUES (?, ?, ?, 1)'
  ).run('BIENVENUE15', 15, 25);
}

const MENU_METADATA: Record<string, { ingredients: string; image_url: string | null }> = {
  'Bresaola Burrata': {
    ingredients: 'Bresaola, Burrata, Pesto de basilic, Tomates cerises, Roquette, Parmesan, Origan',
    image_url: '/images/signature-burrata.jpg',
  },
  Burrata: {
    ingredients: 'Burrata fraîche, Tomates cerises, Pesto de basilic, Roquette',
    image_url: '/images/signature-burrata.jpg',
  },
  'Honey Pepperoni': {
    ingredients: 'Pepperoni, Miel pimenté, Origan',
    image_url: '/images/pizza-pepperoni.jpg',
  },
  Azzurra: {
    ingredients: 'Gorgonzola DOP, Noix, Roquette, Parmesan',
    image_url: '/images/pizza-fromages.jpg',
  },
  'Los Pollos': {
    ingredients: 'Poulet mariné, Poivrons, Oignons rouges, Origan',
    image_url: '/images/pizza-reine.jpg',
  },
  Margherita: {
    ingredients: 'Olives Taggiasca, Basilic frais, Origan',
    image_url: '/images/hero-pizza.jpg',
  },
  Reine: {
    ingredients: 'Jambon blanc, Champignons frais, Origan',
    image_url: '/images/pizza-reine.jpg',
  },
  'Quatre Fromages': {
    ingredients: 'Gorgonzola DOP, Taleggio DOP, Chèvre, Origan',
    image_url: '/images/pizza-fromages.jpg',
  },
  Calzone: {
    ingredients: 'Jambon blanc, Œuf fermier, Origan',
    image_url: '/images/pizza-calzone.jpg',
  },
  Carbonara: {
    ingredients: 'Lardons fumés, Œuf, Parmesan, Poivre noir',
    image_url: '/images/pizza-fromages.jpg',
  },
  'Chèvre Miel Bio': {
    ingredients: 'Fromage de chèvre, Miel bio, Origan',
    image_url: '/images/pizza-fromages.jpg',
  },
  Végétarienne: {
    ingredients: 'Légumes grillés, Champignons, Poivrons, Olives Taggiasca',
    image_url: '/images/hero-pizza.jpg',
  },
  'Quatre Saisons': {
    ingredients: 'Jambon blanc, Champignons, Artichauts, Olives Taggiasca, Origan',
    image_url: '/images/pizza-reine.jpg',
  },
  Orientale: {
    ingredients: 'Merguez, Poivrons, Oignons rouges, Olives noires, Origan',
    image_url: '/images/pizza-pepperoni.jpg',
  },
  'Tiramisu Cacao Maison': {
    ingredients: '',
    image_url: '/images/desserts-molino.jpg',
  },
  'Cannoli Siciliens Ricotta & Pistache': {
    ingredients: '',
    image_url: '/images/desserts-molino.jpg',
  },
  'Pizza au Nutella (26 cm)': {
    ingredients: 'Noisettes',
    image_url: '/images/desserts-molino.jpg',
  },
  'San Pellegrino (50 cl)': {
    ingredients: '',
    image_url: '/images/drink-water.jpg',
  },
  'Acqua Panna (50 cl)': {
    ingredients: '',
    image_url: '/images/drink-water.jpg',
  },
  'Coca-Cola / Coca-Cola Zero (33 cl)': {
    ingredients: '',
    image_url: '/images/drink-cola.jpg',
  },
  'Birra Moretti (33 cl)': {
    ingredients: '',
    image_url: '/images/drink-moretti.jpg',
  },
};

function backfillMenuMetadata(db: Database.Database) {
  const update = db.prepare(
    `UPDATE menu_items SET ingredients = CASE WHEN ingredients = '' THEN ? ELSE ingredients END,
     image_url = COALESCE(image_url, ?) WHERE name = ?`
  );
  const tx = db.transaction(() => {
    for (const [name, meta] of Object.entries(MENU_METADATA)) {
      update.run(meta.ingredients, meta.image_url, name);
    }
  });
  tx();
}

function backfillCostPrices(db: Database.Database) {
  const items = db.prepare('SELECT id, name, category, price, cost_price FROM menu_items').all() as Array<{
    id: number;
    name: string;
    category: string;
    price: number;
    cost_price: number;
  }>;
  const upd = db.prepare('UPDATE menu_items SET cost_price = ? WHERE id = ?');
  const tx = db.transaction(() => {
    for (const it of items) {
      if (it.cost_price > 0) continue;
      const ratio =
        it.category === 'boissons'
          ? 0.22
          : it.category === 'desserts'
            ? 0.24
            : it.category === 'formules'
              ? 0.28
              : it.name.toLowerCase().includes('burrata')
                ? 0.3
                : 0.23;
      upd.run(Number((it.price * ratio).toFixed(2)), it.id);
    }
  });
  tx();
}

function seedMenuIfEmpty(db: Database.Database) {
  const count = db.prepare('SELECT COUNT(*) as c FROM menu_items').get() as { c: number };
  if (count.c > 0) return;

  const initialMenu: Array<Omit<MenuItem, 'id' | 'available'>> = [
    {
      name: 'Bresaola Burrata',
      category: 'signatures',
      description:
        "Sauce tomate San Marzano, mozzarella fior di latte, bresaola, burrata crémeuse des Pouilles, pesto de basilic, tomates cerises, roquette, copeaux de parmesan, filet d'huile d'olive, origan.",
      price: 21.9,
      badge: 'Signature',
      vegetarian: 0,
      sort_order: 1,
    },
    {
      name: 'Burrata',
      category: 'signatures',
      description:
        'Sauce tomate, mozzarella fior di latte, burrata fraîche entière, tomates cerises, pesto de basilic maison, roquette fraîche.',
      price: 17.9,
      badge: 'Best-seller',
      vegetarian: 1,
      sort_order: 2,
    },
    {
      name: 'Honey Pepperoni',
      category: 'signatures',
      description:
        'Sauce tomate, mozzarella fondante, pepperoni croustillant, filet de miel légèrement relevé, origan de Sicile.',
      price: 15.9,
      badge: 'Coup de cœur',
      vegetarian: 0,
      sort_order: 3,
    },
    {
      name: 'Azzurra',
      category: 'signatures',
      description:
        'Crème légère, mozzarella fior di latte, gorgonzola DOP, noix torréfiées, roquette, copeaux de parmesan affiné.',
      price: 16.9,
      badge: 'Signature',
      vegetarian: 1,
      sort_order: 4,
    },
    {
      name: 'Los Pollos',
      category: 'signatures',
      description:
        'Sauce tomate ou crème fraîche, mozzarella, émincé de poulet mariné rôti, poivrons croquants, oignons rouges, origan.',
      price: 16.9,
      badge: null,
      vegetarian: 0,
      sort_order: 5,
    },
    {
      name: 'Margherita',
      category: 'classiques',
      description:
        'Sauce tomate San Marzano, mozzarella fior di latte, olives Taggiasca, basilic frais, origan.',
      price: 12.9,
      badge: 'Classique',
      vegetarian: 1,
      sort_order: 10,
    },
    {
      name: 'Reine',
      category: 'classiques',
      description:
        'Sauce tomate, mozzarella fior di latte, jambon blanc italien, champignons frais de Paris, origan.',
      price: 15.9,
      badge: null,
      vegetarian: 0,
      sort_order: 11,
    },
    {
      name: 'Quatre Fromages',
      category: 'classiques',
      description:
        'Crème de gorgonzola DOP, mozzarella fior di latte, taleggio DOP, fromage de chèvre, origan.',
      price: 16.9,
      badge: 'Fromages DOP',
      vegetarian: 1,
      sort_order: 12,
    },
    {
      name: 'Calzone',
      category: 'classiques',
      description:
        'Pizza chausson traditionnelle : sauce tomate, mozzarella fondante, jambon blanc, œuf fermier, origan.',
      price: 15.9,
      badge: null,
      vegetarian: 0,
      sort_order: 13,
    },
    {
      name: 'Carbonara',
      category: 'classiques',
      description:
        'Crème fraîche, mozzarella, lardons fumés dorés, œuf coulant, parmesan râpé, poivre noir du moulin.',
      price: 15.9,
      badge: null,
      vegetarian: 0,
      sort_order: 14,
    },
    {
      name: 'Chèvre Miel Bio',
      category: 'classiques',
      description:
        'Crème fraîche, mozzarella fior di latte, bûche de chèvre affinée, miel bio de fleurs, origan.',
      price: 15.9,
      badge: 'Best-seller',
      vegetarian: 1,
      sort_order: 15,
    },
    {
      name: 'Végétarienne',
      category: 'classiques',
      description:
        'Sauce tomate, mozzarella, légumes grillés de saison, champignons frais, poivrons, olives Taggiasca.',
      price: 16.9,
      badge: null,
      vegetarian: 1,
      sort_order: 16,
    },
    {
      name: 'Quatre Saisons',
      category: 'classiques',
      description:
        'Sauce tomate, mozzarella, jambon blanc, champignons frais, cœurs d’artichauts, olives Taggiasca, origan.',
      price: 16.9,
      badge: null,
      vegetarian: 0,
      sort_order: 17,
    },
    {
      name: 'Orientale',
      category: 'classiques',
      description:
        'Sauce tomate, mozzarella, merguez grillées, poivrons doux, oignons rouges, olives noires, origan.',
      price: 16.9,
      badge: null,
      vegetarian: 0,
      sort_order: 18,
    },
    {
      name: 'Tiramisu Cacao Maison',
      category: 'desserts',
      description:
        'Recette familiale au mascarpone onctueux, biscuits imbibés au café espresso italien et cacao amer.',
      price: 8.0,
      badge: 'Fait maison',
      vegetarian: 1,
      sort_order: 30,
    },
    {
      name: 'Cannoli Siciliens Ricotta & Pistache',
      category: 'desserts',
      description:
        'Trio de tubes croustillants garnis à la minute de ricotta sucrée et d’éclats de pistache de Sicile (3 pièces).',
      price: 7.5,
      badge: 'Spécialité',
      vegetarian: 1,
      sort_order: 31,
    },
    {
      name: 'Pizza au Nutella (26 cm)',
      category: 'desserts',
      description:
        'Pâte fine dorée au four, généreusement nappée de Nutella fondant et éclats de noisettes.',
      price: 12.0,
      badge: 'À partager',
      vegetarian: 1,
      sort_order: 32,
    },
    {
      name: 'San Pellegrino (50 cl)',
      category: 'boissons',
      description: 'Eau minérale naturelle pétillante italienne.',
      price: 3.5,
      badge: null,
      vegetarian: 1,
      sort_order: 40,
    },
    {
      name: 'Acqua Panna (50 cl)',
      category: 'boissons',
      description: 'Eau minérale naturelle plate de Toscane.',
      price: 3.5,
      badge: null,
      vegetarian: 1,
      sort_order: 41,
    },
    {
      name: 'Coca-Cola / Coca-Cola Zero (33 cl)',
      category: 'boissons',
      description: 'Canette fraîche 33 cl.',
      price: 3.0,
      badge: null,
      vegetarian: 1,
      sort_order: 42,
    },
    {
      name: 'Birra Moretti (33 cl)',
      category: 'boissons',
      description: 'Bière blonde italienne brassée selon la tradition.',
      price: 5.0,
      badge: 'Italie',
      vegetarian: 1,
      sort_order: 43,
    },
  ];

  const insert = db.prepare(`
    INSERT INTO menu_items (name, category, description, price, badge, vegetarian, available, sort_order)
    VALUES (@name, @category, @description, @price, @badge, @vegetarian, 1, @sort_order)
  `);

  const tx = db.transaction(() => {
    for (const item of initialMenu) {
      insert.run(item);
    }
  });
  tx();
}

function seedToppingsIfEmpty(db: Database.Database) {
  const count = db.prepare('SELECT COUNT(*) as c FROM toppings').get() as { c: number };
  if (count.c > 0) return;

  const initialToppings = [
    { name: 'Burrata fraîche des Pouilles', price: 3.5 },
    { name: 'Bresaola italienne', price: 3.0 },
    { name: 'Gorgonzola DOP', price: 2.0 },
    { name: 'Fromage de chèvre', price: 2.0 },
    { name: 'Jambon blanc italien', price: 2.0 },
    { name: 'Pepperoni croustillant', price: 2.0 },
    { name: 'Pesto de basilic maison', price: 1.5 },
    { name: 'Champignons frais', price: 1.5 },
    { name: 'Œuf fermier', price: 1.5 },
    { name: 'Roquette fraîche', price: 1.0 },
    { name: 'Olives Taggiasca', price: 1.0 },
    { name: 'Filet de miel bio / pimenté', price: 1.0 },
  ];

  const insert = db.prepare('INSERT INTO toppings (name, price, available) VALUES (?, ?, 1)');
  const tx = db.transaction(() => {
    for (const t of initialToppings) {
      insert.run(t.name, t.price);
    }
  });
  tx();
}

function seedInventoryIfEmpty(db: Database.Database) {
  const count = db.prepare('SELECT COUNT(*) as c FROM inventory_items').get() as { c: number };
  if (count.c > 0) return;

  const initialStock = [
    { name: 'Pâtons 48h', quantity: 60, unit: 'pâtons', min_threshold: 15 },
    { name: 'Sauce tomate San Marzano', quantity: 12, unit: 'L', min_threshold: 3 },
    { name: 'Mozzarella fior di latte', quantity: 8, unit: 'kg', min_threshold: 2 },
    { name: 'Burrata des Pouilles', quantity: 18, unit: 'pièces', min_threshold: 5 },
    { name: 'Bresaola', quantity: 2.5, unit: 'kg', min_threshold: 0.5 },
    { name: 'Gorgonzola DOP', quantity: 3, unit: 'kg', min_threshold: 0.8 },
    { name: 'Jambon blanc italien', quantity: 3.5, unit: 'kg', min_threshold: 1 },
    { name: 'Pepperoni', quantity: 3, unit: 'kg', min_threshold: 0.8 },
    { name: 'Champignons frais', quantity: 4, unit: 'kg', min_threshold: 1 },
    { name: 'Roquette fraîche', quantity: 6, unit: 'bacs', min_threshold: 2 },
    { name: 'Olives Taggiasca', quantity: 4, unit: 'bocaux', min_threshold: 1 },
    { name: 'Tiramisu maison', quantity: 16, unit: 'parts', min_threshold: 4 },
    { name: 'Cannoli siciliens', quantity: 24, unit: 'pièces', min_threshold: 6 },
    { name: 'Boîtes à pizza 33cm', quantity: 120, unit: 'boîtes', min_threshold: 30 },
  ];

  const insert = db.prepare(
    'INSERT INTO inventory_items (name, quantity, unit, min_threshold) VALUES (?, ?, ?, ?)'
  );
  const tx = db.transaction(() => {
    for (const s of initialStock) {
      insert.run(s.name, s.quantity, s.unit, s.min_threshold);
    }
  });
  tx();
}

export function getMenuItems(onlyAvailable = false): MenuItem[] {
  const db = ensureDb();
  const sql = onlyAvailable
    ? 'SELECT * FROM menu_items WHERE available = 1 ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM menu_items ORDER BY sort_order ASC, id ASC';
  return db.prepare(sql).all() as MenuItem[];
}

export function getToppings(onlyAvailable = true): Topping[] {
  const db = ensureDb();
  const sql = onlyAvailable
    ? 'SELECT * FROM toppings WHERE available = 1 ORDER BY price DESC, name ASC'
    : 'SELECT * FROM toppings ORDER BY price DESC, name ASC';
  return db.prepare(sql).all() as Topping[];
}

export function createMenuItem(data: {
  name: string;
  category: string;
  description: string;
  price: number;
  badge?: string | null;
  vegetarian?: boolean;
  ingredients?: string;
}): MenuItem {
  const db = ensureDb();
  const info = db
    .prepare(
      `INSERT INTO menu_items (name, category, description, price, badge, vegetarian, available, sort_order, ingredients)
       VALUES (?, ?, ?, ?, ?, ?, 1, 50, ?)`
    )
    .run(
      data.name.trim(),
      data.category,
      data.description.trim(),
      Number(data.price),
      data.badge?.trim() || null,
      data.vegetarian ? 1 : 0,
      (data.ingredients || '').trim()
    );
  return db.prepare('SELECT * FROM menu_items WHERE id = ?').get(info.lastInsertRowid) as MenuItem;
}

export function updateMenuItem(
  id: number,
  patch: Partial<{ name: string; description: string; price: number; cost_price: number; available: number; badge: string | null }>
): MenuItem | null {
  const db = ensureDb();
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as MenuItem | undefined;
  if (!existing) return null;

  db.prepare(
    `UPDATE menu_items
     SET name = ?, description = ?, price = ?, cost_price = ?, available = ?, badge = ?
     WHERE id = ?`
  ).run(
    patch.name ?? existing.name,
    patch.description ?? existing.description,
    patch.price !== undefined ? Number(patch.price) : existing.price,
    patch.cost_price !== undefined ? Math.max(0, Number(patch.cost_price)) : (existing.cost_price ?? 0),
    patch.available !== undefined ? (patch.available ? 1 : 0) : existing.available,
    patch.badge !== undefined ? patch.badge : existing.badge,
    id
  );
  return db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as MenuItem;
}

export function deleteMenuItem(id: number): boolean {
  const db = ensureDb();
  const res = db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
  return res.changes > 0;
}

// Promo codes CRUD
export function listPromoCodes(): PromoCode[] {
  const db = ensureDb();
  return db.prepare('SELECT * FROM promo_codes ORDER BY id DESC').all() as PromoCode[];
}

export function validatePromoCode(rawCode: string, subtotal: number): { valid: boolean; promo?: PromoCode; discount: number; error?: string } {
  const db = ensureDb();
  const code = rawCode.trim().toUpperCase();
  if (!code) return { valid: false, discount: 0, error: 'Code vide' };
  const promo = db
    .prepare('SELECT * FROM promo_codes WHERE UPPER(code) = ? AND active = 1')
    .get(code) as PromoCode | undefined;
  if (!promo) return { valid: false, discount: 0, error: 'Code promo invalide ou expiré.' };
  if (subtotal < promo.min_order) {
    return {
      valid: false,
      discount: 0,
      error: `Minimum de commande de ${promo.min_order.toFixed(2).replace('.', ',')} € requis.`,
    };
  }
  const discount = Number(((subtotal * promo.discount_percent) / 100).toFixed(2));
  return { valid: true, promo, discount };
}

export function createPromoCode(data: { code: string; discount_percent: number; min_order: number }): PromoCode {
  const db = ensureDb();
  const cleanCode = data.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const info = db
    .prepare('INSERT INTO promo_codes (code, discount_percent, min_order, active) VALUES (?, ?, ?, 1)')
    .run(cleanCode, Math.max(1, Math.min(80, Number(data.discount_percent) || 10)), Math.max(0, Number(data.min_order) || 0));
  return db.prepare('SELECT * FROM promo_codes WHERE id = ?').get(info.lastInsertRowid) as PromoCode;
}

export function togglePromoCode(id: number, active: boolean): PromoCode | null {
  const db = ensureDb();
  db.prepare('UPDATE promo_codes SET active = ? WHERE id = ?').run(active ? 1 : 0, id);
  return (db.prepare('SELECT * FROM promo_codes WHERE id = ?').get(id) as PromoCode) || null;
}

export function deletePromoCode(id: number): boolean {
  const db = ensureDb();
  return db.prepare('DELETE FROM promo_codes WHERE id = ?').run(id).changes > 0;
}

// Loyalty
export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function getLoyaltyByPhone(rawPhone: string): LoyaltyAccount | null {
  const db = ensureDb();
  const phone = normalizePhone(rawPhone);
  if (!phone) return null;
  return (db.prepare('SELECT * FROM loyalty_accounts WHERE phone = ?').get(phone) as LoyaltyAccount) || null;
}

export function listLoyaltyAccounts(limit = 50): LoyaltyAccount[] {
  const db = ensureDb();
  return db
    .prepare('SELECT * FROM loyalty_accounts ORDER BY pizzas_count DESC, updated_at DESC LIMIT ?')
    .all(limit) as LoyaltyAccount[];
}

function addLoyaltyPizzas(db: Database.Database, rawPhone: string, name: string, pizzaCount: number): LoyaltyAccount | null {
  const phone = normalizePhone(rawPhone);
  if (!phone || pizzaCount <= 0) return null;
  const existing = db.prepare('SELECT * FROM loyalty_accounts WHERE phone = ?').get(phone) as LoyaltyAccount | undefined;
  const nextTotal = (existing?.pizzas_count || 0) + pizzaCount;
  const rewards = Math.floor(nextTotal / 10);

  db.prepare(
    `INSERT INTO loyalty_accounts (phone, customer_name, pizzas_count, rewards_earned, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(phone) DO UPDATE SET
       customer_name = excluded.customer_name,
       pizzas_count = excluded.pizzas_count,
       rewards_earned = excluded.rewards_earned,
       updated_at = datetime('now')`
  ).run(phone, name.trim(), nextTotal, rewards);

  return db.prepare('SELECT * FROM loyalty_accounts WHERE phone = ?').get(phone) as LoyaltyAccount;
}

// Telegram Subscribers
export function upsertTelegramSubscriber(chatId: string, username = '', firstName = '') {
  const db = ensureDb();
  db.prepare(
    `INSERT INTO telegram_subscribers (chat_id, username, first_name, subscribed)
     VALUES (?, ?, ?, 1)
     ON CONFLICT(chat_id) DO UPDATE SET
       username = excluded.username,
       first_name = excluded.first_name,
       subscribed = 1`
  ).run(chatId, username, firstName);
}

export function listTelegramSubscribers(): Array<{ chat_id: string; username: string; first_name: string }> {
  const db = ensureDb();
  return db
    .prepare('SELECT chat_id, username, first_name FROM telegram_subscribers WHERE subscribed = 1')
    .all() as Array<{ chat_id: string; username: string; first_name: string }>;
}

export function linkOrderTelegramChat(orderCode: string, chatId: string): Order | null {
  const db = ensureDb();
  db.prepare('UPDATE orders SET telegram_chat_id = ? WHERE UPPER(order_code) = UPPER(?)').run(
    chatId,
    orderCode.trim()
  );
  const order = getOrderByCode(orderCode);
  if (order) {
    // Also persist on matching customer account for future orders
    if (order.customer_email) {
      db.prepare('UPDATE customers SET telegram_chat_id = ? WHERE LOWER(email) = LOWER(?)').run(
        chatId,
        order.customer_email
      );
    }
    const cleanPhone = normalizePhone(order.customer_phone);
    if (cleanPhone) {
      const custs = db.prepare('SELECT id, phone FROM customers').all() as Array<{ id: number; phone: string }>;
      for (const c of custs) {
        if (normalizePhone(c.phone) === cleanPhone) {
          db.prepare('UPDATE customers SET telegram_chat_id = ? WHERE id = ?').run(chatId, c.id);
        }
      }
    }
  }
  return order;
}

export function linkCustomerTelegramById(customerId: number, chatId: string): CustomerAccount | null {
  const db = ensureDb();
  db.prepare('UPDATE customers SET telegram_chat_id = ? WHERE id = ?').run(chatId.trim(), customerId);
  return getCustomerById(customerId);
}

export function findTelegramChatIdForCustomer(email: string, phone: string): string {
  const db = ensureDb();
  if (email.trim()) {
    const byEmail = db
      .prepare("SELECT telegram_chat_id FROM customers WHERE LOWER(email) = LOWER(?) AND telegram_chat_id != ''")
      .get(email.trim()) as { telegram_chat_id: string } | undefined;
    if (byEmail?.telegram_chat_id) return byEmail.telegram_chat_id;
  }
  const cleanPhone = normalizePhone(phone);
  if (cleanPhone) {
    const custs = db
      .prepare("SELECT phone, telegram_chat_id FROM customers WHERE telegram_chat_id != ''")
      .all() as Array<{ phone: string; telegram_chat_id: string }>;
    const foundCust = custs.find((c) => normalizePhone(c.phone) === cleanPhone);
    if (foundCust) return foundCust.telegram_chat_id;

    const prevOrders = db
      .prepare("SELECT customer_phone, telegram_chat_id FROM orders WHERE telegram_chat_id != '' ORDER BY id DESC LIMIT 100")
      .all() as Array<{ customer_phone: string; telegram_chat_id: string }>;
    const foundOrd = prevOrders.find((o) => normalizePhone(o.customer_phone) === cleanPhone);
    if (foundOrd) return foundOrd.telegram_chat_id;
  }
  return '';
}

// Inventory CRUD
export function listInventory(): InventoryItem[] {
  const db = ensureDb();
  return db.prepare('SELECT * FROM inventory_items ORDER BY id ASC').all() as InventoryItem[];
}

export function createInventoryItem(data: {
  name: string;
  quantity: number;
  unit: string;
  min_threshold: number;
}): InventoryItem {
  const db = ensureDb();
  const info = db
    .prepare(
      `INSERT INTO inventory_items (name, quantity, unit, min_threshold, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))`
    )
    .run(
      data.name.trim(),
      Math.max(0, Number(data.quantity) || 0),
      data.unit.trim() || 'unités',
      Math.max(0, Number(data.min_threshold) || 5)
    );
  return db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(info.lastInsertRowid) as InventoryItem;
}

export function updateInventoryItem(
  id: number,
  patch: Partial<{ quantity: number; delta: number; min_threshold: number; name: string; unit: string }>
): InventoryItem | null {
  const db = ensureDb();
  const existing = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id) as
    | InventoryItem
    | undefined;
  if (!existing) return null;

  const nextQty =
    patch.delta !== undefined
      ? Math.max(0, Number((existing.quantity + Number(patch.delta)).toFixed(2)))
      : patch.quantity !== undefined
        ? Math.max(0, Number(patch.quantity))
        : existing.quantity;

  db.prepare(
    `UPDATE inventory_items
     SET name = ?, quantity = ?, unit = ?, min_threshold = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    patch.name ?? existing.name,
    nextQty,
    patch.unit ?? existing.unit,
    patch.min_threshold !== undefined ? Math.max(0, Number(patch.min_threshold)) : existing.min_threshold,
    id
  );
  return db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id) as InventoryItem;
}

export function deleteInventoryItem(id: number): boolean {
  const db = ensureDb();
  const res = db.prepare('DELETE FROM inventory_items WHERE id = ?').run(id);
  return res.changes > 0;
}

function decrementInventoryForOrder(
  db: Database.Database,
  items: Array<{ item: MenuItem; qty: number; extras: OrderExtra[] }>
): number {
  const dec = db.prepare(
    `UPDATE inventory_items SET quantity = MAX(0, quantity - ?), updated_at = datetime('now') WHERE name = ?`
  );
  let totalPizzas = 0;

  for (const entry of items) {
    const { item, qty, extras } = entry;
    const lower = item.name.toLowerCase();
    const isPizza =
      item.category === 'signatures' || item.category === 'classiques' || lower.includes('pizza');

    if (item.category === 'formules') {
      const pizzasInFormula = lower.includes('famille') ? 3 : lower.includes('duo') ? 2 : 1;
      totalPizzas += pizzasInFormula * qty;
      dec.run(pizzasInFormula * qty, 'Pâtons 48h');
      dec.run(pizzasInFormula * qty, 'Boîtes à pizza 33cm');
    } else if (isPizza) {
      totalPizzas += qty;
      dec.run(qty, 'Pâtons 48h');
      dec.run(qty, 'Boîtes à pizza 33cm');
    }

    if (lower.includes('burrata')) dec.run(qty, 'Burrata des Pouilles');
    if (lower.includes('tiramisu')) dec.run(qty, 'Tiramisu maison');
    if (lower.includes('cannoli')) dec.run(qty * 3, 'Cannoli siciliens');
    for (const ex of extras) {
      if (ex.name.toLowerCase().includes('burrata')) dec.run(qty, 'Burrata des Pouilles');
    }
  }
  return totalPizzas;
}

function generateCode(prefix: string): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export function getTodaySlotUsage(): Record<string, number> {
  const db = ensureDb();
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const rows = db
    .prepare(
      `SELECT requested_time, items_json FROM orders
       WHERE status != 'cancelled' AND created_at LIKE ?`
    )
    .all(`${todayPrefix}%`) as Array<{ requested_time: string; items_json: string }>;

  const usage: Record<string, number> = {};
  for (const row of rows) {
    const items = JSON.parse(row.items_json || '[]') as OrderItem[];
    const count = items.reduce((s, it) => s + (it.quantity || 1), 0);
    usage[row.requested_time] = (usage[row.requested_time] || 0) + count;
  }
  return usage;
}

export function createOrder(data: {
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  order_type: 'pickup' | 'delivery';
  delivery_address?: string;
  requested_time: string;
  promo_code?: string;
  redeem_loyalty?: boolean;
  payment_method?: PaymentMethod;
  items: Array<{
    id: number;
    quantity: number;
    extraIds?: number[];
    removed?: string[];
    cooking?: string;
  }>;
  notes?: string;
}): { order: Order; loyalty: LoyaltyAccount | null } {
  const db = ensureDb();
  const menuItems = getMenuItems(true);
  const menuMap = new Map(menuItems.map((m) => [m.id, m]));
  const toppings = getToppings(true);
  const toppingMap = new Map(toppings.map((t) => [t.id, t]));

  const resolved: Array<{ item: MenuItem; qty: number; extras: OrderExtra[]; orderItem: OrderItem }> = [];

  for (const entry of data.items) {
    const item = menuMap.get(entry.id);
    if (!item || entry.quantity <= 0) continue;
    const qty = Math.min(20, Math.floor(entry.quantity));

    const extras: OrderExtra[] = Array.isArray(entry.extraIds)
      ? entry.extraIds
          .map((tid) => toppingMap.get(Number(tid)))
          .filter((t): t is Topping => Boolean(t))
          .map((t) => ({ id: t.id, name: t.name, price: t.price }))
      : [];

    const extrasTotal = extras.reduce((s, e) => s + e.price, 0);
    const unitPrice = Number((item.price + extrasTotal).toFixed(2));
    const removed = Array.isArray(entry.removed)
      ? entry.removed.map((r) => String(r).trim()).filter(Boolean).slice(0, 10)
      : [];

    resolved.push({
      item,
      qty,
      extras,
      orderItem: {
        id: item.id,
        name: item.name,
        price: unitPrice,
        quantity: qty,
        extras: extras.length > 0 ? extras : undefined,
        removed: removed.length > 0 ? removed : undefined,
        cooking: entry.cooking ? String(entry.cooking).trim() : undefined,
      },
    });
  }

  if (resolved.length === 0) {
    throw new Error('Panier vide ou articles indisponibles.');
  }

  const subtotal = Number(
    resolved.reduce((sum, r) => sum + r.orderItem.price * r.orderItem.quantity, 0).toFixed(2)
  );

  let appliedPromo = '';
  let discountAmount = 0;
  if (data.redeem_loyalty) {
    const loyAcc = getLoyaltyByPhone(data.customer_phone);
    if (loyAcc && loyAcc.rewards_earned > (loyAcc.rewards_used || 0)) {
      appliedPromo = 'FIDELITE-10E';
      discountAmount = Number(Math.min(subtotal, 15).toFixed(2));
      db.prepare('UPDATE loyalty_accounts SET rewards_used = rewards_used + 1 WHERE phone = ?').run(
        loyAcc.phone
      );
    }
  } else if (data.promo_code && data.promo_code.trim()) {
    const check = validatePromoCode(data.promo_code, subtotal);
    if (check.valid && check.promo) {
      appliedPromo = check.promo.code;
      discountAmount = check.discount;
      db.prepare('UPDATE promo_codes SET uses_count = uses_count + 1 WHERE id = ?').run(check.promo.id);
    }
  }

  const total = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));
  const code = generateCode('MOL');
  const allowedMethods: PaymentMethod[] = ['onsite', 'stripe', 'apple_pay', 'google_pay', 'paypal'];
  const paymentMethod: PaymentMethod =
    data.payment_method && allowedMethods.includes(data.payment_method)
      ? data.payment_method
      : 'onsite';
  const knownTelegramChatId = findTelegramChatIdForCustomer(
    data.customer_email || '',
    data.customer_phone
  );

  const info = db
    .prepare(
      `INSERT INTO orders (
        order_code, customer_name, customer_phone, customer_email,
        order_type, delivery_address, requested_time, items_json, total,
        promo_code, discount_amount, payment_method, payment_status, telegram_chat_id, notes, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', ?, ?, 'pending')`
    )
    .run(
      code,
      data.customer_name.trim(),
      data.customer_phone.trim(),
      (data.customer_email || '').trim(),
      data.order_type,
      (data.delivery_address || '').trim(),
      data.requested_time.trim() || 'Dès que possible',
      JSON.stringify(resolved.map((r) => r.orderItem)),
      total,
      appliedPromo,
      discountAmount,
      paymentMethod,
      knownTelegramChatId,
      (data.notes || '').trim()
    );

  const totalPizzas = decrementInventoryForOrder(
    db,
    resolved.map((r) => ({ item: r.item, qty: r.qty, extras: r.extras }))
  );

  const loyalty = addLoyaltyPizzas(db, data.customer_phone, data.customer_name, totalPizzas);

  return { order: getOrderById(Number(info.lastInsertRowid))!, loyalty };
}

function hydrateOrder(row: Record<string, unknown>): Order {
  return {
    id: Number(row.id),
    order_code: String(row.order_code),
    customer_name: String(row.customer_name),
    customer_phone: String(row.customer_phone),
    customer_email: String(row.customer_email || ''),
    order_type: row.order_type as Order['order_type'],
    delivery_address: String(row.delivery_address || ''),
    requested_time: String(row.requested_time),
    items: JSON.parse(String(row.items_json || '[]')),
    total: Number(row.total),
    promo_code: String(row.promo_code || ''),
    discount_amount: Number(row.discount_amount || 0),
    payment_method: (row.payment_method as PaymentMethod) || 'onsite',
    payment_status: (row.payment_status as PaymentStatus) || 'unpaid',
    telegram_chat_id: String(row.telegram_chat_id || ''),
    notes: String(row.notes || ''),
    status: row.status as Order['status'],
    created_at: String(row.created_at),
  };
}

export function getOrderById(id: number): Order | null {
  const db = ensureDb();
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? hydrateOrder(row) : null;
}

export function getOrderByCode(code: string): Order | null {
  const db = ensureDb();
  const row = db
    .prepare('SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?)')
    .get(code.trim()) as Record<string, unknown> | undefined;
  return row ? hydrateOrder(row) : null;
}

export function listOrders(limit = 100): Order[] {
  const db = ensureDb();
  const rows = db
    .prepare('SELECT * FROM orders ORDER BY id DESC LIMIT ?')
    .all(limit) as Record<string, unknown>[];
  return rows.map(hydrateOrder);
}

export function updateOrderStatus(id: number, status: Order['status']): Order | null {
  const db = ensureDb();
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  return getOrderById(id);
}

export function markOrderPaid(orderCode: string): Order | null {
  const db = ensureDb();
  db.prepare("UPDATE orders SET payment_status = 'paid' WHERE UPPER(order_code) = UPPER(?)").run(
    orderCode.trim()
  );
  return getOrderByCode(orderCode);
}

export function createReservation(data: {
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  date: string;
  time: string;
  guests: number;
  notes?: string;
}): Reservation {
  const db = ensureDb();
  const code = generateCode('RES');
  const info = db
    .prepare(
      `INSERT INTO reservations (
        reservation_code, customer_name, customer_phone, customer_email,
        date, time, guests, notes, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
    .run(
      code,
      data.customer_name.trim(),
      data.customer_phone.trim(),
      (data.customer_email || '').trim(),
      data.date.trim(),
      data.time.trim(),
      Math.max(1, Math.min(20, Math.floor(Number(data.guests) || 2))),
      (data.notes || '').trim()
    );

  return db.prepare('SELECT * FROM reservations WHERE id = ?').get(info.lastInsertRowid) as Reservation;
}

export function listReservations(limit = 100): Reservation[] {
  const db = ensureDb();
  return db
    .prepare('SELECT * FROM reservations ORDER BY date ASC, time ASC, id DESC LIMIT ?')
    .all(limit) as Reservation[];
}

export function updateReservationStatus(
  id: number,
  status: Reservation['status'],
  tableNumber?: number | null
): Reservation | null {
  const db = ensureDb();
  if (tableNumber !== undefined) {
    db.prepare('UPDATE reservations SET status = ?, table_number = ? WHERE id = ?').run(
      status,
      tableNumber,
      id
    );
  } else {
    db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(status, id);
  }
  return (db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as Reservation) || null;
}

export function assignReservationTable(id: number, tableNumber: number | null): Reservation | null {
  const db = ensureDb();
  db.prepare('UPDATE reservations SET table_number = ? WHERE id = ?').run(tableNumber, id);
  return (db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as Reservation) || null;
}

// Customer Accounts
export function createCustomer(data: {
  email: string;
  password_hash: string;
  name: string;
  phone: string;
  default_address?: string;
}): CustomerAccount {
  const db = ensureDb();
  const cleanEmail = data.email.trim().toLowerCase();
  const info = db
    .prepare(
      `INSERT INTO customers (email, password_hash, name, phone, default_address)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(
      cleanEmail,
      data.password_hash,
      data.name.trim(),
      data.phone.trim(),
      (data.default_address || '').trim()
    );
  return getCustomerById(Number(info.lastInsertRowid))!;
}

export function getCustomerByEmail(email: string): (CustomerAccount & { password_hash: string }) | null {
  const db = ensureDb();
  const row = db
    .prepare('SELECT * FROM customers WHERE LOWER(email) = LOWER(?)')
    .get(email.trim()) as (CustomerAccount & { password_hash: string }) | undefined;
  return row || null;
}

export function getCustomerById(id: number): CustomerAccount | null {
  const db = ensureDb();
  const row = db
    .prepare('SELECT id, email, name, phone, default_address, telegram_chat_id, created_at FROM customers WHERE id = ?')
    .get(id) as CustomerAccount | undefined;
  return row || null;
}

export function listOrdersForCustomer(email: string, phone: string): Order[] {
  const db = ensureDb();
  const cleanPhone = normalizePhone(phone);
  const rows = db
    .prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 200')
    .all() as Record<string, unknown>[];
  return rows
    .map(hydrateOrder)
    .filter(
      (o) =>
        (email && o.customer_email.toLowerCase() === email.toLowerCase()) ||
        (cleanPhone && normalizePhone(o.customer_phone) === cleanPhone)
    );
}

export function getSettings(): StoreSettings {
  const db = ensureDb();
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    orders_enabled: map.get('orders_enabled') !== 'false',
    reservations_enabled: map.get('reservations_enabled') !== 'false',
    banner_message: map.get('banner_message') || '',
    prep_time_minutes: Number(map.get('prep_time_minutes') || '20'),
    max_pizzas_per_slot: Number(map.get('max_pizzas_per_slot') || '8'),
    hours_summary:
      map.get('hours_summary') ||
      'Ouvert tous les soirs dès 18h30 · Lun–Mer & Dim 18h30–23h30 · Jeu–Sam 18h30–00h30',
    ntfy_topic: map.get('ntfy_topic') || '',
    whatsapp_phone: map.get('whatsapp_phone') || '0953648754',
    telegram_admin_chat_id: map.get('telegram_admin_chat_id') || '',
  };
}

export function setTelegramAdminChatId(chatId: string) {
  const db = ensureDb();
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run('telegram_admin_chat_id', chatId.trim());
}

export function updateSettings(patch: Partial<StoreSettings>): StoreSettings {
  const db = ensureDb();
  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  const tx = db.transaction(() => {
    if (patch.orders_enabled !== undefined) {
      upsert.run('orders_enabled', patch.orders_enabled ? 'true' : 'false');
    }
    if (patch.reservations_enabled !== undefined) {
      upsert.run('reservations_enabled', patch.reservations_enabled ? 'true' : 'false');
    }
    if (patch.banner_message !== undefined) {
      upsert.run('banner_message', patch.banner_message.trim());
    }
    if (patch.prep_time_minutes !== undefined) {
      upsert.run('prep_time_minutes', String(Math.max(5, Math.min(120, Number(patch.prep_time_minutes) || 20))));
    }
    if (patch.max_pizzas_per_slot !== undefined) {
      upsert.run('max_pizzas_per_slot', String(Math.max(1, Math.min(50, Number(patch.max_pizzas_per_slot) || 8))));
    }
    if (patch.hours_summary !== undefined) {
      upsert.run('hours_summary', patch.hours_summary.trim());
    }
    if (patch.ntfy_topic !== undefined) {
      upsert.run('ntfy_topic', patch.ntfy_topic.trim());
    }
    if (patch.whatsapp_phone !== undefined) {
      upsert.run('whatsapp_phone', patch.whatsapp_phone.trim());
    }
  });
  tx();
  return getSettings();
}
