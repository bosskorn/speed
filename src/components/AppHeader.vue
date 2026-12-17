<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Search, ShoppingCart, Phone, Menu } from '@element-plus/icons-vue'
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

watch(() => route.query.q, (q) => (kw.value = q || ''), { immediate: true })

let picked = false
const go = () => {
  if (picked) { picked = false; return } // Enter ที่ใช้เลือกคำแนะนำ ไม่ต้องค้นหาซ้ำ
  ac.value?.blur()
  router.push({ name: 'products', query: kw.value.trim() ? { q: kw.value.trim() } : {} })
}

// คำแนะนำระหว่างพิมพ์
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
    <div class="topbar">
      <div class="container topbar-in">
        <span>{{ shop.tagline }}</span>
        <span class="hidden-xs-only"><el-icon><Phone /></el-icon> {{ shop.phone }} · LINE {{ shop.lineId }}</span>
      </div>
    </div>
    <div class="container main">
      <el-button class="hidden-sm-and-up" :icon="Menu" circle @click="drawer = true" />
      <router-link to="/" class="logo">🖇️ <b>{{ shop.name }}</b></router-link>

      <el-autocomplete
        ref="ac" v-model="kw" class="search" :fetch-suggestions="suggest" :trigger-on-focus="false"
        placeholder="ค้นหาสินค้า เช่น แฟ้ม ปากกา กระดาษ A4 หรือรหัสสินค้า" clearable
        @select="pick" @keyup.enter="go"
      >
        <template #append><el-button :icon="Search" @click="go" /></template>
      </el-autocomplete>

      <router-link to="/cart">
        <el-badge :value="cart.count" :hidden="!cart.count" :max="99">
          <el-button type="primary" :icon="ShoppingCart" round><span class="hidden-xs-only">ตะกร้า</span></el-button>
        </el-badge>
      </router-link>
    </div>

    <nav class="nav hidden-xs-only">
      <div class="container nav-in">
        <router-link :to="{ name: 'products' }" active-class="" exact-active-class="" :class="{ on: onList && !route.query.cat && !route.query.sale }">สินค้าทั้งหมด</router-link>
        <router-link v-for="c in menu" :key="c.slug" :to="{ name: 'products', query: { cat: c.slug } }" active-class="" exact-active-class="" :class="{ on: onList && route.query.cat === c.slug }">{{ c.name }}</router-link>
        <router-link :to="{ name: 'products', query: { sale: 1, sort: 'discount' } }" active-class="" exact-active-class="" class="sale" :class="{ on: onList && route.query.sale }">🔥 ลดราคา</router-link>
      </div>
    </nav>

    <el-drawer v-model="drawer" direction="ltr" size="78%" title="หมวดหมู่สินค้า">
      <el-menu @select="drawer = false" router>
        <el-menu-item :index="'/products'">สินค้าทั้งหมด</el-menu-item>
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
.hdr { background: #fff; position: sticky; top: 0; z-index: 100; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
.topbar { background: var(--el-color-primary); color: #fff; font-size: 13px; }
.topbar-in { display: flex; justify-content: space-between; padding: 6px 16px; }
.main { display: flex; align-items: center; gap: 14px; padding: 12px 16px; }
.logo { font-size: 22px; white-space: nowrap; color: var(--el-color-primary); }
.search { flex: 1; }
.nav { border-top: 1px solid #eef0f3; }
.nav-in { display: flex; gap: 4px; overflow-x: auto; white-space: nowrap; }
.nav a { padding: 10px 12px; font-size: 14px; border-bottom: 2px solid transparent; }
.nav a:hover, .nav a.on { color: var(--el-color-primary); border-color: var(--el-color-primary); }
.nav a.sale { color: var(--price); font-weight: 600; margin-left: auto; }
</style>
