<script setup>
import { onMounted } from 'vue'
import { useCatalog } from '@/stores/catalog'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'

const catalog = useCatalog()
onMounted(() => catalog.load())
</script>

<template>
  <AppHeader />
  <main class="container page">
    <el-alert v-if="catalog.error" :title="catalog.error" type="error" show-icon :closable="false" />
    <router-view v-else />
  </main>
  <AppFooter />
</template>
