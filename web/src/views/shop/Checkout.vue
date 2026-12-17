<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { get, post } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht, getRef } from '../../utils.js';
import CandyArt from '../../components/CandyArt.vue';

const route = useRoute(); const router = useRouter(); const app = useApp();
const p = ref(null); const group = ref(null); const err = ref(''); const busy = ref(false); const formRef = ref();
const mode = computed(() => (['solo', 'start', 'join'].includes(route.query.mode) ? route.query.mode : 'solo'));
const form = reactive({ qty: Math.max(1, Number(route.query.qty) || 1), ship_name: '', ship_phone: '', ship_address: '', note: '' });
onMounted(async () => {
  try {
    const saved = JSON.parse(localStorage.getItem('jsb_addr') || '{}');
    form.ship_name = saved.ship_name || app.user.name; form.ship_phone = saved.ship_phone || app.user.phone; form.ship_address = saved.ship_address || '';
    p.value = (await get(`/products/${route.query.p}`)).product;
    if (mode.value === 'join') group.value = await get(`/groups/${route.query.g}`);
  } catch (e) { err.value = e.message; }
});
const unit = computed(() => {
  if (!p.value) return 0;
  if (mode.value === 'join' && group.value) { const t = p.value.tiers; let price = t[0].price; for (const x of t) if (group.value.size + 1 >= x.min) price = x.price; return price; }
  return p.value.tiers[0].price;
});
const subtotal = computed(() => unit.value * form.qty);
const shipping = computed(() => (subtotal.value >= app.config.free_shipping_over ? 0 : app.config.shipping_fee));
const rules = {
  ship_name: [{ required: true, min: 2, message: 'กรอกชื่อผู้รับ', trigger: 'blur' }],
  ship_phone: [{ required: true, pattern: /^0\d{8,9}$/, message: 'เบอร์โทรไม่ถูกต้อง', trigger: 'blur' }],
  ship_address: [{ required: true, min: 10, message: 'กรอกที่อยู่ให้ครบ (บ้านเลขที่ ตำบล อำเภอ จังหวัด รหัสไปรษณีย์)', trigger: 'blur' }],
};
async function submit() {
  if (!(await formRef.value.validate().catch(() => false))) return;
  busy.value = true;
  try {
    const o = await post('/orders', { product_id: p.value.id, qty: form.qty, mode: mode.value, group_code: route.query.g, ref: getRef(), ...form });
    localStorage.setItem('jsb_addr', JSON.stringify({ ship_name: form.ship_name, ship_phone: form.ship_phone, ship_address: form.ship_address }));
    router.replace(`/pay/${o.order_no}`);
  } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; }
}
const modeText = { solo: 'ซื้อเดี่ยว (ราคาปกติ)', start: 'เปิดกลุ่มใหม่ — แชร์ให้เพื่อน ส่วนต่างคืนกระเป๋า', join: 'เข้าร่วมกลุ่มของเพื่อน' };
</script>

<template>
  <div class="container page-pad">
    <h1 class="page-title">ที่อยู่จัดส่ง & สรุปคำสั่งซื้อ</h1>
    <el-alert v-if="err" :title="err" type="error" show-icon :closable="false" />
    <el-skeleton v-else-if="!p" :rows="6" animated />
    <el-row v-else :gutter="20">
      <el-col :xs="24" :md="14" style="margin-bottom: 16px">
        <div class="card">
          <el-form ref="formRef" :model="form" :rules="rules" label-position="top" size="large">
            <el-form-item label="ชื่อผู้รับ" prop="ship_name"><el-input v-model="form.ship_name" autocomplete="name" /></el-form-item>
            <el-form-item label="เบอร์โทรผู้รับ" prop="ship_phone"><el-input v-model="form.ship_phone" inputmode="tel" autocomplete="tel" /></el-form-item>
            <el-form-item label="ที่อยู่จัดส่ง" prop="ship_address"><el-input v-model="form.ship_address" type="textarea" :rows="3" autocomplete="street-address" /></el-form-item>
            <el-form-item label="หมายเหตุ (ถ้ามี)"><el-input v-model="form.note" maxlength="200" /></el-form-item>
          </el-form>
        </div>
      </el-col>
      <el-col :xs="24" :md="10">
        <div class="card sum">
          <el-tag round effect="dark" :type="mode === 'solo' ? 'info' : 'danger'">{{ modeText[mode] }}</el-tag>
          <div class="row">
            <div class="thumb"><CandyArt :color1="p.color1" :color2="p.color2" :shape="p.shape" :seed="p.slug" /></div>
            <div style="flex: 1"><b>{{ p.name }}</b><div class="muted">{{ baht(unit) }} × </div><el-input-number v-model="form.qty" :min="1" :max="Math.min(app.config.max_qty, p.stock)" size="small" /></div>
          </div>
          <el-divider />
          <div class="line"><span>ค่าสินค้า</span><b>{{ baht(subtotal) }}</b></div>
          <div class="line"><span>ค่าส่ง</span><b>{{ shipping ? baht(shipping) : 'ฟรี' }}</b></div>
          <div class="line total"><span>รวมที่ต้องชำระ</span><b>{{ baht(subtotal + shipping) }}</b></div>
          <p v-if="mode !== 'solo'" class="muted tiny">ราคากลุ่มลดลงเมื่อมีคนเข้าร่วม ส่วนต่างจะคืนเข้ากระเป๋าเงินของคุณอัตโนมัติ</p>
          <el-button type="primary" size="large" round :loading="busy" style="width: 100%; height: 50px" @click="submit">ไปชำระเงิน</el-button>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.sum { position: sticky; top: 84px; } .row { display: flex; gap: 12px; margin-top: 14px; align-items: center; } .thumb { width: 76px; flex: none; }
.line { display: flex; justify-content: space-between; margin: 8px 0; } .total { font-size: 20px; font-weight: 800; margin-top: 12px; } .total b { color: var(--pink); }
.tiny { font-size: 12px; line-height: 1.6; }
@media (max-width: 768px) { .sum { position: static; } }
</style>
