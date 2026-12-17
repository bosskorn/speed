<script setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { House, Shop, Share, Wallet, User, Menu, Van, Box } from '@element-plus/icons-vue';
import { useApp } from '../stores/app.js';
import { baht } from '../utils.js';

const app = useApp();
const route = useRoute();
const router = useRouter();
const drawer = ref(false);
const links = [
  { to: '/', label: 'ร้านค้า' },
  { to: '/affiliate', label: 'สมัครนายหน้า' },
  { to: '/oem', label: 'รับผลิต OEM' },
  { to: '/track', label: 'ติดตามพัสดุ' },
];
const tabs = [
  { to: '/', label: 'หน้าแรก', icon: House },
  { to: '/affiliate', label: 'นายหน้า', icon: Share },
  { to: '/track', label: 'พัสดุ', icon: Van },
  { to: '/wallet', label: 'กระเป๋า', icon: Wallet },
  { to: '/me', label: 'ฉัน', icon: User },
];
const hideTabs = computed(() => ['/checkout'].includes(route.path) || route.path.startsWith('/pay/'));
const active = (to) => (to === '/' ? route.path === '/' : route.path.startsWith(to));
async function logout() { await app.logout(); router.push('/'); }
</script>

<template>
  <div class="shop">
    <header class="top">
      <div class="container bar">
        <el-button class="burger" :icon="Menu" circle text @click="drawer = true" aria-label="เมนู" />
        <router-link to="/" class="logo"><span class="dot"></span>JSB<b>candy</b></router-link>
        <nav class="links">
          <router-link v-for="l in links" :key="l.to" :to="l.to" :class="{ on: active(l.to) }">{{ l.label }}</router-link>
        </nav>
        <div class="right">
          <template v-if="app.user">
            <router-link to="/wallet" class="bal"><el-icon><Wallet /></el-icon>{{ baht(app.user.balance) }}</router-link>
            <el-dropdown trigger="click">
              <el-avatar :size="36" class="avatar">{{ app.user.name.slice(0, 1) }}</el-avatar>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="router.push('/me')">ออเดอร์ของฉัน</el-dropdown-item>
                  <el-dropdown-item @click="router.push('/wallet')">กระเป๋าเงิน / ถอนเงิน</el-dropdown-item>
                  <el-dropdown-item @click="router.push('/affiliate')">นายหน้า</el-dropdown-item>
                  <el-dropdown-item v-if="app.isAdmin" @click="router.push('/admin')">หลังบ้านแอดมิน</el-dropdown-item>
                  <el-dropdown-item divided @click="logout">ออกจากระบบ</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <el-button v-else type="primary" round @click="router.push({ path: '/login', query: { next: route.fullPath } })">เข้าสู่ระบบ</el-button>
        </div>
      </div>
    </header>

    <el-drawer v-model="drawer" direction="ltr" size="78%" :with-header="false">
      <div class="drawer">
        <div class="logo big"><span class="dot"></span>JSB<b>candy</b></div>
        <router-link v-for="l in links" :key="l.to" :to="l.to" class="dlink" @click="drawer = false">{{ l.label }}</router-link>
        <router-link to="/me" class="dlink" @click="drawer = false">ออเดอร์ของฉัน</router-link>
        <router-link to="/wallet" class="dlink" @click="drawer = false">กระเป๋าเงิน</router-link>
        <router-link v-if="app.isAdmin" to="/admin" class="dlink" @click="drawer = false">หลังบ้านแอดมิน</router-link>
      </div>
    </el-drawer>

    <main><slot /></main>

    <footer class="foot">
      <div class="container">
        <div class="cols">
          <div>
            <div class="logo"><span class="dot"></span>JSB<b>candy</b></div>
            <p class="muted">ลูกอมและเยลลี่จากโรงงานของเราเอง สดใหม่ทุกล็อต ส่งตรงถึงบ้าน</p>
          </div>
          <div><b>ช้อป</b><router-link to="/">สินค้าทั้งหมด</router-link><router-link to="/track">ติดตามพัสดุ</router-link></div>
          <div><b>หารายได้</b><router-link to="/affiliate">สมัครนายหน้า</router-link><router-link to="/wallet">กระเป๋าเงิน / ถอนเงิน</router-link></div>
          <div><b>ธุรกิจ</b><router-link to="/oem">รับผลิต OEM</router-link></div>
        </div>
        <div class="copy">© {{ new Date().getFullYear() }} JSB Candy · ทุกชิ้นผลิตในประเทศไทย</div>
      </div>
    </footer>

    <nav v-if="!hideTabs" class="tabbar">
      <router-link v-for="t in tabs" :key="t.to" :to="t.to" :class="{ on: active(t.to) }">
        <el-icon :size="22"><component :is="t.icon" /></el-icon><span>{{ t.label }}</span>
      </router-link>
    </nav>
  </div>
