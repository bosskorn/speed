<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ShoppingCart } from '@element-plus/icons-vue'
import { useCatalog } from '@/stores/catalog'
import { useCart } from '@/stores/cart'
import { baht } from '@/utils/format'
import ProductCard from '@/components/ProductCard.vue'

const props = defineProps({ id: String })
const catalog = useCatalog()
const cart = useCart()
const router = useRouter()

const p = computed(() => catalog.byId.get(props.id))
const qty = ref(1)
const imgIdx = ref(0)
watch(() => props.id, () => { qty.value = 1; imgIdx.value = 0 })

const images = computed(() => (p.value?.images?.length ? p.value.images : [p.value?.image]).filter(Boolean))
const related = computed(() =>
  p.value ? catalog.search({ cat: p.value.cat, sub: p.value.sub }).filter((x) => x.id !== p.value.id).slice(0, 6) : [])

const add = () => { cart.add(p.value, qty.value); ElMessage.success('เพิ่มลงตะกร้าแล้ว') }
const buyNow = () => { cart.add(p.value, qty.value); router.push({ name: 'checkout' }) }
</script>

<template>
  <el-skeleton v-if="!catalog.loaded" :rows="8" animated />
  <el-result v-else-if="!p" icon="warning" title="ไม่พบสินค้านี้" sub-title="สินค้าอาจถูกถอดออกจากรายการแล้ว">
    <template #extra><el-button type="primary" @click="router.push({ name: 'products' })">ดูสินค้าทั้งหมด</el-button></template>
  </el-result>
  <template v-else>
    <el-breadcrumb separator="›" class="bc">
      <el-breadcrumb-item :to="{ name: 'home' }">หน้าแรก</el-breadcrumb-item>
      <el-breadcrumb-item :to="{ name: 'products', query: { cat: p.cat } }">{{ catalog.catName.get(p.cat) }}</el-breadcrumb-item>
      <el-breadcrumb-item :to="{ name: 'products', query: { cat: p.cat, sub: p.sub } }">{{ catalog.catName.get(`${p.cat}/${p.sub}`) }}</el-breadcrumb-item>
    </el-breadcrumb>

    <div class="card-white detail">
      <div class="gallery">
        <div class="main-img"><img :src="images[imgIdx]" :alt="p.name" referrerpolicy="no-referrer" />
          <el-tag v-if="p.pct" type="danger" effect="dark" class="badge">-{{ p.pct }}%</el-tag></div>
        <div v-if="images.length > 1" class="thumbs">
          <img v-for="(im, i) in images" :key="im" :src="im" :class="{ on: i === imgIdx }" referrerpolicy="no-referrer" @click="imgIdx = i" />
        </div>
      </div>

      <div class="meta">
        <h1>{{ p.name }}</h1>
        <div class="muted">รหัสสินค้า: {{ p.id }}</div>
        <div class="pricebox">
          <span class="big price">{{ baht(p.price) }}</span>
          <span v-if="p.oldPrice" class="old-price">{{ baht(p.oldPrice) }}</span>
          <el-tag v-if="p.pct" type="danger" size="small" effect="plain">ประหยัด {{ baht(p.oldPrice - p.price) }}</el-tag>
        </div>
        <div class="buy">
          <el-input-number v-model="qty" :min="1" :max="999" />
          <el-button type="primary" size="large" :icon="ShoppingCart" @click="add">เพิ่มลงตะกร้า</el-button>
          <el-button type="danger" size="large" plain @click="buyNow">ซื้อเลย</el-button>
        </div>
        <p class="muted small">ราคารวมภาษีมูลค่าเพิ่มแล้ว · ต้องการราคาส่ง/ใบเสนอราคาองค์กร ติดต่อทาง LINE</p>

        <template v-if="p.description"><h3>รายละเอียดสินค้า</h3><p class="desc">{{ p.description }}</p></template>
        <el-descriptions v-if="p.specs" :column="1" border size="small" class="specs">
          <el-descriptions-item v-for="(v, k) in p.specs" :key="k" :label="k">{{ v }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </div>

    <section v-if="related.length" class="section">
      <div class="section-head"><h2>สินค้าที่เกี่ยวข้อง</h2></div>
      <div class="grid"><ProductCard v-for="r in related" :key="r.id" :p="r" /></div>
    </section>
  </template>
</template>

<style scoped>
.bc { margin-bottom: 12px; }
.detail { display: grid; grid-template-columns: minmax(280px, 460px) 1fr; gap: 28px; }
.main-img { position: relative; aspect-ratio: 1; border: 1px solid #eef0f3; border-radius: 8px; overflow: hidden; }
.main-img img { width: 100%; height: 100%; object-fit: contain; }
.badge { position: absolute; top: 10px; left: 10px; }
.thumbs { display: flex; gap: 8px; margin-top: 10px; overflow-x: auto; }
.thumbs img { width: 64px; height: 64px; object-fit: contain; border: 2px solid transparent; border-radius: 6px; cursor: pointer; }
.thumbs img.on { border-color: var(--el-color-primary); }
h1 { font-size: 22px; margin: 0 0 6px; line-height: 1.4; }
.pricebox { margin: 14px 0; padding: 14px; background: #fff5f7; border-radius: 8px; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.big { font-size: 30px; }
.buy { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.small { font-size: 13px; }
.desc { white-space: pre-line; line-height: 1.7; }
@media (max-width: 800px) { .detail { grid-template-columns: 1fr; } }
</style>
