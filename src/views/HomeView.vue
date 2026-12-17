<script setup>
import { computed } from 'vue'
import { Edit, OfficeBuilding, Notebook, Document, Brush, Picture, Monitor, House, DataBoard, Tools, Van, CreditCard, Medal, Service } from '@element-plus/icons-vue'
import { useCatalog } from '@/stores/catalog'
import { shop } from '@/config/shop'
import ProductCard from '@/components/ProductCard.vue'

const catalog = useCatalog()
const icons = {
  stationery: Edit, 'office-supplies': OfficeBuilding, 'notebook-and-form': Notebook,
  'paper-and-sticker': Document, color: Brush, 'art-supplies': Picture, 'it-products': Monitor,
  'furniture-and-decorative-products': House, 'presentation-equipment': DataBoard, 'safety-mechanic-tools': Tools,
}
const banners = [
  { t: 'ของใช้สำนักงาน ครบจบในที่เดียว', s: 'แฟ้ม ปากกา กระดาษ สมุด และอุปกรณ์อีกหลายพันรายการ', c: 'linear-gradient(120deg,#2563eb,#7c3aed)', to: { name: 'products' } },
  { t: 'ลดราคาพิเศษ', s: 'รวมสินค้าลดราคา เลือกซื้อก่อนหมดโปร', c: 'linear-gradient(120deg,#e11d48,#f97316)', to: { name: 'products', query: { sale: 1, sort: 'discount' } } },
  { t: `ซื้อครบ ฿${shop.freeShippingOver.toLocaleString()} ส่งฟรี`, s: 'สั่งซื้อสำหรับองค์กร สอบถามราคาส่งได้ทาง LINE ' + shop.lineId, c: 'linear-gradient(120deg,#059669,#0ea5e9)', to: { name: 'products' } },
]
const perks = [
  { i: Van, t: 'จัดส่งทั่วไทย', s: `ซื้อครบ ฿${shop.freeShippingOver} ส่งฟรี` },
  { i: Medal, t: 'สินค้าแบรนด์แท้', s: 'ตราช้าง Elfen Master Art ฯลฯ' },
  { i: CreditCard, t: 'สั่งง่าย จ่ายสะดวก', s: 'โอนเงิน / พร้อมเพย์' },
  { i: Service, t: 'ใบเสนอราคาองค์กร', s: 'สอบถามทาง LINE / โทร' },
]
const sale = computed(() => catalog.search({ sale: true, sort: 'discount' }).slice(0, 10))
const sections = computed(() =>
  catalog.categories.slice(0, 5).map((c) => ({ c, items: catalog.search({ cat: c.slug }).slice(0, 5) })),
)
</script>

<template>
  <el-skeleton v-if="!catalog.loaded" :rows="10" animated />
  <template v-else>
    <el-carousel height="260px" :interval="5000" arrow="hover">
      <el-carousel-item v-for="b in banners" :key="b.t">
        <router-link :to="b.to" class="banner" :style="{ background: b.c }">
          <h1>{{ b.t }}</h1><p>{{ b.s }}</p>
          <el-button round>เลือกซื้อเลย</el-button>
        </router-link>
      </el-carousel-item>
    </el-carousel>

    <el-row :gutter="12" class="perks">
      <el-col v-for="p in perks" :key="p.t" :xs="12" :sm="6">
        <div class="card-white perk"><el-icon :size="30" color="var(--el-color-primary)"><component :is="p.i" /></el-icon>
          <div><b>{{ p.t }}</b><div class="muted">{{ p.s }}</div></div></div>
      </el-col>
    </el-row>

    <section class="section">
      <div class="section-head"><h2>หมวดหมู่สินค้า</h2></div>
      <div class="cats">
        <router-link v-for="c in catalog.categories" :key="c.slug" :to="{ name: 'products', query: { cat: c.slug } }" class="card-white cat">
          <el-icon :size="30" color="var(--el-color-primary)"><component :is="icons[c.slug] || Edit" /></el-icon>
          <b>{{ c.name }}</b>
          <span class="muted">{{ catalog.countBy.get(c.slug) || 0 }} รายการ</span>
        </router-link>
      </div>
    </section>

    <section v-if="sale.length" class="section">
      <div class="section-head"><h2>🔥 สินค้าลดราคา</h2>
        <router-link :to="{ name: 'products', query: { sale: 1, sort: 'discount' } }">ดูทั้งหมด ›</router-link></div>
      <div class="grid"><ProductCard v-for="p in sale" :key="p.id" :p="p" /></div>
    </section>

    <section v-for="s in sections" :key="s.c.slug" class="section">
      <div class="section-head"><h2>{{ s.c.name }}</h2>
        <router-link :to="{ name: 'products', query: { cat: s.c.slug } }">ดูทั้งหมด ›</router-link></div>
      <div class="grid"><ProductCard v-for="p in s.items" :key="p.id" :p="p" /></div>
    </section>
  </template>
</template>

<style scoped>
.banner { display: flex; flex-direction: column; justify-content: center; height: 100%; padding: 0 8%; color: #fff; border-radius: 10px; gap: 6px; }
.banner h1 { margin: 0; font-size: clamp(22px, 4vw, 38px); }
.banner p { margin: 0 0 10px; opacity: .92; }
.banner .el-button { align-self: flex-start; }
.perks { margin-top: 16px; row-gap: 12px; }
.perk { display: flex; gap: 12px; align-items: center; padding: 14px; font-size: 14px; }
.cats { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
.cat { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; transition: .15s; }
.cat:hover { transform: translateY(-3px); box-shadow: 0 6px 16px rgba(0,0,0,.1); }
</style>
