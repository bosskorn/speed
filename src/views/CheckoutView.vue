<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Location, ArrowRight, Plus, Check } from '@element-plus/icons-vue'
import { useCart } from '@/stores/cart'
import { useAuth } from '@/stores/auth'
import { baht } from '@/utils/format'

const cart = useCart()
const auth = useAuth()
const router = useRouter()

const selectedId = ref(auth.defaultAddress?.id || '')
const addrPicker = ref(false)
const quickAdd = ref(false)
const note = ref('')
const payment = ref('transfer')
const payMethods = [
  { v: 'transfer', title: 'พร้อมเพย์ / โอนผ่านธนาคาร', sub: 'สแกน QR จ่ายได้ทุกธนาคาร · ฟรีค่าธรรมเนียม', tag: 'แนะนำ' },
  { v: 'card', title: 'บัตรเครดิต / บัตรเดบิต', sub: 'รองรับ Visa / Mastercard / JCB' },
  { v: 'cod', title: 'เก็บเงินปลายทาง (COD)', sub: 'ชำระเงินเมื่อได้รับสินค้าหน้าบ้าน' },
]

const selectedAddr = computed(() =>
  auth.addresses.find((a) => a.id === selectedId.value) || auth.defaultAddress || null
)
const hasOverseas = computed(() => cart.lines.some((l) => l.isOverseas))

const newAddr = reactive({ name: auth.user?.displayName || '', phone: '', address: '', isDefault: true })
const saveNewAddr = () => {
  if (!newAddr.name.trim() || !/^0\d{8,9}$/.test(newAddr.phone.trim()) || !newAddr.address.trim()) {
    return ElMessage.warning('กรุณากรอกชื่อ เบอร์โทร (0xxxxxxxxx) และที่อยู่ให้ครบ')
  }
  const created = auth.addAddress(newAddr)
  selectedId.value = created.id
  quickAdd.value = false
  addrPicker.value = false
  ElMessage.success('บันทึกที่อยู่ลงสมุดตั้งค่าแล้ว')
}

const submit = () => {
  const addr = selectedAddr.value
  if (!addr) {
    quickAdd.value = true
    return ElMessage.warning('กรุณาเพิ่มที่อยู่จัดส่งก่อนยืนยันคำสั่งซื้อ')
  }
  const order = cart.placeOrder({
    name: addr.name,
    phone: addr.phone,
    address: addr.address,
    note: note.value,
    payment: payment.value,
  })
  router.replace({ name: 'order', params: { no: order.no } })
}
</script>