</template>

<style scoped>
.shop { min-height: 100vh; display: flex; flex-direction: column; }
main { flex: 1; }
.top { position: sticky; top: 0; z-index: 50; background: rgba(255, 248, 252, .86); backdrop-filter: blur(14px); border-bottom: 1px solid var(--line); }
.bar { display: flex; align-items: center; gap: 18px; height: 64px; }
.burger { display: none; }
.logo { font-weight: 800; font-size: 22px; letter-spacing: -.5px; text-decoration: none; display: flex; align-items: center; gap: 6px; color: var(--ink); }
.logo b { font-weight: 800; background: linear-gradient(90deg, var(--pink), var(--grape)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.logo.big { font-size: 26px; margin-bottom: 18px; }
.dot { width: 22px; height: 22px; border-radius: 50%; background: radial-gradient(circle at 30% 30%, #fff8, transparent 40%), linear-gradient(135deg, var(--pink), var(--grape)); display: inline-block; box-shadow: 0 2px 8px rgba(255, 61, 129, .4); }
.links { display: flex; gap: 6px; margin-left: 12px; }
.links a { text-decoration: none; padding: 8px 14px; border-radius: 999px; font-weight: 500; color: var(--ink); }
.links a:hover { background: #fff; }
.links a.on { background: var(--ink); color: #fff; }
.right { margin-left: auto; display: flex; align-items: center; gap: 12px; }
.bal { display: flex; align-items: center; gap: 4px; text-decoration: none; font-weight: 700; background: #fff; border: 1px solid var(--line-strong); padding: 6px 12px; border-radius: 999px; color: var(--grape); }
.avatar { background: linear-gradient(135deg, var(--pink), var(--grape)); color: #fff; font-weight: 700; cursor: pointer; }
.drawer { display: flex; flex-direction: column; }
.dlink { text-decoration: none; padding: 14px 4px; border-bottom: 1px solid var(--line); font-weight: 500; font-size: 17px; }
.foot { margin-top: 40px; background: var(--ink); color: #d9d2ee; padding: 40px 0 24px; }
.foot .cols { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 24px; }
.foot .cols > div { display: flex; flex-direction: column; gap: 8px; }
.foot .logo { color: #fff; }
.foot .muted { color: #a79fc4; }
.foot a { color: #d9d2ee; text-decoration: none; }
.foot a:hover { color: #fff; }
.foot b { color: #fff; }
.copy { margin-top: 24px; font-size: 13px; color: #8f87ad; border-top: 1px solid #ffffff1a; padding-top: 16px; }
.tabbar { display: none; }
@media (max-width: 860px) {
  .links { display: none; }
  .burger { display: inline-flex; margin-left: -8px; }
  .bar { height: 56px; gap: 8px; }
  .logo { font-size: 20px; }
  .foot { padding-bottom: 90px; }
  .foot .cols { grid-template-columns: 1fr 1fr; }
  .tabbar { display: grid; grid-template-columns: repeat(5, 1fr); position: fixed; left: 0; right: 0; bottom: 0; z-index: 60; background: #fff; border-top: 1px solid var(--line);
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom)); box-shadow: 0 -6px 20px rgba(27, 16, 53, .06); }
  .tabbar a { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 11px; line-height: 1.5; text-decoration: none; color: var(--muted); padding: 4px 0; font-weight: 500; }
  .tabbar a.on { color: var(--pink); font-weight: 700; }
}
</style>
