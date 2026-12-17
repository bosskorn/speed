<script setup>
import { computed } from 'vue';
import ProductImage from './ProductImage.vue';
import { baht, pct } from '../utils.js';
const props = defineProps({ p: Object });
const best = computed(() => props.p.tiers[props.p.tiers.length - 1]);
</script>

<template>
  <router-link :to="`/p/${p.slug}`" class="pcard">
    <div class="art" :style="{ background: `linear-gradient(160deg, ${p.color1}22, ${p.color2}22)` }">
      <el-tag v-if="best.price < p.price" class="badge" type="danger" effect="dark" round>ลดสูงสุด {{ pct(p.price, best.price) }}%</el-tag>
      <el-tag v-else-if="p.is_new" class="badge" effect="dark" round>สินค้าใหม่</el-tag>
      <ProductImage :p="p" />
    </div>
    <div class="info">
      <div class="name">{{ p.name }}</div>
      <div class="tag">{{ p.tagline }}</div>
      <div class="prices">
        <span class="now">{{ baht(best.price) }}</span>
        <span class="was">{{ baht(p.price) }}</span>
        <span class="unit">/ {{ p.unit }}<template v-if="p.weight_g"> · {{ p.weight_g }}g</template></span>
      </div>
      <div class="hint">ซื้อกลุ่ม {{ best.min }} คน</div>
      <el-tag v-if="p.stock < 1" type="info" size="small">หมดชั่วคราว</el-tag>
    </div>
  </router-link>
</template>

<style scoped>
.pcard { display: block; background: #fff; border-radius: 24px; overflow: hidden; border: 1px solid var(--line); transition: transform .2s, box-shadow .2s; color: inherit; text-decoration: none; height: 100%; }
.pcard:hover { transform: translateY(-4px); box-shadow: 0 14px 30px rgba(168, 23, 74, .16); }
.art { padding: 20px 22px 8px; position: relative; }
.badge { position: absolute; top: 12px; left: 12px; font-weight: 600; z-index: 1; }
.info { padding: 12px 16px 18px; }
.name { font-weight: 700; font-size: 16px; line-height: 1.35; }
.tag { color: var(--muted); font-size: 13px; margin: 2px 0 8px; min-height: 18px; }
.prices { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.now { font-size: 22px; font-weight: 800; color: var(--pink); }
.was { text-decoration: line-through; color: var(--muted); font-size: 13px; }
.unit { color: var(--muted); font-size: 12px; }
.hint { font-size: 12px; color: var(--pink-dark); font-weight: 500; margin-top: 2px; }
@media (max-width: 600px) { .art { padding: 14px 12px 4px; } .info { padding: 8px 12px 14px; } .name { font-size: 14px; } .now { font-size: 18px; } }
</style>
