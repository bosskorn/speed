import { createRouter, createWebHistory } from 'vue-router';
import { useApp } from './stores/app.js';

const shop = (name) => () => import(`./views/shop/${name}.vue`);
const adm = (name) => () => import(`./views/admin/${name}.vue`);

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, from, saved) => saved || (to.hash ? { el: to.hash, top: 80, behavior: 'smooth' } : { top: 0 }),
  routes: [
    { path: '/', component: shop('Home'), meta: { title: 'JSB Candy — ลูกอมยุคใหม่ ยิ่งแชร์ ยิ่งถูก' } },
    { path: '/p/:slug', component: shop('Product') },
    { path: '/g/:code', component: shop('Group') },
    { path: '/checkout', component: shop('Checkout'), meta: { auth: true, title: 'ที่อยู่จัดส่ง' } },
    { path: '/pay/:no', component: shop('Pay'), meta: { auth: true, title: 'ชำระเงิน' } },
    { path: '/order/:no', component: shop('Order'), meta: { title: 'ติดตามออเดอร์' } },
    { path: '/track', component: shop('Track'), meta: { title: 'ติดตามพัสดุ' } },
    { path: '/login', component: shop('Login'), meta: { title: 'เข้าสู่ระบบ' } },
    { path: '/me', component: shop('Me'), meta: { auth: true, title: 'บัญชีของฉัน' } },
    { path: '/wallet', component: shop('Wallet'), meta: { auth: true, title: 'กระเป๋าเงิน' } },
    { path: '/affiliate', component: shop('Affiliate'), meta: { title: 'นายหน้า JSB — แชร์รับค่าคอม' } },
    { path: '/oem', component: shop('Oem'), meta: { title: 'รับผลิตลูกอม OEM' } },
    { path: '/admin', component: adm('Dashboard'), meta: { admin: true, title: 'แดชบอร์ด' } },
    { path: '/admin/orders', component: adm('Orders'), meta: { admin: true, title: 'ออเดอร์' } },
    { path: '/admin/products', component: adm('Products'), meta: { admin: true, title: 'สินค้า' } },
    { path: '/admin/affiliates', component: adm('Affiliates'), meta: { admin: true, title: 'นายหน้า' } },
    { path: '/admin/commissions', component: adm('Commissions'), meta: { admin: true, title: 'ค่าคอมรายเดือน' } },
    { path: '/admin/withdrawals', component: adm('Withdrawals'), meta: { admin: true, title: 'คำขอถอนเงิน' } },
    { path: '/admin/leads', component: adm('Leads'), meta: { admin: true, title: 'ลูกค้า OEM' } },
    { path: '/admin/settings', component: adm('Settings'), meta: { admin: true, title: 'ตั้งค่า' } },
    { path: '/:pathMatch(.*)*', component: shop('NotFound'), meta: { title: 'ไม่พบหน้านี้' } },
  ],
});

router.beforeEach(async (to) => {
  const app = useApp();
  if (!app.ready) await app.init();
  if ((to.meta.auth || to.meta.admin) && !app.user) return { path: '/login', query: { next: to.fullPath } };
  if (to.meta.admin && app.user.role !== 'admin') return { path: '/' };
});
router.afterEach((to) => { document.title = to.meta.title ? `${to.meta.title} | JSB Candy` : 'JSB Candy'; });
