<script setup>
import { computed, ref } from 'vue'
import { ArrowRight } from '@element-plus/icons-vue'
import { useCatalog } from '@/stores/catalog'
import { shop } from '@/config/shop'
import { catIcons, catColors } from '@/utils/catIcons'
import { seeded, todaySeed } from '@/utils/format'
import { tierPrice } from '@/utils/groupBuy'
import ProductCard from '@/components/ProductCard.vue'
import PriceTag from '@/components/PriceTag.vue'
import CouponCard from '@/components/CouponCard.vue'
import CountDown from '@/components/CountDown.vue'

const catalog = useCatalog()

const top = (filter, n = 2) => catalog.search({ ...filter, sort: 'discount' }).filter((p) => p.price >= 30).slice(0, n)
const maxPct = (filter) => catalog.search({ ...filter, sort: 'discount' })[0]?.pct || 0
const maxCoupon = Math.max(0, ...shop.coupons.map((c) => c.off))

const banners = computed(() => [
  { k: 'o', t: 'บัดดี้ถูก · ราคาส่ง', h: 'ของใช้สำนักงานครบ', s: `กว่า ${catalog.products.length.toLocaleString()} รายการ`, c: ['#165dff', '#2b7cff'], imgs: top({ cat: 'office-supplies' }), to: { name: 'products', query: { cat: 'office-supplies' } } },
  { k: 'a', t: 'สี & ศิลปะ', h: `ลดสูงสุด ${maxPct({ cat: 'color' })}%`, s: 'สีไม้ สีน้ำ พู่กัน สมุดวาดเขียน', c: ['#7c3aed', '#ec4899'], imgs: top({ cat: 'color' }), to: { name: 'products', query: { cat: 'color', sort: 'discount' } } },
  { k: 'f', t: 'เฟอร์นิเจอร์สำนักงาน', h: `ลดสูงสุด ${maxPct({ cat: 'furniture-and-decorative-products' })}%`, s: 'เก้าอี้ โต๊ะทำงาน ชั้นวางของ', c: ['#2563eb', '#4f46e5'], imgs: top({ cat: 'furniture-and-decorative-products' }), to: { name: 'products', query: { cat: 'furniture-and-decorative-products', sort: 'discount' } } },
  ...(maxCoupon ? [{ k: 'c', t: 'แจกคูปองเพิ่ม', h: `ลดสูงสุด ฿${maxCoupon}`, s: 'กดเก็บคูปอง ใช้ลดอัตโนมัติ', c: ['#059669', '#0891b2'], imgs: top({ cat: 'stationery' }), to: { path: '/', hash: '#coupons' } }] : []),
])

const quickCats = computed(() => catalog.categories.slice(0, 10))
const deals = computed(() => catalog.deals)
const chinaItems = computed(() => catalog.products.filter((p) => p.source === 'china'))
const brands = computed(() => catalog.brands.slice(0, 12).map((b) => ({ ...b, img: top({ brand: b.key }, 1)[0]?.image })))

const feedSize = ref(20)
const feed = computed(() => {
  const rnd = seeded(todaySeed() + 7)
  const arr = catalog.products.filter((p) => p.price >= 10)
  const out = []
  for (let i = 0; i < Math.min(200, arr.length); i++) out.push(arr[Math.floor(rnd() * arr.length)])
  return [...new Map(out.map((p) => [p.id, p])).values()]
})
</script>

