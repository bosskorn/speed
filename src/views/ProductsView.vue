<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCatalog } from '@/stores/catalog'
import { shop } from '@/config/shop'
import ProductCard from '@/components/ProductCard.vue'

const catalog = useCatalog()
const route = useRoute()
const router = useRouter()

const q = computed(() => ({
  cat: route.query.cat || '', sub: route.query.sub || '', q: route.query.q || '', brand: route.query.brand || '',
  sale: !!route.query.sale, sort: route.query.sort || 'default',
  min: route.query.min ? +route.query.min : null, max: route.query.max ? +route.query.max : null,
}))
const limit = ref(shop.pageSize)
watch(q, () => { limit.value = shop.pageSize })
const result = computed(() => catalog.search(q.value))
const shown = computed(() => result.value.slice(0, limit.value))
const loadMore = () => { limit.value += shop.pageSize }

const set = (patch) => {
  const next = { ...route.query, ...patch, page: patch.page ?? undefined }
  for (const k of Object.keys(next)) if (next[k] === '' || next[k] == null || next[k] === false) delete next[k]
  router.push({ query: next })
}
const goPage = (n) => {
  set({ page: n > 1 ? n : '' })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ตัวเลือกในแผงกรอง: นับจากผลลัพธ์จริงตามเงื่อนไขอื่นที่เลือกอยู่
const catOpts = computed(() => catalog.categories.map((c) => ({ v: c.slug, n: c.name, k: catalog.countBy.get(c.slug) || 0 })))
const subOpts = computed(() => {
  const c = catalog.categories.find((x) => x.slug === q.value.cat)
  return c ? c.children.map((s) => ({ v: s.slug.split('/')[1], n: s.name, k: catalog.countBy.get(s.slug) || 0 })).filter((s) => s.k) : []
})
const brandOpts = computed(() => {
  const m = new Map()
  for (const p of catalog.search({ ...q.value, brand: '' })) if (p.brand) m.set(p.brand, (m.get(p.brand) || 0) + 1)
  return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ v: k, n: catalog.brandInfo(k)?.name || k, k: n }))
})
const priceOpts = [[0, 50], [50, 100], [100, 300], [300, 1000], [1000, null]]
const minIn = ref(null); const maxIn = ref(null)
watch(() => [q.value.min, q.value.max], ([a, b]) => { minIn.value = a; maxIn.value = b }, { immediate: true })
const applyPrice = (a, b) => set({ min: a || '', max: b || '' })

const sorts = [
  { v: 'default', n: 'แนะนำ' }, { v: 'discount', n: 'ลดมากสุด' }, { v: 'price-asc', n: 'ราคาต่ำ→สูง' }, { v: 'price-desc', n: 'ราคาสูง→ต่ำ' },
]
const title = computed(() =>
  q.value.q ? `ผลการค้นหา “${q.value.q}”`
  : q.value.brand ? `แบรนด์ ${catalog.brandInfo(q.value.brand)?.name || ''}`
  : q.value.sale ? 'สินค้าลดแรง'
  : q.value.sub ? catalog.catName.get(`${q.value.cat}/${q.value.sub}`)
  : q.value.cat ? catalog.catName.get(q.value.cat) : 'สินค้าทั้งหมด')
const hasFilter = computed(() => Object.keys(route.query).some((k) => k !== 'page' && k !== 'sort'))
</script>

