<script setup>
import { Delete } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { useCart } from '@/stores/cart'
import { shop } from '@/config/shop'
import { baht } from '@/utils/format'
import { bulkPctForQty } from '@/utils/groupBuy'

const cart = useCart()
const router = useRouter()
const clear = () => ElMessageBox.confirm('ล้างสินค้าทั้งหมดในตะกร้า?', 'ยืนยัน', { type: 'warning', confirmButtonText: 'ล้าง', cancelButtonText: 'ยกเลิก' })
  .then(() => cart.clear()).catch(() => {})
</script>

<template>
  <h2 class="ttl">ตะกร้าสินค้า</h2>
  <el-empty v-if="!cart.lines.length" description="ยังไม่มีสินค้าในตะกร้า">
    <el-button type="primary" round @click="router.push({ name: 'products' })">เลือกซื้อสินค้า</el-button>
  </el-empty>
  <div v-else class="cart-wrap">
    <div class="card-white list">
      <div v-for="row in cart.lines" :key="row.id" class="c-item">
        <router-link :to="{ name: 'product', params: { id: row.id } }" class="c-pic">
          <img :src="row.image" :alt="row.name" referrerpolicy="no-referrer" />
        </router-link>
        <div class="c-body">
          <router-link :to="{ name: 'product', params: { id: row.id } }" class="c-name">{{ row.name }}</router-link>
          <div class="c-tags">
            <span v-if="row.isOverseas" class="tag-mini cn">🇨🇳 ส่งจากจีน</span>
            <span v-if="row.isGroup" class="tag-mini solid">ซื้อกลุ่ม -8%</span>
            <span v-if="bulkPctForQty(row.qty)" class="tag-mini yellow">ซื้อเยอะลด {{ bulkPctForQty(row.qty) }}%</span>
          </div>
          <div class="c-bot">
            <b class="price">{{ baht(row.price * row.qty) }}</b>
            <div class="c-acts">
              <el-input-number :model-value="row.qty" :min="1" :max="999" size="small" @change="(v) => cart.setQty(row.id, v)" />
              <el-button :icon="Delete" circle text type="danger" size="small" @click="cart.remove(row.id)" />
            </div>
          </div>
        </div>
      </div>
      <div class="foot">
        <el-button text type="danger" size="small" @click="clear">ล้างตะกร้า</el-button>
        <el-button text size="small" @click="router.push({ name: 'products' })">‹ เลือกซื้อต่อ</el-button>
      </div>
    </div>

    <div class="card-white sum">
      <h3>สรุปคำสั่งซื้อ</h3>
      <div class="r"><span>สินค้า ({{ cart.count }} ชิ้น)</span><span>{{ baht(cart.subtotal) }}</span></div>
      <div class="r">
        <span>คูปอง {{ cart.coupon ? cart.coupon.code : '' }}</span>
        <span :class="{ disc: cart.discount }">{{ cart.discount ? `-${baht(cart.discount)}` : 'ยังไม่มี' }}</span>
      </div>
      <el-alert v-if="cart.nextCoupon" type="warning" :closable="false" class="hint"
        :title="`ซื้อเพิ่มอีก ${baht(cart.nextCoupon.min - cart.subtotal)} ใช้คูปองลด ${baht(cart.nextCoupon.off)} ได้${cart.isClaimed(cart.nextCoupon.code) ? '' : ' (เก็บคูปองที่หน้าแรกก่อน)'}`" />
      <div class="r"><span>ค่าจัดส่ง</span><span>{{ cart.shipping ? baht(cart.shipping) : 'ฟรี' }}</span></div>
      <el-alert v-if="cart.shipping" type="info" :closable="false" show-icon
        :title="`ซื้อเพิ่มอีก ${baht(shop.freeShippingOver - cart.subtotal)} ส่งฟรี`" />
      <el-divider />
      <div class="r total"><span>ยอดรวม</span><span class="price">{{ baht(cart.total) }}</span></div>
    </div>

    <!-- แถบสั่งซื้อติดล่างแบบแอป (อยู่เหนือ Tabbar) -->
    <div class="cart-bar">
      <div class="cb-sum">
        <small class="muted">ยอดรวม</small>
        <b class="price">{{ baht(cart.total) }}</b>
      </div>
      <el-button size="large" round class="cb-go btn-grad" @click="router.push({ name: 'checkout' })">สั่งซื้อ ({{ cart.count }})</el-button>
    </div>
  </div>
</template>

<style scoped>
.ttl { margin: 4px 0 10px; font-size: 17px; }
.cart-wrap { display: flex; flex-direction: column; gap: 10px; }
.c-item { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.c-pic { width: 72px; height: 72px; flex: none; background: #fafafa; border-radius: 8px; overflow: hidden; }
.c-pic img { width: 100%; height: 100%; object-fit: contain; }
.c-body { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 6px; }
.c-name { font-size: 13px; line-height: 1.35; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.c-tags { display: flex; gap: 4px; flex-wrap: wrap; }
.tag-mini.cn { background: #fff1f0; color: #cf1322; border: 1px solid #ffa39e; font-weight: 600; }
.c-bot { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.c-acts { display: flex; align-items: center; gap: 4px; }
.c-acts :deep(.el-input-number--small) { width: 92px; }
.foot { display: flex; justify-content: space-between; margin-top: 8px; }
.sum h3 { margin-top: 0; font-size: 15px; }
.r { display: flex; justify-content: space-between; margin: 6px 0; font-size: 13.5px; }
.total { font-size: 17px; font-weight: 700; }
.disc { color: var(--brand); font-weight: 600; }
.hint { margin: 6px 0; }
.cart-wrap { padding-bottom: 62px; }
.cart-bar {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--app-maxw);
  bottom: calc(55px + env(safe-area-inset-bottom));
  z-index: 115;
  background: rgba(255, 255, 255, .97);
  backdrop-filter: blur(8px);
  border-top: 1px solid var(--line);
  padding: 8px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.cb-sum { display: flex; flex-direction: column; line-height: 1.15; }
.cb-sum b { font-size: 18px; }
.cb-go { min-width: 150px; }
</style>
