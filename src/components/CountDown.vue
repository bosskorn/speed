<script setup>
// นับถอยหลังถึงเที่ยงคืน (เวลาที่ "ดีลวันนี้" สลับชุดใหม่จริง)
import { onMounted, onUnmounted, ref } from 'vue'
const left = ref([0, 0, 0])
let t
const tick = () => {
  const now = new Date(); const end = new Date(now); end.setHours(24, 0, 0, 0)
  const s = Math.max(0, Math.floor((end - now) / 1000))
  left.value = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
}
onMounted(() => { tick(); t = setInterval(tick, 1000) })
onUnmounted(() => clearInterval(t))
const pad = (n) => String(n).padStart(2, '0')
</script>

<template>
  <span class="cd"><b>{{ pad(left[0]) }}</b>:<b>{{ pad(left[1]) }}</b>:<b>{{ pad(left[2]) }}</b></span>
</template>

<style scoped>
.cd { display: inline-flex; align-items: center; gap: 3px; font-family: var(--font-display); font-weight: 700; color: #fff; }
b { background: #1f1f1f; color: #fff; border-radius: 4px; padding: 2px 5px; min-width: 26px; text-align: center; font-size: 14px; }
</style>