<template>
  <el-skeleton v-if="!catalog.loaded" :rows="10" animated />
  <template v-else>
    <!-- ===== แบนเนอร์โปรโมชัน ===== -->
    <el-carousel class="banner-car" :interval="4500" arrow="never" indicator-position="inside" height="142px">
      <el-carousel-item v-for="b in banners" :key="b.k">
        <router-link :to="b.to" class="banner" :style="{ background: `linear-gradient(120deg, ${b.c[0]}, ${b.c[1]})` }">
          <div class="b-text">
            <span class="b-kicker display">{{ b.t }}</span>
            <h1 class="display">{{ b.h }}</h1>
            <p>{{ b.s }}</p>
            <span class="b-cta display">ช้อปเลย <el-icon><ArrowRight /></el-icon></span>
          </div>
          <div class="b-imgs">
            <div v-for="(p, i) in b.imgs" :key="p.id" class="b-img" :class="`i${i}`">
              <img :src="p.image" :alt="p.name" referrerpolicy="no-referrer" />
            </div>
          </div>
          <i class="deco d1" />
        </router-link>
      </el-carousel-item>
    </el-carousel>

    <!-- ===== ไอคอนหมวดหมู่ด่วน (5x2 แบบ Pinduoduo) ===== -->
    <section class="icons">
      <router-link v-for="c in quickCats" :key="c.slug" :to="{ name: 'products', query: { cat: c.slug } }" class="ic-it">
        <span class="ic" :style="{ background: `linear-gradient(135deg, ${(catColors[c.slug] || ['#165dff', '#2b7cff'])[0]}, ${(catColors[c.slug] || ['#165dff', '#2b7cff'])[1]})` }">
          <el-icon :size="20"><component :is="catIcons[c.slug]" /></el-icon>
        </span>
        <span>{{ c.name.split(' / ')[0].split(' และ')[0] }}</span>
      </router-link>
    </section>

    <!-- ===== Flash Sale นับถอยหลัง (Pinduoduo) ===== -->
    <section v-if="deals.length" class="section deals">
      <div class="deals-head">
        <div class="dh-left">
          <h2 class="display">⚡ Flash Sale</h2>
          <span class="dh-sub">ซื้อกลุ่มยิ่งถูก</span>
        </div>
        <CountDown />
        <router-link :to="{ name: 'products', query: { sale: 1, sort: 'discount' } }" class="more">ทั้งหมด <el-icon><ArrowRight /></el-icon></router-link>
      </div>
      <div class="deals-row">
        <router-link v-for="p in deals" :key="p.id" :to="{ name: 'product', params: { id: p.id } }" class="deal">
          <div class="d-pic">
            <img :src="p.image" :alt="p.name" loading="lazy" referrerpolicy="no-referrer" />
            <span class="d-off display">-{{ p.pct }}%</span>
            <span class="d-grp display">กลุ่ม ฿{{ tierPrice(p.price, 1, true).toLocaleString('th-TH') }}</span>
          </div>
          <div class="d-name">{{ p.name }}</div>
          <PriceTag :value="p.price" :old="p.oldPrice" size="sm" />
        </router-link>
      </div>
    </section>

    <!-- ===== สินค้านำเข้าจากจีน 10 รายการ ===== -->
    <section v-if="chinaItems.length" class="section panel">
      <div class="section-head">
        <h2>🇨🇳 สินค้านำเข้าจากจีน</h2>
        <span class="muted">ส่งตรงจากจีน 5–9 วัน</span>
      </div>
      <div class="china-row">
        <router-link v-for="p in chinaItems" :key="p.id" :to="{ name: 'product', params: { id: p.id } }" class="deal">
          <div class="d-pic">
            <img :src="p.image" :alt="p.name" loading="lazy" />
            <span class="d-off display">-{{ p.pct }}%</span>
            <span class="d-grp display">กลุ่ม ฿{{ tierPrice(p.price, 1, true).toLocaleString('th-TH') }}</span>
          </div>
          <div class="d-name">{{ p.name }}</div>
          <PriceTag :value="p.price" :old="p.oldPrice" size="sm" />
        </router-link>
      </div>
    </section>

    <!-- ===== คูปองส่วนลด ===== -->
    <section v-if="shop.coupons.length" id="coupons" class="section coupons">
      <div class="cps-head">
        <h2 class="display">🎟️ เก็บคูปองก่อนช้อป</h2>
        <span>ลดเพิ่มอัตโนมัติ</span>
      </div>
      <div class="cps"><CouponCard v-for="c in shop.coupons" :key="c.code" :c="c" /></div>
    </section>

    <!-- ===== แบรนด์ยอดนิยม ===== -->
    <section v-if="brands.length" class="section panel">
      <div class="section-head">
        <h2>แบรนด์ยอดนิยม</h2>
        <span class="muted">ของแท้ทุกชิ้น</span>
      </div>
      <div class="brands">
        <router-link v-for="b in brands" :key="b.key" :to="{ name: 'products', query: { brand: b.key } }" class="br">
          <img v-if="b.img" :src="b.img" :alt="b.name" loading="lazy" referrerpolicy="no-referrer" />
          <div class="br-t">
            <b class="display" :style="{ color: b.color }">{{ b.name }}</b>
            <span class="muted">{{ catalog.brandCount.get(b.key) }} รายการ</span>
          </div>
        </router-link>
      </div>
    </section>

    <!-- ===== ฟีดสินค้า 2 คอลัมน์ (Pinduoduo Feed) ===== -->
    <section class="section">
      <div class="feed-head">
        <span class="line" />
        <h2 class="display">🔥 แนะนำสำหรับคุณ</h2>
        <span class="line" />
      </div>
      <div class="grid"><ProductCard v-for="p in feed.slice(0, feedSize)" :key="p.id" :p="p" /></div>
      <div v-if="feedSize < feed.length" class="feed-more">
        <el-button round size="default" class="more-btn" @click="feedSize += 20">โหลดสินค้าเพิ่มอีก</el-button>
      </div>
    </section>
  </template>
</template>

