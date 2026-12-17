<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { get } from '../../api.js';
import { useApp } from '../../stores/app.js';
import { baht } from '../../utils.js';
import ProductCard from '../../components/ProductCard.vue';
import CandyArt from '../../components/CandyArt.vue';

const app = useApp();
const router = useRouter();
const products = ref([]);
const loading = ref(true);
onMounted(async () => { products.value = await get('/products'); loading.value = false; });
const steps = [
  { n: 1, t: 'เลือกลูกอม เปิดกลุ่ม', d: 'กดเปิดกลุ่มซื้อจากสินค้าที่ชอบ ได้ลิงก์ของกลุ่มทันที' },
  { n: 2, t: 'แชร์ให้เพื่อน ราคาลดลง', d: 'ทุกครั้งที่มีเพื่อนเข้ากลุ่ม ราคาต่อชิ้นลดลงอีกขั้น ลดสูงสุดเกือบ 35%' },
  { n: 3, t: 'ส่วนต่างคืนเข้ากระเป๋า', d: 'ทุกคนในกลุ่มได้รับเงินส่วนต่างอัตโนมัติ ถอนเป็นเงินสดได้เลย' },
];
const faqs = [
  { q: 'ซื้อกลุ่มทำงานยังไง?', a: 'คุณจ่ายราคาตามจำนวนคนในกลุ่ม ณ ตอนที่สั่ง เมื่อมีคนเข้ากลุ่มเพิ่มจนถึงขั้นราคาถัดไป ระบบจะคืนส่วนต่างเข้ากระเป๋าเงินของทุกคนในกลุ่มทันที สินค้าจัดส่งตั้งแต่ชำระเงิน ไม่ต้องรอกลุ่มเต็ม' },
  { q: 'กลุ่มเปิดได้นานแค่ไหน?', a: `ทุกกลุ่มเปิดรับสมาชิก ${app.config?.group_hours || 24} ชั่วโมงหลังจากผู้เปิดกลุ่มชำระเงิน หลังจากนั้นราคาจะล็อกตามขั้นสุดท้ายที่ทำได้` },
  { q: 'ถอนเงินได้เมื่อไหร่ ค่าธรรมเนียมเท่าไหร่?', a: `ถอนได้ทันทีเมื่อยอดถึงขั้นต่ำ ${baht(app.config?.withdraw_min)} หักค่าธรรมเนียมครั้งละ ${baht(app.config?.withdraw_fee)} โอนเข้าพร้อมเพย์หรือบัญชีธนาคาร` },
  { q: 'ติดตามพัสดุได้ยังไง?', a: 'เมื่อชำระเงินระบบจะเรียกขนส่งเข้ารับพัสดุให้อัตโนมัติ คุณดูสถานะแบบเรียลไทม์ได้ในหน้าออเดอร์ หรือกรอกเลขออเดอร์ + เบอร์โทรที่หน้าติดตามพัสดุ' },
];
</script>

<template>
  <div>
    <section class="hero">
      <div class="container hero-in">
        <div class="copy">
          <el-tag effect="dark" round class="pill">🍬 ลูกอมจากโรงงานจริง ส่งตรงถึงบ้าน</el-tag>
          <h1>ลูกอมยุคใหม่<br /><span class="hl">ยิ่งแชร์ ยิ่งถูก</span></h1>
          <p>ชวนเพื่อนเข้ากลุ่ม ราคาลดทุกครั้งที่มีคนเพิ่ม <b>คืนส่วนต่างเข้ากระเป๋าเงิน</b> ทันที — หรือสมัครนายหน้าแล้วแชร์ลิงก์ รับค่าคอมมิชชั่นสูงสุด 12% <b>ถอนได้เลย</b></p>
          <div class="cta">
            <el-button type="primary" size="large" round @click="router.push({ path: '/', hash: '#products' })">เลือกลูกอม เปิดกลุ่มเลย</el-button>
            <el-button size="large" round @click="router.push('/affiliate')">สมัครนายหน้า รับค่าคอม</el-button>
          </div>
          <ul class="trust">
            <li>⚡ ถอนเงินทันที ค่าธรรมเนียม {{ baht(app.config?.withdraw_fee) }}</li>
            <li>📦 ขนส่งเข้ารับอัตโนมัติ</li>
            <li>📍 ติดตามพัสดุเรียลไทม์</li>
          </ul>
        </div>
        <div v-if="products.length" class="art">
          <div class="blob"></div>
          <div class="a1"><CandyArt v-bind="{ color1: products[0].color1, color2: products[0].color2, shape: products[0].shape, seed: products[0].slug }" /></div>
          <div class="a2" v-if="products[2]"><CandyArt v-bind="{ color1: products[2].color1, color2: products[2].color2, shape: products[2].shape, seed: products[2].slug }" /></div>
          <div class="a3" v-if="products[5]"><CandyArt v-bind="{ color1: products[5].color1, color2: products[5].color2, shape: products[5].shape, seed: products[5].slug }" /></div>
        </div>
      </div>
    </section>

    <section class="section container">
      <h2 class="section-title">ซื้อกลุ่ม 3 ขั้นตอน <span class="grad-text">ยิ่งคนเยอะยิ่งคุ้ม</span></h2>
      <p class="section-sub">ไม่ต้องรอกลุ่มเต็ม จ่ายแล้วจัดส่งเลย ส่วนต่างตามมาทีหลัง</p>
      <el-row :gutter="16">
        <el-col v-for="s in steps" :key="s.n" :xs="24" :sm="8" style="margin-bottom: 16px">
          <div class="card step"><div class="n">{{ s.n }}</div><h3>{{ s.t }}</h3><p>{{ s.d }}</p></div>
        </el-col>
      </el-row>
    </section>

    <section id="products" class="section container">
      <h2 class="section-title">ลูกอมทั้งหมด</h2>
      <p class="section-sub">เลือกสินค้า แล้วกด “เปิดกลุ่ม” หรือเข้าร่วมกลุ่มที่เปิดอยู่</p>
      <el-skeleton v-if="loading" :rows="6" animated />
      <el-row v-else :gutter="16">
        <el-col v-for="p in products" :key="p.id" :xs="12" :sm="8" :md="8" :lg="6" style="margin-bottom: 16px"><ProductCard :p="p" /></el-col>
      </el-row>
    </section>

    <section class="container">
      <div class="band aff">
        <div>
          <h2>แชร์ลิงก์ = ได้เงิน 💸</h2>
          <p>สมัครนายหน้าฟรี ได้ลิงก์ส่วนตัว ทุกออเดอร์ที่ซื้อผ่านลิงก์คุณ ได้ค่าคอมสูงสุด 12% เข้ากระเป๋าทันทีที่ลูกค้าชำระเงิน ถอนได้ไม่ต้องรอสิ้นเดือน</p>
          <el-button size="large" round @click="router.push('/affiliate')">ดูรายละเอียดนายหน้า</el-button>
        </div>
      </div>
      <div class="band oem">
        <div>
          <h2>อยากมีลูกอมแบรนด์ตัวเอง? 🏭</h2>
          <p>เรามีโรงงานผลิตเอง รับผลิต OEM/ODM ทั้งเยลลี่ ลูกอมแข็ง มาร์ชแมลโลว์ ออกแบบสูตรและแพ็กเกจตามแบรนด์คุณ</p>
          <el-button size="large" round type="primary" @click="router.push('/oem')">ขอใบเสนอราคา OEM</el-button>
        </div>
      </div>
    </section>

    <section class="section container">
      <h2 class="section-title">คำถามที่พบบ่อย</h2>
      <el-collapse class="faq">
        <el-collapse-item v-for="(f, i) in faqs" :key="i" :title="f.q" :name="i">{{ f.a }}</el-collapse-item>
      </el-collapse>
    </section>
  </div>
