<script setup>
import { ShoppingCart } from '@element-plus/icons-vue'
import { useCart } from '@/stores/cart'
import { useCatalog } from '@/stores/catalog'
import PriceTag from './PriceTag.vue'

const props = defineProps({ p: { type: Object, required: true } })
const cart = useCart()
const catalog = useCatalog()
const add = () => {
  cart.add(props.p)
  ElMessage.success({ message: 'เพิ่มลงตะกร้าแล้ว', duration: 1200 })
}
</script>

<template>
  <div class="pc">
    <router-link :to="{ name: 'product', params: { id: p.id } }" class="pic">
      <img :src="p.image" :alt="p.name" loading="lazy" referrerpolicy="no-referrer" />
      <span v-if="p.pct >= 5" class="off display">-{{ p.pct }}%</span>
    </router-link>
    <div class="info">
      <router-link :to="{ name: 'product', params: { id: p.id } }" class="name" :title="p.name">
        <span v-if="p.brand" class="tag-mini solid brand">{{ catalog.brandInfo(p.brand)?.name }}</span>{{ p.name }}
      </router-link>
      <div class="tags">
        <span v-if="p.oldPrice" class="tag-mini">ประหยัด ฿{{ (p.oldPrice - p.price).toLocaleString('th-TH') }}</span>
        <span v-if="p.pct >= 30" class="tag-mini yellow">ราคาดี</span>
      </div>
      <div class="row">
        <PriceTag :value="p.price" :old="p.oldPrice" size="md" />
        <button class="add" aria-label="เพิ่มลงตะกร้า" @click="add"><el-icon><ShoppingCart /></el-icon></button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pc { background: #fff; border-radius: var(--radius); overflow: hidden; height: 100%; display: flex; flex-direction: column; transition: transform .18s, box-shadow .18s; }
.pc:hover { transform: translateY(-3px); box-shadow: 0 8px 24px rgba(255, 80, 0, .14); }
.pic { display: block; position: relative; aspect-ratio: 1; background: #fff; }
.pic img { width: 100%; height: 100%; object-fit: contain; padding: 6px; }
.off { position: absolute; top: 0; left: 0; background: var(--grad); color: #fff; font-size: 12px; font-weight: 700; padding: 4px 8px; border-radius: 0 0 10px 0; }
.info { padding: 8px 10px 12px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.name { font-size: 13.5px; line-height: 1.45; height: 2.9em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; color: #333; }
.name:hover { color: var(--brand); }
.brand { margin-right: 4px; vertical-align: 1px; }
.tags { display: flex; gap: 4px; min-height: 18px; flex-wrap: wrap; overflow: hidden; height: 18px; }
.row { display: flex; justify-content: space-between; align-items: center; margin-top: auto; }
.add { flex: none; width: 30px; height: 30px; border-radius: 50%; border: 0; background: var(--grad); color: #fff; display: grid; place-items: center; cursor: pointer; font-size: 15px; }
.add:hover { filter: brightness(1.08); transform: scale(1.06); }
@media (max-width: 600px) { .name { font-size: 13px; } }
</style>
