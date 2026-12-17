<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { Download } from '@element-plus/icons-vue';
import { get } from '../../api.js';
import { baht } from '../../utils.js';
const rep = ref(null); const month = ref('');
async function load() { rep.value = await get(`/admin/commissions?month=${month.value}`); month.value = rep.value.month; }
const onEv = () => load();
onMounted(() => { load(); window.addEventListener('admin-event', onEv); });
onUnmounted(() => window.removeEventListener('admin-event', onEv));
</script>
<template>
  <el-skeleton v-if="!rep" :rows="6" animated />
  <div v-else>
    <el-row :gutter="12" style="margin-bottom: 12px">
      <el-col :xs="24" :md="8"><el-card shadow="never" class="tot"><div class="muted">ค่าคอมที่ต้องจ่ายเดือน {{ rep.month }}</div><div class="v">{{ baht(rep.total) }}</div><div class="muted">{{ rep.rows.length }} นายหน้า</div></el-card></el-col>
      <el-col :xs="24" :md="16"><el-card shadow="never"><div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap">
        <b>เลือกเดือน</b>
        <el-select v-model="month" style="width: 160px" @change="load"><el-option v-for="m in rep.months" :key="m.m" :value="m.m" :label="`${m.m} · ${baht(m.total)}`" /><el-option v-if="!rep.months.length" :value="rep.month" :label="rep.month" /></el-select>
        <el-button :icon="Download" tag="a" :href="`/api/admin/commissions.csv?month=${month}`">ดาวน์โหลด CSV</el-button>
        <span class="muted" style="font-size: 12px">ค่าคอม = ผลรวมรายการค่าคอมสุทธิในเดือน (หักออเดอร์ที่ยกเลิก/ปรับตามราคากลุ่มแล้ว)</span></div></el-card></el-col>
    </el-row>
    <el-card shadow="never">
      <el-table :data="rep.rows" empty-text="เดือนนี้ยังไม่มีค่าคอม" show-summary :summary-method="() => ['รวม', '', '', baht(rep.total), '']">
        <el-table-column label="นายหน้า" min-width="170"><template #default="{ row }"><b>{{ row.name }}</b><div class="muted" style="font-size: 12px">{{ row.phone }} · {{ row.ref_code }}</div></template></el-table-column>
        <el-table-column prop="orders" label="ออเดอร์" width="100" />
        <el-table-column label="ค่าคอมเดือนนี้" min-width="140"><template #default="{ row }"><b>{{ baht(row.earned) }}</b></template></el-table-column>
        <el-table-column label="ยอดคงเหลือในกระเป๋า (ถอนได้)" min-width="200"><template #default="{ row }">{{ baht(row.balance) }}</template></el-table-column>
      </el-table>
    </el-card>
  </div>
</template>
<style scoped>.tot { border-radius: 18px; } .v { font-size: 34px; font-weight: 800; color: var(--pink); }</style>