</template>

<style scoped>
.hero { background: linear-gradient(135deg, #d6245c 0%, #a8174a 100%); color: #fff; overflow: hidden; }
.hero-in { display: grid; grid-template-columns: 1.1fr .9fr; align-items: center; gap: 20px; padding-top: 48px; padding-bottom: 56px; }
.pill { background: #ffffff1f; border: 1px solid #ffffff55; color: #fff; font-weight: 500; }
h1 { font-size: 56px; line-height: 1.12; margin: 16px 0 14px; font-weight: 800; letter-spacing: -1px; }
.hl { color: #ffd6e2; }
.copy p { font-size: 18px; line-height: 1.7; max-width: 560px; opacity: .95; }
.cta { display: flex; gap: 12px; flex-wrap: wrap; margin: 22px 0 18px; }
.cta .el-button { margin: 0; }
.cta .el-button:not(.el-button--primary) { background: #ffffff22; color: #fff; border: 1px solid #ffffff77; }
.hero .cta .el-button.el-button--primary:not(.is-plain):not(.is-text):not(.is-link):not(.is-disabled) { background: #fff; border-color: #fff; color: var(--pink); }
.hero .cta .el-button.el-button--primary:not(.is-plain):not(.is-text):not(.is-link):not(.is-disabled):hover { background: var(--pink-soft); border-color: var(--pink-soft); color: var(--pink-dark); }
.trust { list-style: none; padding: 0; margin: 0; display: flex; gap: 8px 18px; flex-wrap: wrap; font-size: 14px; opacity: .95; }
.art { position: relative; min-height: 360px; }
.blob { position: absolute; inset: 6% 8%; background: #ffffff22; border-radius: 42% 58% 55% 45% / 50% 40% 60% 50%; filter: blur(2px); }
.a1 { position: absolute; width: 62%; left: 18%; top: 4%; animation: float 5s ease-in-out infinite; }
.a2 { position: absolute; width: 40%; left: 0; bottom: 4%; animation: float 6s ease-in-out -2s infinite; }
.a3 { position: absolute; width: 42%; right: 0; bottom: 0; animation: float 5.5s ease-in-out -1s infinite; }
@keyframes float { 50% { transform: translateY(-12px) rotate(2deg); } }
.step { height: 100%; position: relative; }
.step .n { width: 40px; height: 40px; border-radius: 14px; background: linear-gradient(135deg, var(--pink), var(--pink-dark)); color: #fff; font-weight: 800; display: grid; place-items: center; margin-bottom: 10px; font-size: 18px; }
.step h3 { margin: 0 0 6px; font-size: 18px; } .step p { margin: 0; color: var(--muted); line-height: 1.6; }
.band { border-radius: 28px; padding: 32px 36px; margin-bottom: 16px; }
.band h2 { margin: 0 0 8px; font-size: 26px; } .band p { margin: 0 0 16px; max-width: 640px; line-height: 1.7; }
.aff { background: var(--pink-soft); border: 1px solid var(--pink-tint); color: var(--ink); }
.aff .el-button { background: var(--ink); color: #fff; border: none; }
.oem { background: var(--ink); color: #fff; }
.faq { border-radius: 20px; overflow: hidden; border: 1px solid var(--line); background: #fff; padding: 0 18px; }
@media (max-width: 860px) {
  .hero-in { grid-template-columns: 1fr; padding-top: 28px; padding-bottom: 36px; }
  h1 { font-size: 38px; } .copy p { font-size: 16px; }
  .art { min-height: 250px; order: -1; margin-bottom: -10px; max-width: 360px; margin-inline: auto; width: 100%; }
  .band { padding: 22px 20px; } .band h2 { font-size: 21px; }
}
</style>
