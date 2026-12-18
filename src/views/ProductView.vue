<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ShoppingCart, CircleCheck, HomeFilled, Share, UserFilled, Medal } from '@element-plus/icons-vue'
import { useCatalog } from '@/stores/catalog'
import { useCart } from '@/stores/cart'
import { shop } from '@/config/shop'
import { BULK_TIERS, GROUP_EXTRA_PCT, bulkPctForQty, tierPrice, groupRoomsFor } from '@/utils/groupBuy'
import { getStoreBadge, isSponsoredProduct, getOriginInfo } from '@/utils/storeBadge'
import ProductCard from '@/components/ProductCard.vue'
import PriceTag from '@/components/PriceTag.vue'
import CountDown from '@/components/CountDown.vue'

const props = defineProps({ id: String })
const catalog = useCatalog()
const cart = useCart()
const router = useRouter()

const p = computed(() => catalog.byId.get(props.id))
const qty = ref(1)
const imgIdx = ref(0)
const groupActive = ref(false)
watch(() => props.id, () => { qty.value = 1; imgIdx.value = 0; groupActive.value = false })

const images = computed(() => (p.value?.images?.length ? p.value.images : [p.value?.image]).filter(Boolean))
const brand = computed(() => catalog.brandInfo(p.value?.brand))
const related = computed(() =>
  p.value ? catalog.search({ cat: p.value.cat, sub: p.value.sub }).filter((x) => x.id !== p.value.id).slice(0, 10) : [])

const bulkPct = computed(() => bulkPctForQty(qty.value))
const soloPrice = computed(() => (p.value ? tierPrice(p.value.price, qty.value, false) : 0))
const groupPrice = computed(() => (p.value ? tierPrice(p.value.price, qty.value, true) : 0))
const activePrice = computed(() => (groupActive.value ? groupPrice.value : soloPrice.value))
const groupInfo = computed(() => groupRoomsFor(props.id))
const storeBadge = computed(() => getStoreBadge(p.value))
const isAd = computed(() => isSponsoredProduct(p.value))
const origin = computed(() => getOriginInfo(p.value))

const addSolo = () => {
  cart.add(p.value, qty.value, groupActive.value)
  ElMessage.success(`เพิ่ม ${qty.value} ชิ้นลงตะกร้าแล้ว`)
}
const joinGroup = (host) => {
  groupActive.value = true
  cart.add(p.value, qty.value, true)
  ElMessage.success(`เข้าร่วมกลุ่มกับ ${host} ได้รับส่วนลดกลุ่มเพิ่ม ${GROUP_EXTRA_PCT}% แล้ว!`)
  router.push({ name: 'checkout' })
}
const shareForGroup = async () => {
  groupActive.value = true
  const url = window.location.href
  const title = `ชวนซื้อกลุ่ม ${p.value?.name} ราคาพิเศษ ฿${groupPrice.value}`
  if (navigator.share) {
    try { await navigator.share({ title, url }) } catch {}
  } else {
    try { await navigator.clipboard.writeText(`${title}\n${url}`) } catch {}
  }
  ElMessage.success(`ปลดล็อกราคาซื้อกลุ่มลดเพิ่ม ${GROUP_EXTRA_PCT}% แล้ว!`)
}
const claim = (c) => { cart.claim(c.code); ElMessage.success(`เก็บคูปองลด ฿${c.off} แล้ว`) }
</script>

