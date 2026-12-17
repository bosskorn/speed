<script setup>
import { computed } from 'vue';
import { ElMessage } from 'element-plus';
import { CopyDocument, Share } from '@element-plus/icons-vue';
import { copyText, lineShare, fbShare } from '../utils.js';
const props = defineProps({ url: String, text: String, title: { type: String, default: 'ลิงก์ของคุณ' } });
const canNative = computed(() => typeof navigator !== 'undefined' && !!navigator.share);
async function copy() { (await copyText(props.url)) ? ElMessage.success('คัดลอกลิงก์แล้ว') : ElMessage.error('คัดลอกไม่สำเร็จ'); }
function native() { navigator.share({ title: 'JSB Candy', text: props.text, url: props.url }).catch(() => {}); }
</script>

<template>
  <div class="share">
    <div class="label">{{ title }}</div>
    <el-input :model-value="url" readonly size="large">
      <template #append><el-button :icon="CopyDocument" @click="copy">คัดลอก</el-button></template>
    </el-input>
    <div class="btns">
      <el-button class="line" tag="a" :href="lineShare(text, url)" target="_blank" rel="noopener">แชร์ LINE</el-button>
      <el-button class="fb" tag="a" :href="fbShare(url)" target="_blank" rel="noopener">Facebook</el-button>
      <el-button v-if="canNative" :icon="Share" @click="native">แชร์อื่นๆ</el-button>
    </div>
  </div>
</template>

<style scoped>
.label { font-weight: 600; margin-bottom: 6px; }
.btns { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
.line { background: #06c755; color: #fff; border-color: #06c755; }
.fb { background: #1877f2; color: #fff; border-color: #1877f2; }
</style>
