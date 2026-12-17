<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { get, post } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht, dt, ORDER_STATUS } from '../../utils.js';

const app = useApp();
const rows = ref([]); const loading = ref(false); const status = ref(''); const q = ref(''); const cur = ref(null); const drawer = ref(false); const busy = ref(false);
async function load() { loading.value = true; try { rows.value = await get(`/admin/orders?status=${status.value}&q=${encodeURIComponent(q.value)}`); } finally { loading.value = false; } }
async function open(row) { cur.value = await get(`/admin/orders/${row.order_no}`); drawer.value = true; }
const onEv = (e) => { load(); if (drawer.value && cur.value && e.detail?.order_no === cur.value.order_no) open(cur.value); };
onMounted(() => { load(); window.addEventListener('admin-event', onEv); });
onUnmounted(() => window.removeEventListener('admin-event', onEv));
watch(status, load);
let t; watch(q, () => { clearTimeout(t); t = setTimeout(load, 300); });
async function act(path, ok) { busy.value = true; try { cur.value = await post(`/admin/orders/${cur.value.order_no}/${path}`); ElMessage.success(ok); load(); } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; } }
async function cancel() {
  const r = await ElMessageBox.prompt('เหตุผลที่ยกเลิก (ระบบจะดึงค่าคอมคืน และคืนสต็อก)', 'ยกเลิกออเดอร์', { confirmButtonText: 'ยกเลิกออเดอร์', cancelButtonText: 'ปิด', inputValue: 'ลูกค้าขอยกเลิก' }).catch(() => null);
  if (!r) return;
  busy.value = true;
  try { cur.value = await post(`/admin/orders/${cur.value.order_no}/cancel`, { reason: r.value }); ElMessage.success('ยกเลิกแล้ว'); load(); } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; }
}
</script>

