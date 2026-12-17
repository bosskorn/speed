<script setup>
import { ref, onMounted } from 'vue';
import { get } from '../../api.js';
import { baht, dt, num } from '../../utils.js';
const rows = ref([]); const loading = ref(true);
onMounted(async () => { rows.value = await get('/admin/affiliates'); loading.value = false; });
</script>
<template>
  <el-card shadow="never">
    <el-table :data="rows" v-loading="loading" empty-text="ยังไม่มีนายหน้า">
      <el-table-column label="นายหน้า" min-width="160"><template #default="{ row }"><b>{{ row.name }}</b><div class="muted" style="font-size: 12px">{{ row.phone }}</div></template></el-table-column>
      <el-table-column prop="ref_code" label="รหัส" width="110" />
      <el-table-column label="คลิก" width="80"><template #default="{ row }">{{ num(row.clicks) }}</template></el-table-column>
      <el-table-column label="ออเดอร์" width="90"><template #default="{ row }">{{ num(row.orders) }}</template></el-table-column>
      <el-table-column label="ยอดขายที่นำมา" min-width="130"><template #default="{ row }">{{ baht(row.sales) }}</template></el-table-column>
      <el-table-column label="ค่าคอมเดือนนี้" min-width="130"><template #default="{ row }">{{ baht(row.this_month) }}</template></el-table-column>
      <el-table-column label="ค่าคอมสะสม" min-width="120"><template #default="{ row }">{{ baht(row.earned) }}</template></el-table-column>
      <el-table-column label="ยอดในกระเป๋า" min-width="120"><template #default="{ row }"><b>{{ baht(row.balance) }}</b></template></el-table-column>
      <el-table-column label="สมัครเมื่อ" min-width="140"><template #default="{ row }">{{ dt(row.created_at) }}</template></el-table-column>
    </el-table>
  </el-card>
</template>
