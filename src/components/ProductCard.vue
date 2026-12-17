<script setup>
import { ShoppingCart } from '@element-plus/icons-vue'
import { useCart } from '@/stores/cart'
import { baht } from '@/utils/format'

const props = defineProps({ p: { type: Object, required: true } })
const cart = useCart()
const add = () => {
  cart.add(props.p)
  ElMessage.success({ message: 'เพิ่มลงตะกร้าแล้ว', duration: 1200 })
}
</script>

<template>
  <el-card shadow="hover" class="pc" :body-style="{ padding: 0 }">
    <router-link :to="{ name: 'product', params: { id: p.id } }" class="pic">
      <img :src="p.image" :alt="p.name" loading="lazy" referrerpolicy="no-referrer" />
      <el-tag v-if="p.pct" type="danger" effect="dark" size="small" class="badge">-{{ p.pct }}%</el-tag>
    </router-link>
    <div class="info">
      <router-link :to="{ name: 'product', params: { id: p.id } }" class="name" :title="p.name">{{ p.name }}</router-link>
      <div class="row">
        <div>
          <span class="price">{{ baht(p.price) }}</span>
          <span v-if="p.oldPrice" class="old-price">{{ baht(p.oldPrice) }}</span>
        </div>
        <el-button type="primary" :icon="ShoppingCart" circle size="small" @click="add" aria-label="เพิ่มลงตะกร้า" />
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.pc { border-radius: 8px; overflow: hidden; height: 100%; }
.pic { display: block; position: relative; aspect-ratio: 1; background: #fff; }
.pic img { width: 100%; height: 100%; object-fit: contain; }
.badge { position: absolute; top: 8px; left: 8px; }
.info { padding: 10px 12px 12px; display: flex; flex-direction: column; gap: 8px; }
.name { font-size: 14px; line-height: 1.4; height: 2.8em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.name:hover { color: var(--el-color-primary); }
.row { display: flex; justify-content: space-between; align-items: center; }
</style>
