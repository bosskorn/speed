<script setup>
import { Medal, Van, Ticket, Service } from '@element-plus/icons-vue'
import { shop } from '@/config/shop'

const perks = [
  { i: Medal, t: shop.promises[0] },
  { i: Van, t: `ครบ ฿${shop.freeShippingOver.toLocaleString()} ส่งฟรี` },
  { i: Ticket, t: shop.promises[1] },
  { i: Service, t: shop.promises[2] },
]
</script>

<template>
  <footer class="ftr">
    <div class="perks">
      <div v-for="p in perks" :key="p.t" class="perk">
        <span class="ic"><el-icon :size="15"><component :is="p.i" /></el-icon></span>
        <span>{{ p.t }}</span>
      </div>
    </div>
    <div class="meta">
      <div><b>{{ shop.name }} ({{ shop.nameTh }})</b> · โทร {{ shop.phone }} · {{ shop.email }}</div>
      <div class="muted">© {{ new Date().getFullYear() }} {{ shop.name }} · ราคาและสต็อกอาจเปลี่ยนแปลงได้</div>
    </div>
  </footer>
</template>

<style scoped>
.ftr {
  background: #fff;
  margin: 12px 8px 0;
  border-radius: var(--radius);
  padding: 12px;
  font-size: 11.5px;
  color: var(--text-2);
}
.perks {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line);
}
.perk { display: flex; align-items: center; gap: 6px; font-weight: 500; color: var(--ink); }
.ic {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--grad);
  color: #fff;
  display: grid;
  place-items: center;
  flex: none;
}
.meta { padding-top: 10px; text-align: center; line-height: 1.6; }
</style>
