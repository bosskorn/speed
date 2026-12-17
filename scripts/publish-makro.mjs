// สร้างไฟล์สินค้าแม็คโครสำหรับหน้าเว็บ: คำนวณราคาขายจากต้นทุน และตัดข้อมูลต้นทุน/รหัสแม็คโครออก
//   npm run price:makro     (รันใหม่ทุกครั้งที่แก้ makroMarkupPercent ใน src/config/shop.js)
//
// ผลลัพธ์
//   public/data/makro-products.json  ข้อมูลที่หน้าเว็บใช้ (ราคาขาย + รหัสสินค้าของร้าน)
//   data/makro-lookup.csv            ตารางส่วนตัว: รหัสร้าน -> รหัสแม็คโคร / ต้นทุน / ราคาขาย (ใช้ตอนสั่งของ, ห้ามเผยแพร่)
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// รหัสสินค้าของร้าน: แปลงจากรหัสแม็คโครแบบทางเดียว (ได้ค่าเดิมทุกครั้ง แต่ลูกค้าย้อนกลับไม่ได้)
const shopId = (makroId) => {
  let h = 2166136261
  for (const c of `buddytook:${makroId}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return 'H' + h.toString(36).toUpperCase().padStart(7, '0')
}

export async function publishMakro() {
  const { shop } = await import(pathToFileURL(path.join(ROOT, 'src/config/shop.js')).href + `?t=${Date.now()}`)
  const pct = shop.makroMarkupPercent ?? 0
  const round = (n) => (n >= 100 ? Math.ceil(n / 5) * 5 - 1 : Math.ceil(n)) // ราคาลงท้าย 4/9 เช่น 149, 74
  const fixThai = (t) => (t || '').normalize('NFC').replace(/\u0E4D\u0E32/g, '\u0E33') // สระอำแบบแยก -> สระอำ
  const src = JSON.parse(await readFile(path.join(ROOT, 'data/makro-source.json'), 'utf8'))

  const out = []
  const lookup = [['รหัสร้าน', 'รหัสแม็คโคร', 'ชื่อสินค้า', 'ต้นทุน', 'ราคาขาย', 'กำไรต่อชิ้น', 'หน้าหมวดในแม็คโคร']]
  const seen = new Set()
  for (const p of src.products) {
    const id = shopId(p.makroId)
    if (seen.has(id)) { console.warn(`รหัสซ้ำ ${id} (${p.makroId}) — ข้าม`); continue }
    seen.add(id)
    const price = round(p.cost * (1 + pct / 100))
    out.push({ id, name: fixThai(p.name), nameEn: p.nameEn, brandName: fixThai(p.brandName), brandEn: p.brandEn, image: p.image, cat: p.cat, sub: p.sub, source: 'makro', price })
    lookup.push([id, p.makroId, fixThai(p.name), p.cost, price, price - p.cost, p.ref])
  }
  const csv = '\uFEFF' + lookup.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  await writeFile(path.join(ROOT, 'data/makro-lookup.csv'), csv)
  await writeFile(path.join(ROOT, 'public/data/makro-products.json'), JSON.stringify(out))
  await writeFile(path.join(ROOT, 'public/data/makro-meta.json'), JSON.stringify({ updatedAt: src.updatedAt, count: out.length }))
  console.log(`เผยแพร่ ${out.length} สินค้าแม็คโคร (บวกเพิ่ม ${pct}%) -> public/data/makro-products.json`)
  console.log('ตารางเทียบรหัส/ต้นทุน (ส่วนตัว) -> data/makro-lookup.csv')
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await publishMakro()
