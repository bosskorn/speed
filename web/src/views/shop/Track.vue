<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { get } from '../../api.js';
const router = useRouter();
const f = reactive({ order_no: '', phone: '' }); const busy = ref(false);
async function go() {
  if (!f.order_no.trim() || !f.phone.trim()) return ElMessage.warning('กรอกเลขออเดอร์และเบอร์โทรผู้รับ');
  busy.value = true;
  try { const no = f.order_no.trim().toUpperCase(); await get(`/track?order_no=${encodeURIComponent(no)}&phone=${encodeURIComponent(f.phone.trim())}`); router.push({ path: `/order/${no}`, query: { phone: f.phone.trim() } }); }
  catch (e) { ElMessage.error(e.message); } finally { busy.value = false; }
}
</script>
<template>
  <div class="container page-pad">
    <div class="card" style="max-width: 460px; margin: 20px auto">
      <div style="text-align: center; font-size: 44px">📦</div>
      <h1 class="page-title" style="text-align: center">ติดตามพัสดุ</h1>
      <p class="muted" style="text-align: center">กรอกเลขออเดอร์ (เช่น JSB241217-AB12C) และเบอร์โทรผู้รับ เพื่อดูสถานะแบบเรียลไทม์</p>
      <el-form label-position="top" size="large" @submit.prevent="go">
        <el-form-item label="เลขออเดอร์"><el-input v-model="f.order_no" placeholder="JSB…" /></el-form-item>
        <el-form-item label="เบอร์โทรผู้รับ"><el-input v-model="f.phone" inputmode="tel" /></el-form-item>
        <el-button type="primary" native-type="submit" round :loading="busy" style="width: 100%; height: 48px">ค้นหา</el-button>
      </el-form>
    </div>
  </div>
</template>
