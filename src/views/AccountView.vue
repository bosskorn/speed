<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { UserFilled, Ticket, ShoppingBag, CircleCheck, SwitchButton, Setting, Location, Delete, Plus, ArrowLeft } from '@element-plus/icons-vue'
import { useAuth } from '@/stores/auth'
import { useCart } from '@/stores/cart'
import { baht } from '@/utils/format'

const auth = useAuth()
const cart = useCart()
const router = useRouter()

const loginSheet = ref(false)
const inSettings = ref(false)
const addrSheet = ref(false)
const lineName = ref('')
const addrForm = reactive({ name: '', phone: '', address: '', isDefault: true })
const orders = computed(() => JSON.parse(localStorage.getItem('buddytook.orders.v1') || '[]').slice(0, 5))

const openLineAuth = () => { lineName.value = ''; loginSheet.value = true }
const confirmLine = () => {
  auth.loginWithLine({ displayName: lineName.value || 'คุณบอส (LINE)', forceLocal: true })
  loginSheet.value = false
  ElMessage.success('เข้าสู่ระบบด้วย LINE สำเร็จ')
}
const openNewAddr = () => {
  addrForm.name = auth.user?.displayName || ''
  addrForm.phone = ''
  addrForm.address = ''
  addrForm.isDefault = true
  addrSheet.value = true
}
const saveAddr = () => {
  if (!addrForm.name.trim() || !/^0\d{8,9}$/.test(addrForm.phone.trim()) || !addrForm.address.trim()) {
    return ElMessage.warning('กรุณากรอกชื่อ เบอร์โทร (0xxxxxxxxx) และที่อยู่ให้ครบ')
  }
  auth.addAddress(addrForm)
  addrSheet.value = false
  ElMessage.success('บันทึกที่อยู่จัดส่งแล้ว')
}
const doLogout = () => {
  inSettings.value = false
  auth.logout()
  ElMessage.info('ออกจากระบบแล้ว')
}
</script>

