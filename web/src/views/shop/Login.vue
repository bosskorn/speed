<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useApp } from '../../stores/app.js';
import { getRef } from '../../utils.js';

const app = useApp(); const route = useRoute(); const router = useRouter();
const tab = ref(route.query.mode === 'register' ? 'register' : 'login');
const busy = ref(false);
const lf = reactive({ phone: '', password: '' });
const rf = reactive({ name: '', phone: '', password: '' });
const phoneRule = [{ required: true, message: 'กรอกเบอร์โทร', trigger: 'blur' }, { pattern: /^0\d{8,9}$/, message: 'เบอร์โทรไม่ถูกต้อง (เช่น 0812345678)', trigger: 'blur' }];
const lForm = ref(); const rForm = ref();
const go = () => router.replace(String(route.query.next || '/').startsWith('/') ? String(route.query.next || '/') : '/');
async function submit(kind) {
  const form = kind === 'login' ? lForm.value : rForm.value;
  if (!(await form.validate().catch(() => false))) return;
  busy.value = true;
  try {
    if (kind === 'login') await app.login(lf.phone, lf.password); else await app.register({ ...rf });
    ElMessage.success(kind === 'login' ? 'ยินดีต้อนรับกลับมา' : 'สมัครสมาชิกสำเร็จ');
    go();
  } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; }
}
</script>

<template>
  <div class="container page-pad">
    <div class="box card">
      <div class="head"><div class="emoji">🍭</div><h1>JSB Candy</h1><p class="muted">เข้าสู่ระบบเพื่อสั่งซื้อ รับค่าคอม และถอนเงิน</p></div>
      <el-alert v-if="getRef()" type="success" :closable="false" show-icon title="คุณมาจากลิงก์แนะนำของเพื่อน" style="margin-bottom: 12px" />
      <el-tabs v-model="tab" stretch>
        <el-tab-pane label="เข้าสู่ระบบ" name="login">
          <el-form ref="lForm" :model="lf" label-position="top" size="large" @submit.prevent="submit('login')">
            <el-form-item label="เบอร์โทร" prop="phone" :rules="phoneRule"><el-input v-model="lf.phone" inputmode="tel" autocomplete="username" placeholder="0812345678" /></el-form-item>
            <el-form-item label="รหัสผ่าน" prop="password" :rules="[{ required: true, message: 'กรอกรหัสผ่าน' }]"><el-input v-model="lf.password" type="password" show-password autocomplete="current-password" /></el-form-item>
            <el-button type="primary" native-type="submit" :loading="busy" style="width: 100%" round>เข้าสู่ระบบ</el-button>
          </el-form>
        </el-tab-pane>
        <el-tab-pane label="สมัครสมาชิก" name="register">
          <el-form ref="rForm" :model="rf" label-position="top" size="large" @submit.prevent="submit('register')">
            <el-form-item label="ชื่อ-นามสกุล" prop="name" :rules="[{ required: true, min: 2, message: 'กรอกชื่ออย่างน้อย 2 ตัวอักษร' }]"><el-input v-model="rf.name" autocomplete="name" /></el-form-item>
            <el-form-item label="เบอร์โทร" prop="phone" :rules="phoneRule"><el-input v-model="rf.phone" inputmode="tel" autocomplete="tel" placeholder="0812345678" /></el-form-item>
            <el-form-item label="รหัสผ่าน (อย่างน้อย 8 ตัว)" prop="password" :rules="[{ required: true, min: 8, message: 'รหัสผ่านอย่างน้อย 8 ตัวอักษร' }]"><el-input v-model="rf.password" type="password" show-password autocomplete="new-password" /></el-form-item>
            <el-button type="primary" native-type="submit" :loading="busy" style="width: 100%" round>สมัครสมาชิก</el-button>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<style scoped>
.box { max-width: 440px; margin: 20px auto; }
.head { text-align: center; margin-bottom: 10px; } .emoji { font-size: 44px; } h1 { margin: 4px 0; font-size: 26px; font-weight: 800; }
</style>
