<script setup>
// ภาพบรรจุภัณฑ์ลูกอมแบบ SVG (สร้างจากสีของสินค้า ไม่ต้องมีไฟล์รูป)
import { computed } from 'vue';
const props = defineProps({
  color1: { type: String, default: '#ff3d81' },
  color2: { type: String, default: '#7c3aed' },
  shape: { type: String, default: 'pouch' },
  label: { type: String, default: '' },
  seed: { type: String, default: 'jsb' },
});
let uid = 0;
const id = `c${++uid}${Math.random().toString(36).slice(2, 6)}`;
const hash = computed(() => [...props.seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));
const pieces = computed(() => {
  const out = []; let h = hash.value;
  const r = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
  const palette = [props.color1, props.color2, '#ffd23f', '#2ee6a6', '#ffffff'];
  for (let i = 0; i < 9; i++) out.push({ x: 14 + r() * 172, y: 150 + r() * 36, r: 5 + r() * 5, c: palette[Math.floor(r() * palette.length)], rot: r() * 180 });
  return out;
});
const zig = (y, x0, x1, dir) => {
  let d = ''; const step = 8; let up = false;
  if (dir > 0) for (let x = x0; x <= x1; x += step) { d += ` L${x} ${y + (up ? -7 : 0)}`; up = !up; }
  else for (let x = x1; x >= x0; x -= step) { d += ` L${x} ${y + (up ? 7 : 0)}`; up = !up; }
  return d;
};
const pouchPath = computed(() => `M48 30${zig(30, 48, 152, 1)} Q166 100 152 168${zig(168, 48, 152, -1)} Q34 100 48 30 Z`);
</script>

<template>
  <svg viewBox="0 0 200 200" role="img" :aria-label="label || 'ลูกอม JSB'" class="candy-art">
    <defs>
      <linearGradient :id="`${id}g`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" :stop-color="color1" /><stop offset="1" :stop-color="color2" />
      </linearGradient>
      <radialGradient :id="`${id}s`" cx=".3" cy=".25" r=".8">
        <stop offset="0" stop-color="#fff" stop-opacity=".75" /><stop offset=".5" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="100" cy="186" rx="64" ry="7" fill="#1b1035" opacity=".12" />

    <!-- pouch -->
    <g v-if="shape === 'pouch'">
      <path :d="pouchPath" :fill="`url(#${id}g)`" />
      <path :d="pouchPath" :fill="`url(#${id}s)`" />
      <path d="M60 52 Q56 100 62 150" stroke="#fff" stroke-opacity=".35" stroke-width="5" fill="none" stroke-linecap="round" />
      <ellipse cx="100" cy="96" rx="34" ry="30" fill="#fff" />
      <text x="100" y="98" text-anchor="middle" font-family="Prompt, sans-serif" font-weight="800" font-size="24" :fill="color2">JSB</text>
      <text x="100" y="114" text-anchor="middle" font-family="Prompt, sans-serif" font-weight="600" font-size="9" fill="#1b1035">CANDY</text>
    </g>

    <!-- jar -->
    <g v-else-if="shape === 'jar'">
      <rect x="62" y="22" width="76" height="22" rx="8" :fill="color2" />
      <rect x="66" y="26" width="68" height="5" rx="2.5" fill="#fff" opacity=".35" />
      <path d="M58 46 H142 Q156 60 156 90 V152 Q156 172 136 172 H64 Q44 172 44 152 V90 Q44 60 58 46Z" :fill="`url(#${id}g)`" opacity=".92" />
      <path d="M58 46 H142 Q156 60 156 90 V152 Q156 172 136 172 H64 Q44 172 44 152 V90 Q44 60 58 46Z" :fill="`url(#${id}s)`" />
      <rect x="62" y="84" width="76" height="46" rx="10" fill="#fff" />
      <text x="100" y="112" text-anchor="middle" font-family="Prompt, sans-serif" font-weight="800" font-size="22" :fill="color2">JSB</text>
      <text x="100" y="124" text-anchor="middle" font-family="Prompt, sans-serif" font-weight="600" font-size="8" fill="#1b1035">CANDY</text>
    </g>

    <!-- wrapped candy -->
    <g v-else-if="shape === 'wrap'">
      <path d="M18 100 L58 76 V124 Z" :fill="color2" /><path d="M182 100 L142 76 V124 Z" :fill="color2" />
      <path d="M18 100 L58 88 M18 100 L58 112 M182 100 L142 88 M182 100 L142 112" stroke="#fff" stroke-opacity=".5" stroke-width="2" />
      <ellipse cx="100" cy="100" rx="58" ry="48" :fill="`url(#${id}g)`" />
      <ellipse cx="100" cy="100" rx="58" ry="48" :fill="`url(#${id}s)`" />
      <path d="M62 78 Q100 60 138 78" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" />
      <text x="100" y="108" text-anchor="middle" font-family="Prompt, sans-serif" font-weight="800" font-size="26" fill="#fff">JSB</text>
    </g>

    <!-- box -->
    <g v-else>
      <path d="M30 70 L100 46 L170 70 L100 94Z" :fill="color2" />
      <path d="M30 70 L100 94 V176 L30 150Z" :fill="`url(#${id}g)`" />
      <path d="M170 70 L100 94 V176 L170 150Z" :fill="color1" />
      <path d="M30 70 L100 94 V176 L30 150Z" :fill="`url(#${id}s)`" />
      <path d="M70 58 L140 82" stroke="#fff" stroke-opacity=".5" stroke-width="3" />
      <rect x="44" y="104" width="44" height="30" rx="6" fill="#fff" transform="skewY(18)" />
      <text x="66" y="154" text-anchor="middle" font-family="Prompt, sans-serif" font-weight="800" font-size="14" :fill="color2" transform="skewY(18) translate(0 -26)">JSB</text>
    </g>

    <g v-for="(p, i) in pieces" :key="i" :transform="`rotate(${p.rot} ${p.x} ${p.y})`">
      <ellipse :cx="p.x" :cy="p.y" :rx="p.r * 1.25" :ry="p.r" :fill="p.c" stroke="#1b1035" stroke-opacity=".08" />
      <ellipse :cx="p.x - p.r * .35" :cy="p.y - p.r * .35" :rx="p.r * .4" :ry="p.r * .25" fill="#fff" opacity=".7" />
    </g>
  </svg>
</template>

<style scoped>
.candy-art { width: 100%; height: auto; display: block; filter: drop-shadow(0 8px 14px rgba(27, 16, 53, .12)); }
</style>