<template>
  <el-skeleton v-if="!catalog.loaded" :rows="10" animated />
  <template v-else>
    <el-breadcrumb separator="›" class="bc">
      <el-breadcrumb-item :to="{ name: 'home' }">หน้าแรก</el-breadcrumb-item>
      <el-breadcrumb-item :to="{ name: 'products' }">สินค้าทั้งหมด</el-breadcrumb-item>
      <el-breadcrumb-item v-if="q.cat" :to="{ name: 'products', query: { cat: q.cat } }">{{ catalog.catName.get(q.cat) }}</el-breadcrumb-item>
      <el-breadcrumb-item v-if="q.sub">{{ catalog.catName.get(`${q.cat}/${q.sub}`) }}</el-breadcrumb-item>
    </el-breadcrumb>

    <div class="filter">
      <div class="fr">
        <span class="fl">หมวดหมู่</span>
        <div class="fo">
          <a :class="{ on: !q.cat }" @click="set({ cat: '', sub: '' })">ทั้งหมด</a>
          <a v-for="o in catOpts" :key="o.v" :class="{ on: q.cat === o.v }" @click="set({ cat: o.v, sub: '' })">{{ o.n }}</a>
        </div>
      </div>
      <div v-if="subOpts.length" class="fr">
        <span class="fl">หมวดย่อย</span>
        <div class="fo">
          <a :class="{ on: !q.sub }" @click="set({ sub: '' })">ทั้งหมด</a>
          <a v-for="o in subOpts" :key="o.v" :class="{ on: q.sub === o.v }" @click="set({ sub: o.v })">{{ o.n }} <small>{{ o.k }}</small></a>
        </div>
      </div>
      <div v-if="brandOpts.length" class="fr">
        <span class="fl">แบรนด์</span>
        <div class="fo">
          <a :class="{ on: !q.brand }" @click="set({ brand: '' })">ทั้งหมด</a>
          <a v-for="o in brandOpts" :key="o.v" class="bchip" :class="{ on: q.brand === o.v }" @click="set({ brand: o.v })">{{ o.n }} <small>{{ o.k }}</small></a>
        </div>
      </div>
      <div class="fr">
        <span class="fl">ราคา</span>
        <div class="fo">
          <a v-for="[a, b] in priceOpts" :key="a" :class="{ on: q.min === (a || null) && q.max === b }" @click="applyPrice(a, b)">
            {{ b ? `฿${a}–${b}` : `฿${a.toLocaleString()} ขึ้นไป` }}</a>
          <span class="custom">
            <el-input-number v-model="minIn" :min="0" :controls="false" size="small" placeholder="ต่ำสุด" />
            –
            <el-input-number v-model="maxIn" :min="0" :controls="false" size="small" placeholder="สูงสุด" />
            <el-button size="small" @click="applyPrice(minIn, maxIn)">ตกลง</el-button>
          </span>
        </div>
      </div>
    </div>

    <div class="sortbar">
      <a v-for="s in sorts" :key="s.v" :class="{ on: q.sort === s.v }" @click="set({ sort: s.v === 'default' ? '' : s.v })">{{ s.n }}</a>
      <el-checkbox :model-value="q.sale" class="salechk" @change="(v) => set({ sale: v ? 1 : '' })">เฉพาะลดราคา</el-checkbox>
      <span class="count"><b class="display">{{ title }}</b> · พบ <em>{{ result.length.toLocaleString() }}</em> รายการ</span>
      <a v-if="hasFilter" class="clear" @click="router.push({ name: 'products' })">ล้างตัวกรอง</a>
    </div>

    <el-empty v-if="!result.length" description="ไม่พบสินค้าที่ตรงกับเงื่อนไข" class="panel">
      <el-button type="primary" round @click="router.push({ name: 'products' })">ล้างตัวกรอง</el-button>
    </el-empty>
    <div v-else class="grid"><ProductCard v-for="p in shown" :key="p.id" :p="p" /></div>

    <div v-if="shown.length < result.length" class="load-more">
      <el-button round class="lm-btn" @click="loadMore">
        โหลดเพิ่มอีก ({{ shown.length.toLocaleString() }} / {{ result.length.toLocaleString() }})
      </el-button>
    </div>
  </template>
</template>

<style scoped>
.bc { margin-bottom: 8px; font-size: 12px; }
.filter { background: #fff; border-radius: var(--radius); padding: 2px 10px; }
.fr { display: flex; gap: 8px; padding: 8px 0; border-bottom: 1px dashed var(--line); align-items: center; }
.fr:last-child { border-bottom: 0; }
.fl { flex: none; width: 52px; color: var(--text-3); font-size: 12px; }
.fo { display: flex; flex-wrap: nowrap; gap: 6px; flex: 1; overflow-x: auto; scrollbar-width: none; }
.fo::-webkit-scrollbar { display: none; }
.fo a { padding: 3px 10px; border-radius: 99px; cursor: pointer; color: var(--ink); border: 1px solid #eee; font-size: 12px; white-space: nowrap; }
.fo a small { color: #aaa; font-size: 10px; }
.fo a.on { color: var(--brand); border-color: var(--brand); background: #eef4ff; font-weight: 600; }
.custom { display: none; }
.sortbar { display: flex; align-items: center; gap: 4px; background: #fff; border-radius: var(--radius); padding: 6px 8px; margin: 8px 0; flex-wrap: wrap; }
.sortbar > a { padding: 4px 9px; border-radius: 6px; cursor: pointer; font-family: var(--font-display); font-weight: 500; font-size: 12px; white-space: nowrap; }
.sortbar > a.on { background: var(--grad); color: #fff; }
.salechk { margin-left: 4px; }
.count { width: 100%; color: #888; font-size: 11.5px; padding: 4px 2px 0; }
.count b { color: var(--ink); font-size: 13px; }
.count em { font-style: normal; color: var(--brand); font-weight: 700; }
.clear { color: var(--brand); cursor: pointer; font-size: 12px; margin-left: auto; }
.load-more { text-align: center; margin-top: 12px; }
.lm-btn { width: 100%; border-color: #b9cfff; color: var(--brand); }
</style>
