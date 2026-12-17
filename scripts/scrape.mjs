// ดึงสินค้าจาก stationerymine.com (ตัวแทนจำหน่าย) -> public/data/*.json
//
// ใช้งาน:
//   npm run scrape                     ดึงทุกหมวด
//   npm run scrape:test                ดึงแค่ 1 หน้า/หมวด (ทดสอบ)
//   node scripts/scrape.mjs --only stationery,color     เฉพาะบางหมวดหลัก
//   node scripts/scrape.mjs --details                   ดึงรายละเอียด/คำอธิบายของแต่ละสินค้าเพิ่ม (ช้า)
//   node scripts/scrape.mjs --delay 1000                หน่วงระหว่างคำขอ (ms)
//
// มารยาท: ดึงช้าๆ ทีละคำขอ, ระบุ User-Agent, เคารพ robots.txt (ไม่แตะ /catalogsearch/)
import * as cheerio from 'cheerio'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const BASE = 'https://stationerymine.com'
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/data')
const UA = 'Mozilla/5.0 (compatible; OfficeShopCatalogSync/1.0; reseller catalog sync)'
const PAGE_SIZE = 48

// หมวดหลักที่เป็นสินค้าจริง (ข้ามหมวดแคมเปญ/ซ้ำ เช่น promotion, factory-outlet, illumix, tokai-furniture)
const MAIN = [
  'stationery', 'office-supplies', 'notebook-and-form', 'paper-and-sticker',
  'presentation-equipment', 'art-supplies', 'color', 'it-products',
  'furniture-and-decorative-products', 'safety-mechanic-tools',
]

const args = process.argv.slice(2)
const flag = (n) => args.includes(`--${n}`)
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d }
const DELAY = Number(opt('delay', 700))
const LIMIT_PAGES = Number(opt('limit-pages', 0)) || Infinity
const ONLY = opt('only', '') ? opt('only').split(',') : MAIN
const DETAILS = flag('details')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function get(url, tries = 4) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'th-TH,th;q=0.9' } })
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.text()
    } catch (e) {
      if (i === tries) { console.warn(`  ! ล้มเหลว ${url}: ${e.message}`); return null }
      await sleep(1500 * i)
    }
  }
}

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim()
const num = (s) => { const n = parseFloat(s); return Number.isFinite(n) ? n : null }

