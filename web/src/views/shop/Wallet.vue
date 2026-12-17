<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { ElMessage } from 'element-plus';
import { get, post, listen } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht, dt, WALLET_TYPE } from '../../utils.js';

const app = useApp();
const w = ref(null); const dlg = ref(false); const busy = ref(false); const formRef = ref(); let stop;
const f = reactive({ amount: 0, method: 'promptpay', promptpay: '', bank: '', account: '', holder: '' });
async function load() { w.value = await get('/wallet'); app.refresh(); }
onMounted(async () => { await load(); stop = listen('/stream', { wallet: load, withdrawal: load }); });
onUnmounted(() => stop?.());
function openDlg() {
  const p = w.value.payout;
  Object.assign(f, { amount: Math.floor(w.value.balance / 100), method: p.method || 'promptpay', promptpay: p.promptpay || app.user.phone, bank: p.bank || '', account: p.account || '', holder: p.holder || app.user.name });
  dlg.value = true;
}
const net = computed(() => Math.max(0, f.amount * 100 - w.value.fee));
const canWithdraw = computed(() => w.value && w.value.balance >= w.value.min);
const rules = computed(() => ({
  amount: [{ validator: (_, v, cb) => (v * 100 < w.value.min ? cb(new Error(`ถอนขั้นต่ำ ${baht(w.value.min)}`)) : v * 100 > w.value.balance ? cb(new Error('เกินยอดคงเหลือ')) : cb()), trigger: 'change' }],
  promptpay: f.method === 'promptpay' ? [{ pattern: /^(0\d{9}|\d{13})$/, message: 'เบอร์โทร 10 หลัก หรือเลขบัตร 13 หลัก', trigger: 'blur' }] : [],
  bank: f.method === 'bank' ? [{ required: true, message: 'กรอกชื่อธนาคาร', trigger: 'blur' }] : [],
  account: f.method === 'bank' ? [{ pattern: /^\d{10,15}$/, message: 'เลขบัญชี 10–15 หลัก', trigger: 'blur' }] : [],
  holder: f.method === 'bank' ? [{ required: true, message: 'กรอกชื่อบัญชี', trigger: 'blur' }] : [],
}));
async function submit() {
  if (!(await formRef.value.validate().catch(() => false))) return;
  busy.value = true;
  try {
    const r = await post('/wallet/withdraw', { ...f, amount: Math.round(f.amount * 100) });
    dlg.value = false; await load();
    ElMessage.success(r.withdrawal.status === 'paid' ? `โอนเงิน ${baht(r.withdrawal.net)} เรียบร้อย` : `ส่งคำขอถอน ${baht(r.withdrawal.net)} แล้ว รอโอนเข้าบัญชี`);
  } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; }
}
const WST = { pending: ['รอโอน', 'warning'], paid: ['โอนแล้ว', 'success'], rejected: ['ไม่สำเร็จ (คืนเงินแล้ว)', 'danger'] };
</script>

