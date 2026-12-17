<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ShoppingCart, CircleCheck, ChatDotRound } from '@element-plus/icons-vue'
import { useCatalog } from '@/stores/catalog'
import { useCart } from '@/stores/cart'
import { shop } from '@/config/shop'
import { brandByKey } from '@/utils/brands'
import ProductCard from '@/components/ProductCard.vue'
import PriceTag from '@/components/PriceTag.vue'

const props = defineProps({ id: String })
const catalog = useCatalog()
const cart = useCart()
const router = useRouter()
const lineUrl = `https://line.me/R/ti/p/${encodeURIComponent(shop.lineId)}`

const p = computed(() => catalog.byId.get(props.id))
const qty = ref(1)
const imgIdx = ref(0)
watch(() => props.id, () => { qty.value = 1; imgIdx.value = 0 })

const images = computed(() => (p.value?.images?.length ? p.value.images : [p.value?.image]).filter(Boolean))
const brand = computed(() => brandByKey[p.value?.brand])
const related = computed(() =>
  p.value ? catalog.search({ cat: p.value.cat, sub: p.value.sub }).filter((x) => x.id !== p.value.id).slice(0, 10) : [])
const sameBrand = computed(() =>
  p.value?.brand ? catalog.search({ brand: p.value.brand, sort: 'discount' }).filter((x) => x.id !== p.value.id).slice(0, 5) : [])

const add = () => { cart.add(p.value, qty.value); ElMessage.success('เพิ่มลงตะกร้าแล้ว') }
const buyNow = () => { cart.add(p.value, qty.value); router.push({ name: 'checkout' }) }
const claim = (c) => { cart.claim(c.code); ElMessage.success(`เก็บคูปองลด ฿${c.off} แล้ว`) }
</script>

