// นำเข้ารายการสินค้าจากเว็บทางการ jsbcandy.com เป็น "ฉบับร่าง" (ซ่อนจากหน้าร้าน ยังไม่มีราคา)
// ใช้: node --no-warnings server/import-catalog.js   (รันซ้ำได้ ไม่สร้างซ้ำ และไม่ทับข้อมูลที่แก้แล้ว)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, seed } from './db.js';
import { SETTING_DEFAULTS, marginTable, validateTiers } from './services.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ราคา/ต้นทุนที่เจ้าของร้านระบุแล้ว (สตางค์) — ใส่ให้เฉพาะสินค้าที่ยังไม่มีราคา
// ลังบิ๊กบอม: ต้นทุน ฿550 ขาย ฿700. ขั้นกลุ่มลดตื้นๆ + ค่าคอม 5% + ส่งฟรีเมื่อครบ ฿2,000 (3 ลัง) เพื่อไม่ให้ขาดทุน (ดู README)
const PRICING = {
  14708065: {
    cost: 55000, ship_cost: 6000, unit: 'ลัง', commission_rate: 5, weight_g: 1200,
    tagline: 'ยกลัง 24 แพ็ก (แพ็กละ 10 ชิ้น)',
    tiers: [{ min: 1, price: 70000 }, { min: 3, price: 69000 }, { min: 5, price: 68000 }, { min: 10, price: 67000 }],
  },
};
const RECOMMENDED_FREE_SHIPPING = 200000; // ส่งฟรีเมื่อยอดสินค้าครบ ฿2,000

export function importCatalog(db) {
  const list = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'jsbcandy-official-products.json'), 'utf8'));
  const base = db.prepare('SELECT COALESCE(MAX(sort),0) m FROM products').get().m;
  const exists = db.prepare('SELECT 1 x FROM products WHERE slug=?');
  const ins = db.prepare(`INSERT INTO products(slug,name,flavor,tagline,description,weight_g,price,tiers,stock,active,color1,color2,shape,commission_rate,sort,
      category,image,source_url,is_new,is_best,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  let added = 0;
  list.forEach((x, i) => {
    const slug = `jsb-${x.id}`;
    if (exists.get(slug)) return;
    const ext = path.extname(x.image.split('?')[0]).toLowerCase() || '.png';
    const image = fs.existsSync(path.join(root, 'web', 'public', 'products', `jsb-${x.id}${ext}`)) ? `/products/jsb-${x.id}${ext}` : null;
    const name = x.name.replace(/\s+/g, ' ').trim();
    // price=0 + active=0 = ฉบับร่าง: ขายไม่ได้จนกว่าจะตั้งราคาและเปิดแสดงที่หลังบ้าน
    ins.run(slug, name, null, null, null, 0, 0, JSON.stringify([{ min: 1, price: 0 }]), 0, 0, '#d6245c', '#5b1130', 'pouch', 10,
      base + 1 + i, x.category === '?' ? null : x.category, image, x.url, x.new ? 1 : 0, x.best ? 1 : 0, Date.now());
    added++;
  });
  const priced = applyPricing(db);
  return { total: list.length, added, skipped: list.length - added, priced };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = openDb(process.env.DB_FILE || path.join(root, 'data', 'jsb.db'));
  seed(db, process.env);
  console.log('[JSB] นำเข้าสินค้า', importCatalog(db));
  db.close();
}

function applyPricing(db) {
  // เกณฑ์ส่งฟรีที่ปลอดภัยต่อกำไร: ตั้งให้เฉพาะเมื่อยังไม่เคยตั้งเอง
  if (!db.prepare("SELECT 1 x FROM settings WHERE key='free_shipping_over'").get()) {
    db.prepare("INSERT INTO settings(key,value) VALUES('free_shipping_over',?)").run(String(RECOMMENDED_FREE_SHIPPING));
  }
  const rows = db.prepare('SELECT key,value FROM settings').all();
  const s = { ...SETTING_DEFAULTS };
  for (const r of rows) if (r.key in s) s[r.key] = Number(r.value);
  const out = [];
  for (const [id, p] of Object.entries(PRICING)) {
    const row = db.prepare('SELECT id,price FROM products WHERE slug=?').get(`jsb-${id}`);
    if (!row || row.price > 0) continue; // ไม่ทับราคาที่ตั้งไว้แล้ว
    const m = marginTable({ tiers: validateTiers(p.tiers), cost: p.cost, shipCost: p.ship_cost, rate: p.commission_rate }, s);
    if (!m.ok) { out.push(`${id}: ข้าม (กำไรต่ำสุด ${(m.worst.profit / 100).toFixed(2)} บาท ต่ำกว่าเกณฑ์)`); continue; }
    // ตั้งราคาแล้วแต่ยัง "ซ่อน" และสต็อก 0 — ต้องใส่สต็อกจริงแล้วเปิดขายที่หลังบ้านเอง
    db.prepare('UPDATE products SET price=?, tiers=?, cost=?, ship_cost=?, unit=?, commission_rate=?, weight_g=?, tagline=? WHERE id=?')
      .run(p.tiers[0].price, JSON.stringify(p.tiers), p.cost, p.ship_cost, p.unit, p.commission_rate, p.weight_g, p.tagline, row.id);
    out.push(`${id}: ตั้งราคาแล้ว (กำไรต่ำสุด ${(m.worst.profit / 100).toFixed(2)} บาท/ออเดอร์)`);
  }
  return out;
}
