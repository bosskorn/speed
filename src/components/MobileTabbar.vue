<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { HomeFilled, Menu, VideoCamera, ShoppingCart, User } from '@element-plus/icons-vue'
import { useCart } from '@/stores/cart'

const cart = useCart()
const route = useRoute()
const onCats = computed(() => route.name === 'products')
</script>

<template>
  <nav class="tb" aria-label="เมนูหลักด้านล่าง">
    <router-link to="/" class="it" exact-active-class="on">
      <el-icon :size="21"><HomeFilled /></el-icon>
      <span>หน้าแรก</span>
    </router-link>
    <router-link to="/products" class="it" :class="{ on: onCats }">
      <el-icon :size="21"><Menu /></el-icon>
      <span>หมวดหมู่</span>
    </router-link>
    <router-link to="/live" class="it" active-class="on">
      <el-icon :size="21"><VideoCamera /></el-icon>
      <span>ไลฟ์/วิดีโอ</span>
    </router-link>
    <router-link to="/cart" class="it" active-class="on">
      <el-badge :value="cart.count" :hidden="!cart.count" :max="99">
        <el-icon :size="21"><ShoppingCart /></el-icon>
      </el-badge>
      <span>ตะกร้า</span>
    </router-link>
    <router-link to="/account" class="it" active-class="on">
      <el-icon :size="21"><User /></el-icon>
      <span>บัญชี</span>
    </router-link>
  </nav>
</template>

<style scoped>
.tb {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--app-maxw);
  z-index: 120;
  background: rgba(255, 255, 255, .97);
  backdrop-filter: blur(8px);
  display: flex;
  border-top: 1px solid var(--line);
  padding-bottom: env(safe-area-inset-bottom);
  box-shadow: 0 -2px 10px rgba(0, 0, 0, .05);
}
.it {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 0 5px;
  font-size: 10.5px;
  color: #666;
  font-family: var(--font-display);
}
.it.on { color: var(--brand); font-weight: 600; }
</style>