<template>
  <el-skeleton v-if="!catalog.loaded" :rows="8" animated />
  <el-result v-else-if="!p" icon="warning" title="ไม่พบสินค้านี้" sub-title="สินค้าอาจถูกถอดออกจากรายการแล้ว">
    <template #extra><el-button type="primary" round @click="router.push({ name: 'products' })">ดูสินค้าทั้งหมด</el-button></template>
  </el-result>
  <template v-else>
    <el-breadcrumb separator="›" class="bc">
      <el-breadcrumb-item :to="{ name: 'home' }">หน้าแรก</el-breadcrumb-item>
      <el-breadcrumb-item :to="{ name: 'products', query: { cat: p.cat } }">{{ catalog.catName.get(p.cat) }}</el-breadcrumb-item>
      <el-breadcrumb-item :to="{ name: 'products', query: { cat: p.cat, sub: p.sub } }">{{ catalog.catName.get(`${p.cat}/${p.sub}`) }}</el-breadcrumb-item>
    </el-breadcrumb>

    <div class="detail">
      <div class="gallery">
        <div class="main-img"><img :src="images[imgIdx]" :alt="p.name" referrerpolicy="no-referrer" /></div>
        <div v-if="images.length > 1" class="thumbs">
          <img v-for="(im, i) in images" :key="im" :src="im" :class="{ on: i === imgIdx }" referrerpolicy="no-referrer" @mouseenter="imgIdx = i" />
        </div>
      </div>

      <div class="meta">
        <h1><span v-if="brand" class="tag-mini solid">{{ brand.name }}</span> {{ p.name }}</h1>
        <div class="sku muted">รหัสสินค้า {{ p.id }}</div>

        <div class="pricebox">
          <div class="pb-bar display"><span>{{ p.pct ? 'ราคาพิเศษ' : 'ราคา' }}</span><span v-if="p.pct" class="pb-off">ลด {{ p.pct }}%</span></div>
          <div class="pb-body">
            <span class="lbl">ราคา</span>
            <PriceTag :value="p.price" size="xl" />
            <span v-if="p.oldPrice" class="was">ราคาปกติ <s>฿{{ p.oldPrice.toLocaleString('th-TH') }}</s></span>
            <span v-if="p.oldPrice" class="save tag-mini">ประหยัด ฿{{ (p.oldPrice - p.price).toLocaleString('th-TH') }}</span>
          </div>
          <div v-if="shop.coupons.length" class="pb-row">
            <span class="lbl">คูปอง</span>
            <div class="cps">
              <button v-for="c in shop.coupons" :key="c.code" class="cp-chip" :class="{ got: cart.isClaimed(c.code) }" @click="claim(c)">
                ซื้อครบ ฿{{ c.min.toLocaleString() }} ลด ฿{{ c.off }} <b>{{ cart.isClaimed(c.code) ? 'เก็บแล้ว' : 'เก็บ' }}</b>
              </button>
            </div>
          </div>
        </div>

        <div class="row"><span class="lbl">จัดส่ง</span><span>ค่าส่ง ฿{{ shop.shippingFee }} · <b class="hl">ซื้อครบ ฿{{ shop.freeShippingOver.toLocaleString() }} ส่งฟรี</b></span></div>
        <div class="row"><span class="lbl">บริการ</span>
          <span class="promises"><span v-for="t in shop.promises" :key="t"><el-icon color="var(--brand)"><CircleCheck /></el-icon>{{ t }}</span></span></div>
        <div class="row"><span class="lbl">จำนวน</span><el-input-number v-model="qty" :min="1" :max="999" /></div>

        <div class="buy hidden-xs-only">
          <button class="b-add display" @click="add"><el-icon><ShoppingCart /></el-icon> ใส่ตะกร้า</button>
          <button class="b-buy display" @click="buyNow">ซื้อเลย</button>
        </div>
        <p class="muted small">ราคารวม VAT แล้ว · ต้องการราคาส่ง/ใบเสนอราคาองค์กร <a :href="lineUrl" target="_blank" rel="noopener" class="hl">ทัก LINE {{ shop.lineId }}</a></p>
      </div>

      <aside v-if="sameBrand.length" class="brandside hidden-md-and-down">
        <div class="bs-h display" :style="{ color: brand.color }">{{ brand.name }}</div>
        <div class="muted small">สินค้าในแบรนด์ {{ catalog.brandCount.get(p.brand) }} รายการ</div>
        <router-link v-for="r in sameBrand" :key="r.id" :to="{ name: 'product', params: { id: r.id } }" class="bs-it">
          <img :src="r.image" :alt="r.name" loading="lazy" referrerpolicy="no-referrer" />
          <PriceTag :value="r.price" size="sm" />
        </router-link>
        <router-link :to="{ name: 'products', query: { brand: p.brand } }" class="bs-more">ดูทั้งแบรนด์ ›</router-link>
      </aside>
    </div>

    <div v-if="p.description || p.specs" class="panel section">
      <h3 class="dt">รายละเอียดสินค้า</h3>
      <p v-if="p.description" class="desc">{{ p.description }}</p>
      <el-descriptions v-if="p.specs" :column="2" border size="small">
        <el-descriptions-item v-for="(v, k) in p.specs" :key="k" :label="k">{{ v }}</el-descriptions-item>
      </el-descriptions>
    </div>

    <section v-if="related.length" class="section">
      <div class="section-head"><h2>สินค้าที่เกี่ยวข้อง</h2></div>
      <div class="grid"><ProductCard v-for="r in related" :key="r.id" :p="r" /></div>
    </section>

    <!-- แถบซื้อติดล่าง (มือถือ) -->
    <div class="mbar hidden-sm-and-up">
      <a :href="lineUrl" target="_blank" rel="noopener" class="mb-ic"><el-icon :size="20"><ChatDotRound /></el-icon>LINE</a>
      <router-link to="/cart" class="mb-ic"><el-badge :value="cart.count" :hidden="!cart.count"><el-icon :size="20"><ShoppingCart /></el-icon></el-badge>ตะกร้า</router-link>
      <button class="b-add display" @click="add">ใส่ตะกร้า</button>
      <button class="b-buy display" @click="buyNow">ซื้อเลย</button>
    </div>
  </template>
</template>

