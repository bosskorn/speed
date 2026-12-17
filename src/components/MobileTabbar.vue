<script setup>
import { HomeFilled, Menu, ShoppingCart, ChatDotRound } from '@element-plus/icons-vue'
import { useCart } from '@/stores/cart'
import { shop } from '@/config/shop'
const cart = useCart()
const lineUrl = `https://line.me/R/ti/p/${encodeURIComponent(shop.lineId)}`
</script>

<template>
  <nav class="tb hidden-sm-and-up">
    <router-link to="/" class="it" exact-active-class="on"><el-icon :size="22"><HomeFilled /></el-icon>หน้าแรก</router-link>
    <router-link to="/products" class="it" active-class="on"><el-icon :size="22"><Menu /></el-icon>สินค้า</router-link>
    <router-link to="/cart" class="it" active-class="on"><el-badge :value="cart.count" :hidden="!cart.count" :max="99"><el-icon :size="22"><ShoppingCart /></el-icon></el-badge>ตะกร้า</router-link>
    <a :href="lineUrl" target="_blank" rel="noopener" class="it"><el-icon :size="22"><ChatDotRound /></el-icon>LINE</a>
  </nav>
</template>

<style scoped>
.tb { position: fixed; bottom: 0; left: 0; right: 0; z-index: 120; background: #fff; display: flex; border-top: 1px solid var(--line); padding-bottom: env(safe-area-inset-bottom); }
.it { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 0 5px; font-size: 11px; color: #666; }
.it.on { color: var(--brand); }
</style>
