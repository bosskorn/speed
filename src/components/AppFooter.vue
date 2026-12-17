<script setup>
import { shop } from '@/config/shop'
import { useCatalog } from '@/stores/catalog'
const catalog = useCatalog()
</script>

<template>
  <footer class="ftr">
    <div class="container cols">
      <div>
        <h4>🖇️ {{ shop.name }}</h4>
        <p>{{ shop.tagline }}</p>
        <p class="muted">จำหน่ายสินค้าจาก Stationerymine ในฐานะตัวแทนจำหน่าย</p>
      </div>
      <div>
        <h4>ติดต่อเรา</h4>
        <p>📞 {{ shop.phone }}</p>
        <p>✉️ {{ shop.email }}</p>
        <p>💬 LINE {{ shop.lineId }}</p>
        <p>🕘 {{ shop.hours }}</p>
      </div>
      <div>
        <h4>หมวดหมู่</h4>
        <p v-for="c in catalog.categories.slice(0, 6)" :key="c.slug">
          <router-link :to="{ name: 'products', query: { cat: c.slug } }">{{ c.name }}</router-link>
        </p>
      </div>
      <div>
        <h4>การจัดส่ง</h4>
        <p>ค่าส่ง ฿{{ shop.shippingFee }} · ซื้อครบ ฿{{ shop.freeShippingOver.toLocaleString() }} ส่งฟรี</p>
        <p class="muted">{{ shop.address }}</p>
      </div>
    </div>
    <div class="copy">© {{ new Date().getFullYear() }} {{ shop.name }} · ราคาและสต็อกอาจเปลี่ยนแปลงโดยไม่แจ้งล่วงหน้า</div>
  </footer>
</template>

<style scoped>
.ftr { background: #1f2937; color: #d1d5db; margin-top: 40px; padding-top: 32px; font-size: 14px; }
.cols { display: grid; gap: 24px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
h4 { color: #fff; margin: 0 0 10px; }
p { margin: 4px 0; }
a:hover { color: #fff; }
.muted { color: #9ca3af; font-size: 13px; }
.copy { text-align: center; padding: 18px 16px; margin-top: 24px; border-top: 1px solid #374151; color: #9ca3af; font-size: 13px; }
</style>
