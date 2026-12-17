<script setup>
import { ref, onMounted } from 'vue';
import { get } from '../../api.js';
import { dt } from '../../utils.js';
const rows = ref([]); onMounted(async () => { rows.value = await get('/admin/leads'); });
</script>
<template>
  <el-card shadow="never"><el-table :data="rows" empty-text="ยังไม่มีผู้สนใจ OEM">
    <el-table-column prop="name" label="ชื่อ" min-width="140" /><el-table-column prop="phone" label="โทร" width="130" /><el-table-column prop="company" label="บริษัท/แบรนด์" min-width="150" />
    <el-table-column prop="quantity" label="ปริมาณ" min-width="120" /><el-table-column prop="message" label="รายละเอียด" min-width="260" /><el-table-column label="เมื่อ" min-width="150"><template #default="{ row }">{{ dt(row.created_at) }}</template></el-table-column>
  </el-table></el-card>
</template>
