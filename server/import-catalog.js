// นำเข้ารายการสินค้าจากเว็บทางการ jsbcandy.com เป็น "ฉบับร่าง" (ซ่อนจากหน้าร้าน ยังไม่มีราคา)
// ใช้: node --no-warnings server/import-catalog.js   (รันซ้ำได้ ไม่สร้างซ้ำ และไม่ทับข้อมูลที่แก้แล้ว)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, seed } from './db.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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
  return { total: list.length, added, skipped: list.length - added };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = openDb(process.env.DB_FILE || path.join(root, 'data', 'jsb.db'));
  seed(db, process.env);
  console.log('[JSB] นำเข้าสินค้า', importCatalog(db));
  db.close();
}
