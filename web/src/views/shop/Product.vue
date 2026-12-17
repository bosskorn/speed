<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { get } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht, pct } from '../../utils.js';
import ProductImage from '../../components/ProductImage.vue';
import TierLadder from '../../components/TierLadder.vue';
import Countdown from '../../components/Countdown.vue';
import ShareBox from '../../components/ShareBox.vue';

const route = useRoute(); const router = useRouter(); const app = useApp();
const data = ref(null); const qty = ref(1); const missing = ref(false);
onMounted(async () => { try { data.value = await get(`/products/${route.params.slug}`); } catch { missing.value = true; } });
const p = computed(() => data.value?.product);
const best = computed(() => p.value?.tiers[p.value.tiers.length - 1]);
const maxQty = computed(() => Math.min(app.config.max_qty, p.value?.stock || 1));
const shareUrl = computed(() => `${location.origin}/p/${p.value.slug}${app.ref ? `?ref=${app.ref}` : ''}`);
const commission = computed(() => Math.floor((p.value.price * p.value.commission_rate) / 100));
// ยิ่งซื้อยิ่งคุ้ม: บอกว่าซื้อเพิ่มอีกกี่หน่วยถึงส่งฟรี (ค่าส่งที่ประหยัดได้)
const freeAt = computed(() => Math.ceil(app.config.free_shipping_over / p.value.price));
const toFree = computed(() => freeAt.value - qty.value);
function buy(mode) { router.push({ path: '/checkout', query: { p: p.value.slug, mode, qty: qty.value } }); }
</script>

<template>
  <div class="container page-pad">
    <el-skeleton v-if="!p && !missing" :rows="8" animated />
    <el-result v-else-if="missing" icon="warning" title="ไม่พบสินค้า"><template #extra><el-button type="primary" @click="router.push('/')">กลับหน้าแรก</el-button></template></el-result>
    <template v-else>
      <el-breadcrumb separator="/" style="margin-bottom: 14px"><el-breadcrumb-item :to="{ path: '/' }">ร้านค้า</el-breadcrumb-item><el-breadcrumb-item>{{ p.name }}</el-breadcrumb-item></el-breadcrumb>
      <el-row :gutter="28">
        <el-col :xs="24" :md="11">
          <div class="stage" :style="{ background: `linear-gradient(160deg, ${p.color1}33, ${p.color2}2a)` }"><ProductImage :p="p" /></div>
        </el-col>
        <el-col :xs="24" :md="13">
          <div class="stack">
            <div>
              <el-tag v-if="p.flavor" round effect="plain" type="danger">{{ p.flavor }}</el-tag>
              <h1>{{ p.name }}</h1>
              <p class="muted">{{ p.tagline }}</p>
              <div class="price"><span class="now">{{ baht(p.price) }}</span><span class="muted"> / {{ p.unit }}<template v-if="p.weight_g"> · {{ p.weight_g }} กรัม</template></span></div>
            </div>

            <div class="card ladder">
              <div class="lt"><b>ยิ่งแชร์ ยิ่งถูก</b><span class="muted"> — ซื้อกลุ่มได้ถูกสุด {{ baht(best.price) }} (ลด {{ pct(p.price, best.price) }}%)</span></div>
              <TierLadder :tiers="p.tiers" />
              <p class="note">เปิดกลุ่มด้วยราคา {{ baht(p.price) }} แล้วแชร์ให้เพื่อน ทุกครั้งที่ราคาลดขั้นใหม่ <b>ส่วนต่างคืนเข้ากระเป๋าเงินของคุณอัตโนมัติ</b></p>
            </div>

            <div class="buy">
              <div class="qty"><span>จำนวน</span><el-input-number v-model="qty" :min="1" :max="maxQty" size="large" /></div>
              <div v-if="p.stock >= 1 && freeAt <= maxQty" class="nudge" :class="{ ok: toFree <= 0 }">
                <template v-if="toFree <= 0">🚚 ส่งฟรี! ประหยัดค่าส่ง {{ baht(app.config.shipping_fee) }}</template>
                <template v-else>🚚 ซื้อเพิ่มอีก <b>{{ toFree }} {{ p.unit }}</b> (รวม {{ freeAt }} {{ p.unit }}) ส่งฟรี ประหยัด {{ baht(app.config.shipping_fee) }}
                  <el-button text type="primary" size="small" @click="qty = freeAt">เลือก {{ freeAt }} {{ p.unit }}</el-button></template>
              </div>
              <div v-if="p.stock < 1"><el-button size="large" disabled round style="width: 100%">สินค้าหมดชั่วคราว</el-button></div>
              <div v-else class="btns">
                <el-button type="primary" size="large" round @click="buy('start')">🔥 เปิดกลุ่ม · {{ baht(p.price * qty) }}</el-button>
                <el-button size="large" round @click="buy('solo')">ซื้อเลย (ไม่เปิดกลุ่ม)</el-button>
              </div>
              <div class="muted small">คงเหลือ {{ p.stock }} {{ p.unit }} · ส่งฟรีเมื่อซื้อครบ {{ baht(app.config.free_shipping_over) }}</div>
            </div>

            <div v-if="data.open_groups.length" class="card">
              <b>กลุ่มที่เปิดอยู่ — เข้าร่วมเลย ได้ราคาลดทันที</b>
              <div v-for="g in data.open_groups" :key="g.code" class="grp">
                <div><b>กลุ่มของ {{ g.creator }}</b><div class="muted small">{{ g.size }} คน · เหลือเวลา <Countdown :until="g.expires_at" /></div></div>
                <el-button type="primary" plain round @click="router.push(`/g/${g.code}`)">เข้าร่วม</el-button>
              </div>
            </div>

            <div v-if="p.description" class="card"><b>รายละเอียด</b><p class="muted" style="line-height: 1.7">{{ p.description }}</p></div>

            <div v-if="app.user?.is_affiliate" class="card aff">
              <b>💸 แชร์ลิงก์สินค้านี้ รับค่าคอม ~{{ baht(commission) }} ต่อ{{ p.unit }} ({{ p.commission_rate }}%)</b>
              <ShareBox :url="shareUrl" :text="`${p.name} จาก JSB Candy ซื้อกลุ่มยิ่งแชร์ยิ่งถูก`" title="ลิงก์นายหน้าของคุณ" />
            </div>
            <router-link v-else to="/affiliate" class="aff-cta">💸 แชร์สินค้านี้รับค่าคอมสูงสุด {{ p.commission_rate }}% — สมัครนายหน้าฟรี →</router-link>
          </div>
        </el-col>
      </el-row>
    </template>
  </div>
