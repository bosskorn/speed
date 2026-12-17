import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { hashPassword } from './lib.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer',
  ref_code TEXT UNIQUE,
  is_affiliate INTEGER NOT NULL DEFAULT 0,
  referred_by INTEGER REFERENCES users(id),
  payout_method TEXT, payout_promptpay TEXT, payout_bank TEXT, payout_account TEXT, payout_holder TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT, description TEXT, flavor TEXT,
  weight_g INTEGER NOT NULL DEFAULT 100,
  price INTEGER NOT NULL,             -- ราคาปกติ (สตางค์) = tier แรก
  tiers TEXT NOT NULL,                -- JSON [{min,price}]
  stock INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  color1 TEXT NOT NULL DEFAULT '#d6245c', color2 TEXT NOT NULL DEFAULT '#5b1130',
  shape TEXT NOT NULL DEFAULT 'pouch',
  commission_rate REAL NOT NULL DEFAULT 10,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS groups(
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  creator_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending',   -- pending|open|closed|expired
  size INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_groups_open ON groups(product_id, status);
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY,
  order_no TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  qty INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,          -- ราคาต่อชิ้นปัจจุบัน (หลังคืนส่วนต่างกลุ่ม)
  charged_subtotal INTEGER NOT NULL,    -- ยอดสินค้าที่เรียกเก็บตอนสั่ง
  refunded_total INTEGER NOT NULL DEFAULT 0, -- ส่วนต่างที่คืนเข้ากระเป๋าแล้ว
  shipping_fee INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,               -- ยอดที่ต้องชำระ (สินค้า+ส่ง)
  status TEXT NOT NULL DEFAULT 'pending_payment', -- pending_payment|paid|packed|shipped|delivered|cancelled
  payment_status TEXT NOT NULL DEFAULT 'unpaid',  -- unpaid|paid|refund_required
  txn_ref TEXT,
  group_id INTEGER REFERENCES groups(id),
  group_mode TEXT NOT NULL DEFAULT 'solo',        -- solo|start|join
  ref_user_id INTEGER REFERENCES users(id),
  commission_rate REAL NOT NULL DEFAULT 0,
  commission_amount INTEGER NOT NULL DEFAULT 0,
  ship_name TEXT NOT NULL, ship_phone TEXT NOT NULL, ship_address TEXT NOT NULL, note TEXT,
  carrier TEXT, tracking_no TEXT,
  created_at INTEGER NOT NULL, expires_at INTEGER,
  paid_at INTEGER, shipped_at INTEGER, delivered_at INTEGER, cancelled_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_ref ON orders(ref_user_id);
CREATE INDEX IF NOT EXISTS idx_orders_group ON orders(group_id);
CREATE INDEX IF NOT EXISTS idx_orders_tracking ON orders(tracking_no);
CREATE TABLE IF NOT EXISTS wallet_tx(
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,  -- commission|commission_adjust|commission_reverse|group_refund|withdraw|withdraw_refund|adjust
  amount INTEGER NOT NULL,   -- +เข้า / -ออก (สตางค์)
  order_id INTEGER, ref TEXT, note TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_wallet_user ON wallet_tx(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_type ON wallet_tx(type, created_at);
CREATE TABLE IF NOT EXISTS withdrawals(
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL, fee INTEGER NOT NULL, net INTEGER NOT NULL,
  method TEXT NOT NULL, promptpay TEXT, bank TEXT, account TEXT, holder TEXT,
  status TEXT NOT NULL DEFAULT 'pending',  -- pending|paid|rejected
  admin_note TEXT, txn_ref TEXT,
  created_at INTEGER NOT NULL, processed_at INTEGER
);
CREATE TABLE IF NOT EXISTS shipment_events(
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  status TEXT NOT NULL, detail TEXT, location TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ship_order ON shipment_events(order_id);
CREATE TABLE IF NOT EXISTS ref_clicks(
  user_id INTEGER NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(user_id, day)
);
CREATE TABLE IF NOT EXISTS leads(
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL, phone TEXT NOT NULL, company TEXT, quantity TEXT, message TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

const SEED_PRODUCTS = [
  { slug: 'cola-pop-gummy', name: 'โคล่าป๊อป กัมมี่', flavor: 'โคล่าซ่า', tagline: 'เยลลี่โคล่าเปรี้ยวซ่า เคี้ยวหนึบ', shape: 'pouch',
    description: 'เยลลี่รสโคล่าสุดซ่า เคี้ยวหนึบ เปรี้ยวนิดหวานหน่อย ผลิตจากโรงงานของเราเอง สดใหม่ทุกล็อต', weight: 150,
    tiers: [[1, 8900], [3, 7900], [5, 6900], [10, 5900]], color1: '#c2274f', color2: '#4a0f22', stock: 500, rate: 12 },
  { slug: 'sour-rainbow-belt', name: 'เรนโบว์ เบลท์ เปรี้ยวจี๊ด', flavor: 'ผลไม้รวมเปรี้ยว', tagline: 'เยลลี่สายรุ้ง เคลือบเปรี้ยวซ่า', shape: 'pouch',
    description: 'เยลลี่แบบเส้นหลากสี เคลือบน้ำตาลเปรี้ยว กินแล้วหน้าบิดแต่หยุดไม่ได้', weight: 120,
    tiers: [[1, 7900], [3, 6900], [5, 5900], [10, 5200]], color1: '#e0587d', color2: '#8f2145', stock: 500, rate: 12 },
  { slug: 'mango-chili-candy', name: 'มะม่วงพริกเกลือ แคนดี้', flavor: 'มะม่วงพริกเกลือ', tagline: 'ลูกอมรสไทยแท้ หวานเค็มเผ็ดนิดๆ', shape: 'jar',
    description: 'ลูกอมรสมะม่วงน้ำปลาหวาน พริกเกลือ รสชาติไทยที่ไม่เหมือนใคร เหมาะเป็นของฝาก', weight: 100,
    tiers: [[1, 6900], [3, 5900], [5, 5200], [10, 4500]], color1: '#e8825a', color2: '#a53a2a', stock: 400, rate: 12 },
  { slug: 'thai-milk-tea-candy', name: 'ชาไทย มิลค์ ฮาร์ดแคนดี้', flavor: 'ชาไทยนมสด', tagline: 'ลูกอมชาไทย หอมนมเข้มข้น', shape: 'wrap',
    description: 'ลูกอมรสชาไทยนมสด หอมชา หวานมัน ละลายช้า อมแล้วฟิน', weight: 150,
    tiers: [[1, 6900], [3, 5900], [5, 5200], [10, 4500]], color1: '#d9a07a', color2: '#7a4a35', stock: 400, rate: 10 },
  { slug: 'strawberry-marshmallow', name: 'สตรอว์เบอร์รี มาร์ชแมลโลว์', flavor: 'สตรอว์เบอร์รีครีม', tagline: 'มาร์ชแมลโลว์นุ่มฟู ไส้ครีม', shape: 'pouch',
    description: 'มาร์ชแมลโลว์นุ่มละลายในปาก ไส้ครีมสตรอว์เบอร์รี หวานละมุน', weight: 100,
    tiers: [[1, 5900], [3, 4900], [5, 4500], [10, 3900]], color1: '#f2a6bc', color2: '#d6245c', stock: 400, rate: 10 },
  { slug: 'party-mix-box-500', name: 'JSB ปาร์ตี้ มิกซ์ บ็อกซ์ 500g', flavor: 'รวมทุกรส', tagline: 'รวมฮิตทุกรส ในกล่องเดียว', shape: 'box',
    description: 'กล่องรวมลูกอมและเยลลี่ขายดีทุกรส 500 กรัม เหมาะกับปาร์ตี้ ออฟฟิศ และเป็นของขวัญ', weight: 500,
    tiers: [[1, 24900], [3, 21900], [5, 18900], [10, 16900]], color1: '#d6245c', color2: '#4a0f22', stock: 300, rate: 10 },
];

// เพิ่มคอลัมน์ให้ฐานข้อมูลเดิม (idempotent)
const ADD_COLS = {
  products: {
    category: 'TEXT', image: 'TEXT', source_url: 'TEXT', is_new: 'INTEGER NOT NULL DEFAULT 0', is_best: 'INTEGER NOT NULL DEFAULT 0',
    cost: 'INTEGER NOT NULL DEFAULT 0',       // ต้นทุนต่อหน่วย (สตางค์) 0 = ยังไม่ระบุ → ไม่เช็กกำไร
    ship_cost: 'INTEGER NOT NULL DEFAULT 0',  // ค่าส่งจริงโดยประมาณต่อหน่วย (สตางค์)
    unit: "TEXT NOT NULL DEFAULT 'ชิ้น'",
  },
  orders: { unit_cost: 'INTEGER NOT NULL DEFAULT 0', ship_cost_est: 'INTEGER NOT NULL DEFAULT 0' }, // snapshot สำหรับคำนวณกำไรจริง
};
function migrate(db) {
  for (const [table, cols] of Object.entries(ADD_COLS)) {
    const have = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name));
    for (const [col, def] of Object.entries(cols)) if (!have.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  }
}

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  db.exec(SCHEMA);
  migrate(db);
  return db;
}

export function seed(db, env) {
  const now = Date.now();
  const n = db.prepare('SELECT COUNT(*) c FROM products').get().c;
  if (!n) {
    const ins = db.prepare(`INSERT INTO products(slug,name,flavor,tagline,description,weight_g,price,tiers,stock,color1,color2,shape,commission_rate,sort,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    SEED_PRODUCTS.forEach((p, i) => {
      const tiers = p.tiers.map(([min, price]) => ({ min, price }));
      ins.run(p.slug, p.name, p.flavor, p.tagline, p.description, p.weight, tiers[0].price, JSON.stringify(tiers), p.stock, p.color1, p.color2, p.shape, p.rate, i, now);
    });
  }
  const admin = db.prepare("SELECT id FROM users WHERE role='admin'").get();
  if (!admin) {
    const phone = env.ADMIN_PHONE || '0800000000';
    let pw = env.ADMIN_PASSWORD;
    const generated = !pw;
    if (generated) pw = randomBytes(6).toString('base64url');
    db.prepare("INSERT INTO users(name,phone,password_hash,role,created_at) VALUES(?,?,?,?,?)").run('เจ้าของร้าน', phone, hashPassword(pw), 'admin', now);
    console.log(`\n[JSB] สร้างบัญชีแอดมิน → โทร: ${phone}  รหัสผ่าน: ${pw}${generated ? '  (สุ่มให้ — ตั้ง ADMIN_PASSWORD เพื่อกำหนดเอง)' : ''}\n`);
  }
}
