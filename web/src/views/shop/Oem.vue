<script setup>
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { post } from '../../api.js';
const f = reactive({ name: '', phone: '', company: '', quantity: '', message: '' }); const busy = ref(false); const done = ref(false); const formRef = ref();
const rules = { name: [{ required: true, message: 'กรอกชื่อ', trigger: 'blur' }], phone: [{ required: true, pattern: /^0\d{8,9}$/, message: 'เบอร์โทรไม่ถูกต้อง', trigger: 'blur' }] };
async function submit() {
  if (!(await formRef.value.validate().catch(() => false))) return;
  busy.value = true;
  try { await post('/oem', f); done.value = true; } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; }
}
const feats = [['🏭', 'โรงงานผลิตเอง', 'ควบคุมคุณภาพทุกล็อต ราคาโรงงาน'], ['🎨', 'ออกแบบสูตร & แพ็กเกจ', 'รสชาติ สี รูปทรง ตามแบรนด์คุณ'], ['📦', 'MOQ ยืดหยุ่น', 'เริ่มต้นสั่งผลิตได้ไม่ต้องล็อตใหญ่'], ['🚚', 'ส่งตรงถึงคลัง', 'ระบบขนส่งอัตโนมัติ ติดตามได้']];
</script>
<template>
  <div class="container page-pad">
    <div class="hero"><el-tag effect="dark" round>OEM / ODM</el-tag><h1>สร้างแบรนด์ลูกอม<br /><span class="grad-text">ของคุณเอง</span></h1><p>เราเป็นโรงงานผลิตลูกอมและเยลลี่ ใช้ระบบขายกลุ่ม + นายหน้าของเราช่วยเปิดตลาดให้แบรนด์ใหม่ได้เร็วขึ้น</p></div>
    <el-row :gutter="14" style="margin: 16px 0"><el-col v-for="x in feats" :key="x[1]" :xs="12" :md="6" style="margin-bottom: 14px"><div class="card ft"><div class="ic">{{ x[0] }}</div><b>{{ x[1] }}</b><div class="muted">{{ x[2] }}</div></div></el-col></el-row>
    <div class="card" style="max-width: 640px; margin: 0 auto">
      <el-result v-if="done" icon="success" title="ส่งข้อมูลเรียบร้อย" sub-title="ทีมงานจะติดต่อกลับภายใน 1 วันทำการ" />
      <template v-else>
        <h2 style="margin-top: 0">ขอใบเสนอราคา</h2>
        <el-form ref="formRef" :model="f" :rules="rules" label-position="top" size="large">
          <el-row :gutter="12"><el-col :xs="24" :sm="12"><el-form-item label="ชื่อผู้ติดต่อ" prop="name"><el-input v-model="f.name" /></el-form-item></el-col>
            <el-col :xs="24" :sm="12"><el-form-item label="เบอร์โทร" prop="phone"><el-input v-model="f.phone" inputmode="tel" /></el-form-item></el-col></el-row>
          <el-form-item label="บริษัท / แบรนด์"><el-input v-model="f.company" /></el-form-item>
          <el-form-item label="ปริมาณที่ต้องการ (โดยประมาณ)"><el-input v-model="f.quantity" placeholder="เช่น 5,000 ชิ้น/ล็อต" /></el-form-item>
          <el-form-item label="รายละเอียด"><el-input v-model="f.message" type="textarea" :rows="4" maxlength="1000" placeholder="ประเภทลูกอม รสชาติ แพ็กเกจที่ต้องการ" /></el-form-item>
          <el-button type="primary" round :loading="busy" style="width: 100%; height: 48px" @click="submit">ส่งข้อมูล</el-button>
        </el-form>
      </template>
    </div>
  </div>
</template>
<style scoped>
.hero { background: var(--ink); color: #fff; border-radius: 32px; padding: 40px; } .hero h1 { font-size: 44px; line-height: 1.15; margin: 14px 0; font-weight: 800; } .hero p { max-width: 560px; line-height: 1.7; opacity: .9; }
.ft { height: 100%; } .ic { font-size: 30px; }
@media (max-width: 640px) { .hero { padding: 24px 20px; border-radius: 24px; } .hero h1 { font-size: 30px; } }
</style>