// ---------- หมวดหมู่ ----------
async function discoverCategories() {
  const html = await get(BASE + '/')
  const $ = cheerio.load(html)
  const found = new Map()
  $('a[href^="https://stationerymine.com/"]').each((_, a) => {
    const p = $(a).attr('href').replace(BASE + '/', '').split(/[?#]/)[0].replace(/\/$/, '')
    if (!/^[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(p)) return
    const [l1] = p.split('/')
    if (!MAIN.includes(l1)) return
    const name = clean($(a).text())
    if (name && !found.has(p)) found.set(p, name)
  })
  const cats = MAIN.filter((m) => found.has(m)).map((slug) => ({
    slug, name: found.get(slug),
    children: [...found].filter(([p]) => p.startsWith(slug + '/')).map(([p, n]) => ({ slug: p, name: n })),
  }))
  return cats
}

// ---------- รายการสินค้าในหน้าหมวด ----------
function parseList(html, cat) {
  const $ = cheerio.load(html)
  const items = []
  $('.category-product ol.products > li .product-item-info').each((_, el) => {
    const $el = $(el)
    const a = $el.find('a.product-item-link').first()
    const url = a.attr('href')
    const sku = $el.find('form[data-product-sku]').attr('data-product-sku')
    if (!url || !sku) return
    const price = num($el.find('[data-price-type="finalPrice"]').first().attr('data-price-amount'))
    const oldPrice = num($el.find('[data-price-type="oldPrice"]').first().attr('data-price-amount'))
    const img = $el.find('img.product-image-photo').first().attr('src') || ''
    items.push({
      id: sku,
      name: clean(a.attr('title') || a.text()),
      price,
      oldPrice: oldPrice && price && oldPrice > price ? oldPrice : null,
      image: img,
      url,
      cat: cat.l1, sub: cat.l2,
    })
  })
  const total = num($('.toolbar-amount .toolbar-number').last().text().replace(/,/g, '')) // จำนวนรวมในหมวด
  return { items, total }
}

async function scrapeCategory(cat, products) {
  let page = 1, added = 0, total = null
  for (;;) {
    const url = `${BASE}/${cat.path}?product_list_limit=${PAGE_SIZE}&p=${page}`
    const html = await get(url)
    if (!html) break
    const { items, total: t } = parseList(html, cat)
    if (t != null && total == null) total = t
    if (!items.length) break
    for (const it of items) if (!products.has(it.id)) { products.set(it.id, it); added++ }
    process.stdout.write(`\r  ${cat.path}  หน้า ${page}  (${products.size} ชิ้น)   `)
    if (total != null && page * PAGE_SIZE >= total) break
    if (page >= LIMIT_PAGES) break
    page++
    await sleep(DELAY)
  }
  process.stdout.write(`\r  ${cat.path}  +${added} ชิ้น (ทั้งหมวด ${total ?? '?'})            \n`)
}

// ---------- รายละเอียดสินค้า ----------
async function scrapeDetail(p) {
  const html = await get(p.url)
  if (!html) return
  const $ = cheerio.load(html)
  const desc = clean($('.product.attribute.description .value').first().text())
  const images = []
  const gal = html.match(/"full":"(https:[^"]+)"/g) || []
  for (const g of gal) images.push(g.slice(8, -1).replace(/\\\//g, '/'))
  const specs = {}
  $('#product-attribute-specs-table tr, table.additional-attributes tr').each((_, tr) => {
    const k = clean($(tr).find('th').text()), v = clean($(tr).find('td').text())
    if (k && v) specs[k] = v
  })
  if (desc) p.description = desc
  if (images.length) p.images = [...new Set(images)].slice(0, 8)
  if (Object.keys(specs).length) p.specs = specs
}

// ---------- main ----------
await mkdir(OUT, { recursive: true })
console.log('ค้นหาหมวดหมู่จากหน้าแรก...')
let cats = await discoverCategories()
cats = cats.filter((c) => ONLY.includes(c.slug))
console.log(`พบ ${cats.length} หมวดหลัก / ${cats.reduce((n, c) => n + c.children.length, 0)} หมวดย่อย`)

// ถ้าเคยดึงไว้แล้ว ใช้เป็นฐาน (เก็บรายละเอียดเดิมไว้ ไม่ต้องดึงซ้ำ)
const prev = new Map()
try { for (const p of JSON.parse(await readFile(path.join(OUT, 'products.json'), 'utf8'))) prev.set(p.id, p) } catch {}

const products = new Map()
for (const c of cats) {
  console.log(`\n[${c.slug}] ${c.name}`)
  const subs = c.children.length ? c.children : [{ slug: c.slug, name: c.name }]
  for (const s of subs) await scrapeCategory({ path: s.slug, l1: c.slug, l2: s.slug.split('/')[1] || '' }, products)
}

for (const [id, p] of products) {
  const old = prev.get(id)
  if (old) for (const k of ['description', 'images', 'specs']) if (old[k]) p[k] = old[k]
}

if (DETAILS) {
  const todo = [...products.values()].filter((p) => !p.description)
  console.log(`\nดึงรายละเอียด ${todo.length} ชิ้น...`)
  let i = 0
  for (const p of todo) {
    await scrapeDetail(p)
    process.stdout.write(`\r  ${++i}/${todo.length}   `)
    await sleep(DELAY)
  }
  console.log()
}

const list = [...products.values()].filter((p) => p.price != null)
await writeFile(path.join(OUT, 'products.json'), JSON.stringify(list))
await writeFile(path.join(OUT, 'categories.json'), JSON.stringify(cats, null, 1))
await writeFile(path.join(OUT, 'meta.json'), JSON.stringify({ source: BASE, updatedAt: new Date().toISOString(), count: list.length }))
console.log(`\nเสร็จ: ${list.length} สินค้า -> public/data/`)
