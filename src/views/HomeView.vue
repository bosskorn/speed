<script setup>
import { computed, ref } from 'vue'
import { ArrowRight, ShoppingCart, ChatDotRound, Document, Phone, Bell } from '@element-plus/icons-vue'
import { useCatalog } from '@/stores/catalog'
import { useCart } from '@/stores/cart'
import { shop } from '@/config/shop'
import { catIcons, catColors } from '@/utils/catIcons'
import { seeded, todaySeed } from '@/utils/format'
import ProductCard from '@/components/ProductCard.vue'
import PriceTag from '@/components/PriceTag.vue'
import CouponCard from '@/components/CouponCard.vue'
import CountDown from '@/components/CountDown.vue'

const catalog = useCatalog()
const cart = useCart()
const lineUrl = `https://line.me/R/ti/p/${encodeURIComponent(shop.lineId)}`

const top = (filter, n = 3) => catalog.search({ ...filter, sort: 'discount' }).filter((p) => p.price >= 30).slice(0, n)
const maxPct = (filter) => catalog.search({ ...filter, sort: 'discount' })[0]?.pct || 0
const maxCoupon = Math.max(0, ...shop.coupons.map((c) => c.off))

// แบนเนอร์: ใช้รูปสินค้าจริงและตัวเลขส่วนลดที่คำนวณจากข้อมูลจริง
const banners = computed(() => [
  { k: 'o', t: 'ของใช้สำนักงาน', h: 'ครบ จบที่เดียว', s: `กว่า ${catalog.products.length.toLocaleString()} รายการ จากแบรนด์ชั้นนำ`, c: ['#ff7a00', '#ff2a3d'], imgs: top({ cat: 'office-supplies' }), to: { name: 'products', query: { cat: 'office-supplies' } } },
  { k: 'a', t: 'สี & อุปกรณ์ศิลปะ', h: `ลดสูงสุด ${maxPct({ cat: 'color' })}%`, s: 'สีไม้ สีน้ำ สีอะคริลิค พู่กัน สมุดวาดเขียน', c: ['#8a5cff', '#e14bff'], imgs: top({ cat: 'color' }), to: { name: 'products', query: { cat: 'color', sort: 'discount' } } },
  { k: 'f', t: 'เฟอร์นิเจอร์สำนักงาน', h: `ลดสูงสุด ${maxPct({ cat: 'furniture-and-decorative-products' })}%`, s: 'เก้าอี้ โต๊ะทำงาน ชั้นวาง โต๊ะประชุม', c: ['#2b7cff', '#5b3dff'], imgs: top({ cat: 'furniture-and-decorative-products' }), to: { name: 'products', query: { cat: 'furniture-and-decorative-products', sort: 'discount' } } },
  ...(maxCoupon ? [{ k: 'c', t: 'คูปองส่วนลด', h: `ลดสูงสุด ฿${maxCoupon}`, s: 'กดเก็บคูปอง ระบบใช้ใบที่คุ้มที่สุดให้อัตโนมัติ', c: ['#00b578', '#00a2c7'], imgs: top({ cat: 'stationery' }), to: { path: '/', hash: '#coupons' } }] : []),
])

const deals = computed(() => catalog.deals)
const brands = computed(() => catalog.brands.slice(0, 12).map((b) => ({ ...b, img: top({ brand: b.key }, 1)[0]?.image })))

const floors = computed(() =>
  catalog.categories
    .filter((c) => (catalog.countBy.get(c.slug) || 0) >= 50)
    .slice(0, 6)
    .map((c, i) => ({
      c, n: i + 1, color: catColors[c.slug] || ['#ff7a00', '#ff2a3d'],
      pct: maxPct({ cat: c.slug }), hero: top({ cat: c.slug }, 1)[0],
      items: catalog.search({ cat: c.slug }).slice(0, 8),
    })))

// แนะนำสำหรับคุณ: สุ่มชุดใหม่ทุกวัน กด "ดูเพิ่ม" ได้เรื่อยๆ
const feedSize = ref(20)
const feed = computed(() => {
  const rnd = seeded(todaySeed() + 7)
  const arr = catalog.products.filter((p) => p.price >= 10)
  const out = []
  for (let i = 0; i < Math.min(200, arr.length); i++) out.push(arr[Math.floor(rnd() * arr.length)])
  return [...new Map(out.map((p) => [p.id, p])).values()]
})
const hover = ref('')
let leaveT
const enter = (s) => { clearTimeout(leaveT); hover.value = s }
const leave = () => { leaveT = setTimeout(() => (hover.value = ''), 120) }
const hoverCat = computed(() => catalog.categories.find((c) => c.slug === hover.value))
</script>