<style scoped>
/* ---------- banner ---------- */
.banner-car { border-radius: var(--radius); overflow: hidden; }
.banner { position: relative; display: flex; align-items: center; height: 100%; padding: 0 16px; color: #fff; overflow: hidden; }
.b-text { position: relative; z-index: 2; max-width: 60%; }
.b-kicker { display: inline-block; background: rgba(255, 255, 255, .22); padding: 2px 8px; border-radius: 99px; font-size: 10.5px; font-weight: 600; }
.banner h1 { font-size: 20px; font-weight: 800; margin: 5px 0 2px; line-height: 1.15; text-shadow: 0 2px 10px rgba(0, 0, 0, .15); }
.banner p { margin: 0 0 8px; font-size: 11.5px; opacity: .95; }
.b-cta { display: inline-flex; align-items: center; gap: 4px; background: #fff; color: var(--brand); padding: 4px 12px; border-radius: 99px; font-weight: 700; font-size: 11.5px; box-shadow: 0 4px 12px rgba(0, 0, 0, .12); }
.b-imgs { position: absolute; right: 10px; top: 12px; bottom: 12px; width: 38%; z-index: 2; }
.b-img { position: absolute; background: #fff; border-radius: 10px; padding: 4px; box-shadow: 0 6px 18px rgba(0, 0, 0, .2); }
.b-img img { width: 100%; aspect-ratio: 1; object-fit: contain; display: block; }
.b-img.i0 { width: 62%; top: 4px; right: 34%; transform: rotate(-5deg); z-index: 2; }
.b-img.i1 { width: 52%; bottom: 4px; right: 2%; transform: rotate(5deg); }
.deco { position: absolute; border-radius: 50%; background: rgba(255, 255, 255, .12); }
.d1 { width: 200px; height: 200px; right: -50px; top: -60px; }

/* ---------- icons (5x2 Pinduoduo grid) ---------- */
.icons {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 10px 4px;
  background: #fff;
  border-radius: var(--radius);
  padding: 12px 6px;
  margin-top: 8px;
}
.ic-it { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 11px; text-align: center; line-height: 1.2; color: var(--ink); }
.ic { width: 38px; height: 38px; border-radius: 12px; color: #fff; display: grid; place-items: center; }

/* ---------- deals ---------- */
.deals { background: #fff; border-radius: var(--radius); overflow: hidden; }
.deals-head { display: flex; align-items: center; gap: 8px; padding: 9px 12px; background: linear-gradient(90deg, #f53f3f 0%, #ff6b35 100%); color: #fff; }
.dh-left { display: flex; align-items: baseline; gap: 6px; }
.deals-head h2 { margin: 0; font-size: 16px; font-weight: 800; font-style: italic; }
.dh-sub { font-size: 11px; opacity: .9; }
.deals-head .more { margin-left: auto; color: #fff; font-size: 12px; display: flex; align-items: center; gap: 2px; }
.deals-row { display: grid; grid-auto-flow: column; grid-auto-columns: 31%; gap: 8px; overflow-x: auto; padding: 10px; scroll-snap-type: x mandatory; scrollbar-width: none; }
.deals-row::-webkit-scrollbar { display: none; }
.china-row { display: grid; grid-auto-flow: column; grid-auto-columns: 31%; gap: 8px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
.china-row::-webkit-scrollbar { display: none; }
.deal { scroll-snap-align: start; display: flex; flex-direction: column; gap: 4px; }
.d-pic { position: relative; aspect-ratio: 1; background: #f8f8f8; border-radius: 8px; overflow: hidden; }
.d-pic img { width: 100%; height: 100%; object-fit: contain; mix-blend-mode: multiply; padding: 4px; }
.d-off { position: absolute; left: 0; top: 0; background: var(--price); color: #fff; font-weight: 800; font-size: 10.5px; border-radius: 0 0 8px 0; padding: 2px 6px; }
.d-grp { position: absolute; left: 4px; right: 4px; bottom: 4px; background: rgba(22, 93, 255, .92); color: #fff; font-size: 10px; font-weight: 700; text-align: center; border-radius: 99px; padding: 1px 4px; }
.d-name { font-size: 11.5px; color: var(--ink); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }

/* ---------- coupons ---------- */
.coupons { background: var(--grad); border-radius: var(--radius); padding: 10px 10px 12px; }
.cps-head { display: flex; align-items: baseline; justify-content: space-between; color: #fff; margin-bottom: 8px; }
.cps-head h2 { margin: 0; font-size: 15px; }
.cps-head span { opacity: .9; font-size: 11px; }
.cps { display: grid; grid-auto-flow: column; grid-auto-columns: 74%; gap: 8px; overflow-x: auto; scrollbar-width: none; }
.cps::-webkit-scrollbar { display: none; }
.cps :deep(.cp) { background: #fff; border-color: transparent; }
.cps :deep(.cp::before), .cps :deep(.cp::after) { background: #206cff; }

/* ---------- brands ---------- */
.brands { display: grid; grid-auto-flow: column; grid-auto-columns: 40%; gap: 8px; overflow-x: auto; scrollbar-width: none; }
.brands::-webkit-scrollbar { display: none; }
.br { background: #f8f8fa; border-radius: 8px; padding: 8px; display: flex; align-items: center; gap: 8px; }
.br img { width: 34px; height: 34px; object-fit: contain; flex: none; }
.br-t { display: flex; flex-direction: column; min-width: 0; }
.br-t b { font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.br-t span { font-size: 10.5px; }

/* ---------- feed ---------- */
.feed-head { display: flex; align-items: center; gap: 10px; justify-content: center; margin: 4px 0 10px; }
.feed-head h2 { margin: 0; font-size: 16px; background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; }
.feed-head .line { width: 40px; height: 2px; background: var(--grad); border-radius: 2px; }
.feed-more { text-align: center; margin-top: 14px; }
.more-btn { width: 100%; border-color: #b9cfff; color: var(--brand); }
</style>
