<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Search, Menu, ArrowLeft, HomeFilled } from '@element-plus/icons-vue'
import { useCatalog } from '@/stores/catalog'
import { shop } from '@/config/shop'

const catalog = useCatalog()
const router = useRouter()
const route = useRoute()
const kw = ref('')
const drawer = ref(false)
const ac = ref()

watch(() => route.query.q, (q) => (kw.value = q || ''), { immediate: true })

let picked = false
const go = (word) => {
  if (picked) { picked = false; return }
  if (typeof word === 'string') kw.value = word
  ac.value?.blur()
  router.push({ name: 'products', query: kw.value.trim() ? { q: kw.value.trim() } : {} })
}
const suggest = (q, cb) => {
  if (q.trim().length < 2) return cb([])
  cb(catalog.search({ q }).slice(0, 8).map((p) => ({ value: p.name, id: p.id })))
}
const pick = (it) => { picked = true; router.push({ name: 'product', params: { id: it.id } }) }
const onHome = computed(() => route.name === 'home')
const onList = computed(() => route.name === 'products')
const isBrowse = computed(() => onHome.value || onList.value)
const pageTitle = computed(() => ({
  product: 'รายละเอียดสินค้า',
  cart: 'ตะกร้าสินค้า',
  checkout: 'ยืนยันคำสั่งซื้อ',
  order: 'รายละเอียดออเดอร์',
  account: 'บัญชีสมาชิก',
  live: 'ไลฟ์สด & วิดีโอช้อปปิ้ง',
}[route.name] || shop.nameTh))
const goBack = () => (window.history.length > 1 ? router.back() : router.push('/'))
const menu = computed(() => catalog.categories)
</script>

<template>
  <header class="hdr">
    <template v-if="isBrowse">
      <div class="top-row">
        <router-link to="/" class="logo" aria-label="หน้าแรก">
          <img src="/icon.svg" alt="BuddyTook" class="mark-img" />
          <span class="bnames">
            <span class="bname display">{{ shop.nameTh }}</span>
            <span class="bsub">BUDDYTOOK</span>
          </span>
        </router-link>

        <div class="search">
          <el-icon class="s-ic"><Search /></el-icon>
          <el-autocomplete
            ref="ac" v-model="kw" class="ac" :fetch-suggestions="suggest" :trigger-on-focus="false"
            placeholder="ค้นหา แฟ้ม ปากกา กระดาษ A4..." clearable
            @select="pick" @keyup.enter="go"
          />
          <button class="go display" @click="go">ค้นหา</button>
        </div>

        <button class="menu-btn" aria-label="หมวดหมู่ทั้งหมด" @click="drawer = true">
          <el-icon :size="20"><Menu /></el-icon>
        </button>
      </div>

      <nav class="tabs" aria-label="หมวดหมู่ยอดนิยม">
        <router-link to="/" class="tab" :class="{ on: onHome }">หน้าแรก</router-link>
        <router-link
          v-for="c in menu.slice(0, 7)" :key="c.slug"
          :to="{ name: 'products', query: { cat: c.slug } }"
          class="tab"
          :class="{ on: onList && route.query.cat === c.slug }"
        >{{ c.name.split(' / ')[0].split(' และ')[0] }}</router-link>
        <router-link
          :to="{ name: 'products', query: { sale: 1, sort: 'discount' } }"
          class="tab sale"
          :class="{ on: onList && route.query.sale }"
        >🔥 ลดแรง</router-link>
      </nav>
    </template>

    <!-- แถบหัวหน้าย่อยแบบแอป Pinduoduo (ซ่อนแท็บหมวดหมู่เมื่ออยู่หน้าสินค้า/ตะกร้า/สั่งซื้อ/บัญชี) -->
    <div v-else class="sub-bar">
      <button class="sb-btn" aria-label="ย้อนกลับ" @click="goBack"><el-icon :size="20"><ArrowLeft /></el-icon></button>
      <span class="sb-title display">{{ pageTitle }}</span>
      <router-link to="/" class="sb-btn" aria-label="หน้าแรก"><el-icon :size="19"><HomeFilled /></el-icon></router-link>
    </div>

    <el-drawer v-model="drawer" direction="ltr" size="82%" title="หมวดหมู่สินค้าทั้งหมด">
      <el-menu router @select="drawer = false">
        <el-menu-item index="/products">สินค้าทั้งหมด</el-menu-item>
        <el-sub-menu v-for="c in menu" :key="c.slug" :index="c.slug">
          <template #title>{{ c.name }}</template>
          <el-menu-item :index="`/products?cat=${c.slug}`">ทั้งหมดใน{{ c.name }}</el-menu-item>
          <el-menu-item v-for="s in c.children" :key="s.slug" :index="`/products?cat=${c.slug}&sub=${s.slug.split('/')[1]}`">{{ s.name }}</el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-drawer>
  </header>
</template>

<style scoped>
.hdr {
  background: var(--grad);
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 2px 10px rgba(22, 93, 255, .18);
  padding-top: env(safe-area-inset-top);
}
.top-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px 6px;
}
.logo {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
  color: #fff;
}
.mark-img {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, .18);
  flex: none;
}
.bnames {
  display: flex;
  flex-direction: column;
  line-height: 1.05;
}
.bname {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -.01em;
}
.bsub {
  font-size: 8.5px;
  font-weight: 600;
  letter-spacing: .08em;
  opacity: .88;
}
.search {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 99px;
  height: 34px;
  padding: 0 3px 0 10px;
}
.s-ic { color: #999; font-size: 15px; flex: none; }
.ac { flex: 1; min-width: 0; }
.ac :deep(.el-input__wrapper) {
  box-shadow: none !important;
  height: 32px;
  padding: 0 6px;
  background: transparent;
  font-size: 13px;
}
.go {
  border: 0;
  background: var(--grad);
  color: #fff;
  height: 28px;
  padding: 0 11px;
  border-radius: 99px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  flex: none;
}
.menu-btn {
  border: 0;
  background: rgba(255, 255, 255, .18);
  color: #fff;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  cursor: pointer;
  flex: none;
}

.tabs {
  display: flex;
  align-items: center;
  gap: 2px;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 0 8px;
  background: #fff;
  border-bottom: 1px solid var(--line);
}
.tabs::-webkit-scrollbar { display: none; }
.tab {
  flex: none;
  padding: 8px 10px;
  font-size: 13px;
  color: var(--text-2);
  font-family: var(--font-display);
  font-weight: 500;
  position: relative;
  white-space: nowrap;
}
.tab.on {
  color: var(--brand);
  font-weight: 700;
}
.tab.on::after {
  content: '';
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 0;
  height: 2.5px;
  border-radius: 99px;
  background: var(--brand);
}
.tab.sale { color: #f53f3f; font-weight: 600; }

.sub-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 46px;
  padding: 0 8px;
  color: #fff;
}
.sb-btn {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, .14);
  color: #fff;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.sb-title {
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: .01em;
}
</style>
