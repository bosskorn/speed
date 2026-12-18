<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useCatalog } from '@/stores/catalog'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import MobileTabbar from '@/components/MobileTabbar.vue'

const catalog = useCatalog()
const route = useRoute()
const fontsReady = ref(false)

onMounted(async () => {
  // รอฟอนต์ไทยพร้อม (สูงสุด 300ms) ควบคู่กับการโหลดข้อมูล เพื่อไม่ให้ฟอนต์กระพริบหรือเพี้ยนตอนรีเฟรช
  const fontWait = document.fonts?.ready
    ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 300))])
    : Promise.resolve()
  await Promise.all([fontWait, catalog.load()])
  fontsReady.value = true
})
</script>

<template>
  <div class="app-shell" :class="{ 'fonts-ready': fontsReady }">
    <AppHeader />
    <main class="page">
      <div v-if="catalog.error" class="err-box">
        <el-alert :title="catalog.error" type="error" show-icon :closable="false" />
        <el-button type="primary" round size="small" @click="catalog.reload()">ลองโหลดใหม่</el-button>
      </div>
      <router-view v-else />
    </main>
    <AppFooter />
    <MobileTabbar v-if="route.name !== 'product'" />
  </div>
</template>

<style scoped>
.app-shell { opacity: 0.99; transition: opacity .12s ease-out; }
.app-shell.fonts-ready { opacity: 1; }
.err-box { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 12px 0; }
</style>
