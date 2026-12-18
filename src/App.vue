<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCatalog } from '@/stores/catalog'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import MobileTabbar from '@/components/MobileTabbar.vue'

const catalog = useCatalog()
const route = useRoute()
const router = useRouter()
const fontsReady = ref(false)
const navigating = ref(false)

router.beforeEach(() => { navigating.value = true })
router.afterEach(() => { setTimeout(() => { navigating.value = false }, 180) })

onMounted(async () => {
  const fontWait = document.fonts?.ready
    ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 300))])
    : Promise.resolve()
  await Promise.all([fontWait, catalog.load()])
  fontsReady.value = true
})
</script>

<template>
  <div class="app-shell" :class="{ 'fonts-ready': fontsReady }">
    <div v-if="navigating" class="top-loader" />
    <AppHeader />

    <!-- App Splash / Shimmer Loading (เหมือนเปิดแอปมือถือจริง) -->
    <main v-if="!catalog.loaded && !catalog.error" class="page splash-page">
      <div class="splash-brand">
        <img src="/icon.svg" alt="BuddyTook" class="sp-logo" />
        <b class="display">บัดดี้ถูก · BuddyTook</b>
        <small class="muted">กำลังเตรียมสินค้าและโปรโมชัน...</small>
      </div>
      <div class="sk-banner shimmer" />
      <div class="sk-icons">
        <span v-for="i in 10" :key="i" class="sk-ic shimmer" />
      </div>
      <div class="sk-grid">
        <div v-for="i in 4" :key="i" class="sk-card">
          <div class="sk-img shimmer" />
          <div class="sk-line shimmer" />
          <div class="sk-line short shimmer" />
        </div>
      </div>
    </main>

    <main v-else class="page">
      <div v-if="catalog.error" class="err-box">
        <el-alert :title="catalog.error" type="error" show-icon :closable="false" />
        <el-button type="primary" round size="small" @click="catalog.reload()">ลองโหลดใหม่</el-button>
      </div>
      <router-view v-else v-slot="{ Component }">
        <Transition name="app-fade" mode="out-in">
          <component :is="Component" :key="route.path" />
        </Transition>
      </router-view>
    </main>
    <AppFooter v-if="route.name === 'home' && catalog.loaded" />
    <MobileTabbar v-if="route.name !== 'product' && route.name !== 'checkout'" />
  </div>
</template>

<style scoped>
.app-shell { opacity: 0.99; transition: opacity .12s ease-out; position: relative; }
.app-shell.fonts-ready { opacity: 1; }
.top-loader {
  position: fixed; top: 0; left: 50%; transform: translateX(-50%);
  width: 100%; max-width: var(--app-maxw); height: 3px; z-index: 300;
  background: linear-gradient(90deg, #ffca28, #ff5000, #165dff);
  background-size: 200% 100%; animation: barMove .6s linear infinite;
}
@keyframes barMove { 0% { background-position: 0% 0; } 100% { background-position: 200% 0; } }

.splash-page { display: flex; flex-direction: column; gap: 10px; }
.splash-brand { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 14px 0 6px; }
.sp-logo { width: 52px; height: 52px; border-radius: 14px; animation: pulse 1.2s ease-in-out infinite; box-shadow: 0 6px 16px rgba(22, 93, 255, .2); }
@keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
.splash-brand b { font-size: 15px; color: var(--brand); }
.splash-brand small { font-size: 11.5px; }

.shimmer {
  background: linear-gradient(90deg, #eceef2 25%, #f6f7f9 50%, #eceef2 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s infinite linear;
}
@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

.sk-banner { height: 138px; border-radius: var(--radius); }
.sk-icons { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; background: #fff; border-radius: var(--radius); padding: 12px; justify-items: center; }
.sk-ic { width: 38px; height: 38px; border-radius: 12px; }
.sk-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.sk-card { background: #fff; border-radius: var(--radius); padding: 8px; display: flex; flex-direction: column; gap: 6px; }
.sk-img { aspect-ratio: 1; border-radius: 8px; }
.sk-line { height: 12px; border-radius: 6px; }
.sk-line.short { width: 60%; }

.err-box { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 12px 0; }
.app-fade-enter-active, .app-fade-leave-active { transition: opacity .12s ease, transform .12s ease; }
.app-fade-enter-from { opacity: 0; transform: translateY(4px); }
.app-fade-leave-to { opacity: 0; }
</style>
