<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useApp } from './stores/app.js';
import ShopLayout from './layouts/ShopLayout.vue';
import AdminLayout from './layouts/AdminLayout.vue';
const route = useRoute();
const app = useApp();
const isAdmin = computed(() => route.path.startsWith('/admin'));
</script>

<template>
  <div v-if="!app.ready" class="boot">กำลังโหลด…</div>
  <component :is="isAdmin ? AdminLayout : ShopLayout" v-else>
    <router-view v-slot="{ Component }">
      <component :is="Component" :key="route.fullPath" />
    </router-view>
  </component>
</template>

<style>
.boot { display: grid; place-items: center; min-height: 100vh; color: var(--muted); }
</style>
