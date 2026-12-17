<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Search, ShoppingCart, Menu, Phone, ChatDotRound } from '@element-plus/icons-vue'
import { useCart } from '@/stores/cart'
import { useCatalog } from '@/stores/catalog'
import { shop } from '@/config/shop'

const cart = useCart()
const catalog = useCatalog()
const router = useRouter()
const route = useRoute()
const kw = ref('')
const drawer = ref(false)
const ac = ref()
const placeholder = window.innerWidth < 600 ? 'ค้นหาสินค้า' : 'ค้นหา แฟ้ม ปากกา กระดาษ A4 หรือรหัสสินค้า'

watch(() => route.query.q, (q) => (kw.value = q || ''), { immediate: true })

let picked = false
const go = (word) => {
  if (picked) { picked = false; return } // Enter ที่ใช้เลือกคำแนะนำ ไม่ต้องค้นหาซ้ำ
  if (typeof word === 'string') kw.value = word
  ac.value?.blur()
  router.push({ name: 'products', query: kw.value.trim() ? { q: kw.value.trim() } : {} })
}
const suggest = (q, cb) => {
  if (q.trim().length < 2) return cb([])
  cb(catalog.search({ q }).slice(0, 8).map((p) => ({ value: p.name, id: p.id })))
}
const pick = (it) => { picked = true; router.push({ name: 'product', params: { id: it.id } }) }
const onList = computed(() => route.name === 'products')
const menu = computed(() => catalog.categories)
</script>

<template>
  <header class="hdr">
    <div class="topbar hidden-xs-only">
      <div class="container tb-in">
        <span>ยินดีต้อนรับสู่ {{ shop.name }} — {{ shop.tagline }}</span>
        <span class="links">
          <span><el-icon><Phone /></el-icon> {{ shop.phone }}</span>
          <span><el-icon><ChatDotRound /></el-icon> LINE {{ shop.lineId }}</span>
          <span>{{ shop.hours }}</span>
        </span>
      </div>
    </div>

    <div class="container main">
      <button class="menu-btn hidden-sm-and-up" aria-label="หมวดหมู่" @click="drawer = true"><el-icon :size="22"><Menu /></el-icon></button>
      <router-link to="/" class="logo">
        <span class="mark display">ข</span>
        <span class="words"><b class="display">{{ shop.name }}</b><small class="hidden-xs-only">{{ shop.nameEn.toUpperCase() }} · STATIONERY &amp; OFFICE</small></span>
      </router-link>

      <div class="search-wrap">
        <div class="search">
          <el-autocomplete
            ref="ac" v-model="kw" class="ac" :fetch-suggestions="suggest" :trigger-on-focus="false"
            :placeholder="placeholder" clearable
            @select="pick" @keyup.enter="go"
          />
          <button class="go display" @click="go"><el-icon><Search /></el-icon><span class="hidden-xs-only">ค้นหา</span></button>
        </div>
        <div class="hot hidden-xs-only">
          <a v-for="(w, i) in shop.hotKeywords" :key="w" :class="{ hi: i === 0 }" @click="go(w)">{{ w }}</a>
        </div>
      </div>

      <router-link to="/cart" class="cart hidden-xs-only">
        <el-badge :value="cart.count" :hidden="!cart.count" :max="99"><el-icon :size="20"><ShoppingCart /></el-icon></el-badge>
        <span class="display">ตะกร้าสินค้า</span>
      </router-link>
    </div>

    <nav class="nav hidden-xs-only">
      <div class="container nav-in">
        <router-link :to="{ name: 'products' }" class="all display"><el-icon><Menu /></el-icon> หมวดหมู่ทั้งหมด</router-link>
        <router-link v-for="c in menu.slice(0, 6)" :key="c.slug" :to="{ name: 'products', query: { cat: c.slug } }" active-class="" exact-active-class="" :class="{ on: onList && route.query.cat === c.slug }">{{ c.name }}</router-link>
        <router-link :to="{ name: 'products', query: { sale: 1, sort: 'discount' } }" active-class="" exact-active-class="" class="sale" :class="{ on: onList && route.query.sale }">🔥 ลดแรง</router-link>
      </div>
    </nav>

    <el-drawer v-model="drawer" direction="ltr" size="80%" title="หมวดหมู่สินค้า">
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
.hdr { background: #fff; position: sticky; top: -31px; z-index: 100; box-shadow: 0 2px 10px rgba(0,0,0,.05); }
.topbar { background: #f5f5f5; color: #777; font-size: 12px; height: 31px; }
.tb-in { display: flex; justify-content: space-between; align-items: center; height: 100%; }
.links { display: flex; gap: 18px; } .links span { display: inline-flex; align-items: center; gap: 4px; }
.main { display: flex; align-items: center; gap: 28px; padding: 14px 16px 10px; }
.logo { display: flex; align-items: center; gap: 10px; flex: none; }
.mark { width: 46px; height: 46px; border-radius: 14px; background: var(--grad); color: #fff; display: grid; place-items: center; font-size: 28px; font-weight: 800; box-shadow: 0 6px 14px rgba(255, 80, 0, .35); transform: rotate(-6deg); }
.words { display: flex; flex-direction: column; line-height: 1.1; }
.words b { font-size: 30px; font-weight: 800; background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; }
.words small { font-size: 10px; letter-spacing: .12em; color: #999; margin-top: 3px; }
.search-wrap { flex: 1; min-width: 0; }
.search { display: flex; border: 2px solid var(--brand); border-radius: 99px; overflow: hidden; height: 44px; background: #fff; }
.ac { flex: 1; }
.ac :deep(.el-input__wrapper) { box-shadow: none !important; height: 40px; padding-left: 18px; background: transparent; font-size: 15px; }
.go { border: 0; background: var(--grad); color: #fff; padding: 0 26px; font-size: 16px; font-weight: 600; display: flex; align-items: center; gap: 6px; cursor: pointer; }
.hot { display: flex; gap: 14px; margin: 6px 0 0 18px; font-size: 12px; color: #888; white-space: nowrap; overflow: hidden; }
.hot a { cursor: pointer; } .hot a:hover, .hot a.hi { color: var(--brand); }
.cart { flex: none; display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 18px; border: 1px solid #ffd2c2; border-radius: 99px; color: var(--brand); background: #fff7f2; font-weight: 600; }
.cart:hover { background: var(--grad); color: #fff; border-color: transparent; }
.menu-btn { border: 0; background: none; padding: 4px; color: #333; }
.nav-in { display: flex; align-items: stretch; gap: 2px; overflow-x: auto; white-space: nowrap; }
.nav a { padding: 10px 13px; font-size: 15px; font-weight: 500; color: #333; border-bottom: 3px solid transparent; font-family: var(--font-display); }
.nav a:hover, .nav a.on { color: var(--brand); border-color: var(--brand); }
.nav a.all { width: 220px; flex: none; background: var(--grad); color: #fff; border-radius: 10px 10px 0 0; display: flex; align-items: center; gap: 8px; font-weight: 600; margin-right: 10px; border: 0; }
.nav a.sale { color: var(--brand-2); font-weight: 700; margin-left: auto; }
@media (max-width: 600px) {
  .hdr { top: 0; }
  .main { gap: 10px; padding: 10px 12px; }
  .mark { width: 34px; height: 34px; font-size: 20px; border-radius: 10px; }
  .words b { font-size: 20px; }
  .search { height: 38px; } .ac :deep(.el-input__wrapper) { height: 34px; padding-left: 12px; font-size: 14px; }
  .go { padding: 0 14px; }
}
</style>
