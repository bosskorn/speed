<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
const props = defineProps({ until: Number });
const now = ref(Date.now());
let t;
onMounted(() => { t = setInterval(() => { now.value = Date.now(); }, 1000); });
onUnmounted(() => clearInterval(t));
const text = computed(() => {
  let s = Math.max(0, Math.floor((props.until - now.value) / 1000));
  const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
  return [h, m, s].map((x) => String(x).padStart(2, '0')).join(':');
});
</script>
<template><span class="cd">{{ text }}</span></template>
<style scoped>.cd { font-variant-numeric: tabular-nums; font-weight: 700; }</style>
