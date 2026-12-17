<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { get, listen } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht, dt, ORDER_STATUS } from '../../utils.js';
import ShareBox from '../../components/ShareBox.vue';
import Countdown from '../../components/Countdown.vue';

const route = useRoute(); const router = useRouter(); const app = useApp();
const o = ref(null); const live = ref(false); const err = ref(''); let stop;
const q = route.query.phone ? `?phone=${encodeURIComponent(route.query.phone)}` : '';
async function load() { try { o.value = await get(`/orders/${route.params.no}${q}`); } catch (e) { err.value = e.message; } }
onMounted(async () => {
  await load();
  if (o.value) {
    stop = listen(`/orders/${route.params.no}/stream${q}`, { order: async (d) => { await load(); if (d.detail) ElMessage.info(d.detail); app.user && app.refresh(); } });
    live.value = true;
  }
});
onUnmounted(() => stop?.());
const step = computed(() => Math.max(0, ORDER_STATUS[o.value.status]?.step ?? 0));
const st = computed(() => ORDER_STATUS[o.value.status]);
const groupUrl = computed(() => `${location.origin}/g/${o.value.group.code}${app.ref ? `?ref=${app.ref}` : ''}`);
const label = (s) => app.config.ship_labels[s] || (s === 'packed' ? 'โรงงานแพ็กสินค้าแล้ว' : s === 'cancelled' ? 'ยกเลิกออเดอร์' : s);
</script>

<template>
  <div class="container page-pad">
    <el-result v-if="err" icon="warning" :title="err"><template #extra><el-button type="primary" @click="router.push('/track')">ค้นหาออเดอร์</el-button></template></el-result>
    <el-skeleton v-else-if="!o" :rows="8" animated />
    <template v-else>
      <div class="head">
        <div><div class="muted">ออเดอร์</div><h1 class="page-title" style="margin: 0">{{ o.order_no }}</h1></div>
        <div><el-tag :type="st.type" size="large" round effect="dark">{{ st.label }}</el-tag><el-tag v-if="live" type="success" round effect="plain" style="margin-left: 6px">● สด</el-tag></div>
      </div>
      <el-alert v-if="o.status === 'pending_payment'" type="warning" show-icon :closable="false" style="margin-bottom: 14px" title="ยังไม่ได้ชำระเงิน">
        <el-button type="primary" size="small" round @click="router.push(`/pay/${o.order_no}`)">ไปชำระเงิน</el-button> เหลือเวลา <Countdown :until="o.expires_at" />
      </el-alert>
      <el-alert v-if="o.refunded_total > 0" type="success" show-icon :closable="false" style="margin-bottom: 14px"
        :title="`ราคากลุ่มลดลง! คืนส่วนต่าง ${baht(o.refunded_total)} เข้ากระเป๋าเงินของคุณแล้ว`" />
      <el-alert v-if="o.status === 'cancelled' && o.payment_status === 'refund_required'" type="info" show-icon :closable="false" style="margin-bottom: 14px" title="ออเดอร์ถูกยกเลิก ทางร้านจะติดต่อคืนเงินให้คุณ" />

      <div v-if="o.status !== 'cancelled'" class="card" style="margin-bottom: 16px">
        <el-steps :active="step + (o.status === 'delivered' ? 1 : 0)" align-center finish-status="success" class="steps">
          <el-step title="สั่งซื้อ" /><el-step title="ชำระแล้ว" /><el-step title="แพ็กสินค้า" /><el-step title="จัดส่ง" /><el-step title="ได้รับแล้ว" />
        </el-steps>
      </div>

      <el-row :gutter="16">
        <el-col :xs="24" :md="14" style="margin-bottom: 16px">
          <div class="card">
            <div class="ttl"><b>ติดตามพัสดุ</b><span v-if="o.tracking_no" class="muted">{{ o.carrier }} · <b>{{ o.tracking_no }}</b></span></div>
            <el-timeline v-if="o.events?.length" style="margin-top: 16px; padding-left: 4px">
              <el-timeline-item v-for="(e, i) in o.events" :key="e.created_at + e.status" :timestamp="dt(e.created_at)" :type="i === 0 ? 'primary' : ''" :hollow="i !== 0" placement="top">
                <b>{{ label(e.status) }}</b><div v-if="e.detail && e.detail !== label(e.status)" class="muted">{{ e.detail }}</div><div v-if="e.location" class="muted">📍 {{ e.location }}</div>
              </el-timeline-item>
            </el-timeline>
            <p v-else class="muted">เมื่อชำระเงินแล้ว ระบบจะเรียกขนส่งเข้ารับพัสดุอัตโนมัติ และสถานะจะแสดงที่นี่</p>
          </div>
        </el-col>
        <el-col :xs="24" :md="10">
          <div class="stack">
            <div class="card">
              <b>{{ o.product_name }}</b> × {{ o.qty }}
              <div class="line"><span>ราคาต่อหน่วย</span><span>{{ baht(o.unit_price) }}</span></div>
              <div class="line"><span>ค่าส่ง</span><span>{{ o.shipping_fee ? baht(o.shipping_fee) : 'ฟรี' }}</span></div>
              <div v-if="o.refunded_total" class="line"><span>คืนส่วนต่างกลุ่ม</span><span class="money-up">-{{ baht(o.refunded_total) }}</span></div>
              <div class="line tot"><span>ยอดสุทธิ</span><span>{{ baht(o.net_paid) }}</span></div>
              <el-divider />
              <div class="muted">จัดส่งถึง</div><b>{{ o.ship_name }}</b> · {{ o.ship_phone }}<div class="muted">{{ o.ship_address }}</div>
            </div>
            <div v-if="o.group && ['open'].includes(o.group.status) && app.user" class="card">
              <b>🔥 กลุ่มของคุณ {{ o.group.size }} คน</b> <span class="muted">— ชวนเพื่อนเพิ่ม ราคาลด คืนเงินเข้ากระเป๋า</span>
              <div style="margin-top: 10px"><ShareBox :url="groupUrl" text="มาร่วมซื้อลูกอม JSB ด้วยกัน ยิ่งคนเยอะยิ่งถูก!" title="ลิงก์กลุ่ม" /></div>
            </div>
          </div>
        </el-col>
      </el-row>
    </template>
  </div>
</template>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
.ttl { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; }
.line { display: flex; justify-content: space-between; margin-top: 8px; } .tot { font-weight: 800; font-size: 18px; border-top: 1px dashed var(--line-strong); padding-top: 8px; }
@media (max-width: 640px) { .steps :deep(.el-step__title) { font-size: 11px; } }
</style>
