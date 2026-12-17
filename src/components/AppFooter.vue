<script setup>
import { Medal, Van, Ticket, Service } from '@element-plus/icons-vue'
import { shop } from '@/config/shop'
import { useCatalog } from '@/stores/catalog'
const catalog = useCatalog()
const perks = [
  { i: Medal, t: shop.promises[0] },
  { i: Van, t: `ซื้อครบ ฿${shop.freeShippingOver.toLocaleString()} ส่งฟรี` },
  { i: Ticket, t: shop.promises[1] },
  { i: Service, t: shop.promises[2] },
]
</script>

<template>
  <footer class="ftr">
    <div class="perks">
      <div class="container perks-in">
        <div v-for="p in perks" :key="p.t" class="perk"><span class="ic"><el-icon :size="22"><component :is="p.i" /></el-icon></span><b class="display">{{ p.t }}</b></div>
      </div>
    </div>
    <div class="container cols">
      <div>
        <div class="brand display">{{ shop.name }}</div>
        <p>{{ shop.tagline }}</p>
        <p class="muted">จำหน่ายสินค้าในฐานะตัวแทนจำหน่ายของ Stationerymine</p>
      </div>
      <div>
        <h4>ติดต่อเรา</h4>
        <p>โทร {{ shop.phone }}</p><p>LINE {{ shop.lineId }}</p><p>{{ shop.email }}</p><p>{{ shop.hours }}</p>
      </div>
      <div>
        <h4>หมวดหมู่ยอดนิยม</h4>
        <p v-for="c in catalog.categories.slice(0, 6)" :key="c.slug"><router-link :to="{ name: 'products', query: { cat: c.slug } }">{{ c.name }}</router-link></p>
      </div>
      <div>
        <h4>การจัดส่ง</h4>
        <p>ค่าส่ง ฿{{ shop.shippingFee }} · ซื้อครบ ฿{{ shop.freeShippingOver.toLocaleString() }} ส่งฟรี</p>
        <p class="muted">{{ shop.address }}</p>
      </div>
    </div>
    <div class="copy">© {{ new Date().getFullYear() }} {{ shop.name }} ({{ shop.nameTh }}) · ราคาและสต็อกอาจเปลี่ยนแปลงโดยไม่แจ้งล่วงหน้า</div>
  </footer>
</template>

<style scoped>
.ftr { background: #fff; margin-top: 32px; font-size: 13px; color: #666; }
.perks { border-bottom: 1px solid var(--line); }
.perks-in { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; padding: 22px 16px; }
.perk { display: flex; align-items: center; gap: 10px; justify-content: center; font-size: 15px; color: #333; }
.ic { width: 42px; height: 42px; border-radius: 50%; background: var(--grad); color: #fff; display: grid; place-items: center; flex: none; }
.cols { display: grid; gap: 24px; grid-template-columns: 1.3fr 1fr 1fr 1fr; padding: 28px 16px; }
.brand { font-size: 26px; font-weight: 800; background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; }
h4 { color: #333; margin: 0 0 10px; font-size: 15px; }
p { margin: 5px 0; }
a:hover { color: var(--brand); }
.copy { text-align: center; padding: 16px; background: #f7f7f7; color: #999; font-size: 12px; }
@media (max-width: 760px) { .perks-in { grid-template-columns: repeat(2, 1fr); } .perk { justify-content: flex-start; font-size: 13px; } .cols { grid-template-columns: 1fr 1fr; } }
</style>
