<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { get, post } from '../../api.js';
import { baht, dt } from '../../utils.js';
const rows = ref([]); const status = ref('pending'); const loading = ref(false);
async function load() { loading.value = true; try { rows.value = await get(`/admin/withdrawals?status=${status.value}`); } finally { loading.value = false; } }
const onEv = (e) => { if (e.detail?.type === 'withdrawal') load(); };
onMounted(() => { load(); window.addEventListener('admin-event', onEv); }); onUnmounted(() => window.removeEventListener('admin-event', onEv)); watch(status, load);
async function pay(r) {
  const x = await ElMessageBox.prompt(`โอน ${baht(r.net)} ให้ ${r.holder || r.user_name} แล้วใส่เลขอ้างอิงการโอน`, 'ยืนยันโอนเงินแล้ว', { confirmButtonText: 'โอนแล้ว', cancelButtonText: 'ปิด', inputPlaceholder: 'เลขอ้างอิง/สลิป' }).catch(() => null);
  if (!x) return;
  try { await post(`/admin/withdrawals/${r.id}/pay`, { ref: x.value || '' }); ElMessage.success('บันทึกว่าโอนแล้ว'); load(); } catch (e) { ElMessage.error(e.message); }
}
async function reject(r) {
  const x = await ElMessageBox.prompt('ระบุเหตุผล (เงินจะคืนเข้ากระเป๋าผู้ใช้เต็มจำนวน)', 'ปฏิเสธคำขอถอน', { confirmButtonText: 'ปฏิเสธ', cancelButtonText: 'ปิด', inputValue: 'ข้อมูลบัญชีไม่ถูกต้อง' }).catch(() => null);
  if (!x) return;
  try { await post(`/admin/withdrawals/${r.id}/reject`, { note: x.value }); ElMessage.success('ปฏิเสธแล้ว คืนเงินเข้ากระเป๋า'); load(); } catch (e) { ElMessage.error(e.message); }
}
const ST = { pending: ['รอโอน', 'warning'], paid: ['โอนแล้ว', 'success'], rejected: ['ปฏิเสธ', 'danger'] };
</script>
<template>
  <div>
    <el-radio-group v-model="status" style="margin-bottom: 12px"><el-radio-button value="pending">รอโอน</el-radio-button><el-radio-button value="paid">โอนแล้ว</el-radio-button><el-radio-button value="rejected">ปฏิเสธ</el-radio-button><el-radio-button value="">ทั้งหมด</el-radio-button></el-radio-group>
    <el-card shadow="never"><el-table :data="rows" v-loading="loading" empty-text="ไม่มีรายการ">
      <el-table-column label="ผู้ขอถอน" min-width="150"><template #default="{ row }"><b>{{ row.user_name }}</b><div class="muted" style="font-size: 12px">{{ row.user_phone }}</div></template></el-table-column>
      <el-table-column label="โอนเข้า" min-width="220"><template #default="{ row }"><span v-if="row.method === 'promptpay'">พร้อมเพย์ <b>{{ row.promptpay }}</b></span><span v-else>{{ row.bank }} <b>{{ row.account }}</b></span><div class="muted" style="font-size: 12px">{{ row.holder }}</div></template></el-table-column>
      <el-table-column label="ยอดถอน" width="110"><template #default="{ row }">{{ baht(row.amount) }}</template></el-table-column>
      <el-table-column label="ค่าธรรมเนียม" width="110"><template #default="{ row }">{{ baht(row.fee) }}</template></el-table-column>
      <el-table-column label="โอนสุทธิ" width="120"><template #default="{ row }"><b style="color: var(--pink)">{{ baht(row.net) }}</b></template></el-table-column>
      <el-table-column label="สถานะ" width="110"><template #default="{ row }"><el-tag :type="ST[row.status][1]">{{ ST[row.status][0] }}</el-tag></template></el-table-column>
      <el-table-column label="เวลา" min-width="150"><template #default="{ row }">{{ dt(row.created_at) }}<div v-if="row.txn_ref" class="muted" style="font-size: 12px">อ้างอิง {{ row.txn_ref }}</div></template></el-table-column>
      <el-table-column width="170" fixed="right"><template #default="{ row }"><template v-if="row.status === 'pending'"><el-button size="small" type="primary" @click="pay(row)">โอนแล้ว</el-button><el-button size="small" @click="reject(row)">ปฏิเสธ</el-button></template></template></el-table-column>
    </el-table></el-card>
  </div>
</template>
