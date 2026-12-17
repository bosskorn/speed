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
  cat: route.query.cat || '', sub: route.query.sub || '', q: route.query.q || '',
  sale: !!route.query.sale, sort: route.query.sort || 'default',
  min: route.query.min ? +route.query.min : null, max: route.query.max ? +route.query.max : null,
}))
const page = computed(() => +route.query.page || 1)
const result = computed(() => catalog.search(q.value))
const shown = computed(() => result.value.slice((page.value - 1) * shop.pageSize, page.value * shop.pageSize))

const set = (patch) => {
  const next = { ...route.query, ...patch, page: patch.page ?? undefined }
  for (const k of Object.keys(next)) if (next[k] === '' || next[k] == null || next[k] === false) delete next[k]
  router.push({ query: next })
}

const goPage = (n) => {
  set({ page: n > 1 ? n : '' })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ช่วงราคา
const range = ref([0, 2000])
watch(() => [q.value.min, q.value.max], ([a, b]) => (range.value = [a ?? 0, b ?? 2000]), { immediate: true })
const applyRange = ([a, b]) => set({ min: a > 0 ? a : '', max: b < 2000 ? b : '' })

const crumbs = computed(() => {
  const out = []
  if (q.value.cat) out.push({ n: catalog.catName.get(q.value.cat), to: { query: { cat: q.value.cat } } })
  if (q.value.sub) out.push({ n: catalog.catName.get(`${q.value.cat}/${q.value.sub}`) })
  return out
})
const title = computed(() =>
  q.value.q ? `ผลการค้นหา “${q.value.q}”` : q.value.sale ? 'สินค้าลดราคา'
  : q.value.sub ? catalog.catName.get(`${q.value.cat}/${q.value.sub}`)
  : q.value.cat ? catalog.catName.get(q.value.cat) : 'สินค้าทั้งหมด')
const active = computed(() => [q.value.cat && q.value.sub ? `${q.value.cat}/${q.value.sub}` : q.value.cat])
</script>

<template>
  <el-skeleton v-if="!catalog.loaded" :rows="10" animated />
  <el-row v-else :gutter="16">
    <el-col :xs="24" :md="6" class="side-col">
      <div class="card-white side">
        <h4>หมวดหมู่</h4>
        <el-menu :default-active="active[0] || 'all'" :default-openeds="[q.cat]" class="menu" unique-opened>
          <el-menu-item index="all" @click="router.push({ name: 'products' })">ทั้งหมด ({{ catalog.products.length }})</el-menu-item>
          <el-sub-menu v-for="c in catalog.categories" :key="c.slug" :index="c.slug">
            <template #title><span @click.stop="set({ cat: c.slug, sub: '' })">{{ c.name }} ({{ catalog.countBy.get(c.slug) || 0 }})</span></template>
            <el-menu-item v-for="s in c.children" :key="s.slug" :index="s.slug" @click="set({ cat: c.slug, sub: s.slug.split('/')[1] })">
              {{ s.name }} ({{ catalog.countBy.get(s.slug) || 0 }})
            </el-menu-item>
          </el-sub-menu>
        </el-menu>
        <h4>ช่วงราคา (฿)</h4>
        <el-slider v-model="range" range :min="0" :max="2000" :step="50" @change="applyRange" />
        <div class="muted rng">{{ range[0] }} – {{ range[1] >= 2000 ? '2,000+' : range[1] }}</div>
        <el-checkbox :model-value="q.sale" @change="(v) => set({ sale: v ? 1 : '' })">เฉพาะสินค้าลดราคา</el-checkbox>
      </div>
    </el-col>

    <el-col :xs="24" :md="18">
      <el-breadcrumb separator="›" class="bc">
        <el-breadcrumb-item :to="{ name: 'home' }">หน้าแรก</el-breadcrumb-item>
        <el-breadcrumb-item :to="{ name: 'products' }">สินค้า</el-breadcrumb-item>
        <el-breadcrumb-item v-for="c in crumbs" :key="c.n" :to="c.to && { name: 'products', ...c.to }">{{ c.n }}</el-breadcrumb-item>
      </el-breadcrumb>

      <div class="bar">
        <div><h2>{{ title }}</h2><span class="muted">พบ {{ result.length.toLocaleString() }} รายการ</span></div>
        <el-select :model-value="q.sort" style="width: 170px" @change="(v) => set({ sort: v === 'default' ? '' : v })">
          <el-option label="เรียงตามค่าเริ่มต้น" value="default" />
          <el-option label="ราคา: ต่ำ → สูง" value="price-asc" />
          <el-option label="ราคา: สูง → ต่ำ" value="price-desc" />
          <el-option label="ลดราคามากสุด" value="discount" />
        </el-select>
      </div>

      <el-empty v-if="!result.length" description="ไม่พบสินค้าที่ตรงกับเงื่อนไข">
        <el-button type="primary" @click="router.push({ name: 'products' })">ล้างตัวกรอง</el-button>
      </el-empty>
      <div v-else class="grid"><ProductCard v-for="p in shown" :key="p.id" :p="p" /></div>

      <el-pagination v-if="result.length > shop.pageSize" class="pg" background layout="prev, pager, next"
        :page-size="shop.pageSize" :total="result.length" :current-page="page" :pager-count="5" hide-on-single-page
        @current-change="goPage" />
    </el-col>
  </el-row>
</template>

<style scoped>
.side { position: sticky; top: 130px; max-height: calc(100vh - 150px); overflow: auto; }
.side h4 { margin: 4px 0 8px; }
.menu { border-right: 0; margin-bottom: 14px; }
.menu :deep(.el-menu-item), .menu :deep(.el-sub-menu__title) { height: 38px; line-height: 38px; font-size: 14px; padding-right: 28px; }
.menu :deep(.el-menu-item) { min-width: 0; }
.rng { font-size: 13px; margin-bottom: 8px; }
.bc { margin-bottom: 10px; }
.bar { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 14px; gap: 10px; flex-wrap: wrap; }
.bar h2 { margin: 0 0 2px; font-size: 20px; }
.pg { justify-content: center; margin-top: 22px; }
@media (max-width: 991px) { .side { position: static; max-height: none; margin-bottom: 14px; } .menu { max-height: 260px; overflow: auto; } }
</style>
