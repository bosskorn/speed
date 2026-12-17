<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { get, listen } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht, pct } from '../../utils.js';
import CandyArt from '../../components/CandyArt.vue';
import TierLadder from '../../components/TierLadder.vue';
import Countdown from '../../components/Countdown.vue';
import ShareBox from '../../components/ShareBox.vue';

const route = useRoute(); const router = useRouter(); const app = useApp();
const g = ref(null); const missing = ref(false); let stop;
async function load() { try { const prev = g.value?.size; g.value = await get(`/groups/${route.params.code}`); if (prev && g.value.size > prev) ElMessage.success(`มีคนเข้ากลุ่มเพิ่ม! ตอนนี้ ${g.value.size} คน`); } catch { missing.value = true; } }
onMounted(() => { load(); stop = listen(`/groups/${route.params.code}/stream`, { group: load }); });
onUnmounted(() => stop?.());
const open = computed(() => g.value?.status === 'open' && g.value.expires_at > Date.now());
const url = computed(() => `${location.origin}/g/${g.value.code}${app.ref ? `?ref=${app.ref}` : ''}`);
const nextPrice = computed(() => g.value.product.tiers.find((t) => t.min === g.value.size + 1)?.price ?? g.value.price_now);
const progress = computed(() => { const t = g.value.product.tiers; const top = t[t.length - 1].min; return Math.min(100, Math.round((g.value.size / top) * 100)); });
function join() { router.push({ path: '/checkout', query: { p: g.value.product.slug, mode: 'join', g: g.value.code, qty: 1 } }); }
</script>

<template>
  <div class="container page-pad">
    <el-skeleton v-if="!g && !missing" :rows="8" animated />
    <el-result v-else-if="missing" icon="warning" title="ไม่พบกลุ่มนี้" sub-title="ลิงก์อาจผิดหรือกลุ่มยังไม่เปิด"><template #extra><el-button type="primary" @click="router.push('/')">ดูสินค้า</el-button></template></el-result>
    <template v-else>
      <div class="hero card" :style="{ background: `linear-gradient(135deg, ${g.product.color1}22, ${g.product.color2}26)` }">
        <div class="art"><CandyArt :color1="g.product.color1" :color2="g.product.color2" :shape="g.product.shape" :seed="g.product.slug" /></div>
        <div class="info">
          <el-tag :type="open ? 'success' : 'info'" round effect="dark">{{ open ? 'กลุ่มกำลังเปิด' : 'กลุ่มปิดแล้ว' }}</el-tag>
          <h1>{{ g.product.name }}</h1>
          <div class="big"><span class="p">{{ baht(g.price_now) }}</span><span class="muted"> /ชิ้น · ลด {{ pct(g.product.price, g.price_now) }}%</span></div>
          <div class="who"><b>{{ g.size }}</b> คนในกลุ่ม<span v-if="open"> · เหลือเวลา <Countdown :until="g.expires_at" /></span></div>
          <el-progress :percentage="progress" :stroke-width="14" :show-text="false" color="#d6245c" />
          <p v-if="g.next_tier && open" class="need">อีก <b>{{ g.next_tier.need }}</b> คน ราคาลดเหลือ <b>{{ baht(g.next_tier.price) }}</b></p>
          <p v-else-if="open" class="need">ราคาถึงขั้นต่ำสุดแล้ว 🎉</p>
        </div>
      </div>

      <div class="card" style="margin-top: 16px"><TierLadder :tiers="g.product.tiers" :size="g.size" /></div>

      <el-row :gutter="16" style="margin-top: 16px">
        <el-col :xs="24" :md="12" style="margin-bottom: 16px">
          <div class="card cta">
            <template v-if="open">
              <h3>เข้าร่วมกลุ่มนี้</h3>
              <p class="muted">คุณจะจ่ายที่ {{ baht(nextPrice) }}/ชิ้น และได้รับเงินส่วนต่างคืนเข้ากระเป๋าอัตโนมัติเมื่อราคากลุ่มลดลง</p>
              <el-button type="primary" size="large" round style="width: 100%; height: 48px" @click="join">เข้าร่วมกลุ่ม</el-button>
            </template>
            <template v-else>
              <h3>กลุ่มนี้ปิดรับแล้ว</h3><p class="muted">เปิดกลุ่มใหม่ของคุณเองแล้วชวนเพื่อนได้เลย</p>
              <el-button type="primary" size="large" round style="width: 100%" @click="router.push(`/p/${g.product.slug}`)">เปิดกลุ่มใหม่</el-button>
            </template>
          </div>
        </el-col>
        <el-col :xs="24" :md="12" style="margin-bottom: 16px">
          <div class="card"><ShareBox :url="url" :text="`มาร่วมซื้อ ${g.product.name} ด้วยกัน ยิ่งคนเยอะยิ่งถูก!`" title="ชวนเพื่อนเข้ากลุ่ม" /></div>
        </el-col>
      </el-row>

      <div class="card"><b>สมาชิกในกลุ่ม ({{ g.members.length }})</b>
        <div class="members"><el-tag v-for="(m, i) in g.members" :key="i" round effect="plain">{{ m.name }}</el-tag></div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.hero { display: grid; grid-template-columns: 260px 1fr; gap: 24px; align-items: center; }
h1 { margin: 10px 0; font-size: 28px; font-weight: 800; } .p { font-size: 40px; font-weight: 800; color: var(--pink); }
.who { margin: 8px 0 10px; } .need { margin: 10px 0 0; color: var(--pink-dark); font-weight: 500; }
.members { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; } h3 { margin: 0 0 6px; }
@media (max-width: 640px) { .hero { grid-template-columns: 1fr; } .art { max-width: 200px; margin: 0 auto; } h1 { font-size: 22px; } .p { font-size: 32px; } }
</style>