<template>
  <!-- ยังไม่เข้าสู่ระบบ: บังคับสมัคร/เข้าสู่ระบบผ่าน LINE เท่านั้น -->
  <section v-if="!auth.isLoggedIn" class="login-wrap">
    <div class="card-white login-card">
      <img src="/icon.svg" alt="BuddyTook" class="app-ic" />
      <h1 class="display">เข้าสู่ระบบ / สมัครสมาชิก</h1>
      <p class="sub">
        แพลตฟอร์ม BuddyTook รองรับการสมัครและเข้าสู่ระบบ<br />
        <b>ผ่านบัญชี LINE เท่านั้น</b> เพื่อความปลอดภัยและยืนยันตัวตน
      </p>

      <button class="line-btn display" @click="openLineAuth">
        <span class="l-badge">LINE</span>
        <span>เข้าสู่ระบบด้วย LINE</span>
      </button>

      <div class="perks">
        <div><el-icon color="var(--brand)"><CircleCheck /></el-icon> ตั้งค่าที่อยู่จัดส่งครั้งเดียว สั่งซื้อได้ทันที</div>
        <div><el-icon color="var(--brand)"><CircleCheck /></el-icon> เก็บคูปองส่วนลดและประวัติคำสั่งซื้อ</div>
        <div><el-icon color="var(--brand)"><CircleCheck /></el-icon> แชร์และเข้าร่วมกลุ่มซื้อราคาถูก</div>
      </div>
    </div>

    <!-- Bottom Sheet สำหรับ LINE Login (แบบแอปมือถือ) -->
    <el-drawer v-model="loginSheet" title="LINE Login" direction="btt" size="auto">
      <div class="line-modal">
        <div class="lm-head">
          <span class="l-badge big">LINE</span>
          <div>
            <b>เชื่อมต่อบัญชี LINE</b>
            <small class="muted">BuddyTook ขออนุญาตเข้าถึงชื่อโปรไฟล์ LINE ของคุณ</small>
          </div>
        </div>
        <el-input v-model="lineName" placeholder="ชื่อแสดงใน LINE (เช่น คุณบอส)" @keyup.enter="confirmLine" />
        <button class="line-btn display" @click="confirmLine">อนุญาตและเข้าสู่ระบบด้วย LINE</button>
      </div>
    </el-drawer>
  </section>

  <!-- หน้าตั้งค่าเต็มจอแบบแอป (ไม่สไลด์ข้างแบบเว็บ) -->
  <section v-else-if="inSettings" class="settings-page">
    <div class="sp-head">
      <button class="sp-back" aria-label="กลับหน้าบัญชี" @click="inSettings = false"><el-icon :size="18"><ArrowLeft /></el-icon></button>
      <b class="display">ตั้งค่าบัญชีและที่อยู่จัดส่ง</b>
      <el-button type="primary" size="small" round :icon="Plus" @click="openNewAddr">เพิ่มที่อยู่</el-button>
    </div>

    <div class="card-white set-sec">
      <div class="set-title display"><el-icon color="var(--brand)"><Location /></el-icon> สมุดที่อยู่จัดส่ง</div>
      <div v-if="!auth.addresses.length" class="muted empty-addr">ยังไม่มีที่อยู่จัดส่ง — เพิ่มไว้เพื่อสั่งซื้อได้ทันทีไม่ต้องกรอกซ้ำ</div>
      <div v-for="a in auth.addresses" :key="a.id" class="addr-item" :class="{ def: a.isDefault }">
        <div class="ai-top">
          <b>{{ a.name }}</b> <span>{{ a.phone }}</span>
          <span v-if="a.isDefault" class="tag-mini solid">ค่าเริ่มต้น</span>
        </div>
        <div class="ai-txt muted">{{ a.address }}</div>
        <div class="ai-acts">
          <el-button v-if="!a.isDefault" size="small" text type="primary" @click="auth.setDefaultAddress(a.id)">ตั้งเป็นค่าเริ่มต้น</el-button>
          <el-button size="small" text type="danger" :icon="Delete" @click="auth.removeAddress(a.id)">ลบ</el-button>
        </div>
      </div>
    </div>

    <div class="card-white set-sec">
      <div class="set-title display">บัญชีที่เชื่อมต่อ</div>
      <div class="acc-row">
        <span>เข้าสู่ระบบด้วย LINE</span>
        <span class="line-pill">{{ auth.user.displayName }} · เชื่อมต่อแล้ว ✓</span>
      </div>
    </div>

    <el-button plain type="danger" round class="logout-btn" @click="doLogout">
      <el-icon><SwitchButton /></el-icon>&nbsp;ออกจากระบบ LINE
    </el-button>

    <!-- Bottom Sheet เพิ่มที่อยู่ (เลื่อนขึ้นจากด้านล่างแบบแอป) -->
    <el-drawer v-model="addrSheet" title="เพิ่มที่อยู่จัดส่ง" direction="btt" size="auto">
      <el-form label-position="top" size="small" class="addr-form">
        <el-form-item label="ชื่อ-นามสกุลผู้รับ"><el-input v-model="addrForm.name" /></el-form-item>
        <el-form-item label="เบอร์โทรศัพท์"><el-input v-model="addrForm.phone" inputmode="tel" placeholder="0812345678" /></el-form-item>
        <el-form-item label="ที่อยู่จัดส่ง"><el-input v-model="addrForm.address" type="textarea" :rows="3" placeholder="บ้านเลขที่ ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์" /></el-form-item>
        <el-checkbox v-model="addrForm.isDefault">ตั้งเป็นที่อยู่เริ่มต้น</el-checkbox>
        <el-button type="primary" round class="save-addr-btn btn-grad" @click="saveAddr">บันทึกที่อยู่</el-button>
      </el-form>
    </el-drawer>
  </section>

  <!-- เข้าสู่ระบบแล้ว: หน้าโปรไฟล์สมาชิก -->
  <section v-else class="profile-wrap">
    <div class="prof-card">
      <div class="p-top">
        <span class="p-av"><el-icon :size="26"><UserFilled /></el-icon></span>
        <div class="p-info">
          <div class="p-name display">{{ auth.user.displayName }}</div>
          <div class="p-meta">
            <span class="line-pill">LINE Verified ✓</span>
            <span>รหัสสมาชิก {{ auth.user.memberNo }}</span>
          </div>
        </div>
        <button class="gear-btn" aria-label="ตั้งค่า" @click="inSettings = true">
          <el-icon :size="20"><Setting /></el-icon>
        </button>
      </div>
      <div class="p-stats">
        <div><b>{{ auth.user.points }}</b><span>แต้มสะสม</span></div>
        <div><b>{{ auth.addresses.length }}</b><span>ที่อยู่ที่บันทึก</span></div>
        <div><b>{{ orders.length }}</b><span>คำสั่งซื้อ</span></div>
      </div>
    </div>

    <div class="card-white menu-box">
      <button class="m-row m-btn" @click="inSettings = true">
        <el-icon color="var(--brand)"><Setting /></el-icon>
        <span>ตั้งค่าบัญชีและที่อยู่จัดส่ง</span>
        <small class="muted">{{ auth.defaultAddress ? 'ตั้งค่าแล้ว ›' : 'ยังไม่ตั้งค่า ›' }}</small>
      </button>
      <router-link to="/cart" class="m-row">
        <el-icon color="var(--brand)"><ShoppingBag /></el-icon>
        <span>ตะกร้าสินค้า ({{ cart.count }} ชิ้น)</span>
        <small class="muted">ดูตะกร้า ›</small>
      </router-link>
      <router-link :to="{ path: '/', hash: '#coupons' }" class="m-row">
        <el-icon color="var(--brand)"><Ticket /></el-icon>
        <span>คูปองส่วนลดของฉัน</span>
        <small class="muted">เก็บเพิ่ม ›</small>
      </router-link>
    </div>

    <div class="card-white">
      <h3 class="sec-t display">คำสั่งซื้อล่าสุด</h3>
      <el-empty v-if="!orders.length" description="ยังไม่มีประวัติคำสั่งซื้อ" :image-size="60">
        <el-button type="primary" round size="small" @click="router.push({ name: 'products' })">เลือกซื้อสินค้า</el-button>
      </el-empty>
      <router-link v-for="o in orders" :key="o.no" :to="{ name: 'order', params: { no: o.no } }" class="ord-row">
        <div>
          <b class="display">{{ o.no }}</b>
          <small class="muted">{{ o.lines.length }} รายการ</small>
        </div>
        <b class="price">{{ baht(o.total) }}</b>
      </router-link>
    </div>
  </section>
