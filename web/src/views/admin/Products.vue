<script setup>
import { ref, computed, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { get, post, put } from '../../api.js';
import { baht } from '../../utils.js';
import CandyArt from '../../components/CandyArt.vue';
import ProductImage from '../../components/ProductImage.vue';

const rows = ref([]); const cat = ref(''); const view = ref('all');
const CAT = { lollipop: 'อมยิ้ม', candy: 'ลูกอม', 'sour-candy': 'ลูกอมเปรี้ยว' };
const shown = computed(() => rows.value.filter((r) => (!cat.value || r.category === cat.value) && (view.value === 'all' || (view.value === 'draft' ? !r.priced : r.priced))));
const draftCount = computed(() => rows.value.filter((r) => !r.priced).length); const dlg = ref(false); const busy = ref(false); const f = ref(null); const editing = ref(null);
const load = async () => { rows.value = await get('/admin/products'); };
onMounted(load);
const blank = () => ({ slug: '', name: '', tagline: '', flavor: '', category: null, description: '', weight_g: 100, stock: 100, active: true, color1: '#d6245c', color2: '#5b1130', shape: 'pouch', commission_rate: 10, sort: rows.value.length, tiers: [{ min: 1, price: 59 }, { min: 3, price: 52 }, { min: 5, price: 45 }, { min: 10, price: 39 }] });
function edit(p) {
  editing.value = p?.id || null;
  if (!p) f.value = blank();
  else if (!p.priced) f.value = { ...p, active: true, weight_g: p.weight_g || null, stock: p.stock, tiers: [1, 3, 5, 10].map((min) => ({ min, price: null })) }; // ฉบับร่าง: ให้กรอกราคาเอง
  else f.value = { ...p, tiers: p.tiers.map((t) => ({ min: t.min, price: t.price / 100 })) };
  dlg.value = true;
}
const addTier = () => { const l = f.value.tiers[f.value.tiers.length - 1]; f.value.tiers.push({ min: l.min + 5, price: Math.max(1, l.price - 5) }); };
async function save() {
  busy.value = true;
  try {
    const body = { ...f.value, tiers: f.value.tiers.map((t) => ({ min: t.min, price: Math.round(t.price * 100) })) };
    editing.value ? await put(`/admin/products/${editing.value}`, body) : await post('/admin/products', body);
    dlg.value = false; ElMessage.success('บันทึกแล้ว'); load();
  } catch (e) { ElMessage.error(e.message); } finally { busy.value = false; }
}
async function toggle(p) { try { await put(`/admin/products/${p.id}`, { ...p, active: !p.active }); load(); } catch (e) { ElMessage.error(e.message); } }
</script>

<template>
  <div>
    <div style="display: flex; justify-content: space-between; margin-bottom: 12px"><div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center">
        <el-radio-group v-model="view"><el-radio-button value="all">ทั้งหมด ({{ rows.length }})</el-radio-button><el-radio-button value="draft">ยังไม่ตั้งราคา ({{ draftCount }})</el-radio-button><el-radio-button value="priced">พร้อมขาย</el-radio-button></el-radio-group>
        <el-select v-model="cat" placeholder="ทุกหมวด" clearable style="width: 150px"><el-option v-for="(l, k) in CAT" :key="k" :label="l" :value="k" /></el-select>
      </div><el-button type="primary" @click="edit(null)">+ เพิ่มสินค้า</el-button></div>
    <el-card shadow="never">
      <el-table :data="shown" empty-text="ไม่พบสินค้า">
        <el-table-column width="96"><template #default="{ row }"><div style="width: 72px"><ProductImage :p="row" /></div></template></el-table-column>
        <el-table-column label="สินค้า" min-width="200"><template #default="{ row }"><b>{{ row.name }}</b><div class="muted" style="font-size: 12px">{{ CAT[row.category] || 'ไม่ระบุหมวด' }}<span v-if="row.weight_g"> · {{ row.weight_g }}g</span></div><el-tag v-if="row.is_new" size="small" style="margin-right: 4px">ใหม่</el-tag><el-tag v-if="row.is_best" size="small" type="warning" effect="plain">ขายดี</el-tag></template></el-table-column>
        <el-table-column label="ขั้นราคากลุ่ม" min-width="260"><template #default="{ row }"><el-tag v-if="!row.priced" type="warning" effect="plain">ยังไม่ตั้งราคา</el-tag><template v-if="row.priced"><el-tag v-for="t in row.tiers" :key="t.min" size="small" effect="plain" style="margin: 2px">{{ t.min }}+ คน {{ baht(t.price) }}</el-tag></template></template></el-table-column>
        <el-table-column label="ค่าคอม" width="90"><template #default="{ row }">{{ row.commission_rate }}%</template></el-table-column>
        <el-table-column label="สต็อก" width="90"><template #default="{ row }"><el-tag :type="row.stock < 30 ? 'danger' : 'success'" size="small">{{ row.stock }}</el-tag></template></el-table-column>
        <el-table-column label="แสดง" width="80"><template #default="{ row }"><el-switch :model-value="row.active" :disabled="!row.priced" @change="toggle(row)" /></template></el-table-column>
        <el-table-column width="90"><template #default="{ row }"><el-button size="small" @click="edit(row)">แก้ไข</el-button></template></el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dlg" :title="editing ? 'แก้ไขสินค้า' : 'เพิ่มสินค้า'" width="min(760px, 96vw)" top="4vh">
      <el-form v-if="f" :model="f" label-position="top">
        <el-row :gutter="12">
          <el-col :xs="24" :sm="14"><el-form-item label="ชื่อสินค้า"><el-input v-model="f.name" /></el-form-item></el-col>
          <el-col :xs="24" :sm="10"><el-form-item label="slug (a-z 0-9 -)"><el-input v-model="f.slug" :disabled="!!editing" /></el-form-item></el-col>
          <el-col :xs="24" :sm="12"><el-form-item label="คำโปรย"><el-input v-model="f.tagline" /></el-form-item></el-col>
          <el-col :xs="24" :sm="12"><el-form-item label="รสชาติ"><el-input v-model="f.flavor" /></el-form-item></el-col>
          <el-col :xs="24" :sm="12"><el-form-item label="หมวด"><el-select v-model="f.category" clearable placeholder="ไม่ระบุ" style="width: 100%"><el-option v-for="(l, k) in CAT" :key="k" :label="l" :value="k" /></el-select></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="รายละเอียด"><el-input v-model="f.description" type="textarea" :rows="3" /></el-form-item></el-col>
          <el-col :xs="12" :sm="6"><el-form-item label="น้ำหนัก (g)"><el-input-number v-model="f.weight_g" :min="1" style="width: 100%" /></el-form-item></el-col>
          <el-col :xs="12" :sm="6"><el-form-item label="สต็อก"><el-input-number v-model="f.stock" :min="0" style="width: 100%" /></el-form-item></el-col>
          <el-col :xs="12" :sm="6"><el-form-item label="ค่าคอม (%)"><el-input-number v-model="f.commission_rate" :min="0" :max="50" :step="0.5" style="width: 100%" /></el-form-item></el-col>
          <el-col :xs="12" :sm="6"><el-form-item label="แสดงหน้าร้าน"><el-switch v-model="f.active" /></el-form-item></el-col>
          <el-col :xs="24" :sm="12"><el-form-item label="รูปทรงแพ็กเกจ"><el-radio-group v-model="f.shape"><el-radio-button value="pouch">ซอง</el-radio-button><el-radio-button value="jar">กระปุก</el-radio-button><el-radio-button value="wrap">เม็ดห่อ</el-radio-button><el-radio-button value="box">กล่อง</el-radio-button></el-radio-group></el-form-item></el-col>
          <el-col :xs="24" :sm="12"><el-form-item label="สีหลัก / สีรอง"><el-color-picker v-model="f.color1" /> <el-color-picker v-model="f.color2" style="margin-left: 8px" /><div style="width: 54px; margin-left: 16px"><CandyArt :color1="f.color1" :color2="f.color2" :shape="f.shape" seed="preview" /></div></el-form-item></el-col>
        </el-row>
        <el-form-item label="ขั้นราคากลุ่ม — ยิ่งคนเข้ากลุ่มเยอะ ราคายิ่งลด (ขั้นแรกต้องเป็น 1 คน = ราคาปกติ)">
          <div v-for="(t, i) in f.tiers" :key="i" class="tier">
            <el-input-number v-model="t.min" :min="1" :disabled="i === 0" /><span>คนขึ้นไป →</span><el-input-number v-model="t.price" :min="1" :precision="2" placeholder="ราคา" /><span>บาท/ชิ้น</span>
            <el-button v-if="i > 0" text type="danger" @click="f.tiers.splice(i, 1)">ลบ</el-button>
          </div>
          <el-button v-if="f.tiers.length < 8" size="small" @click="addTier">+ เพิ่มขั้น</el-button>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="dlg = false">ยกเลิก</el-button><el-button type="primary" :loading="busy" @click="save">บันทึก</el-button></template>
    </el-dialog>
  </div>
</template>
<style scoped>.tier { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; width: 100%; }</style>
