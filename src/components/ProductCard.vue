<script setup>
import { computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { useCart } from '@/stores/cart'
import { useCatalog } from '@/stores/catalog'
import { tierPrice, groupRoomsFor } from '@/utils/groupBuy'
import { getStoreBadge, isSponsoredProduct, getOriginInfo } from '@/utils/storeBadge'
import PriceTag from './PriceTag.vue'

const props = defineProps({ p: { type: Object, required: true } })
const cart = useCart()
const catalog = useCatalog()
const groupPrice = computed(() => tierPrice(props.p.price, 1, true))
const soldCount = computed(() => groupRoomsFor(props.p.id).sold)
const storeBadge = computed(() => getStoreBadge(props.p))
const isAd = computed(() => isSponsoredProduct(props.p))
const origin = computed(() => getOriginInfo(props.p))
const add = () => {
  cart.add(props.p)
  ElMessage.success({ message: 'เพิ่มลงตะกร้าแล้ว', duration: 1200 })
}
</script>

<template>
  <div class="pc">
    <router-link :to="{ name: 'product', params: { id: p.id } }" class="pic">
      <img :src="p.image" :alt="p.name" loading="lazy" referrerpolicy="no-referrer" />
      <span v-if="p.pct >= 5" class="off display">ลด {{ p.pct }}%</span>
      <span v-if="isAd" class="ad-pill">โฆษณา</span>
      <span class="grp-tag display">ซื้อกลุ่ม ฿{{ groupPrice.toLocaleString('th-TH') }}</span>
    </router-link>
    <div class="info">
      <router-link :to="{ name: 'product', params: { id: p.id } }" class="name" :title="p.name">
        <span v-if="p.brand" class="tag-mini solid brand">{{ catalog.brandInfo(p.brand)?.name }}</span>{{ p.name }}
      </router-link>
      <div class="tags">
        <span class="tag-mini" :class="storeBadge.isOfficial ? 'official' : 'general'">{{ storeBadge.isOfficial ? '✓ Official' : 'ร้านทั่วไป' }}</span>
        <span v-if="origin.isOverseas" class="tag-mini cn">{{ origin.badge }}</span>
        <span v-else class="tag-mini yellow">ยิ่งซื้อยิ่งถูก</span>
        <span class="sold muted">ขายแล้ว {{ soldCount }}+</span>
      </div>
      <div class="row">
        <PriceTag :value="p.price" :old="p.oldPrice" size="sm" />
        <button class="add" aria-label="เพิ่มลงตะกร้า" @click="add"><el-icon><Plus /></el-icon></button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pc {
  background: #fff;
  border-radius: var(--radius);
  overflow: hidden;
  height: 100%;
  display: flex;
  flex-direction: column;
}
.pic { display: block; position: relative; aspect-ratio: 1; background: #fff; }
.pic img { width: 100%; height: 100%; object-fit: contain; padding: 6px; }
.off {
  position: absolute;
  top: 0;
  left: 0;
  background: linear-gradient(90deg, #f53f3f 0%, #ff6b35 100%);
  color: #fff;
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 0 0 8px 0;
}
.ad-pill {
  position: absolute;
  top: 5px;
  right: 5px;
  background: rgba(21, 21, 22, .52);
  color: #fff;
  font-size: 9.5px;
  font-weight: 500;
  padding: 1px 5px;
  border-radius: 4px;
  letter-spacing: .01em;
}
.grp-tag {
  position: absolute;
  left: 6px;
  bottom: 4px;
  background: rgba(22, 93, 255, .9);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 99px;
}
.info { padding: 6px 8px 9px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
.name {
  font-size: 12.5px;
  line-height: 1.4;
  height: 2.8em;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  color: var(--ink);
}
.brand { margin-right: 4px; vertical-align: 1px; }
.tags { display: flex; align-items: center; gap: 4px; min-height: 16px; overflow: hidden; height: 16px; }
.tag-mini.official { background: #165dff; color: #fff; border: 0; font-weight: 700; }
.tag-mini.general { background: #f0f2f5; color: #58595b; border: 0; }
.tag-mini.cn { background: #fff1f0; color: #cf1322; border: 1px solid #ffa39e; font-weight: 600; }
.sold { font-size: 10.5px; margin-left: auto; white-space: nowrap; }
.row { display: flex; justify-content: space-between; align-items: center; margin-top: auto; padding-top: 2px; }
.add {
  flex: none;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 0;
  background: var(--grad);
  color: #fff;
  display: grid;
  place-items: center;
  cursor: pointer;
  font-size: 14px;
}
.add:active { transform: scale(0.92); }
</style>
