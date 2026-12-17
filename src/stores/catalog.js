import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { sellPrice, discountPct, seeded, todaySeed } from '@/utils/format'
import { brandOf, BRANDS } from '@/utils/brands'

const base = import.meta.env.BASE_URL

export const useCatalog = defineStore('catalog', () => {
  const raw = ref([])
  const categories = ref([])
  const meta = ref(null)
  const loaded = ref(false)
  const error = ref('')
  let pending = null

  function load() {
    if (pending) return pending
    pending = Promise.all([
      fetch(`${base}data/products.json`).then((r) => r.json()),
      fetch(`${base}data/categories.json`).then((r) => r.json()),
      fetch(`${base}data/meta.json`).then((r) => r.json()).catch(() => null),
    ])
      .then(([p, c, m]) => {
        raw.value = p.map((x) => {
          const item = { ...x, price: sellPrice(x.price), oldPrice: sellPrice(x.oldPrice) }
          item.pct = discountPct(item)
          item.q = x.name.toLowerCase()
          item.brand = brandOf(x.name)
          return item
        })
        categories.value = c
        meta.value = m
        loaded.value = true
      })
      .catch((e) => {
        error.value = 'โหลดข้อมูลสินค้าไม่สำเร็จ — ลองรัน npm run scrape ก่อน'
        console.error(e)
      })
    return pending
  }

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
  const brands = computed(() => BRANDS.filter((b) => brandCount.value.get(b.key)))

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
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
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

  return { categories, meta, loaded, error, products, byId, catName, countBy, brandCount, brands, deals, load, search }
})