<template>
  <el-skeleton v-if="!catalog.loaded" :rows="12" animated />
  <template v-else>
    <!-- ===== แถวบน: เมนูหมวด | แบนเนอร์ | แผงขวา ===== -->
    <section class="hero">
      <aside class="catnav hidden-sm-and-down" @mouseleave="leave">
        <router-link v-for="c in catalog.categories" :key="c.slug" :to="{ name: 'products', query: { cat: c.slug } }"
          class="ci" :class="{ on: hover === c.slug }" @mouseenter="enter(c.slug)">
          <el-icon :size="16"><component :is="catIcons[c.slug]" /></el-icon>
          <span class="cn">{{ c.name }}</span>
          <el-icon class="arr"><ArrowRight /></el-icon>
        </router-link>
        <div v-if="hoverCat" class="fly" @mouseenter="enter(hover)" @mouseleave="leave">
          <h3>{{ hoverCat.name }}</h3>
          <div class="fly-grid">
            <router-link v-for="s in hoverCat.children" :key="s.slug" :to="{ name: 'products', query: { cat: hoverCat.slug, sub: s.slug.split('/')[1] } }">
              {{ s.name }} <span class="muted">{{ catalog.countBy.get(s.slug) || 0 }}</span>
            </router-link>
          </div>
        </div>
      </aside>

      <el-carousel class="banner-car" :interval="4500" arrow="hover" indicator-position="inside" height="100%">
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
                <PriceTag :value="p.price" size="sm" class="b-price" />
              </div>
            </div>
            <i class="deco d1" /><i class="deco d2" />
          </router-link>
        </el-carousel-item>
      </el-carousel>

      <aside class="side hidden-md-and-down">
        <div class="hello">
          <div class="av display">B</div>
          <div><b class="display">สวัสดีค่ะ 👋</b><div class="muted">ยินดีต้อนรับสู่ {{ shop.name }}</div></div>
        </div>
        <div class="side-cps">
          <CouponCard v-for="c in shop.coupons.slice(0, 2)" :key="c.code" :c="c" compact />
        </div>
        <div class="notice">
          <div class="n-h display"><el-icon><Bell /></el-icon> ประกาศร้าน</div>
          <p>· ซื้อครบ ฿{{ shop.freeShippingOver.toLocaleString() }} ส่งฟรีทั่วไทย</p>
          <p>· {{ shop.promises[1] }}</p>
          <p>· {{ shop.promises[2] }} ทัก LINE {{ shop.lineId }}</p>
        </div>
        <div class="svc">
          <router-link to="/cart"><el-icon :size="20"><ShoppingCart /></el-icon>ตะกร้า</router-link>
          <a :href="lineUrl" target="_blank" rel="noopener"><el-icon :size="20"><ChatDotRound /></el-icon>LINE</a>
          <a :href="lineUrl" target="_blank" rel="noopener"><el-icon :size="20"><Document /></el-icon>ใบเสนอราคา</a>
          <a :href="`tel:${shop.phone}`"><el-icon :size="20"><Phone /></el-icon>โทร</a>
        </div>
      </aside>
    </section>

    <!-- หมวดแบบไอคอน (มือถือ) -->
    <section class="icons hidden-md-and-up">
      <router-link v-for="c in catalog.categories" :key="c.slug" :to="{ name: 'products', query: { cat: c.slug } }" class="ic-it">
        <span class="ic" :style="{ background: `linear-gradient(135deg, ${(catColors[c.slug] || [])[0]}, ${(catColors[c.slug] || [])[1]})` }">
          <el-icon :size="22"><component :is="catIcons[c.slug]" /></el-icon></span>
        <span>{{ c.name.split(' / ')[0].split(' และ')[0] }}</span>
      </router-link>
    </section>

    <!-- ===== คูปอง ===== -->
    <section v-if="shop.coupons.length" id="coupons" class="section coupons">
      <div class="cps-head"><h2 class="display">🎟️ เก็บคูปองก่อนช้อป</h2><span>ใช้ได้ทุกสินค้า · ระบบเลือกใบที่คุ้มที่สุดให้อัตโนมัติ</span></div>
      <div class="cps"><CouponCard v-for="c in shop.coupons" :key="c.code" :c="c" /></div>
    </section>

    <!-- ===== ดีลวันนี้ ===== -->
    <section v-if="deals.length" class="section deals">
      <div class="deals-head">
        <h2 class="display">⚡ ดีลวันนี้</h2>
        <span class="hidden-xs-only">คัดสินค้าลดแรงใหม่ทุกวัน · เปลี่ยนชุดใน</span>
        <CountDown />
        <router-link :to="{ name: 'products', query: { sale: 1, sort: 'discount' } }" class="more">ดูทั้งหมด <el-icon><ArrowRight /></el-icon></router-link>
      </div>
      <div class="deals-row">
        <router-link v-for="p in deals" :key="p.id" :to="{ name: 'product', params: { id: p.id } }" class="deal">
          <div class="d-pic"><img :src="p.image" :alt="p.name" loading="lazy" referrerpolicy="no-referrer" /><span class="d-off display">-{{ p.pct }}%</span></div>
          <div class="d-name">{{ p.name }}</div>
          <PriceTag :value="p.price" :old="p.oldPrice" size="md" />
        </router-link>
      </div>
    </section>

    <!-- ===== โซนแบรนด์ ===== -->
    <section v-if="brands.length" class="section">
      <div class="section-head"><h2>แบรนด์ยอดนิยม</h2><span class="muted">ของแท้ทุกชิ้น</span></div>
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

    <!-- ===== ชั้นสินค้า (Floors) ===== -->
    <section v-for="f in floors" :key="f.c.slug" class="section floor">
      <div class="f-head">
        <span class="fn display" :style="{ background: `linear-gradient(135deg, ${f.color[0]}, ${f.color[1]})` }">{{ f.n }}F</span>
        <h2 class="display">{{ f.c.name }}</h2>
        <div class="subs hidden-xs-only">
          <router-link v-for="s in f.c.children.slice(0, 6)" :key="s.slug" :to="{ name: 'products', query: { cat: f.c.slug, sub: s.slug.split('/')[1] } }">{{ s.name }}</router-link>
        </div>
        <router-link :to="{ name: 'products', query: { cat: f.c.slug } }" class="more">ดูทั้งหมด <el-icon><ArrowRight /></el-icon></router-link>
      </div>
      <div class="f-body">
        <router-link :to="{ name: 'products', query: { cat: f.c.slug, sort: 'discount' } }" class="f-promo hidden-xs-only"
          :style="{ background: `linear-gradient(160deg, ${f.color[0]}, ${f.color[1]})` }">
          <span class="display fp-k">{{ f.c.name }}</span>
          <b class="display fp-h">ลดสูงสุด<br><em>{{ f.pct }}%</em></b>
          <span class="fp-cta display">ช้อปเลย</span>
          <img v-if="f.hero" :src="f.hero.image" :alt="f.hero.name" loading="lazy" referrerpolicy="no-referrer" />
        </router-link>
        <div class="f-grid"><ProductCard v-for="p in f.items" :key="p.id" :p="p" /></div>
      </div>
    </section>

    <!-- ===== แนะนำสำหรับคุณ ===== -->
    <section class="section">
      <div class="feed-head"><span class="line" /><h2 class="display">แนะนำสำหรับคุณ</h2><span class="line" /></div>
      <div class="grid"><ProductCard v-for="p in feed.slice(0, feedSize)" :key="p.id" :p="p" /></div>
      <div v-if="feedSize < feed.length" class="feed-more"><el-button round size="large" @click="feedSize += 20">ดูสินค้าเพิ่ม</el-button></div>
    </section>
  </template>
