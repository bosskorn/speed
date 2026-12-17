<script setup>
import { ShoppingCart, Ticket, ChatDotRound, Top } from '@element-plus/icons-vue'
import { useCart } from '@/stores/cart'
import { shop } from '@/config/shop'
const cart = useCart()
const lineUrl = `https://line.me/R/ti/p/${encodeURIComponent(shop.lineId)}`
const top = () => window.scrollTo({ top: 0, behavior: 'smooth' })
</script>

<template>
  <div class="fb hidden-xs-only">
    <router-link to="/cart" class="it"><el-badge :value="cart.count" :hidden="!cart.count" :max="99"><el-icon :size="20"><ShoppingCart /></el-icon></el-badge><span>ตะกร้า</span></router-link>
    <router-link to="/#coupons" class="it"><el-icon :size="20"><Ticket /></el-icon><span>คูปอง</span></router-link>
    <a :href="lineUrl" target="_blank" rel="noopener" class="it"><el-icon :size="20"><ChatDotRound /></el-icon><span>LINE</span></a>
    <button class="it" @click="top"><el-icon :size="20"><Top /></el-icon><span>บนสุด</span></button>
  </div>
</template>

<style scoped>
.fb { position: fixed; right: 14px; top: 50%; transform: translateY(-50%); z-index: 90; background: #fff; border-radius: 14px; box-shadow: 0 6px 24px rgba(0,0,0,.1); padding: 6px; display: flex; flex-direction: column; gap: 2px; }
.it { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 56px; padding: 8px 0; border-radius: 10px; font-size: 11px; color: #555; border: 0; background: none; cursor: pointer; font-family: inherit; }
.it:hover { background: var(--grad); color: #fff; }
@media (max-width: 1440px) {
  .fb { top: auto; bottom: 20px; right: 12px; transform: none; padding: 4px; border-radius: 99px; }
  .it { width: 42px; height: 42px; padding: 0; justify-content: center; border-radius: 50%; }
  .it span { display: none; }
}
</style>
