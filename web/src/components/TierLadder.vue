<script setup>
import { computed } from 'vue';
import { User } from '@element-plus/icons-vue';
import { baht, pct } from '../utils.js';
const props = defineProps({ tiers: Array, size: { type: Number, default: 0 } });
const base = computed(() => props.tiers[0].price);
const reached = (t) => props.size >= t.min && props.size > 0;
const nextIdx = computed(() => props.tiers.findIndex((t) => t.min > props.size));
</script>

<template>
  <div class="ladder">
    <div v-for="(t, i) in tiers" :key="t.min" class="step" :class="{ on: reached(t), next: i === nextIdx }">
      <div class="people"><el-icon><User /></el-icon> {{ t.min }} คน{{ i === tiers.length - 1 ? '+' : '' }}</div>
      <div class="price">{{ baht(t.price) }}</div>
      <div class="off">{{ i === 0 ? 'ราคาปกติ' : `ลด ${pct(base, t.price)}%` }}</div>
    </div>
  </div>
</template>

<style scoped>
.ladder { display: grid; grid-template-columns: repeat(auto-fit, minmax(76px, 1fr)); gap: 8px; }
.step { background: #fff; border: 2px dashed var(--line-strong); border-radius: 16px; padding: 10px 6px; text-align: center; transition: .25s; position: relative; }
.step .people { font-size: 12px; color: var(--muted); display: flex; align-items: center; justify-content: center; gap: 3px; font-weight: 500; }
.step .price { font-size: 20px; font-weight: 800; color: var(--ink); line-height: 1.3; }
.step .off { font-size: 11px; color: var(--muted); }
.step.on { background: linear-gradient(135deg, var(--pink), var(--grape)); border: 2px solid transparent; color: #fff; box-shadow: 0 6px 16px rgba(255, 61, 129, .3); }
.step.on .people, .step.on .price, .step.on .off { color: #fff; }
.step.next { border-color: var(--pink); border-style: solid; animation: pulse 1.6s infinite; }
@keyframes pulse { 50% { box-shadow: 0 0 0 5px rgba(255, 61, 129, .15); } }
</style>
