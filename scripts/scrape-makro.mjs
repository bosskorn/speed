// ดึงสินค้าของใช้ในบ้าน / ในครัว / สำนักงาน จาก makro.pro -> public/data/makro-*.json
//
// ใช้งาน:
//   npm run scrape:makro                 ดึงทุกหมวดที่กำหนด
//   node scripts/scrape-makro.mjs --limit 5   ทดสอบแค่ 5 หมวดย่อย
//   node scripts/scrape-makro.mjs --delay 1500
//
// หมายเหตุ
// - ใช้เฉพาะหน้าเว็บสาธารณะ (หน้าหมวด) ที่ robots.txt อนุญาต ไม่เรียก API ภายในของเว็บ
//   หน้าหมวดหนึ่งให้สินค้า 20 ชิ้นแรก จึงไล่ดึงทุกหมวดย่อยเพื่อให้ได้สินค้ากว้างที่สุด
// - ต้นทุน (ราคาแม็คโคร) + รหัสแม็คโคร เก็บที่ data/makro-source.json (ไม่อยู่ในเว็บ ลูกค้าเปิดดูไม่ได้)
//   แล้วสร้าง public/data/makro-products.json ที่มีแค่ "ราคาขาย" ด้วย scripts/publish-makro.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { publishMakro } from './publish-makro.mjs'

const BASE = 'https://www.makro.pro'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public/data')
const PRIVATE = path.join(ROOT, 'data')
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'

// หมวดหลักที่ต้องการ -> ชื่อที่แสดงในเว็บเรา
const TOPS = {
  'household-supplies': 'ของใช้ในบ้าน',
  'kitchen-dining': 'ของใช้ในครัว',
  'office-supplies': 'ของใช้ออฟฟิศทั่วไป',
}

const args = process.argv.slice(2)
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d }
const DELAY = Number(opt('delay', 1000))
const LIMIT = Number(opt('limit', 0)) || Infinity
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function nextData(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'th-TH,th;q=0.9' } })
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const html = await res.text()
      const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/)
      if (!m) throw new Error('ไม่พบข้อมูลในหน้า (อาจถูกระบบกันบอท)')
      return JSON.parse(m[1])
    } catch (e) {
      if (i === tries) { console.warn(`\n  ! ล้มเหลว ${url}: ${e.message}`); return null }
      await sleep(2000 * i)
    }
  }
}

// ---------- หมวดหมู่ ----------
const home = await nextData(`${BASE}/th`)
if (!home) { console.error('เปิดหน้าแรกของแม็คโครไม่ได้'); process.exit(1) }
const all = home.props.pageProps._ssrCategories
const cats = []
const jobs = [] // { path, top, sub }
for (const [slug, name] of Object.entries(TOPS)) {
  const top = all.find((c) => c.slug === slug)
  if (!top) { console.warn(`ไม่พบหมวด ${slug}`); continue }
  const subs = (top.children || []).filter((c) => c.menuGroup === 'category') // ข้ามหน้าร้านแบรนด์
  cats.push({
    slug: `mk-${slug}`, name, source: 'makro',
    children: subs.map((s) => ({ slug: `mk-${slug}/${s.slug.split('/').pop()}`, name: s.title })),
  })
  const walk = (node, sub) => {
    jobs.push({ path: node.slug, top: `mk-${slug}`, sub })
    for (const k of node.children || []) if (k.menuGroup !== 'brand') walk(k, sub)
  }
  for (const s of subs) walk(s, s.slug.split('/').pop())
}
console.log(`หมวดหลัก ${cats.length} / หมวดย่อย ${cats.reduce((n, c) => n + c.children.length, 0)} / หน้าที่จะดึง ${Math.min(jobs.length, LIMIT)}`)

// ---------- สินค้า ----------
const products = new Map()
let done = 0
for (const j of jobs.slice(0, LIMIT)) {
  await sleep(DELAY)
  const d = await nextData(`${BASE}/th/c/${j.path}`)
  const hits = d?.props?.pageProps?.initialSearchResult?.hits || []
  for (const h of hits) {
    const x = h.document
    if (!x?.makroId || !x.displayPrice || !x.inStock) continue
    const id = `mk${x.makroId}`
    if (products.has(id)) continue
    products.set(id, {
      id,
      name: x.title,
      nameEn: x.titleEn || '',
      brandName: x.brand || x.brandEn || '',
      brandEn: x.brandEn || '',
      cost: x.displayPrice,
      image: x.images?.[0] || '',
      cat: j.top,
      sub: j.sub,
      source: 'makro',
      makroId: x.makroId,
      ref: `${BASE}/th/c/${j.path}`,
    })
  }
  process.stdout.write(`\r  ${++done}/${Math.min(jobs.length, LIMIT)}  ${j.path.slice(0, 60).padEnd(60)}  (${products.size} ชิ้น)`)
}

await mkdir(OUT, { recursive: true })
await mkdir(PRIVATE, { recursive: true })
const list = [...products.values()]
// ตัดหมวดย่อยที่ไม่มีสินค้า
for (const c of cats) c.children = c.children.filter((s) => list.some((p) => `${p.cat}/${p.sub}` === s.slug))
await writeFile(path.join(PRIVATE, 'makro-source.json'), JSON.stringify({ updatedAt: new Date().toISOString(), products: list }, null, 0))
await writeFile(path.join(OUT, 'makro-categories.json'), JSON.stringify(cats, null, 1))
console.log(`\nเสร็จ: ${list.length} สินค้าจากแม็คโคร -> data/makro-source.json (ต้นทุน, ไม่เผยแพร่)`)
await publishMakro()