<template>
  <el-skeleton v-if="!catalog.loaded" :rows="8" animated />
  <el-result v-else-if="!p" icon="warning" title="ไม่พบสินค้านี้" sub-title="สินค้าอาจถูกถอดออกจากรายการแล้ว">
    <template #extra><el-button type="primary" round @click="router.push({ name: 'products' })">ดูสินค้าทั้งหมด</el-button></template>
  </el-result>
  <template v-else>
    <div class="detail">
      <div class="gallery">
        <div class="main-img"><img :src="images[imgIdx]" :alt="p.name" referrerpolicy="no-referrer" /></div>
        <div v-if="images.length > 1" class="thumbs">
          <img v-for="(im, i) in images" :key="im" :src="im" :class="{ on: i === imgIdx }" referrerpolicy="no-referrer" @mouseenter="imgIdx = i" @click="imgIdx = i" />
        </div>
      </div>

      <div class="meta">
        <!-- Flash Sale Countdown + Price Box -->
        <div class="pricebox">
          <div class="pb-bar display">
            <span>⚡ Flash Sale · ซื้อกลุ่มถูกกว่า</span>
            <span class="pb-cd"><small>จบใน</small> <CountDown /></span>
          </div>
          <div class="pb-body">
            <PriceTag :value="activePrice" size="xl" />
            <span v-if="p.oldPrice" class="was"><s>฿{{ p.oldPrice.toLocaleString('th-TH') }}</s></span>
            <span v-if="groupActive" class="tag-mini solid">ราคาซื้อกลุ่ม -{{ GROUP_EXTRA_PCT }}%</span>
            <span v-else class="tag-mini yellow">ซื้อกลุ่มเหลือ ฿{{ groupPrice.toLocaleString('th-TH') }}</span>
            <span class="sold-tag muted">ขายแล้ว {{ groupInfo.sold }}+</span>
          </div>
          <div v-if="shop.coupons.length" class="pb-row">
            <span class="lbl">คูปอง</span>
            <div class="cps">
              <button v-for="c in shop.coupons" :key="c.code" class="cp-chip" :class="{ got: cart.isClaimed(c.code) }" @click="claim(c)">
                ครบ ฿{{ c.min.toLocaleString() }} ลด ฿{{ c.off }} <b>{{ cart.isClaimed(c.code) ? 'เก็บแล้ว' : 'เก็บ' }}</b>
              </button>
            </div>
          </div>
        </div>

        <h1><span v-if="brand" class="tag-mini solid">{{ brand.name }}</span> {{ p.name }}</h1>
        <div class="sku muted">
          <span>รหัสสินค้า {{ p.id }}</span>
          <span v-if="isAd" class="ad-tag">โฆษณา · สินค้าโปรโมท</span>
        </div>

        <!-- ยืนยันตัวตนร้านค้า (Official vs ร้านค้าทั่วไป) -->
        <div class="store-card" :class="{ official: storeBadge.isOfficial }">
          <span class="sc-ic"><el-icon :size="16"><Medal /></el-icon></span>
          <div class="sc-body">
            <div class="sc-top">
              <b class="display">{{ storeBadge.fullLabel }}</b>
              <span class="tag-mini" :class="storeBadge.isOfficial ? 'solid' : 'yellow'">{{ storeBadge.isOfficial ? '✓ ยืนยันแล้ว' : 'พาร์ทเนอร์' }}</span>
            </div>
            <small class="muted">{{ storeBadge.desc }}</small>
          </div>
        </div>

        <!-- ยิ่งซื้อเยอะยิ่งถูก (Bulk Tiers) -->
        <div class="tier-box">
          <div class="tb-head">
            <b class="display">📦 ยิ่งซื้อเยอะยิ่งถูก</b>
            <span v-if="bulkPct" class="tb-save">ลดเพิ่มแล้ว {{ bulkPct }}%</span>
            <span v-else class="muted">เลือกจำนวนเพื่อรับส่วนลดเพิ่ม</span>
          </div>
          <div class="tiers">
            <button
              v-for="t in BULK_TIERS" :key="t.min"
              class="tier-btn" :class="{ on: bulkPct === t.pct }"
              @click="qty = t.min"
            >
              <span class="t-lbl">{{ t.label }}</span>
              <b class="t-pr">฿{{ tierPrice(p.price, t.min, groupActive).toLocaleString('th-TH') }}</b>
              <small v-if="t.pct" class="t-off">ลดเพิ่ม {{ t.pct }}%</small>
              <small v-else class="t-off muted">ราคาปกติ</small>
            </button>
          </div>
        </div>

        <!-- ซื้อเป็นกลุ่ม · ยิ่งแชร์ยิ่งถูก (Pinduoduo Group Buy) -->
        <div class="grp-box">
          <div class="gb-head">
            <b class="display">🤝 ซื้อเป็นกลุ่ม · ยิ่งแชร์ยิ่งถูก (-{{ GROUP_EXTRA_PCT }}%)</b>
            <button class="share-btn display" @click="shareForGroup">
              <el-icon><Share /></el-icon> {{ groupActive ? 'แชร์แล้ว ✓' : 'แชร์รับส่วนลด' }}
            </button>
          </div>
          <div class="gb-note muted">ซื้อคนเดียว 1 ชิ้น = ราคาปกติ ฿{{ soloPrice.toLocaleString('th-TH') }} · แชร์ร่วมกลุ่มครบ 2 คน ได้ราคา ฿{{ groupPrice.toLocaleString('th-TH') }}</div>
          <div v-for="r in groupInfo.rooms" :key="r.id" class="room">
            <span class="av"><el-icon><UserFilled /></el-icon></span>
            <div class="r-info">
              <div><b>{{ r.host }}</b> <span class="muted">เปิดกลุ่มอยู่</span></div>
              <small>ขาดอีก <em class="hl">{{ r.need }} คน</em> · เหลือ {{ r.minsLeft }} นาที</small>
            </div>
            <button class="join-btn display" @click="joinGroup(r.host)">เข้าร่วม ฿{{ groupPrice.toLocaleString('th-TH') }}</button>
          </div>
        </div>

        <div class="row"><span class="lbl">จำนวน</span><el-input-number v-model="qty" :min="1" :max="999" size="small" /></div>
        <div class="row origin-row" :class="{ cn: origin.isOverseas }">
          <span class="lbl">ส่งจาก</span>
          <div>
            <b>{{ origin.badge }} · {{ origin.fullLabel }}</b>
            <small class="muted">{{ origin.eta }}</small>
          </div>
        </div>
        <div class="row"><span class="lbl">ค่าส่ง</span><span>ค่าส่ง ฿{{ shop.shippingFee }} · <b class="hl">ครบ ฿{{ shop.freeShippingOver.toLocaleString() }} ส่งฟรี</b></span></div>
        <div class="row"><span class="lbl">บริการ</span>
          <span class="promises"><span v-for="t in shop.promises" :key="t"><el-icon color="var(--brand)"><CircleCheck /></el-icon>{{ t }}</span></span>
        </div>
        <p class="muted small">ซื้อคนเดียวก็ได้ราคาถูก หรือแชร์กลุ่มเพื่อรับส่วนลดเพิ่ม</p>
      </div>
    </div>

    <div v-if="p.description || p.specs" class="panel section">
      <h3 class="dt">รายละเอียดสินค้า</h3>
      <p v-if="p.description" class="desc">{{ p.description }}</p>
      <el-descriptions v-if="p.specs" :column="1" border size="small">
        <el-descriptions-item v-for="(v, k) in p.specs" :key="k" :label="k">{{ v }}</el-descriptions-item>
      </el-descriptions>
    </div>

    <section v-if="related.length" class="section">
      <div class="section-head"><h2>สินค้าที่เกี่ยวข้อง</h2></div>
      <div class="grid"><ProductCard v-for="r in related" :key="r.id" :p="r" /></div>
    </section>

    <!-- แถบซื้อติดล่างแบบ Pinduoduo (ซื้อคนเดียว vs ยิ่งแชร์ยิ่งถูก) -->
    <div class="mbar">
      <router-link to="/" class="mb-ic"><el-icon :size="19"><HomeFilled /></el-icon>หน้าแรก</router-link>
      <router-link to="/cart" class="mb-ic"><el-badge :value="cart.count" :hidden="!cart.count"><el-icon :size="19"><ShoppingCart /></el-icon></el-badge>ตะกร้า</router-link>
      <button class="b-add display" @click="addSolo">
        <span>ซื้อคนเดียว</span>
        <small>฿{{ soloPrice.toLocaleString('th-TH') }}</small>
      </button>
      <button class="b-buy display" @click="joinGroup('เปิดกลุ่มใหม่')">
        <span>แชร์/ซื้อกลุ่ม</span>
        <small>฿{{ groupPrice.toLocaleString('th-TH') }}</small>
      </button>
    </div>
  </template>
