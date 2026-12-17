<script setup>
// รูปสินค้า: ใช้รูปจริงถ้ามี ไม่งั้นใช้ภาพบรรจุภัณฑ์ที่ระบบวาด
import CandyArt from './CandyArt.vue';
defineProps({ p: { type: Object, required: true } });
</script>

<template>
  <div v-if="p.image" class="pimg"><img :src="p.image" :alt="p.name" loading="lazy" /></div>
  <CandyArt v-else :color1="p.color1" :color2="p.color2" :shape="p.shape" :seed="p.slug" :label="p.name" />
</template>

<style scoped>
.pimg { aspect-ratio: 4 / 3; display: grid; place-items: center; background: #fff; border-radius: 14px; overflow: hidden; }
.pimg img { width: 100%; height: 100%; object-fit: contain; display: block; }
</style>
