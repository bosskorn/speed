<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { get, put } from '../../api.js';
import { useApp } from '../../stores/app.js';
const app = useApp();
const f = ref(null); const busy = ref(false);
onMounted(async () => { const s = await get('/admin/settings'); f.value = { ...s, shipping_fee: s.shipping_fee / 100, free_shipping_over: s.free_shipping_over / 100, withdraw_fee: s.withdraw_fee / 100, withdraw_min: s.withdraw_min / 100, auto_payout: !!s.auto_payout, payment_fee_pct: s.payment_fee_bp / 100, min_profit: s.min_profit / 100 }; });
async function save() {
  busy.value = true;
  try {
    const c = (v) => Math.round(v * 100);
    await put('/admin/settings', { ...f.value, shipping_fee: c(f.value.shipping_fee), free_shipping_over: c(f.value.free_shipping_over), withdraw_fee: c(f.value.withdraw_fee), withdraw_min: c(f.value.withdraw_min), auto_payout: f.value.auto_payout ? 1 : 0, payment_fee_bp: Math.round(f.value.payment_fee_pct * 100), min_profit: c(f.value.min_profit) });
    ElMessage.success('บันทึกแล้ว'); app.config = await get('/config');
  } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; }
}
</script>
<template>
  <el-skeleton v-if="!f" :rows="6" animated />
  <el-card v-else shadow="never" style="max-width: 720px">
    <el-form :model="f" label-position="top">
      <h3>การเงิน & ถอนเงิน</h3>
      <el-row :gutter="12">
        <el-col :xs="24" :sm="12"><el-form-item label="ค่าธรรมเนียมถอน (บาท/ครั้ง)"><el-input-number v-model="f.withdraw_fee" :min="0" style="width: 100%" /></el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="ถอนขั้นต่ำ (บาท)"><el-input-number v-model="f.withdraw_min" :min="1" style="width: 100%" /></el-form-item></el-col>
      </el-row>
      <el-form-item label="โอนเงินถอนอัตโนมัติ (ต้องเชื่อม payout provider จริงก่อน)"><el-switch v-model="f.auto_payout" /></el-form-item>
      <h3>การจัดส่ง</h3>
      <el-row :gutter="12">
        <el-col :xs="24" :sm="12"><el-form-item label="ค่าส่ง (บาท)"><el-input-number v-model="f.shipping_fee" :min="0" style="width: 100%" /></el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="ส่งฟรีเมื่อยอดสินค้าถึง (บาท)"><el-input-number v-model="f.free_shipping_over" :min="0" style="width: 100%" /></el-form-item></el-col>
      </el-row>
      <h3>กันขาดทุน</h3>
      <el-row :gutter="12">
        <el-col :xs="24" :sm="12"><el-form-item label="ค่าธรรมเนียมรับชำระเงิน (% ของยอด)"><el-input-number v-model="f.payment_fee_pct" :min="0" :max="10" :step="0.1" :precision="2" style="width: 100%" /></el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="กำไรขั้นต่ำต่อออเดอร์ (บาท) — ต่ำกว่านี้ระบบไม่ให้บันทึกราคา"><el-input-number v-model="f.min_profit" :min="0" style="width: 100%" /></el-form-item></el-col>
      </el-row>
      <h3>กลุ่มซื้อ</h3>
      <el-row :gutter="12">
        <el-col :xs="24" :sm="8"><el-form-item label="กลุ่มเปิดกี่ชั่วโมง"><el-input-number v-model="f.group_hours" :min="1" :max="720" style="width: 100%" /></el-form-item></el-col>
        <el-col :xs="24" :sm="8"><el-form-item label="เวลาชำระเงิน (นาที)"><el-input-number v-model="f.pending_pay_minutes" :min="5" :max="1440" style="width: 100%" /></el-form-item></el-col>
        <el-col :xs="24" :sm="8"><el-form-item label="สั่งได้สูงสุด/ออเดอร์ (ชิ้น)"><el-input-number v-model="f.max_qty" :min="1" :max="500" style="width: 100%" /></el-form-item></el-col>
      </el-row>
      <el-button type="primary" :loading="busy" @click="save">บันทึกการตั้งค่า</el-button>
    </el-form>
  </el-card>
</template>
