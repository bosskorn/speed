<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { get } from '../../api.js';
import { baht, num, dt, ORDER_STATUS } from '../../utils.js';

const router = useRouter();
const s = ref(null); const recent = ref([]);
async function load() { [s.value, recent.value] = await Promise.all([get('/admin/summary'), get('/admin/orders')]); recent.value = recent.value.slice(0, 8); }
const onEv = () => load();
onMounted(() => { load(); window.addEventListener('admin-event', onEv); });
onUnmounted(() => window.removeEventListener('admin-event', onEv));
const max = computed(() => Math.max(1, ...s.value.days.map((d) => d.revenue)));
const cards = computed(() => s.value && [
  { l: 'ออเดอร์วันนี้', v: num(s.value.today.orders), sub: baht(s.value.today.revenue), c: 'var(--ink)' },
  { l: 'ยอดขายเดือนนี้', v: baht(s.value.month.revenue), sub: `${num(s.value.month.orders)} ออเดอร์`, c: 'var(--ink)' },
  { l: 'กำไรเดือนนี้ (ประมาณการ)', v: baht(s.value.month.profit), sub: `จาก ${num(s.value.month.profit_orders)} ออเดอร์ที่ใส่ต้นทุนแล้ว`, c: s.value.month.profit < 0 ? 'var(--bad)' : 'var(--ok)' },
  { l: 'ต้องแพ็ก/ส่ง', v: num(s.value.to_ship), sub: 'ออเดอร์ที่ชำระแล้ว', c: 'var(--pink)', to: '/admin/orders' },
  { l: 'ค่าคอมที่ต้องจ่ายเดือนนี้', v: baht(s.value.month.commission), sub: `สะสมทั้งหมด ${baht(s.value.commission_all)}`, c: 'var(--pink)', to: '/admin/commissions' },
  { l: 'คำขอถอนรอโอน', v: num(s.value.pending_withdrawals.count), sub: baht(s.value.pending_withdrawals.net), c: 'var(--pink)', to: '/admin/withdrawals' },
  { l: 'ยอดค้างในกระเป๋านายหน้า/ลูกค้า', v: baht(s.value.wallet_liability), sub: 'เงินที่ผู้ใช้ถอนได้', c: 'var(--ink)' },
]);
</script>

<template>
  <el-skeleton v-if="!s" :rows="8" animated />
  <div v-else>
    <el-row :gutter="12">
      <el-col v-for="c in cards" :key="c.l" :xs="12" :sm="8" :lg="3" style="margin-bottom: 12px">
        <el-card shadow="never" class="stat" :class="{ link: c.to }" @click="c.to && router.push(c.to)">
          <div class="l">{{ c.l }}</div><div class="v" :style="{ color: c.c }">{{ c.v }}</div><div class="sub">{{ c.sub }}</div>
        </el-card>
      </el-col>
    </el-row>
    <el-row :gutter="12">
      <el-col :xs="24" :lg="15" style="margin-bottom: 12px">
        <el-card shadow="never"><template #header><b>ยอดขาย 14 วันล่าสุด</b></template>
          <div class="chart"><div v-for="d in s.days" :key="d.day" class="col" :title="`${d.day}: ${baht(d.revenue)} (${d.orders} ออเดอร์)`">
            <div class="val">{{ d.orders || '' }}</div><div class="bar" :style="{ height: Math.max(3, (d.revenue / max) * 130) + 'px' }"></div><div class="day">{{ d.day.slice(8) }}</div></div></div>
          <div class="muted" style="font-size: 12px">ตัวเลขบนแท่ง = จำนวนออเดอร์ · ความสูง = ยอดขาย</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="9" style="margin-bottom: 12px">
        <el-card shadow="never"><template #header><b>สต็อกใกล้หมด</b></template>
          <el-empty v-if="!s.low_stock.length" description="สต็อกปกติ" :image-size="50" />
          <div v-for="p in s.low_stock" :key="p.id" class="ls"><span>{{ p.name }}</span><el-tag :type="p.stock < 10 ? 'danger' : 'warning'" size="small">{{ p.stock }} ชิ้น</el-tag></div>
          <div class="muted" style="margin-top: 10px; font-size: 13px">กลุ่มที่เปิดอยู่ตอนนี้: <b>{{ s.open_groups }}</b> · สมาชิก: {{ s.users }} · นายหน้า: {{ s.affiliates }}</div>
        </el-card>
      </el-col>
    </el-row>
    <el-card shadow="never"><template #header><div class="hr"><b>ออเดอร์ล่าสุด</b><el-button text type="primary" @click="router.push('/admin/orders')">ดูทั้งหมด</el-button></div></template>
      <el-table :data="recent" size="small" @row-click="router.push('/admin/orders')">
        <el-table-column prop="order_no" label="เลขที่" min-width="140" />
        <el-table-column label="สินค้า" min-width="170"><template #default="{ row }">{{ row.product_name }} ×{{ row.qty }}</template></el-table-column>
        <el-table-column label="ยอด" width="100"><template #default="{ row }">{{ baht(row.net_paid) }}</template></el-table-column>
        <el-table-column label="สถานะ" width="140"><template #default="{ row }"><el-tag :type="ORDER_STATUS[row.status].type" size="small">{{ ORDER_STATUS[row.status].label }}</el-tag></template></el-table-column>
        <el-table-column label="เวลา" min-width="140"><template #default="{ row }">{{ dt(row.created_at) }}</template></el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.stat { border-radius: 18px; height: 100%; } .stat.link { cursor: pointer; } .stat.link:hover { border-color: var(--pink); }
.l { font-size: 12px; color: var(--muted); min-height: 32px; } .v { font-size: 24px; font-weight: 800; margin: 2px 0; } .sub { font-size: 12px; color: var(--muted); }
.chart { display: flex; align-items: flex-end; gap: 6px; height: 190px; padding-top: 10px; } .col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; }
.bar { width: 100%; max-width: 28px; background: var(--pink); border-radius: 8px 8px 3px 3px; } .val { font-size: 11px; color: var(--muted); height: 16px; } .day { font-size: 11px; color: var(--muted); margin-top: 4px; }
.ls { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed var(--line-strong); } .hr { display: flex; justify-content: space-between; align-items: center; }
</style>
