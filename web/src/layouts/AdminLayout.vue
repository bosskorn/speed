<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElNotification } from 'element-plus';
import { DataBoard, Tickets, Goods, Share, Money, Wallet, ChatDotRound, Setting, Menu, Shop } from '@element-plus/icons-vue';
import { useApp } from '../stores/app.js';
import { get, listen } from '../api.js';
import { baht } from '../utils.js';

const app = useApp(); const route = useRoute(); const router = useRouter();
const drawer = ref(false); const pend = ref({ to_ship: 0, wd: 0 }); let stop; let timer;
const menu = [
  { to: '/admin', label: 'แดชบอร์ด', icon: DataBoard },
  { to: '/admin/orders', label: 'ออเดอร์', icon: Tickets, badge: 'to_ship' },
  { to: '/admin/products', label: 'สินค้า & ราคากลุ่ม', icon: Goods },
  { to: '/admin/affiliates', label: 'นายหน้า', icon: Share },
  { to: '/admin/commissions', label: 'ค่าคอมรายเดือน', icon: Money },
  { to: '/admin/withdrawals', label: 'คำขอถอนเงิน', icon: Wallet, badge: 'wd' },
  { to: '/admin/leads', label: 'ลูกค้า OEM', icon: ChatDotRound },
  { to: '/admin/settings', label: 'ตั้งค่า', icon: Setting },
];
const title = computed(() => menu.find((m) => m.to === route.path)?.label || 'หลังบ้าน');
async function counts() { try { const s = await get('/admin/summary'); pend.value = { to_ship: s.to_ship, wd: s.pending_withdrawals.count }; } catch { /* ignore */ } }
function beep() {
  try { const c = new (window.AudioContext || window.webkitAudioContext)(); const o = c.createOscillator(); const g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.setValueAtTime(.15, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .5); o.start(); o.stop(c.currentTime + .5); } catch { /* ignore */ }
}
const fire = (type, detail) => window.dispatchEvent(new CustomEvent('admin-event', { detail: { type, ...detail } }));
onMounted(() => {
  counts();
  stop = listen('/admin/stream', {
    new_order: (d) => { beep(); ElNotification({ title: '🍬 ออเดอร์ใหม่!', message: `${d.product} × ${d.qty} · ${baht(d.total)} (${d.order_no})`, type: 'success', duration: 8000, onClick: () => router.push('/admin/orders') }); counts(); fire('new_order', d); },
    order_update: (d) => { counts(); fire('order_update', d); },
    withdrawal: (d) => { beep(); ElNotification({ title: '💰 คำขอถอนเงินใหม่', message: `ยอด ${baht(d.amount)}`, type: 'warning', duration: 8000, onClick: () => router.push('/admin/withdrawals') }); counts(); fire('withdrawal', d); },
    lead: (d) => { ElNotification({ title: 'ลูกค้า OEM ใหม่', type: 'info' }); fire('lead', d); },
  });
  timer = setInterval(counts, 60000);
});
onUnmounted(() => { stop?.(); clearInterval(timer); });
async function logout() { await app.logout(); router.push('/'); }
</script>

<template>
  <el-container class="adm">
    <el-aside width="236px" class="aside">
      <div class="brand">JSB<b>candy</b> <small>หลังบ้าน</small></div>
      <el-menu :default-active="route.path" router class="menu">
        <el-menu-item v-for="m in menu" :key="m.to" :index="m.to"><el-icon><component :is="m.icon" /></el-icon><span>{{ m.label }}</span>
          <el-tag v-if="m.badge && pend[m.badge]" type="danger" size="small" round effect="dark" style="margin-left: auto">{{ pend[m.badge] }}</el-tag></el-menu-item>
      </el-menu>
    </el-aside>
    <el-drawer v-model="drawer" direction="ltr" size="260px" :with-header="false">
      <div class="brand">JSB<b>candy</b></div>
      <el-menu :default-active="route.path" router @select="drawer = false">
        <el-menu-item v-for="m in menu" :key="m.to" :index="m.to"><el-icon><component :is="m.icon" /></el-icon><span>{{ m.label }}</span>
          <el-tag v-if="m.badge && pend[m.badge]" type="danger" size="small" round effect="dark" style="margin-left: auto">{{ pend[m.badge] }}</el-tag></el-menu-item>
      </el-menu>
    </el-drawer>
    <el-container direction="vertical">
      <el-header class="hd">
        <el-button class="burger" :icon="Menu" circle text @click="drawer = true" aria-label="เมนู" />
        <h1>{{ title }}</h1>
        <div class="r">
          <el-button :icon="Shop" round size="small" @click="router.push('/')">หน้าร้าน</el-button>
          <el-button round size="small" text @click="logout">ออกจากระบบ</el-button>
        </div>
      </el-header>
      <el-main class="mn"><slot /></el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.adm { min-height: 100vh; background: #f6f3fb; }
.aside { background: var(--ink); color: #fff; position: sticky; top: 0; height: 100vh; overflow: auto; }
.brand { font-weight: 800; font-size: 20px; padding: 20px; color: #fff; } .aside .brand b { background: linear-gradient(90deg, var(--pink), #c4a1ff); -webkit-background-clip: text; background-clip: text; color: transparent; } .brand small { font-weight: 500; opacity: .6; font-size: 12px; margin-left: 4px; }
:deep(.el-drawer .brand) { color: var(--ink); }
.menu { background: transparent; border: 0; --el-menu-text-color: #cfc6ea; --el-menu-hover-bg-color: #ffffff14; --el-menu-active-color: #fff; --el-menu-bg-color: transparent; }
.menu :deep(.el-menu-item.is-active) { background: linear-gradient(90deg, var(--pink), #c026d3); color: #fff; border-radius: 12px; }
.menu :deep(.el-menu-item) { margin: 2px 10px; border-radius: 12px; height: 46px; }
.hd { display: flex; align-items: center; gap: 10px; background: #fff; border-bottom: 1px solid var(--line); height: 60px; position: sticky; top: 0; z-index: 10; }
.hd h1 { font-size: 20px; margin: 0; font-weight: 800; } .hd .r { margin-left: auto; display: flex; gap: 6px; } .burger { display: none; }
.mn { padding: 20px; }
@media (max-width: 900px) { .aside { display: none; } .burger { display: inline-flex; } .mn { padding: 12px; } }
</style>
