<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { get, post, listen } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht } from '../../utils.js';
import Countdown from '../../components/Countdown.vue';

const route = useRoute(); const router = useRouter(); const app = useApp();
const o = ref(null); const busy = ref(false); let stop;
async function load() {
  o.value = await get(`/orders/${route.params.no}`);
  if (o.value.status !== 'pending_payment' && o.value.status !== 'cancelled') { await app.refresh(); router.replace(`/order/${o.value.order_no}`); }
}
onMounted(async () => { try { await load(); } catch (e) { ElMessage.error(e.message); router.replace('/me'); return; } stop = listen(`/orders/${route.params.no}/stream`, { order: load }); });
onUnmounted(() => stop?.());
async function demoPay() { busy.value = true; try { await post(`/orders/${o.value.order_no}/demo-pay`); await load(); } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; } }
async function cancel() {
  const ok = await ElMessageBox.confirm('ยกเลิกออเดอร์นี้?', 'ยืนยัน', { type: 'warning', confirmButtonText: 'ยกเลิกออเดอร์', cancelButtonText: 'ไม่' }).then(() => true, () => false);
  if (!ok) return;
  try { await post(`/orders/${o.value.order_no}/cancel`); router.replace('/me'); } catch (e) { if (e?.message) ElMessage.error(e.message); }
}
</script>

<template>
  <div class="container page-pad">
    <div v-if="o" class="box card">
      <template v-if="o.status === 'cancelled'"><el-result icon="info" title="ออเดอร์ถูกยกเลิก" sub-title="อาจหมดเวลาชำระเงิน"><template #extra><el-button type="primary" @click="router.push('/')">กลับไปเลือกสินค้า</el-button></template></el-result></template>
      <template v-else>
        <div class="c"><div class="muted">ออเดอร์ {{ o.order_no }}</div><h1 class="page-title" style="margin: 6px 0">ชำระเงิน {{ baht(o.total) }}</h1>
          <el-tag type="warning" round>เหลือเวลา <Countdown :until="o.expires_at" /></el-tag></div>
        <el-divider />
        <p><b>{{ o.product_name }}</b> × {{ o.qty }}</p>
        <el-alert v-if="app.config.demo" type="warning" show-icon :closable="false" title="โหมดทดลอง" description="ยังไม่ได้เชื่อมต่อ payment gateway/PromptPay จริง กดปุ่มด้านล่างเพื่อจำลองว่าชำระเงินสำเร็จ" />
        <el-alert v-else type="info" show-icon :closable="false" title="รอการยืนยันการชำระเงิน" description="เมื่อชำระเงินแล้ว หน้านี้จะอัปเดตอัตโนมัติ" />
        <div class="btns">
          <el-button v-if="app.config.demo" type="primary" size="large" round :loading="busy" style="height: 50px; width: 100%" @click="demoPay">✅ จำลองชำระเงินสำเร็จ</el-button>
          <el-button text type="danger" @click="cancel">ยกเลิกออเดอร์</el-button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.box { max-width: 520px; margin: 10px auto; } .c { text-align: center; } .btns { margin-top: 16px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
</style>