<template>
  <el-empty v-if="!cart.lines.length" description="ตะกร้าว่าง">
    <el-button type="primary" round @click="router.push({ name: 'products' })">เลือกซื้อสินค้า</el-button>
  </el-empty>
  <div v-else class="chk-wrap">
    <!-- กล่องที่อยู่จัดส่งดึงอัตโนมัติจากการตั้งค่า (แบบ Pinduoduo) -->
    <div v-if="selectedAddr" class="card-white addr-card" @click="addrPicker = true">
      <span class="ac-ic"><el-icon :size="18"><Location /></el-icon></span>
      <div class="ac-body">
        <div class="ac-top">
          <b>{{ selectedAddr.name }}</b> <span>{{ selectedAddr.phone }}</span>
          <span v-if="selectedAddr.isDefault" class="tag-mini solid">ค่าเริ่มต้น</span>
        </div>
        <div class="ac-txt muted">{{ selectedAddr.address }}</div>
      </div>
      <el-icon class="muted"><ArrowRight /></el-icon>
    </div>

    <div v-else class="card-white no-addr">
      <div>
        <b class="display">ยังไม่ได้ตั้งค่าที่อยู่จัดส่ง</b>
        <small class="muted">เพิ่มครั้งเดียว ระบบจะดึงมาใช้ให้อัตโนมัติทุกครั้ง</small>
      </div>
      <el-button type="primary" size="small" round :icon="Plus" @click="quickAdd = true">เพิ่มที่อยู่</el-button>
    </div>

    <!-- แจ้งเตือนทันทีเมื่อมีสินค้าส่งจากต่างประเทศ (จีน) -->
    <el-alert v-if="hasOverseas" type="warning" show-icon :closable="false" class="cn-alert"
      title="คำสั่งซื้อนี้มีสินค้าจัดส่งจากต่างประเทศ (ประเทศจีน 🇨🇳)"
      description="จัดส่งตรงจากจีน ถึงไทยภายใน 5–9 วัน (รวมค่าดำเนินการศุลกากรแล้ว)" />

    <!-- รายการสินค้า -->
    <div class="card-white">
      <h3 class="sec-h display">รายการสินค้า ({{ cart.count }} ชิ้น)</h3>
      <div v-for="l in cart.lines" :key="l.id" class="ln">
        <span>
          <span v-if="l.isOverseas" class="tag-mini cn">🇨🇳 จากจีน</span>
          {{ l.name }} <span class="muted">× {{ l.qty }}</span>
        </span>
        <b>{{ baht(l.price * l.qty) }}</b>
      </div>
      <el-divider />
      <div class="ln"><span>ค่าสินค้า</span><span>{{ baht(cart.subtotal) }}</span></div>
      <div v-if="cart.discount" class="ln"><span>คูปอง {{ cart.coupon.code }}</span><span class="disc">-{{ baht(cart.discount) }}</span></div>
      <div class="ln"><span>ค่าจัดส่ง</span><span>{{ cart.shipping ? baht(cart.shipping) : 'ฟรี' }}</span></div>
      <div class="ln total"><span>ยอดรวมทั้งหมด</span><span class="price">{{ baht(cart.total) }}</span></div>
    </div>

    <!-- วิธีชำระเงินแบบการ์ดพร้อมโลโก้ + หมายเหตุ -->
    <div class="card-white pay-box">
      <h3 class="sec-h display">เลือกวิธีชำระเงิน</h3>
      <div class="pay-list">
        <button
          v-for="m in payMethods" :key="m.v" type="button"
          class="pay-card" :class="{ on: payment === m.v }"
          @click="payment = m.v"
        >
          <!-- โลโก้ SVG เฉพาะแต่ละช่องทาง -->
          <span v-if="m.v === 'transfer'" class="pay-logo pp" aria-hidden="true">
            <svg viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="10" fill="#003D6B" />
              <rect x="6" y="6" width="10" height="10" rx="2" stroke="#fff" stroke-width="2" />
              <rect x="9" y="9" width="4" height="4" fill="#00A8E8" />
              <rect x="20" y="6" width="10" height="10" rx="2" stroke="#fff" stroke-width="2" />
              <rect x="23" y="9" width="4" height="4" fill="#fff" />
              <rect x="6" y="20" width="10" height="10" rx="2" stroke="#fff" stroke-width="2" />
              <rect x="9" y="23" width="4" height="4" fill="#fff" />
              <path d="M20 20H24V24H20V20ZM26 20H30V26H26V20ZM20 26H24V30H20V26ZM26 28H30V30H26V28Z" fill="#00A8E8" />
            </svg>
          </span>
          <span v-else-if="m.v === 'card'" class="pay-logo card" aria-hidden="true">
            <svg viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="10" fill="#165DFF" />
              <rect x="6" y="10" width="24" height="16" rx="3" fill="#fff" />
              <rect x="6" y="13.5" width="24" height="3.5" fill="#165DFF" />
              <rect x="9" y="20" width="6" height="2.5" rx="1" fill="#FFCA28" />
              <circle cx="24.5" cy="21.5" r="2.2" fill="#F53F3F" />
              <circle cx="27" cy="21.5" r="2.2" fill="#FF9500" fill-opacity=".85" />
            </svg>
          </span>
          <span v-else class="pay-logo cod" aria-hidden="true">
            <svg viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="10" fill="#FF6B00" />
              <path d="M8 14L18 9L28 14V24L18 29L8 24V14Z" stroke="#fff" stroke-width="2" stroke-linejoin="round" />
              <path d="M8 14L18 19L28 14M18 19V29" stroke="#fff" stroke-width="2" stroke-linejoin="round" />
              <circle cx="26" cy="25" r="5" fill="#FFCA28" />
              <text x="26" y="28" text-anchor="middle" fill="#7A3E00" font-size="7.5" font-weight="800" font-family="sans-serif">฿</text>
            </svg>
          </span>

          <div class="pay-info">
            <div class="pay-top">
              <b class="display">{{ m.title }}</b>
              <span v-if="m.tag" class="tag-mini solid">{{ m.tag }}</span>
            </div>
            <small class="muted">{{ m.sub }}</small>
          </div>

          <span class="pay-rad" :class="{ on: payment === m.v }">
            <el-icon v-if="payment === m.v" :size="12"><Check /></el-icon>
          </span>
        </button>
      </div>
      <el-input v-model="note" placeholder="หมายเหตุถึงร้านค้า (ถ้ามี)" size="small" class="note-in" />
    </div>

    <!-- แถบยืนยันคำสั่งซื้อติดล่างสุดแบบแอป Pinduoduo -->
    <div class="chk-bar">
      <div class="cb-sum">
        <small class="muted">ยอดชำระทั้งหมด</small>
        <b class="price">{{ baht(cart.total) }}</b>
      </div>
      <el-button size="large" round class="cb-btn btn-grad" @click="submit">ยืนยันสั่งซื้อ</el-button>
    </div>

    <!-- เลือก / เปลี่ยนที่อยู่ -->
    <el-drawer v-model="addrPicker" title="เลือกที่อยู่จัดส่ง" direction="btt" size="62%">
      <div class="pick-list">
        <div
          v-for="a in auth.addresses" :key="a.id"
          class="pick-it" :class="{ on: selectedAddr?.id === a.id }"
          @click="selectedId = a.id; addrPicker = false"
        >
          <div><b>{{ a.name }}</b> {{ a.phone }} <span v-if="a.isDefault" class="tag-mini solid">ค่าเริ่มต้น</span></div>
          <small class="muted">{{ a.address }}</small>
        </div>
        <el-button type="primary" plain round :icon="Plus" @click="quickAdd = true">เพิ่มที่อยู่ใหม่ (บันทึกเข้าตั้งค่า)</el-button>
      </div>
    </el-drawer>

    <!-- เพิ่มที่อยู่ด่วน -->
    <el-dialog v-model="quickAdd" title="เพิ่มที่อยู่จัดส่ง" width="380px" align-center>
      <el-form label-position="top" size="small">
        <el-form-item label="ชื่อ-นามสกุลผู้รับ"><el-input v-model="newAddr.name" /></el-form-item>
        <el-form-item label="เบอร์โทรศัพท์"><el-input v-model="newAddr.phone" inputmode="tel" placeholder="0812345678" /></el-form-item>
        <el-form-item label="ที่อยู่จัดส่ง"><el-input v-model="newAddr.address" type="textarea" :rows="3" placeholder="บ้านเลขที่ ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์" /></el-form-item>
        <el-checkbox v-model="newAddr.isDefault">ตั้งเป็นที่อยู่เริ่มต้น</el-checkbox>
      </el-form>
      <template #footer>
        <el-button size="small" @click="quickAdd = false">ยกเลิก</el-button>
        <el-button type="primary" size="small" round @click="saveNewAddr">บันทึกและใช้ที่อยู่นี้</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.chk-wrap { display: flex; flex-direction: column; gap: 10px; }
