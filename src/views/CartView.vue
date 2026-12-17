<script setup>
import { Delete } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { useCart } from '@/stores/cart'
import { shop } from '@/config/shop'
import { baht } from '@/utils/format'

const cart = useCart()
const router = useRouter()
const clear = () => ElMessageBox.confirm('ล้างสินค้าทั้งหมดในตะกร้า?', 'ยืนยัน', { type: 'warning', confirmButtonText: 'ล้าง', cancelButtonText: 'ยกเลิก' })
  .then(() => cart.clear()).catch(() => {})
</script>

<template>
  <h2 class="ttl">ตะกร้าสินค้า</h2>
  <el-empty v-if="!cart.lines.length" description="ยังไม่มีสินค้าในตะกร้า">
    <el-button type="primary" @click="router.push({ name: 'products' })">เลือกซื้อสินค้า</el-button>
  </el-empty>
  <el-row v-else :gutter="16">
    <el-col :xs="24" :md="16">
      <div class="card-white">
        <el-table :data="cart.lines" row-key="id">
          <el-table-column label="สินค้า" min-width="260">
            <template #default="{ row }">
              <router-link :to="{ name: 'product', params: { id: row.id } }" class="item">
                <img :src="row.image" referrerpolicy="no-referrer" /><span>{{ row.name }}</span>
              </router-link>
            </template>
          </el-table-column>
          <el-table-column label="ราคา" width="100" align="right"><template #default="{ row }">{{ baht(row.price) }}</template></el-table-column>
          <el-table-column label="จำนวน" width="150" align="center">
            <template #default="{ row }"><el-input-number :model-value="row.qty" :min="1" :max="999" size="small" @change="(v) => cart.setQty(row.id, v)" /></template>
          </el-table-column>
          <el-table-column label="รวม" width="100" align="right"><template #default="{ row }"><b class="price">{{ baht(row.price * row.qty) }}</b></template></el-table-column>
          <el-table-column width="56" align="center"><template #default="{ row }"><el-button :icon="Delete" circle text type="danger" @click="cart.remove(row.id)" /></template></el-table-column>
        </el-table>
        <div class="foot"><el-button text type="danger" @click="clear">ล้างตะกร้า</el-button>
          <el-button text @click="router.push({ name: 'products' })">‹ เลือกซื้อต่อ</el-button></div>
      </div>
    </el-col>
    <el-col :xs="24" :md="8">
      <div class="card-white sum">
        <h3>สรุปคำสั่งซื้อ</h3>
        <div class="r"><span>สินค้า ({{ cart.count }} ชิ้น)</span><span>{{ baht(cart.subtotal) }}</span></div>
        <div class="r"><span>คูปอง {{ cart.coupon ? cart.coupon.code : '' }}</span>
          <span :class="{ disc: cart.discount }">{{ cart.discount ? `-${baht(cart.discount)}` : 'ยังไม่มี' }}</span></div>
        <el-alert v-if="cart.nextCoupon" type="warning" :closable="false" class="hint"
          :title="`ซื้อเพิ่มอีก ${baht(cart.nextCoupon.min - cart.subtotal)} ใช้คูปองลด ${baht(cart.nextCoupon.off)} ได้${cart.isClaimed(cart.nextCoupon.code) ? '' : ' (เก็บคูปองที่หน้าแรกก่อน)'}`" />
        <div class="r"><span>ค่าจัดส่ง</span><span>{{ cart.shipping ? baht(cart.shipping) : 'ฟรี' }}</span></div>
        <el-alert v-if="cart.shipping" type="info" :closable="false" show-icon
          :title="`ซื้อเพิ่มอีก ${baht(shop.freeShippingOver - cart.subtotal)} ส่งฟรี`" />
        <el-divider />
        <div class="r total"><span>ยอดรวม</span><span class="price">{{ baht(cart.total) }}</span></div>
        <el-button size="large" round class="go btn-grad" @click="router.push({ name: 'checkout' })">ดำเนินการสั่งซื้อ ({{ cart.count }})</el-button>
      </div>
    </el-col>
  </el-row>
</template>

<style scoped>
.ttl { margin: 0 0 14px; }
.item { display: flex; gap: 10px; align-items: center; }
.item img { width: 56px; height: 56px; object-fit: contain; flex: none; }
.item span { font-size: 14px; line-height: 1.4; }
.foot { display: flex; justify-content: space-between; margin-top: 10px; }
.sum h3 { margin-top: 0; }
.r { display: flex; justify-content: space-between; margin: 8px 0; }
.total { font-size: 18px; font-weight: 700; }
.disc { color: var(--brand-2); font-weight: 600; }
.hint { margin: 6px 0; }
.go { width: 100%; margin-top: 8px; }
</style>