</template>

<style scoped>
.bc { margin-bottom: 8px; font-size: 12px; }
.detail { display: grid; grid-template-columns: 1fr; gap: 10px; background: #fff; border-radius: var(--radius); padding: 10px; }
.main-img { aspect-ratio: 1; border-radius: 10px; overflow: hidden; background: #fff; border: 1px solid var(--line); }
.main-img img { width: 100%; height: 100%; object-fit: contain; }
.thumbs { display: flex; gap: 8px; margin-top: 8px; overflow-x: auto; }
.thumbs img { width: 52px; height: 52px; object-fit: contain; border: 2px solid var(--line); border-radius: 8px; cursor: pointer; flex: none; }
.thumbs img.on { border-color: var(--brand); }
h1 { font-size: 15.5px; margin: 8px 0 4px; line-height: 1.45; font-weight: 600; }
h1 .tag-mini { vertical-align: 2px; font-size: 11px; height: 18px; }
.sku { font-size: 11.5px; display: flex; align-items: center; gap: 8px; }
.ad-tag { background: #f0f2f5; color: #666; font-size: 10px; padding: 1px 6px; border-radius: 4px; }

.store-card {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  background: #f7f8fa;
  border: 1px solid #e5e7eb;
}
.store-card.official {
  background: #eef4ff;
  border-color: #bfd4ff;
}
.sc-ic {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: #6b7280;
  color: #fff;
  display: grid;
  place-items: center;
  flex: none;
}
.store-card.official .sc-ic { background: var(--grad); }
.sc-body { flex: 1; min-width: 0; line-height: 1.3; }
.sc-top { display: flex; align-items: center; gap: 6px; font-size: 12px; }
.sc-body small { font-size: 10.5px; display: block; margin-top: 2px; }

.pricebox { border-radius: 10px; overflow: hidden; background: var(--grad-soft); }
.pb-bar { display: flex; justify-content: space-between; align-items: center; background: linear-gradient(90deg, #f53f3f 0%, #ff6b35 100%); color: #fff; padding: 6px 10px; font-weight: 700; font-size: 12.5px; }
.pb-cd { display: inline-flex; align-items: center; gap: 6px; }
.pb-cd small { font-weight: 500; opacity: .95; }
.pb-body { display: flex; align-items: baseline; gap: 8px; padding: 10px 10px 4px; flex-wrap: wrap; }
.sold-tag { margin-left: auto; font-size: 11.5px; }
.pb-row { display: flex; gap: 8px; padding: 4px 10px 10px; align-items: flex-start; }
.lbl { color: #888; width: 44px; flex: none; font-size: 12px; }
.was { color: #999; font-size: 12px; }
.cps { display: flex; gap: 6px; flex-wrap: wrap; }
.cp-chip { border: 1px solid #a2bfff; background: #fff; color: var(--brand); border-radius: 6px; padding: 3px 4px 3px 8px; font-size: 11px; cursor: pointer; font-family: inherit; display: inline-flex; gap: 6px; align-items: center; }
.cp-chip b { background: var(--grad); color: #fff; padding: 1px 6px; border-radius: 4px; font-weight: 600; }
.cp-chip.got b { background: #dce8ff; color: #0e42d2; }

.tier-box { margin-top: 10px; background: #f8faff; border: 1px solid #dce8ff; border-radius: 10px; padding: 10px; }
.tb-head { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; margin-bottom: 8px; }
.tb-save { color: var(--price); font-weight: 700; font-size: 12px; }
.tiers { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.tier-btn { border: 1px solid #dce8ff; background: #fff; border-radius: 8px; padding: 6px 4px; display: flex; flex-direction: column; align-items: center; gap: 1px; cursor: pointer; font-family: inherit; }
.tier-btn.on { border-color: var(--brand); background: #eef4ff; box-shadow: 0 0 0 1px var(--brand); }
.t-lbl { font-size: 10.5px; color: var(--text-2); }
.t-pr { font-size: 13px; color: var(--price); font-family: var(--font-display); }
.t-off { font-size: 10px; color: var(--brand); font-weight: 600; }

.grp-box { margin-top: 10px; background: #fff8f6; border: 1px solid #ffd8cf; border-radius: 10px; padding: 10px; }
.gb-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; font-size: 12.5px; }
.gb-note { font-size: 11px; margin-bottom: 6px; line-height: 1.35; }
.share-btn { border: 0; background: var(--grad); color: #fff; border-radius: 99px; padding: 4px 10px; font-size: 11px; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; flex: none; }
.room { display: flex; align-items: center; gap: 8px; padding: 7px 0; border-top: 1px dashed #ffd8cf; }
.av { width: 30px; height: 30px; border-radius: 50%; background: var(--grad); color: #fff; display: grid; place-items: center; flex: none; font-size: 15px; }
.r-info { flex: 1; min-width: 0; font-size: 12px; line-height: 1.3; }
.r-info em { font-style: normal; color: var(--price); font-weight: 700; }
.join-btn { border: 0; background: linear-gradient(90deg, #f53f3f 0%, #ff6b35 100%); color: #fff; border-radius: 99px; padding: 6px 11px; font-size: 11.5px; font-weight: 700; cursor: pointer; flex: none; }

.row { display: flex; gap: 10px; align-items: center; padding: 6px 2px; font-size: 12.5px; }
.origin-row { background: #f8f9fa; border-radius: 8px; padding: 8px 10px; margin: 4px 0; align-items: flex-start; }
.origin-row.cn { background: #fff5f4; border: 1px solid #ffd6d2; }
.origin-row b { display: block; font-size: 12.5px; }
.origin-row.cn b { color: #cf1322; }
.origin-row small { font-size: 11px; }
.hl { color: var(--brand); }
.promises { display: flex; gap: 8px; flex-wrap: wrap; } .promises span { display: inline-flex; gap: 3px; align-items: center; }
.small { font-size: 11.5px; padding: 4px 2px 0; margin: 0; }
.dt { margin: 0 0 8px; font-size: 15px; border-left: 4px solid var(--brand); padding-left: 8px; }
.desc { white-space: pre-line; line-height: 1.7; font-size: 13px; }

.mbar {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--app-maxw);
  bottom: 0;
  z-index: 130;
  background: #fff;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px calc(7px + env(safe-area-inset-bottom));
  box-shadow: 0 -2px 12px rgba(0, 0, 0, .08);
}
.mb-ic { display: flex; flex-direction: column; align-items: center; font-size: 10px; color: #666; width: 42px; flex: none; }
.b-add, .b-buy {
  flex: 1;
  min-width: 0;
  height: 42px;
  border: 0;
  border-radius: 99px;
  color: #fff;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1.1;
}
.b-add span, .b-buy span { font-size: 12.5px; font-weight: 700; }
.b-add small, .b-buy small { font-size: 11px; opacity: .95; font-weight: 600; }
.b-add { background: var(--grad); }
.b-buy { background: linear-gradient(90deg, #f53f3f 0%, #ff6b35 100%); }
</style>