<style scoped>
.bc { margin-bottom: 12px; }
.detail { display: grid; grid-template-columns: 440px 1fr 200px; gap: 28px; background: #fff; border-radius: var(--radius); padding: 22px; }
.main-img { aspect-ratio: 1; border-radius: 10px; overflow: hidden; background: #fff; border: 1px solid var(--line); }
.main-img img { width: 100%; height: 100%; object-fit: contain; }
.thumbs { display: flex; gap: 8px; margin-top: 10px; overflow-x: auto; }
.thumbs img { width: 64px; height: 64px; object-fit: contain; border: 2px solid var(--line); border-radius: 8px; cursor: pointer; }
.thumbs img.on { border-color: var(--brand); }
h1 { font-size: 21px; margin: 0 0 6px; line-height: 1.45; font-weight: 600; }
h1 .tag-mini { vertical-align: 3px; font-size: 12px; height: 20px; }
.sku { font-size: 13px; }
.pricebox { margin: 14px 0 6px; border-radius: 12px; overflow: hidden; background: var(--grad-soft); }
.pb-bar { display: flex; justify-content: space-between; align-items: center; background: var(--grad); color: #fff; padding: 8px 16px; font-weight: 700; font-size: 16px; }
.pb-off { background: var(--yellow); color: #5a3a00; padding: 2px 10px; border-radius: 99px; font-size: 13px; }
.pb-body { display: flex; align-items: baseline; gap: 14px; padding: 14px 16px 8px; flex-wrap: wrap; }
.pb-row { display: flex; gap: 14px; padding: 6px 16px 14px; align-items: flex-start; }
.lbl { color: #999; width: 48px; flex: none; font-size: 13px; }
.was { color: #999; font-size: 13px; }
.cps { display: flex; gap: 6px; flex-wrap: wrap; }
.cp-chip { border: 1px solid #ffb39b; background: #fff; color: var(--brand-2); border-radius: 6px; padding: 3px 4px 3px 8px; font-size: 12px; cursor: pointer; font-family: inherit; display: inline-flex; gap: 6px; align-items: center; }
.cp-chip b { background: var(--grad); color: #fff; padding: 1px 6px; border-radius: 4px; font-weight: 600; }
.cp-chip.got b { background: #ffd2c2; color: #b3401a; }
.row { display: flex; gap: 14px; align-items: center; padding: 10px 16px; font-size: 14px; }
.hl { color: var(--brand); }
.promises { display: flex; gap: 14px; flex-wrap: wrap; } .promises span { display: inline-flex; gap: 4px; align-items: center; }
.buy { display: flex; gap: 12px; padding: 14px 16px 6px; }
.b-add, .b-buy { border: 0; height: 48px; min-width: 170px; border-radius: 99px; font-size: 17px; font-weight: 700; color: #fff; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.b-add { background: linear-gradient(90deg, #ffc600, #ff9500); }
.b-buy { background: var(--grad); }
.b-add:hover, .b-buy:hover { filter: brightness(1.06); }
.small { font-size: 12.5px; padding: 0 16px; }
.brandside { border-left: 1px solid var(--line); padding-left: 18px; display: flex; flex-direction: column; gap: 8px; }
.bs-h { font-size: 20px; font-weight: 800; }
.bs-it { display: flex; flex-direction: column; align-items: center; gap: 2px; border: 1px solid var(--line); border-radius: 10px; padding: 6px; }
.bs-it img { width: 100%; aspect-ratio: 1.4; object-fit: contain; }
.bs-it:hover { border-color: var(--brand); }
.bs-more { text-align: center; color: var(--brand); font-size: 13px; }
.dt { margin: 0 0 10px; font-size: 18px; border-left: 4px solid var(--brand); padding-left: 10px; }
.desc { white-space: pre-line; line-height: 1.8; }
.mbar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 130; background: #fff; display: flex; align-items: center; gap: 6px; padding: 8px 10px calc(8px + env(safe-area-inset-bottom)); box-shadow: 0 -2px 12px rgba(0,0,0,.08); }
.mb-ic { display: flex; flex-direction: column; align-items: center; font-size: 11px; color: #666; width: 48px; }
.mbar .b-add, .mbar .b-buy { flex: 1; min-width: 0; height: 42px; font-size: 15px; }
@media (max-width: 1199px) { .detail { grid-template-columns: 400px 1fr; } }
@media (max-width: 860px) { .detail { grid-template-columns: 1fr; padding: 12px; gap: 12px; } .row, .pb-body, .pb-row { padding-left: 4px; padding-right: 4px; } }
</style>