<template>
  <div class="container page-pad">
    <el-skeleton v-if="!w" :rows="6" animated />
    <template v-else>
      <div class="bal">
        <div><div class="l">ยอดเงินในกระเป๋า</div><div class="v">{{ baht(w.balance) }}</div><div class="s">ค่าคอม + เงินคืนส่วนต่างกลุ่ม · ถอนได้ทันที</div></div>
        <div class="act">
          <el-button size="large" round :disabled="!canWithdraw" @click="openDlg">ถอนเงิน</el-button>
          <div class="s">ขั้นต่ำ {{ baht(w.min) }} · ค่าธรรมเนียม {{ baht(w.fee) }}/ครั้ง</div>
        </div>
      </div>

      <el-tabs style="margin-top: 16px">
        <el-tab-pane label="รายการเดินบัญชี">
          <el-empty v-if="!w.txs.length" description="ยังไม่มีรายการ" />
          <div v-else class="card list">
            <div v-for="t in w.txs" :key="t.id" class="tx">
              <div><el-tag :type="WALLET_TYPE[t.type]?.type" size="small" round>{{ WALLET_TYPE[t.type]?.label || t.type }}</el-tag><div class="note">{{ t.note }}</div><div class="muted time">{{ dt(t.created_at) }}</div></div>
              <b :class="t.amount > 0 ? 'money-up' : 'money-down'">{{ t.amount > 0 ? '+' : '' }}{{ baht(t.amount) }}</b>
            </div>
          </div>
        </el-tab-pane>
        <el-tab-pane label="ประวัติถอนเงิน">
          <el-empty v-if="!w.withdrawals.length" description="ยังไม่เคยถอนเงิน" />
          <div v-else class="stack">
            <div v-for="x in w.withdrawals" :key="x.id" class="card">
              <div class="r"><b>ถอน {{ baht(x.amount) }}</b><el-tag :type="WST[x.status][1]" round>{{ WST[x.status][0] }}</el-tag></div>
              <div class="muted">รับสุทธิ {{ baht(x.net) }} (หักค่าธรรมเนียม {{ baht(x.fee) }}) · {{ x.method === 'promptpay' ? 'พร้อมเพย์ ' + x.promptpay : x.bank + ' ' + x.account }}</div>
              <div class="muted time">{{ dt(x.created_at) }}<span v-if="x.txn_ref"> · อ้างอิง {{ x.txn_ref }}</span><span v-if="x.admin_note"> · {{ x.admin_note }}</span></div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>

      <el-dialog v-model="dlg" title="ถอนเงินเข้าบัญชี" width="min(480px, 94vw)" align-center>
        <el-form ref="formRef" :model="f" :rules="rules" label-position="top" size="large">
          <el-form-item label="จำนวนเงินที่ต้องการถอน (บาท)" prop="amount"><el-input-number v-model="f.amount" :min="1" :max="Math.floor(w.balance / 100)" style="width: 100%" /></el-form-item>
          <el-form-item label="รับเงินทาง"><el-radio-group v-model="f.method"><el-radio-button value="promptpay">พร้อมเพย์</el-radio-button><el-radio-button value="bank">บัญชีธนาคาร</el-radio-button></el-radio-group></el-form-item>
          <template v-if="f.method === 'promptpay'">
            <el-form-item label="เบอร์พร้อมเพย์ / เลขบัตรประชาชน" prop="promptpay"><el-input v-model="f.promptpay" inputmode="numeric" /></el-form-item>
          </template>
          <template v-else>
            <el-form-item label="ธนาคาร" prop="bank"><el-input v-model="f.bank" placeholder="เช่น กสิกรไทย" /></el-form-item>
            <el-form-item label="เลขบัญชี" prop="account"><el-input v-model="f.account" inputmode="numeric" /></el-form-item>
            <el-form-item label="ชื่อบัญชี" prop="holder"><el-input v-model="f.holder" /></el-form-item>
          </template>
          <div class="sumb"><span>หักค่าธรรมเนียม {{ baht(w.fee) }}</span><b>รับเงินสุทธิ {{ baht(net) }}</b></div>
        </el-form>
        <template #footer><el-button @click="dlg = false">ยกเลิก</el-button><el-button type="primary" :loading="busy" @click="submit">ยืนยันถอนเงิน</el-button></template>
      </el-dialog>
    </template>
  </div>
</template>

<style scoped>
.bal { background: var(--ink); color: #fff; border-radius: 28px; padding: 26px 28px; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
.l { opacity: .85; } .v { font-size: 46px; font-weight: 800; letter-spacing: -1px; line-height: 1.2; } .s { font-size: 13px; opacity: .85; margin-top: 4px; }
.act { text-align: right; } .act .el-button { background: var(--pink); color: #fff; border: none; min-width: 140px; }
.act .el-button.is-disabled { background: #ffffff26; color: #ffffff88; }
.list { padding: 6px 18px; } .tx { display: flex; justify-content: space-between; gap: 10px; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--line); } .tx:last-child { border: 0; }
.note { font-size: 14px; margin-top: 4px; } .time { font-size: 12px; margin-top: 2px; } .r { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.sumb { display: flex; justify-content: space-between; background: var(--pink-soft); padding: 12px 14px; border-radius: 14px; flex-wrap: wrap; gap: 4px; }
@media (max-width: 640px) { .v { font-size: 36px; } .act { text-align: left; } }
</style>