</template>

<style scoped>
.nudge { background: var(--pink-soft); border-radius: 10px; padding: 8px 12px; font-size: 14px; margin-bottom: 10px; }
.nudge.ok { background: #eef7f1; color: var(--ok); }
.stage { border-radius: 32px; padding: 28px 36px; position: sticky; top: 84px; }
h1 { margin: 8px 0 4px; font-size: 32px; font-weight: 800; letter-spacing: -.5px; }
.now { font-size: 36px; font-weight: 800; color: var(--pink); }
.lt { margin-bottom: 12px; line-height: 1.5; } .note { font-size: 13px; color: var(--muted); margin: 12px 0 0; line-height: 1.6; }
.buy { background: #fff; border: 2px solid var(--ink); border-radius: 24px; padding: 18px; }
.qty { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; font-weight: 600; }
.btns { display: flex; gap: 10px; flex-wrap: wrap; } .btns .el-button { flex: 1; min-width: 150px; margin: 0; height: 48px; }
.small { font-size: 12px; margin-top: 10px; }
.grp { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed var(--line-strong); } .grp:last-child { border: 0; }
.aff { background: var(--pink-soft); border-color: var(--pink-tint); }
.aff-cta { display: block; background: var(--pink-soft); border: 1px dashed var(--pink); padding: 14px 18px; border-radius: 18px; text-decoration: none; color: var(--ink); font-weight: 600; }
@media (max-width: 768px) { .stage { position: static; margin-bottom: 16px; padding: 18px 40px; } h1 { font-size: 24px; } .now { font-size: 30px; } .btns .el-button { min-width: 100%; } }
</style>
