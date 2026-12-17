<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { get } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht, dt, ORDER_STATUS } from '../../utils.js';

const app = useApp(); const router = useRouter();
const orders = ref(null);
onMounted(async () => { orders.value = await get('/orders'); app.refresh(); });
async function logout() { await app.logout(); router.push('/'); }
</script>

<template>
  <div class="container page-pad">
    <div class="me card">
      <el-avatar :size="56" class="av">{{ app.user.name.slice(0, 1) }}</el-avatar>
      <div style="flex: 1"><h1 class="page-title" style="margin: 0 0 2px">{{ app.user.name }}</h1><div class="muted">{{ app.user.phone }}</div></div>
      <div class="bal" @click="router.push('/wallet')"><div class="muted">กระเป๋าเงิน</div><b>{{ baht(app.user.balance) }}</b></div>
    </div>
    <div class="quick">
      <el-button round @click="router.push('/wallet')">💰 กระเป๋า / ถอนเงิน</el-button>
      <el-button round @click="router.push('/affiliate')">{{ app.user.is_affiliate ? '📈 แดชบอร์ดนายหน้า' : '💸 สมัครนายหน้า' }}</el-button>
      <el-button v-if="app.isAdmin" round type="primary" @click="router.push('/admin')">⚙️ หลังบ้าน</el-button>
      <el-button round text @click="logout">ออกจากระบบ</el-button>
    </div>

    <h2 class="section-title" style="font-size: 20px; margin-top: 18px">ออเดอร์ของฉัน</h2>
    <el-skeleton v-if="!orders" :rows="4" animated />
    <el-empty v-else-if="!orders.length" description="ยังไม่มีออเดอร์"><el-button type="primary" round @click="router.push('/')">เลือกลูกอม</el-button></el-empty>
    <div v-else class="stack">
      <router-link v-for="o in orders" :key="o.order_no" :to="o.status === 'pending_payment' ? `/pay/${o.order_no}` : `/order/${o.order_no}`" class="card oc">
        <div class="r1"><b>{{ o.product_name }} × {{ o.qty }}</b><el-tag :type="ORDER_STATUS[o.status].type" round>{{ ORDER_STATUS[o.status].label }}</el-tag></div>
        <div class="r2 muted"><span>{{ o.order_no }} · {{ dt(o.created_at) }}</span><b>{{ baht(o.net_paid) }}</b></div>
        <div v-if="o.refunded_total" class="money-up" style="font-size: 13px">คืนส่วนต่างกลุ่ม {{ baht(o.refunded_total) }}</div>
        <div v-if="o.tracking_no" class="muted" style="font-size: 13px">📦 {{ o.tracking_no }}</div>
      </router-link>
    </div>
  </div>
</template>

<style scoped>
.me { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; } .av { background: linear-gradient(135deg, var(--pink), var(--grape)); color: #fff; font-size: 22px; font-weight: 700; }
.bal { background: linear-gradient(135deg, #fff0f6, #f3e8ff); padding: 10px 18px; border-radius: 18px; cursor: pointer; } .bal b { font-size: 22px; color: var(--grape); }
.quick { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.oc { display: block; text-decoration: none; color: inherit; padding: 16px 18px; } .oc:hover { border-color: var(--pink); }
.r1, .r2 { display: flex; justify-content: space-between; gap: 8px; align-items: center; } .r2 { margin-top: 4px; font-size: 14px; }
</style>
