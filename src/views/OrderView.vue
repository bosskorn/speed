<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCart } from '@/stores/cart'
import { shop } from '@/config/shop'
import { baht } from '@/utils/format'

const props = defineProps({ no: String })
const cart = useCart()
const router = useRouter()
const order = computed(() => cart.getOrder(props.no))
const payLabel = { transfer: 'โอนเงิน / พร้อมเพย์', cod: 'เก็บเงินปลายทาง', quote: 'ขอใบเสนอราคา' }

// ข้อความออเดอร์สำหรับส่งให้ร้าน (ไม่มีเซิร์ฟเวอร์รับออเดอร์ในเว็บนี้ จึงส่งผ่าน LINE / คัดลอกส่งเอง)
const text = computed(() => {
  const o = order.value
  if (!o) return ''
  const c = o.customer
  return [
    `🧾 ออเดอร์ ${o.no}`,
    ...o.lines.map((l) => `• ${l.name} (${l.id}) × ${l.qty} = ${baht(l.price * l.qty)}`),
    `ค่าสินค้า ${baht(o.subtotal)} | ค่าส่ง ${o.shipping ? baht(o.shipping) : 'ฟรี'}`,
    o.discount ? `คูปอง ${o.coupon.code} ลด ${baht(o.discount)}` : '',
    `ยอดรวม ${baht(o.total)}`,
    `ชำระเงิน: ${payLabel[c.payment]}`,
    `ชื่อ: ${c.name}${c.company ? ` (${c.company})` : ''}`,
    `โทร: ${c.phone}${c.email ? ` | ${c.email}` : ''}`,
    c.taxId ? `เลขผู้เสียภาษี: ${c.taxId}` : '',
    `ที่อยู่: ${c.address}`,
    c.note ? `หมายเหตุ: ${c.note}` : '',
  ].filter(Boolean).join('\n')
})
const lineUrl = computed(() => `https://line.me/R/oaMessage/${encodeURIComponent(shop.lineId)}/?${encodeURIComponent(text.value)}`)
const copy = async () => {
  try { await navigator.clipboard.writeText(text.value); ElMessage.success('คัดลอกออเดอร์แล้ว') }
  catch { ElMessage.error('คัดลอกไม่สำเร็จ ลองเลือกข้อความแล้วคัดลอกเอง') }
}
</script>

<template>
  <el-result v-if="!order" icon="warning" title="ไม่พบออเดอร์นี้" sub-title="ออเดอร์เก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น">
    <template #extra><el-button type="primary" @click="router.push({ name: 'home' })">กลับหน้าแรก</el-button></template>
  </el-result>
  <template v-else>
    <el-result icon="success" :title="`สร้างออเดอร์ ${order.no} แล้ว`" sub-title="ขั้นตอนสุดท้าย: ส่งออเดอร์ให้ร้านยืนยัน" />
    <el-alert type="warning" show-icon :closable="false" class="al"
      title="ออเดอร์ยังไม่ถูกส่งถึงร้านอัตโนมัติ"
      :description="`กดส่งทาง LINE ${shop.lineId} หรือคัดลอกข้อความไปส่งให้ร้าน แล้วทางร้านจะแจ้งยอดและเลขบัญชีกลับไป`" />
    <div class="card-white box">
      <pre>{{ text }}</pre>
      <div class="acts">
        <el-button type="success" size="large" tag="a" :href="lineUrl" target="_blank">ส่งออเดอร์ทาง LINE</el-button>
        <el-button size="large" @click="copy">คัดลอกข้อความ</el-button>
        <el-button size="large" text @click="router.push({ name: 'home' })">กลับหน้าแรก</el-button>
      </div>
    </div>
  </template>
</template>

<style scoped>
.al { margin: 4px 0 16px; }
pre { white-space: pre-wrap; font-family: inherit; line-height: 1.7; background: #f5f7fa; padding: 14px; border-radius: 8px; margin: 0 0 14px; }
.acts { display: flex; gap: 10px; flex-wrap: wrap; }
</style>