</template>

<style scoped>
.login-wrap { padding: 12px 0; }
.login-card { text-align: center; padding: 24px 16px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.app-ic { width: 64px; height: 64px; border-radius: 18px; box-shadow: 0 6px 18px rgba(22, 93, 255, .2); }
.login-card h1 { margin: 4px 0 0; font-size: 19px; }
.sub { margin: 0; font-size: 13px; color: var(--text-2); line-height: 1.5; }
.line-btn {
  width: 100%; height: 46px; border: 0; border-radius: 99px; background: #06c755; color: #fff;
  font-size: 15px; font-weight: 700; display: flex; align-items: center; justify-content: center;
  gap: 8px; cursor: pointer; margin-top: 6px; box-shadow: 0 4px 14px rgba(6, 199, 85, .28);
}
.line-btn:active { filter: brightness(0.95); }
.l-badge { background: #fff; color: #06c755; font-size: 11px; font-weight: 800; padding: 2px 6px; border-radius: 6px; }
.l-badge.big { background: #06c755; color: #fff; font-size: 14px; padding: 8px 10px; border-radius: 10px; }
.perks { width: 100%; margin-top: 10px; padding-top: 12px; border-top: 1px dashed var(--line); display: flex; flex-direction: column; gap: 7px; text-align: left; font-size: 12.5px; color: var(--text-2); }
.perks div { display: flex; align-items: center; gap: 6px; }

.line-modal { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
.lm-head { display: flex; align-items: center; gap: 10px; }
.lm-head small { display: block; font-size: 11.5px; margin-top: 2px; }

.profile-wrap, .settings-page { display: flex; flex-direction: column; gap: 10px; }
.sp-head { display: flex; align-items: center; gap: 8px; background: #fff; border-radius: var(--radius); padding: 8px 10px; }
.sp-head b { flex: 1; font-size: 14.5px; }
.sp-back { width: 32px; height: 32px; border: 0; border-radius: 50%; background: #f2f4f7; color: var(--ink); display: grid; place-items: center; cursor: pointer; }

.prof-card { background: var(--grad); color: #fff; border-radius: var(--radius); padding: 16px; }
.p-top { display: flex; align-items: center; gap: 12px; }
.p-av { width: 48px; height: 48px; border-radius: 50%; background: rgba(255, 255, 255, .22); display: grid; place-items: center; flex: none; }
.p-info { flex: 1; min-width: 0; }
.p-name { font-size: 17px; font-weight: 700; }
.p-meta { display: flex; align-items: center; gap: 8px; font-size: 11.5px; margin-top: 3px; opacity: .95; flex-wrap: wrap; }
.line-pill { background: #06c755; color: #fff; font-weight: 700; padding: 2px 8px; border-radius: 99px; font-size: 10.5px; }
.gear-btn { border: 0; background: rgba(255, 255, 255, .18); color: #fff; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; cursor: pointer; flex: none; }
.p-stats { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, .2); text-align: center; }
.p-stats b { display: block; font-size: 17px; font-family: var(--font-display); }
.p-stats span { font-size: 11px; opacity: .9; }

.menu-box { padding: 4px 12px; }
.m-row { display: flex; align-items: center; gap: 10px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: 13.5px; }
.m-btn { width: 100%; border: 0; background: none; text-align: left; cursor: pointer; font-family: inherit; color: inherit; }
.m-row:last-child { border-bottom: 0; }
.m-row small { margin-left: auto; }
.sec-t { margin: 0 0 8px; font-size: 14.5px; }
.ord-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px dashed var(--line); font-size: 13px; }
.ord-row:last-child { border-bottom: 0; }
.ord-row small { display: block; font-size: 11px; }
.logout-btn { width: 100%; }

.set-sec { display: flex; flex-direction: column; gap: 8px; }
.set-title { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; }
.acc-row { display: flex; align-items: center; justify-content: space-between; font-size: 13px; padding: 4px 0; }
.empty-addr { font-size: 12px; padding: 10px; background: #f8f9fa; border-radius: 8px; }
.addr-item { border: 1px solid var(--line); border-radius: 10px; padding: 10px; font-size: 12.5px; }
.addr-item.def { border-color: var(--brand); background: #f5f8ff; }
.ai-top { display: flex; align-items: center; gap: 8px; margin-bottom: 3px; }
.ai-txt { font-size: 12px; line-height: 1.4; }
.ai-acts { display: flex; justify-content: flex-end; gap: 4px; margin-top: 4px; }
.addr-form { display: flex; flex-direction: column; gap: 2px; }
.save-addr-btn { width: 100%; margin-top: 10px; }
</style>
