<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { get } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht, dt, num } from '../../utils.js';
import ShareBox from '../../components/ShareBox.vue';

const app = useApp(); const router = useRouter();
const stats = ref(null); const products = ref([]); const sel = ref(''); const busy = ref(false); const orders = ref(30);
onMounted(async () => {
  products.value = await get('/products');
  if (app.user?.is_affiliate) stats.value = await get('/affiliate/stats');
});
const avgComm = computed(() => { const ps = products.value; return ps.length ? ps.reduce((a, p) => a + Math.floor((p.price * p.commission_rate) / 100), 0) / ps.length : 0; });
const maxRate = computed(() => Math.max(10, ...products.value.map((p) => p.commission_rate)));
const base = computed(() => `${location.origin}${sel.value ? `/p/${sel.value}` : '/'}?ref=${app.ref}`);
async function join() {
  if (!app.user) return router.push({ path: '/login', query: { mode: 'register', next: '/affiliate' } });
  busy.value = true;
  try { await app.joinAffiliate(); stats.value = await get('/affiliate/stats'); ElMessage.success('สมัครนายหน้าสำเร็จ! เริ่มแชร์ได้เลย'); } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; }
}
</script>

<template>
  <div class="container page-pad">
    <!-- ยังไม่เป็นนายหน้า -->
    <template v-if="!app.user?.is_affiliate">
      <div class="hero">
        <el-tag effect="dark" round>นายหน้า JSB · สมัครฟรี</el-tag>
        <h1>แชร์ลิงก์ลูกอม<br /><span class="grad-text">รับค่าคอมสูงสุด {{ maxRate }}%</span></h1>
        <p>ไม่ต้องสต็อกของ ไม่ต้องแพ็ก ไม่ต้องส่ง แค่แชร์ลิงก์ — ทุกออเดอร์ที่ซื้อผ่านลิงก์ของคุณ ค่าคอมเข้ากระเป๋าทันทีที่ลูกค้าชำระเงิน และ<b>ถอนได้เลย</b></p>
        <el-button type="primary" size="large" round :loading="busy" style="height: 52px; padding: 0 36px" @click="join">{{ app.user ? 'สมัครเป็นนายหน้าเลย' : 'สมัครสมาชิก & เป็นนายหน้า' }}</el-button>
      </div>
      <el-row :gutter="16" style="margin-top: 20px">
        <el-col :xs="24" :md="12" style="margin-bottom: 16px">
          <div class="card">
            <h3>🧮 ลองคำนวณรายได้</h3>
            <p class="muted">ถ้าเดือนนี้มีออเดอร์ผ่านลิงก์คุณ…</p>
            <el-slider v-model="orders" :min="1" :max="500" show-input size="large" />
            <div class="calc">≈ <b>{{ baht(Math.round(avgComm * orders)) }}</b> ต่อเดือน<div class="muted" style="font-size: 12px">คิดจากค่าคอมเฉลี่ย {{ baht(Math.round(avgComm)) }} ต่อชิ้น (ราคาปกติ)</div></div>
          </div>
        </el-col>
        <el-col :xs="24" :md="12" style="margin-bottom: 16px">
          <div class="card"><h3>ทำงานยังไง</h3>
            <el-timeline>
              <el-timeline-item type="primary">สมัครนายหน้า ได้ลิงก์ส่วนตัวทันที</el-timeline-item>
              <el-timeline-item type="primary">แชร์ลิงก์สินค้า/กลุ่มซื้อ ผ่าน LINE, Facebook, TikTok</el-timeline-item>
              <el-timeline-item type="primary">ลูกค้าสั่งและชำระเงิน → ค่าคอมเข้ากระเป๋า</el-timeline-item>
              <el-timeline-item type="success">กดถอนเข้าพร้อมเพย์/บัญชีธนาคาร (ค่าธรรมเนียม {{ baht(app.config.withdraw_fee) }}/ครั้ง)</el-timeline-item>
            </el-timeline></div>
        </el-col>
      </el-row>
    </template>

    <!-- แดชบอร์ดนายหน้า -->
    <template v-else>
      <h1 class="page-title">แดชบอร์ดนายหน้า</h1>
      <el-skeleton v-if="!stats" :rows="5" animated />
      <template v-else>
        <el-row :gutter="12">
          <el-col :xs="12" :md="6" v-for="s in [['ยอดในกระเป๋า', baht(stats.balance), 'var(--pink)'], ['ค่าคอมเดือนนี้', baht(stats.this_month), 'var(--ink)'], ['ค่าคอมสะสม', baht(stats.earned), 'var(--ink)'], ['คลิก / ออเดอร์', `${num(stats.clicks)} / ${num(stats.orders)}`, 'var(--ink)']]" :key="s[0]" style="margin-bottom: 12px">
            <div class="card stat"><div class="muted">{{ s[0] }}</div><div class="n" :style="{ color: s[2] }">{{ s[1] }}</div></div>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :xs="24" :md="12" style="margin-bottom: 16px">
            <div class="card">
              <h3 style="margin-top: 0">ลิงก์ของคุณ</h3>
              <el-select v-model="sel" placeholder="หน้าแรกร้าน" clearable size="large" style="width: 100%; margin-bottom: 12px">
                <el-option label="หน้าแรกร้าน (ทุกสินค้า)" value="" />
                <el-option v-for="p in products" :key="p.slug" :label="`${p.name} — ค่าคอม ${p.commission_rate}%`" :value="p.slug" />
              </el-select>
              <ShareBox :url="base" text="ลูกอมจาก JSB Candy ซื้อกลุ่มยิ่งแชร์ยิ่งถูก" :title="`รหัสนายหน้า ${app.ref}`" />
              <el-button style="margin-top: 14px" round @click="router.push('/wallet')">💰 ไปถอนเงิน</el-button>
            </div>
          </el-col>
          <el-col :xs="24" :md="12" style="margin-bottom: 16px">
            <div class="card"><h3 style="margin-top: 0">ออเดอร์ล่าสุดจากลิงก์คุณ</h3>
              <el-empty v-if="!stats.recent.length" description="ยังไม่มีออเดอร์ — แชร์ลิงก์เลย!" :image-size="70" />
              <div v-for="r in stats.recent" :key="r.order_no" class="rec">
                <div><b>{{ r.product_name }} × {{ r.qty }}</b><div class="muted tiny">{{ r.buyer }} · {{ dt(r.paid_at) }}</div></div>
                <b class="money-up">+{{ baht(r.commission_amount) }}</b>
              </div>
            </div>
          </el-col>
        </el-row>
      </template>
    </template>
  </div>
</template>

<style scoped>
.hero { background: var(--pink-soft); border: 1px solid var(--pink-tint); border-radius: 32px; padding: 40px; } .hero h1 { font-size: 46px; line-height: 1.15; margin: 14px 0; font-weight: 800; letter-spacing: -1px; } .hero p { max-width: 620px; line-height: 1.7; font-size: 17px; }
.calc { font-size: 22px; margin-top: 14px; text-align: center; background: var(--pink-soft); padding: 16px; border-radius: 18px; } .calc b { font-size: 34px; color: var(--pink); }
.stat .n { font-size: 24px; font-weight: 800; } h3 { margin: 0 0 10px; }
.rec { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px dashed var(--line-strong); } .tiny { font-size: 12px; }
@media (max-width: 640px) { .hero { padding: 24px 20px; border-radius: 24px; } .hero h1 { font-size: 30px; } .stat .n { font-size: 19px; } }
</style>
