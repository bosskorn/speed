<script setup>
// ราคาแบบร้านจีน: สัญลักษณ์สกุลเงินเล็ก ตัวเลขใหญ่หนา
import { computed } from 'vue'
import { shop } from '@/config/shop'
const props = defineProps({ value: Number, old: Number, size: { type: String, default: 'md' } })
const int = computed(() => Math.floor(props.value).toLocaleString('th-TH'))
const dec = computed(() => { const d = Math.round((props.value % 1) * 100); return d ? '.' + String(d).padStart(2, '0') : '' })
</script>

<template>
  <span class="pt" :class="size">
    <span class="cur">{{ shop.currency }}</span><span class="int">{{ int }}</span><span v-if="dec" class="dec">{{ dec }}</span>
    <span v-if="old" class="old">{{ shop.currency }}{{ old.toLocaleString('th-TH') }}</span>
  </span>
</template>

<style scoped>
.pt { color: var(--price); font-family: var(--font-display); font-weight: 700; white-space: nowrap; line-height: 1; }
.cur { font-size: .62em; margin-right: 1px; }
.dec { font-size: .62em; }
.old { color: var(--text-3); text-decoration: line-through; font-weight: 400; font-size: 12px; margin-left: 6px; font-family: var(--font-body); }
.sm { font-size: 16px; } .md { font-size: 21px; } .lg { font-size: 36px; } .xl { font-size: 44px; }
</style>