.addr-card { display: flex; align-items: center; gap: 10px; cursor: pointer; border: 1px solid #d6e4ff; background: #f8faff; }
.ac-ic { width: 34px; height: 34px; border-radius: 50%; background: var(--grad); color: #fff; display: grid; place-items: center; flex: none; }
.ac-body { flex: 1; min-width: 0; }
.ac-top { display: flex; align-items: center; gap: 6px; font-size: 13.5px; }
.ac-txt { font-size: 12px; margin-top: 2px; line-height: 1.35; }
.no-addr { display: flex; align-items: center; justify-content: space-between; gap: 8px; background: #fff8f6; border: 1px dashed #ffb8a8; }
.no-addr small { display: block; font-size: 11px; margin-top: 2px; }
.cn-alert { border-radius: var(--radius); }
.tag-mini.cn { background: #fff1f0; color: #cf1322; border: 1px solid #ffa39e; font-weight: 600; margin-right: 4px; }
.sec-h { margin: 0 0 8px; font-size: 14.5px; }
.ln { display: flex; justify-content: space-between; gap: 12px; margin: 6px 0; font-size: 13px; }
.total { font-size: 16.5px; font-weight: 700; margin-top: 4px; }
.disc { color: var(--brand); font-weight: 600; }
.pay-box { display: flex; flex-direction: column; gap: 10px; padding-bottom: 70px; }
.pay-list { display: flex; flex-direction: column; gap: 8px; }
.pay-card {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 10px;
  border: 1.5px solid var(--line);
  background: #fff;
  text-align: left;
  cursor: pointer;
  font-family: inherit;
  transition: border-color .15s, background .15s, transform .08s;
}
.pay-card:active { transform: scale(0.985); }
.pay-card.on { border-color: var(--brand); background: #f4f8ff; }
.pay-logo { width: 38px; height: 38px; flex: none; display: block; }
.pay-logo svg { width: 100%; height: 100%; display: block; }
.pay-info { flex: 1; min-width: 0; }
.pay-top { display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: var(--ink); }
.pay-info small { display: block; font-size: 11px; margin-top: 2px; line-height: 1.3; }
.pay-rad {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1.5px solid #cfd5e0;
  display: grid;
  place-items: center;
  flex: none;
  color: #fff;
}
.pay-rad.on { background: var(--brand); border-color: var(--brand); }
.chk-bar {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--app-maxw);
  bottom: 0;
  z-index: 130;
  background: #fff;
  border-top: 1px solid var(--line);
  padding: 8px 12px calc(8px + env(safe-area-inset-bottom));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, .06);
}
.cb-sum { display: flex; flex-direction: column; line-height: 1.15; }
.cb-sum b { font-size: 19px; }
.cb-btn { min-width: 165px; }
.pick-list { display: flex; flex-direction: column; gap: 8px; }
.pick-it { border: 1px solid var(--line); border-radius: 10px; padding: 10px; cursor: pointer; font-size: 13px; }
.pick-it.on { border-color: var(--brand); background: #f0f6ff; }
.pick-it small { display: block; font-size: 12px; margin-top: 3px; }
</style>
