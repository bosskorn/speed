<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCart } from '@/stores/cart'
import { baht } from '@/utils/format'

const cart = useCart()
const router = useRouter()
const formRef = ref()
const form = reactive({ name: '', phone: '', email: '', company: '', taxId: '', address: '', note: '', payment: 'transfer' })

const rules = {
  name: [{ required: true, message: 'กรุณากรอกชื่อ-นามสกุล', trigger: 'blur' }],
  phone: [
    { required: true, message: 'กรุณากรอกเบอร์โทร', trigger: 'blur' },
    { pattern: /^0\d{8,9}$/, message: 'เบอร์โทรไม่ถูกต้อง (เช่น 0812345678)', trigger: 'blur' },
  ],
  email: [{ type: 'email', message: 'อีเมลไม่ถูกต้อง', trigger: 'blur' }],
  taxId: [{ pattern: /^(\d{13})?$/, message: 'เลขประจำตัวผู้เสียภาษีต้องมี 13 หลัก', trigger: 'blur' }],
  address: [{ required: true, message: 'กรุณากรอกที่อยู่จัดส่ง', trigger: 'blur' }],
}

const submit = async () => {
  if (!(await formRef.value.validate().catch(() => false))) return
  const order = cart.placeOrder({ ...form })
  router.replace({ name: 'order', params: { no: order.no } })
}
</script>

<template>
  <h2>ข้อมูลจัดส่งและชำระเงิน</h2>
  <el-empty v-if="!cart.lines.length" description="ตะกร้าว่าง">
    <el-button type="primary" @click="router.push({ name: 'products' })">เลือกซื้อสินค้า</el-button>
  </el-empty>
  <el-row v-else :gutter="16">
    <el-col :xs="24" :md="15">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="card-white" size="large">
        <el-row :gutter="12">
          <el-col :sm="12"><el-form-item label="ชื่อ-นามสกุล" prop="name"><el-input v-model="form.name" /></el-form-item></el-col>
          <el-col :sm="12"><el-form-item label="เบอร์โทรศัพท์" prop="phone"><el-input v-model="form.phone" inputmode="tel" /></el-form-item></el-col>
          <el-col :sm="12"><el-form-item label="อีเมล (ไม่บังคับ)" prop="email"><el-input v-model="form.email" /></el-form-item></el-col>
          <el-col :sm="12"><el-form-item label="บริษัท/หน่วยงาน (ไม่บังคับ)"><el-input v-model="form.company" /></el-form-item></el-col>
          <el-col :sm="12"><el-form-item label="เลขประจำตัวผู้เสียภาษี (ถ้าต้องการใบกำกับภาษี)" prop="taxId"><el-input v-model="form.taxId" maxlength="13" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="ที่อยู่จัดส่ง" prop="address"><el-input v-model="form.address" type="textarea" :rows="3" /></el-form-item>
        <el-form-item label="หมายเหตุ"><el-input v-model="form.note" type="textarea" :rows="2" /></el-form-item>
        <el-form-item label="วิธีชำระเงิน">
          <el-radio-group v-model="form.payment">
            <el-radio-button value="transfer">โอนเงิน / พร้อมเพย์</el-radio-button>
            <el-radio-button value="cod">เก็บเงินปลายทาง</el-radio-button>
            <el-radio-button value="quote">ขอใบเสนอราคา</el-radio-button>
          </el-radio-group>
        </el-form-item>
      </el-form>
    </el-col>
    <el-col :xs="24" :md="9">
      <div class="card-white">
        <h3 style="margin-top: 0">รายการสินค้า</h3>
        <div v-for="l in cart.lines" :key="l.id" class="ln"><span>{{ l.name }} <span class="muted">× {{ l.qty }}</span></span><span>{{ baht(l.price * l.qty) }}</span></div>
        <el-divider />
        <div class="ln"><span>ค่าสินค้า</span><span>{{ baht(cart.subtotal) }}</span></div>
        <div v-if="cart.discount" class="ln"><span>คูปอง {{ cart.coupon.code }}</span><span class="disc">-{{ baht(cart.discount) }}</span></div>
        <div class="ln"><span>ค่าจัดส่ง</span><span>{{ cart.shipping ? baht(cart.shipping) : 'ฟรี' }}</span></div>
        <div class="ln total"><span>ยอดรวม</span><span class="price">{{ baht(cart.total) }}</span></div>
        <el-button size="large" round class="go btn-grad" @click="submit">ยืนยันคำสั่งซื้อ</el-button>
      </div>
    </el-col>
  </el-row>
</template>

<style scoped>
.ln { display: flex; justify-content: space-between; gap: 12px; margin: 8px 0; font-size: 14px; }
.total { font-size: 18px; font-weight: 700; }
.disc { color: var(--brand-2); font-weight: 600; }
.go { width: 100%; margin-top: 10px; }
</style>