<template>
  <div>
    <div class="bar">
      <el-radio-group v-model="status" size="default">
        <el-radio-button value="">ทั้งหมด</el-radio-button><el-radio-button value="paid">รอแพ็ก</el-radio-button><el-radio-button value="packed">แพ็กแล้ว</el-radio-button>
        <el-radio-button value="shipped">กำลังส่ง</el-radio-button><el-radio-button value="delivered">สำเร็จ</el-radio-button><el-radio-button value="pending_payment">รอชำระ</el-radio-button><el-radio-button value="cancelled">ยกเลิก</el-radio-button>
      </el-radio-group>
      <el-input v-model="q" placeholder="ค้นหา เลขที่ / ชื่อ / เบอร์ / เลขพัสดุ" clearable style="max-width: 320px" />
    </div>
    <el-card shadow="never" style="margin-top: 12px">
      <el-table :data="rows" v-loading="loading" @row-click="open" style="cursor: pointer" empty-text="ไม่มีออเดอร์">
        <el-table-column prop="order_no" label="เลขที่" min-width="150" />
        <el-table-column label="ลูกค้า" min-width="140"><template #default="{ row }">{{ row.customer.name }}<div class="muted t">{{ row.ship_phone }}</div></template></el-table-column>
        <el-table-column label="สินค้า" min-width="170"><template #default="{ row }">{{ row.product_name }} ×{{ row.qty }}<el-tag v-if="row.group" size="small" type="danger" effect="plain" style="margin-left: 4px">กลุ่ม</el-tag></template></el-table-column>
        <el-table-column label="ยอดสุทธิ" width="110"><template #default="{ row }">{{ baht(row.net_paid) }}</template></el-table-column>
        <el-table-column label="ค่าคอม" width="110"><template #default="{ row }"><span v-if="row.affiliate">{{ baht(row.commission_amount) }}<div class="muted t">{{ row.affiliate.name }}</div></span><span v-else class="muted">—</span></template></el-table-column>
        <el-table-column label="สถานะ" width="150"><template #default="{ row }"><el-tag :type="ORDER_STATUS[row.status].type">{{ ORDER_STATUS[row.status].label }}</el-tag></template></el-table-column>
        <el-table-column label="เวลา" min-width="150"><template #default="{ row }">{{ dt(row.created_at) }}</template></el-table-column>
      </el-table>
    </el-card>

    <el-drawer v-model="drawer" :title="cur?.order_no" size="min(520px, 100vw)">
      <template v-if="cur">
        <el-tag :type="ORDER_STATUS[cur.status].type" size="large">{{ ORDER_STATUS[cur.status].label }}</el-tag>
        <el-alert v-if="cur.payment_status === 'refund_required'" type="warning" show-icon :closable="false" style="margin-top: 10px"
          :title="`ต้องคืนเงินลูกค้า ${baht(cur.total - cur.refunded_total)} (ส่วนต่างกลุ่ม ${baht(cur.refunded_total)} คืนเข้ากระเป๋าไปแล้ว)`" />
        <el-descriptions :column="1" border size="small" style="margin-top: 14px">
          <el-descriptions-item label="สินค้า">{{ cur.product_name }} × {{ cur.qty }} @ {{ baht(cur.unit_price) }}</el-descriptions-item>
          <el-descriptions-item label="ยอด">สินค้า {{ baht(cur.charged_subtotal) }} + ส่ง {{ baht(cur.shipping_fee) }} = <b>{{ baht(cur.total) }}</b><span v-if="cur.refunded_total"> (คืนส่วนต่าง {{ baht(cur.refunded_total) }})</span></el-descriptions-item>
          <el-descriptions-item label="ลูกค้า">{{ cur.customer.name }} · {{ cur.customer.phone }}</el-descriptions-item>
          <el-descriptions-item label="ผู้รับ">{{ cur.ship_name }} · {{ cur.ship_phone }}<br />{{ cur.ship_address }}<div v-if="cur.note" class="muted">หมายเหตุ: {{ cur.note }}</div></el-descriptions-item>
          <el-descriptions-item v-if="cur.group" label="กลุ่มซื้อ">{{ cur.group.code }} · {{ cur.group.size }} คน ({{ cur.group.mode }})</el-descriptions-item>
          <el-descriptions-item v-if="cur.affiliate" label="นายหน้า">{{ cur.affiliate.name }} ({{ cur.affiliate.ref_code }}) — ค่าคอม {{ baht(cur.commission_amount) }} @ {{ cur.commission_rate }}%</el-descriptions-item>
          <el-descriptions-item label="ขนส่ง">{{ cur.carrier || '—' }} {{ cur.tracking_no }}</el-descriptions-item>
          <el-descriptions-item label="ชำระเงิน">{{ cur.paid_at ? dt(cur.paid_at) + ' · ' + cur.txn_ref : 'ยังไม่ชำระ' }}</el-descriptions-item>
        </el-descriptions>
        <div class="acts">
          <el-button v-if="cur.status === 'paid'" type="primary" :loading="busy" @click="act('pack', 'บันทึกว่าแพ็กแล้ว')">📦 แพ็กสินค้าแล้ว</el-button>
          <el-button v-if="app.config.demo && cur.tracking_no && !['delivered', 'cancelled'].includes(cur.status)" :loading="busy" @click="act('simulate', 'จำลองสถานะขนส่งถัดไป')">🚚 จำลองสถานะขนส่งถัดไป</el-button>
          <el-button v-if="['pending_payment', 'paid', 'packed'].includes(cur.status)" type="danger" plain :loading="busy" @click="cancel">ยกเลิกออเดอร์</el-button>
        </div>
        <h4>ไทม์ไลน์ขนส่ง</h4>
        <el-timeline><el-timeline-item v-for="e in cur.events" :key="e.created_at + e.status" :timestamp="dt(e.created_at)" placement="top"><b>{{ app.config.ship_labels[e.status] || e.status }}</b> <span class="muted">{{ e.detail !== app.config.ship_labels[e.status] ? e.detail : '' }}</span><span v-if="e.location" class="muted"> · {{ e.location }}</span></el-timeline-item></el-timeline>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.bar { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: space-between; } .bar :deep(.el-radio-group) { flex-wrap: wrap; }
.t { font-size: 12px; } .acts { display: flex; gap: 8px; flex-wrap: wrap; margin: 16px 0; }
</style>
