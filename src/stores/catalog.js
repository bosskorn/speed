import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { sellPrice, discountPct, seeded, todaySeed } from '@/utils/format'
import { brandOf, brandByKey as knownBrands } from '@/utils/brands'
import { shop } from '@/config/shop'

const base = import.meta.env.BASE_URL
const getJSON = (f, optional) =>
  fetch(`${base}data/${f}`, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : optional ? [] : Promise.reject(new Error(f))))
    .catch((e) => (optional ? [] : Promise.reject(e)))

// ทำให้ข้อความไทยเทียบกันได้: สระอำแบบแยก (นิคหิต+สระอา) -> สระอำ, ตัวพิมพ์เล็ก
const norm = (t) => (t || '').normalize('NFC').replace(/\u0E4D\u0E32/g, '\u0E33').toLowerCase()

const PALETTE = ['#ff5000', '#2b7cff', '#00a870', '#8a5cff', '#e6007a', '#0aa1dd', '#d97706', '#475569']
const hashColor = (s) => PALETTE[[...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length]

export const useCatalog = defineStore('catalog', () => {
  const raw = ref([])
  const categories = ref([])
  const loaded = ref(false)
  const error = ref('')
  const brandMeta = new Map() // key -> { key, name, color }
  let pending = null

  // สินค้าจาก Stationerymine (ตัวแทนจำหน่าย): ราคาขายตาม markupPercent, แบรนด์เดาจากชื่อสินค้า
  const fromSM = (x) => {
    const item = { ...x, source: 'sm', price: sellPrice(x.price), oldPrice: sellPrice(x.oldPrice) }
    item.brand = brandOf(x.name)
    if (item.brand && !brandMeta.has(item.brand)) {
      const b = knownBrands[item.brand]
      brandMeta.set(item.brand, { key: b.key, name: b.name, color: b.color })
    }
    return item
  }
  // สินค้าจากแม็คโคร: ราคาขายคำนวณไว้แล้วตอน publish, ใช้แบรนด์จากข้อมูลต้นทาง
  const fromMakro = (x) => {
    const label = (x.brandEn || x.brandName || '').trim()
    const key = label ? 'b-' + label.toLowerCase().replace(/[^a-z0-9ก-๙]+/g, '-') : ''
    if (key && !brandMeta.has(key)) brandMeta.set(key, { key, name: x.brandName || x.brandEn, color: hashColor(key) })
    return { ...x, oldPrice: x.oldPrice || null, brand: key }
  }

  function load(force = false) {
    if (force) {
      pending = null
      error.value = ''
    }
    if (pending) return pending
    pending = Promise.all([
      getJSON('products.json'), getJSON('categories.json'),
      getJSON('makro-products.json', true), getJSON('makro-categories.json', true),
      getJSON('china-products.json', true),
    ])
      .then(([p, c, mp, mc, cp]) => {
        brandMeta.clear()
        raw.value = [...cp.map(fromMakro), ...p.map(fromSM), ...mp.map(fromMakro)].map((item) => {
          item.pct = discountPct(item)
          item.q = norm(`${item.name} ${item.nameEn || ''} ${brandMeta.get(item.brand)?.name || ''}`)
          return item
        })
        const order = shop.categoryOrder || []
        const rank = (s) => (order.includes(s) ? order.indexOf(s) : 999)
        categories.value = [...c, ...mc].sort((a, b) => rank(a.slug) - rank(b.slug))
        loaded.value = true
      })
      .catch((e) => {
        pending = null
        error.value = 'โหลดข้อมูลสินค้าไม่สำเร็จ — กรุณาลองรีเฟรชใหม่อีกครั้ง'
        console.error(e)
      })
    return pending
  }
  const reload = () => load(true)

  const products = computed(() => raw.value)
  const byId = computed(() => new Map(raw.value.map((p) => [p.id, p])))
  const catName = computed(() => {
    const m = new Map()
    for (const c of categories.value) {
      m.set(c.slug, c.name)
      for (const s of c.children) m.set(s.slug, s.name)
    }
    return m
  })
  const countBy = computed(() => {
    const m = new Map()
    for (const p of raw.value) {
      m.set(p.cat, (m.get(p.cat) || 0) + 1)
      const k = `${p.cat}/${p.sub}`
      m.set(k, (m.get(k) || 0) + 1)
    }
    return m
  })
  const brandCount = computed(() => {
    const m = new Map()
    for (const p of raw.value) if (p.brand) m.set(p.brand, (m.get(p.brand) || 0) + 1)
    return m
  })
  const brandInfo = (key) => brandMeta.get(key)
  // แบรนด์เรียงตามจำนวนสินค้า
  const brands = computed(() =>
    [...brandCount.value].sort((a, b) => b[1] - a[1]).map(([k]) => brandMeta.get(k)).filter(Boolean))

  // ดีลวันนี้: สุ่มจากสินค้าลด 20% ขึ้นไป เปลี่ยนชุดทุกเที่ยงคืน
  const deals = computed(() => {
    const rnd = seeded(todaySeed())
    const pool = raw.value.filter((p) => p.pct >= 20 && p.price >= 20)
    const out = []
    const used = new Set()
    while (out.length < 12 && used.size < pool.length) {
      const i = Math.floor(rnd() * pool.length)
      if (!used.has(i)) { used.add(i); out.push(pool[i]) }
    }
    return out
  })

  function search({ cat = '', sub = '', q = '', brand = '', sale = false, min = null, max = null, sort = 'default' } = {}) {
    const words = norm(q).split(/\s+/).filter(Boolean)
    let list = raw.value.filter((p) => {
      if (cat && p.cat !== cat) return false
      if (sub && p.sub !== sub) return false
      if (brand && p.brand !== brand) return false
      if (sale && !p.pct) return false
      if (min != null && p.price < min) return false
      if (max != null && p.price > max) return false
      return words.every((w) => p.q.includes(w) || p.id.includes(w))
    })
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price)
    else if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    else if (sort === 'discount') list = [...list].sort((a, b) => b.pct - a.pct)
    return list
  }

  return { categories, loaded, error, products, byId, catName, countBy, brandCount, brandInfo, brands, deals, load, reload, search }
})