</template>

<style scoped>
/* ---------- hero ---------- */
.hero { display: grid; grid-template-columns: 220px 1fr 250px; gap: 12px; height: 420px; position: relative; }
.catnav { background: #fff; border-radius: 0 0 var(--radius) var(--radius); padding: 6px 0; margin-top: -16px; position: relative; z-index: 5; display: flex; flex-direction: column; }
.ci { display: flex; align-items: center; gap: 10px; padding: 0 16px; flex: 1; min-height: 0; font-size: 14px; color: #333; }
.ci .cn { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ci .arr { color: #ccc; font-size: 12px; }
.ci:hover, .ci.on { background: #fff3ec; color: var(--brand); }
.ci:hover .arr, .ci.on .arr { color: var(--brand); }
.fly { position: absolute; left: 100%; top: 0; width: 640px; min-height: 100%; background: #fff; border-radius: 0 var(--radius) var(--radius) 0; box-shadow: 8px 8px 30px rgba(0,0,0,.12); padding: 18px 24px; z-index: 6; }
.fly h3 { margin: 0 0 12px; font-size: 18px; color: var(--brand); }
.fly-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 18px; }
.fly-grid a { font-size: 14px; padding: 4px 0; border-bottom: 1px dashed #eee; }
.fly-grid a:hover { color: var(--brand); }
.banner-car { border-radius: var(--radius); overflow: hidden; height: 420px; }
.banner { position: relative; display: flex; align-items: center; height: 100%; padding: 0 44px; color: #fff; overflow: hidden; }
.b-text { position: relative; z-index: 2; max-width: 52%; }
.b-kicker { display: inline-block; background: rgba(255,255,255,.22); padding: 4px 14px; border-radius: 99px; font-size: 15px; font-weight: 600; }
.banner h1 { font-size: clamp(30px, 3.6vw, 48px); font-weight: 800; margin: 12px 0 6px; line-height: 1.1; text-shadow: 0 4px 16px rgba(0,0,0,.15); white-space: nowrap; }
.banner p { margin: 0 0 20px; font-size: 16px; opacity: .95; }
.b-cta { display: inline-flex; align-items: center; gap: 6px; background: #fff; color: var(--brand-2); padding: 10px 24px; border-radius: 99px; font-weight: 700; font-size: 16px; box-shadow: 0 6px 18px rgba(0,0,0,.15); }
.b-imgs { position: absolute; right: 30px; top: 0; bottom: 0; width: 46%; z-index: 2; }
.b-img { position: absolute; background: #fff; border-radius: 20px; padding: 10px; box-shadow: 0 12px 30px rgba(0,0,0,.2); display: flex; flex-direction: column; align-items: center; gap: 4px; }
.b-img img { width: 100%; aspect-ratio: 1; object-fit: contain; }
.b-img.i0 { width: 52%; top: 12%; right: 30%; transform: rotate(-4deg); z-index: 2; }
.b-img.i1 { width: 36%; top: 8%; right: 0; transform: rotate(5deg); }
.b-img.i2 { width: 36%; bottom: 10%; right: 4%; transform: rotate(-2deg); z-index: 3; }
.b-price { background: #fff3ec; border-radius: 99px; padding: 4px 10px; }
.deco { position: absolute; border-radius: 50%; background: rgba(255,255,255,.12); }
.d1 { width: 360px; height: 360px; right: -80px; top: -120px; }
.d2 { width: 220px; height: 220px; left: 38%; bottom: -120px; }
.side { background: #fff; border-radius: var(--radius); padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.hello { display: flex; gap: 10px; align-items: center; }
.av { width: 42px; height: 42px; border-radius: 50%; background: var(--grad); color: #fff; display: grid; place-items: center; font-size: 22px; font-weight: 800; flex: none; }
.side-cps { display: flex; flex-direction: column; gap: 8px; }
.notice { background: #fafafa; border-radius: 10px; padding: 8px 10px; font-size: 12px; flex: 1; }
.notice p { margin: 4px 0; color: #555; }
.n-h { display: flex; align-items: center; gap: 4px; font-weight: 600; color: var(--brand); }
.svc { display: grid; grid-template-columns: repeat(4, 1fr); text-align: center; font-size: 11px; color: #555; }
.svc a { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 4px 0; border-radius: 8px; }
.svc a:hover { color: var(--brand); background: #fff3ec; }
@media (max-width: 1199px) { .hero { grid-template-columns: 220px 1fr; } }
@media (max-width: 991px) { .hero { grid-template-columns: 1fr; height: 300px; } .banner-car { height: 300px; } .b-imgs { width: 44%; } }
@media (max-width: 600px) {
  .hero { height: 190px; } .banner-car { height: 190px; }
  .banner { padding: 0 18px; } .banner h1 { font-size: 26px; margin: 6px 0 2px; } .banner p { font-size: 12px; margin-bottom: 10px; }
  .b-kicker { font-size: 11px; padding: 2px 10px; } .b-cta { padding: 6px 14px; font-size: 13px; }
  .b-imgs { right: 6px; width: 46%; } .b-img { border-radius: 12px; padding: 5px; } .b-price { display: none; }
}

/* ---------- icons (mobile) ---------- */
.icons { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px 4px; background: #fff; border-radius: var(--radius); padding: 14px 6px; margin-top: 10px; }
.ic-it { display: flex; flex-direction: column; align-items: center; gap: 5px; font-size: 11px; text-align: center; line-height: 1.2; }
.ic { width: 42px; height: 42px; border-radius: 14px; color: #fff; display: grid; place-items: center; }

/* ---------- coupons ---------- */
.coupons { background: var(--grad); border-radius: var(--radius); padding: 16px 18px 18px; }
.cps-head { display: flex; align-items: baseline; gap: 14px; color: #fff; margin-bottom: 12px; flex-wrap: wrap; }
.cps-head h2 { margin: 0; font-size: 22px; } .cps-head span { opacity: .9; font-size: 13px; }
.cps { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.cps :deep(.cp) { background: #fff; border-color: transparent; }
.cps :deep(.cp::before), .cps :deep(.cp::after) { background: #ff5a1f; }

/* ---------- deals ---------- */
.deals { background: #fff; border-radius: var(--radius); overflow: hidden; }
.deals-head { display: flex; align-items: center; gap: 12px; padding: 12px 18px; background: linear-gradient(90deg, #ff2a3d, #ff7a00); color: #fff; }
.deals-head h2 { margin: 0; font-size: 24px; font-weight: 800; font-style: italic; }
.deals-head .more { margin-left: auto; color: #fff; display: flex; align-items: center; gap: 2px; }
.deals-row { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 5 * 12px) / 6); gap: 12px; overflow-x: auto; padding: 16px 18px; scroll-snap-type: x mandatory; scroll-padding: 0 18px; }
.deal { scroll-snap-align: start; display: flex; flex-direction: column; gap: 6px; }
.d-pic { position: relative; aspect-ratio: 1; background: #f8f8f8; border-radius: 10px; overflow: hidden; }
.d-pic img { width: 100%; height: 100%; object-fit: contain; mix-blend-mode: multiply; }
.d-off { position: absolute; right: 6px; top: 6px; background: var(--yellow); color: #5a3a00; font-weight: 800; font-size: 13px; border-radius: 99px; padding: 2px 8px; }
.d-name { font-size: 13px; color: #333; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.deal:hover .d-name { color: var(--brand); }
@media (max-width: 820px) { .deals-row { grid-auto-columns: 38%; } }

/* ---------- brands ---------- */
.brands { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; }
.br { background: #fff; border-radius: var(--radius); padding: 12px; display: flex; align-items: center; gap: 10px; transition: .18s; }
.br:hover { box-shadow: 0 8px 22px rgba(0,0,0,.08); transform: translateY(-2px); }
.br img { width: 52px; height: 52px; object-fit: contain; flex: none; }
.br-t { display: flex; flex-direction: column; min-width: 0; }
.br-t b { font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.br-t span { font-size: 12px; }
@media (max-width: 1100px) { .brands { grid-template-columns: repeat(4, 1fr); } }
@media (max-width: 600px) { .brands { grid-template-columns: repeat(2, 1fr); gap: 8px; } }

/* ---------- floors ---------- */
.f-head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.fn { color: #fff; font-weight: 800; font-size: 16px; padding: 4px 10px; border-radius: 8px; font-style: italic; }
.f-head h2 { margin: 0; font-size: 22px; }
.subs { display: flex; gap: 6px; overflow: hidden; flex-wrap: nowrap; }
.subs a { font-size: 13px; color: #666; background: #fff; padding: 4px 12px; border-radius: 99px; white-space: nowrap; }
.subs a:hover { color: var(--brand); }
.f-head .more { margin-left: auto; color: #666; font-size: 13px; display: flex; align-items: center; flex: none; }
.f-head .more:hover { color: var(--brand); }
.f-body { display: grid; grid-template-columns: 236px 1fr; gap: 12px; }
.f-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.f-promo { position: relative; border-radius: var(--radius); padding: 22px 20px; color: #fff; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
.fp-k { font-size: 16px; font-weight: 600; opacity: .95; }
.fp-h { font-size: 26px; font-weight: 800; line-height: 1.15; }
.fp-h em { font-style: normal; font-size: 64px; display: block; line-height: 1; }
.fp-cta { align-self: flex-start; background: #fff; color: #333; padding: 6px 18px; border-radius: 99px; font-weight: 700; }
.f-promo img { position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%) rotate(-5deg); width: 72%; aspect-ratio: 1; object-fit: contain; background: #fff; border-radius: 18px; padding: 8px; box-shadow: 0 12px 30px rgba(0,0,0,.25); }
.f-promo:hover img { transform: translateX(-50%) rotate(0) scale(1.04); transition: .25s; }
@media (max-width: 1100px) { .f-grid { grid-template-columns: repeat(3, 1fr); } .f-grid > :nth-child(n+7) { display: none; } }
@media (max-width: 600px) { .f-body { grid-template-columns: 1fr; } .f-grid { grid-template-columns: repeat(2, 1fr); gap: 8px; } .f-grid > :nth-child(n+5) { display: none; } }

/* ---------- feed ---------- */
.feed-head { display: flex; align-items: center; gap: 16px; justify-content: center; margin: 8px 0 16px; }
.feed-head h2 { margin: 0; font-size: 24px; background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; }
.feed-head .line { width: 80px; height: 2px; background: var(--grad); border-radius: 2px; }
.feed-more { text-align: center; margin-top: 20px; }
</style>
