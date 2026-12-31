import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import type {
  InventoryItem,
  MenuItem,
  Order,
  OrderExtra,
  OrderItem,
  Reservation,
  StoreSettings,
  Topping,
} from './types';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'molino.db');

let dbInstance: Database.Database | null = null;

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

  // Safe migrations for existing v1 databases
  try {
    db.exec(`ALTER TABLE menu_items ADD COLUMN ingredients TEXT NOT NULL DEFAULT ''`);
  } catch {
    // column already exists
  }
  try {
    db.exec(`ALTER TABLE menu_items ADD COLUMN image_url TEXT`);
  } catch {
    // column already exists
  }

  seedMenuIfEmpty(db);
  backfillMenuMetadata(db);
  seedToppingsIfEmpty(db);
  seedInventoryIfEmpty(db);
  seedSettingsIfEmpty(db);

  dbInstance = db;
  return db;
}

function seedSettingsIfEmpty(db: Database.Database) {
  const defaults: Record<string, string> = {
    orders_enabled: 'true',
    reservations_enabled: 'true',
    banner_message: '',
    prep_time_minutes: '20',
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
  patch: Partial<{ name: string; description: string; price: number; available: number; badge: string | null }>
): MenuItem | null {
  const db = ensureDb();
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as MenuItem | undefined;
  if (!existing) return null;

  db.prepare(
    `UPDATE menu_items
     SET name = ?, description = ?, price = ?, available = ?, badge = ?
     WHERE id = ?`
  ).run(
    patch.name ?? existing.name,
    patch.description ?? existing.description,
    patch.price !== undefined ? Number(patch.price) : existing.price,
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

function decrementInventoryForOrder(db: Database.Database, items: Array<{ item: MenuItem; qty: number; extras: OrderExtra[] }>) {
  const dec = db.prepare(
    `UPDATE inventory_items SET quantity = MAX(0, quantity - ?), updated_at = datetime('now') WHERE name = ?`
  );
  for (const entry of items) {
    const { item, qty, extras } = entry;
    const isPizza =
      item.category === 'signatures' ||
      item.category === 'classiques' ||
      item.name.toLowerCase().includes('pizza');

    if (isPizza) {
      dec.run(qty, 'Pâtons 48h');
      dec.run(qty, 'Boîtes à pizza 33cm');
    }
    if (item.name.toLowerCase().includes('burrata')) {
      dec.run(qty, 'Burrata des Pouilles');
    }
    if (item.name.toLowerCase().includes('tiramisu')) {
      dec.run(qty, 'Tiramisu maison');
    }
    if (item.name.toLowerCase().includes('cannoli')) {
      dec.run(qty * 3, 'Cannoli siciliens');
    }
    for (const ex of extras) {
      if (ex.name.toLowerCase().includes('burrata')) {
        dec.run(qty, 'Burrata des Pouilles');
      }
    }
  }
}

function generateCode(prefix: string): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export function createOrder(data: {
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  order_type: 'pickup' | 'delivery';
  delivery_address?: string;
  requested_time: string;
  items: Array<{
    id: number;
    quantity: number;
    extraIds?: number[];
    removed?: string[];
    cooking?: string;
  }>;
  notes?: string;
}): Order {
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

  const total = Number(
    resolved.reduce((sum, r) => sum + r.orderItem.price * r.orderItem.quantity, 0).toFixed(2)
  );

  const code = generateCode('MOL');
  const info = db
    .prepare(
      `INSERT INTO orders (
        order_code, customer_name, customer_phone, customer_email,
        order_type, delivery_address, requested_time, items_json, total, notes, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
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
      (data.notes || '').trim()
    );

  decrementInventoryForOrder(
    db,
    resolved.map((r) => ({ item: r.item, qty: r.qty, extras: r.extras }))
  );

  return getOrderById(Number(info.lastInsertRowid))!;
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

export function updateReservationStatus(id: number, status: Reservation['status']): Reservation | null {
  const db = ensureDb();
  db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(status, id);
  return (db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as Reservation) || null;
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
    hours_summary:
      map.get('hours_summary') ||
      'Ouvert tous les soirs dès 18h30 · Lun–Mer & Dim 18h30–23h30 · Jeu–Sam 18h30–00h30',
    ntfy_topic: map.get('ntfy_topic') || '',
    whatsapp_phone: map.get('whatsapp_phone') || '0953648754',
  };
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
