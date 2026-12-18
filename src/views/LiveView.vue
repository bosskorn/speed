<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { VideoCamera, ShoppingBag, Share, Close, StarFilled, Plus, Check } from '@element-plus/icons-vue'
import { useLive } from '@/stores/live'
import { useCatalog } from '@/stores/catalog'
import { useCart } from '@/stores/cart'
import { baht } from '@/utils/format'

const live = useLive()
const catalog = useCatalog()
const cart = useCart()
const router = useRouter()

const tab = ref('live') // live | video | apply | affiliate
const activeStream = ref(null)
const showPinned = ref(false)
const liked = ref(new Set())

const sellerForm = reactive({ shopName: '', contactName: '', phone: '', category: 'stationery', channelTitle: '' })

const liveList = computed(() => live.streams.filter((s) => s.isLive))
const videoList = computed(() => live.streams.filter((s) => !s.isLive))

const pinnedFor = (stream) => {
  const list = catalog.search({ ...stream.query, sort: 'discount' })
  return (list.length ? list : catalog.products).slice(0, 5)
}
const activePinned = computed(() => (activeStream.value ? pinnedFor(activeStream.value) : []))

const openPlayer = (s) => {
  activeStream.value = s
  showPinned.value = false
}
const toggleLike = (id) => {
  const next = new Set(liked.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  liked.value = next
}
const addFromVideo = (p) => {
  cart.add(p, 1, true)
  ElMessage.success(`ปักตะกร้า ${p.name.slice(0, 22)}... แล้ว (ได้ราคาพิเศษ)`)
}
const buyFromVideo = (p) => {
  cart.add(p, 1, true)
  activeStream.value = null
  router.push({ name: 'checkout' })
}
const shareLink = async (title, price = 150, pct = 8) => {
  const url = `${window.location.origin}/live?ref=${encodeURIComponent(live.refCode)}`
  if (navigator.share) {
    try { await navigator.share({ title, url }) } catch {}
  } else {
    try { await navigator.clipboard.writeText(`${title}\n${url}`) } catch {}
  }
  const est = live.shareForCommission(title, price, pct)
  ElMessage.success(`คัดลอกลิงก์แชร์แล้ว! รับค่าคอมประมาณ ฿${est} เมื่อมีคนสั่งซื้อ`)
}
const submitSeller = () => {
  if (!sellerForm.shopName.trim() || !sellerForm.contactName.trim() || !/^0\d{8,9}$/.test(sellerForm.phone.trim()) || !sellerForm.channelTitle.trim()) {
    return ElMessage.warning('กรุณากรอกชื่อร้าน ชื่อผู้ติดต่อ เบอร์โทร และหัวข้อไลฟ์ให้ครบ')
  }
  const created = live.applySeller(sellerForm)
  sellerForm.shopName = ''
  sellerForm.contactName = ''
  sellerForm.phone = ''
  sellerForm.channelTitle = ''
  tab.value = 'live'
  ElMessage.success(`เปิดห้องไลฟ์ "${created.shopName}" สำเร็จ!`)
}
</script>

<template>
  <section class="live-page">
    <!-- แท็บย่อย: ไลฟ์สด | วิดีโอ | สมัครเปิดไลฟ์ | แชร์รับค่าคอม -->
    <div class="subtabs">
      <button :class="{ on: tab === 'live' }" @click="tab = 'live'">🔴 ไลฟ์สด</button>
      <button :class="{ on: tab === 'video' }" @click="tab = 'video'">🎬 วิดีโอ</button>
      <button :class="{ on: tab === 'apply' }" @click="tab = 'apply'">🎥 เปิดไลฟ์ร้านค้า</button>
      <button :class="{ on: tab === 'affiliate' }" @click="tab = 'affiliate'">💰 ค่าคอม</button>
    </div>

    <!-- 1 & 2. รายการไลฟ์สด / วิดีโอช้อปปิ้ง -->
    <div v-if="tab === 'live' || tab === 'video'" class="stream-grid">
      <div
        v-for="s in (tab === 'live' ? liveList : videoList)" :key="s.id"
        class="s-card" @click="openPlayer(s)"
      >
        <div class="s-cover" :style="{ background: `linear-gradient(150deg, ${s.accent[0]}, ${s.accent[1]})` }">
          <span class="s-badge" :class="{ live: s.isLive }">{{ s.isLive ? '● LIVE' : '▶ วิดีโอ' }}</span>
          <span class="s-view">👁 {{ s.viewers.toLocaleString() }}</span>
          <img v-if="pinnedFor(s)[0]" :src="pinnedFor(s)[0].image" :alt="s.title" class="s-thumb" referrerpolicy="no-referrer" />
          <span class="s-comm">ค่าคอม {{ s.commissionPct }}%</span>
        </div>
        <div class="s-body">
          <div class="s-title">{{ s.title }}</div>
          <div class="s-shop">
            <span>{{ s.shopName }}</span>
            <span v-if="s.isOfficial" class="tag-mini solid">Official</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. เปิดรับสมัครร้านค้าไลฟ์สดขายสินค้า -->
    <div v-else-if="tab === 'apply'" class="card-white apply-box">
      <div class="ap-head">
        <span class="ap-ic"><el-icon :size="22"><VideoCamera /></el-icon></span>
        <div>
          <h2 class="display">สมัครร้านค้าไลฟ์สดขายสินค้า</h2>
          <small class="muted">เปิดห้องไลฟ์ ปักตะกร้าสินค้า และให้ผู้ใช้ช่วยแชร์รับค่าคอมได้เลย</small>
        </div>
      </div>
      <el-form label-position="top" size="small">
        <el-form-item label="ชื่อร้านค้า / ช่อง"><el-input v-model="sellerForm.shopName" placeholder="เช่น ร้านเครื่องเขียนสุดคุ้ม" /></el-form-item>
        <el-form-item label="ชื่อผู้ไลฟ์ / ผู้ดูแล"><el-input v-model="sellerForm.contactName" placeholder="เช่น คุณมายด์" /></el-form-item>
        <el-form-item label="เบอร์โทรศัพท์ติดต่อ"><el-input v-model="sellerForm.phone" inputmode="tel" placeholder="0812345678" /></el-form-item>
        <el-form-item label="หมวดหมู่สินค้าหลัก">
          <el-select v-model="sellerForm.category" style="width: 100%">
            <el-option v-for="c in catalog.categories" :key="c.slug" :label="c.name" :value="c.slug" />
          </el-select>
        </el-form-item>
        <el-form-item label="หัวข้อไลฟ์สด"><el-input v-model="sellerForm.channelTitle" placeholder="เช่น ไลฟ์ลดล้างสต็อก กระดาษ & ปากกา" /></el-form-item>
        <el-button type="primary" round class="ap-btn btn-grad" @click="submitSeller">
          <el-icon><Check /></el-icon>&nbsp;เปิดห้องไลฟ์สดทันที
        </el-button>
      </el-form>
    </div>

    <!-- 4. แชร์ลิงก์รับค่าคอมมิชชัน -->
    <div v-else class="aff-wrap">
      <div class="aff-hero">
        <div class="ah-top">
          <div>
            <small>รหัสแนะนำของคุณ</small>
            <b class="display">{{ live.refCode }}</b>
          </div>
          <span class="ah-rate">ค่าคอม 5%–10%</span>
        </div>
        <div class="ah-stats">
          <div><b>{{ live.affiliateStats.shares }}</b><span>ครั้งที่แชร์</span></div>
          <div><b>{{ baht(live.affiliateStats.earned) }}</b><span>ค่าคอมสะสม (ประมาณ)</span></div>
        </div>
      </div>

      <div class="card-white">
        <h3 class="aff-h display">แชร์สินค้าแนะนำ · รับค่าคอมทันที</h3>
        <div v-for="p in catalog.deals.slice(0, 5)" :key="p.id" class="aff-item">
          <img :src="p.image" :alt="p.name" referrerpolicy="no-referrer" />
          <div class="ai-body">
            <div class="ai-name">{{ p.name }}</div>
            <div class="ai-meta">
              <b class="price">{{ baht(p.price) }}</b>
              <span class="tag-mini yellow">รับค่าคอม ~{{ baht(Math.max(2, Math.round(p.price * 0.08))) }}</span>
            </div>
          </div>
          <button class="sh-btn display" @click="shareLink(p.name, p.price, 8)">
            <el-icon><Share /></el-icon> แชร์
          </button>
        </div>
      </div>
    </div>

    <!-- Full-screen Live / Shoppable Video Player Overlay (ภายในกรอบ 440px) -->
    <div v-if="activeStream" class="player-overlay">
      <div class="player-stage" :style="{ background: `linear-gradient(160deg, ${activeStream.accent[0]}, ${activeStream.accent[1]})` }">
        <div class="pl-top">
          <div class="pl-shop">
            <span class="pl-av display">{{ activeStream.shopName[0] }}</span>
            <div>
              <b>{{ activeStream.shopName }}</b>
              <small>{{ activeStream.isLive ? '● กำลังไลฟ์สด' : '▶ วิดีโอช้อปปิ้ง' }} · 👁 {{ activeStream.viewers.toLocaleString() }}</small>
            </div>
          </div>
          <button class="pl-close" aria-label="ปิดวิดีโอ" @click="activeStream = null"><el-icon :size="18"><Close /></el-icon></button>
        </div>

        <div class="pl-center">
          <div class="pl-showcase" v-if="activePinned[0]">
            <img :src="activePinned[0].image" :alt="activePinned[0].name" referrerpolicy="no-referrer" />
            <div class="pl-caption display">{{ activeStream.title }}</div>
          </div>
        </div>

        <!-- ปุ่มด้านขวาของวิดีโอ (ถูกใจ / แชร์รับค่าคอม) -->
        <div class="pl-side">
          <button class="ps-btn" :class="{ liked: liked.has(activeStream.id) }" @click="toggleLike(activeStream.id)">
            <el-icon :size="22"><StarFilled /></el-icon>
            <span>{{ activeStream.likes + (liked.has(activeStream.id) ? 1 : 0) }}</span>
          </button>
          <button class="ps-btn comm" @click="shareLink(activeStream.title, activePinned[0]?.price || 150, activeStream.commissionPct)">
            <el-icon :size="22"><Share /></el-icon>
            <span>ค่าคอม {{ activeStream.commissionPct }}%</span>
          </button>
        </div>

        <!-- แถบล่างแบบแอปไลฟ์สดจริง: ปุ่มถุงส้ม (เปิดรายการปักตะกร้า) + การ์ดสินค้าแนะนำ 1 ใบ -->
        <div class="pl-bottom">
          <button class="bag-fab" aria-label="สินค้าที่ปักตะกร้า" @click="showPinned = true">
            <el-icon :size="22"><ShoppingBag /></el-icon>
            <span class="bag-cnt">{{ activePinned.length }}</span>
          </button>

          <div v-if="activePinned[0]" class="feat-card" @click="showPinned = true">
            <img :src="activePinned[0].image" :alt="activePinned[0].name" referrerpolicy="no-referrer" />
            <div class="fc-info">
              <div class="fc-name">{{ activePinned[0].name }}</div>
              <div class="fc-bot">
                <b class="price">{{ baht(activePinned[0].price) }}</b>
                <button class="fc-buy display" @click.stop="buyFromVideo(activePinned[0])">ซื้อเลย</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Bottom Sheet รายการสินค้าปักตะกร้าทั้งหมด -->
        <el-drawer v-model="showPinned" title="สินค้าที่ปักตะกร้าในไลฟ์นี้" direction="btt" size="58%">
          <div class="pb-list">
            <div v-for="(p, idx) in activePinned" :key="p.id" class="pb-item">
              <span class="pb-num">{{ idx + 1 }}</span>
              <img :src="p.image" :alt="p.name" referrerpolicy="no-referrer" />
              <div class="pbi-info">
                <div class="pbi-name">{{ p.name }}</div>
                <b class="price">{{ baht(p.price) }}</b>
              </div>
              <div class="pbi-acts">
                <button class="pbi-add" aria-label="ใส่ตะกร้า" @click="addFromVideo(p)"><el-icon><Plus /></el-icon></button>
                <button class="pbi-buy display" @click="buyFromVideo(p)">ซื้อเลย</button>
              </div>
            </div>
          </div>
        </el-drawer>
      </div>
    </div>
  </section>
</template>

<style scoped>
.live-page { display: flex; flex-direction: column; gap: 10px; }
.subtabs { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
.subtabs::-webkit-scrollbar { display: none; }
.subtabs button {
  flex: none; border: 1px solid var(--line); background: #fff; color: var(--ink);
  border-radius: 99px; padding: 6px 12px; font-size: 12px; font-weight: 600;
  cursor: pointer; font-family: var(--font-display);
}
.subtabs button.on { background: var(--grad); color: #fff; border-color: transparent; }

.stream-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.s-card { background: #fff; border-radius: var(--radius); overflow: hidden; cursor: pointer; }
.s-cover { position: relative; aspect-ratio: 3 / 4; padding: 8px; display: flex; align-items: center; justify-content: center; }
.s-thumb { width: 78%; aspect-ratio: 1; object-fit: contain; background: #fff; border-radius: 14px; padding: 8px; box-shadow: 0 8px 20px rgba(0, 0, 0, .2); }
.s-badge { position: absolute; top: 8px; left: 8px; background: rgba(0, 0, 0, .55); color: #fff; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 99px; }
.s-badge.live { background: #f53f3f; }
.s-view { position: absolute; top: 8px; right: 8px; background: rgba(0, 0, 0, .45); color: #fff; font-size: 10px; padding: 2px 6px; border-radius: 99px; }
.s-comm { position: absolute; bottom: 8px; left: 8px; background: #ffca28; color: #5a3a00; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 99px; }
.s-body { padding: 8px; }
.s-title { font-size: 12.5px; font-weight: 600; line-height: 1.35; height: 2.7em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.s-shop { display: flex; align-items: center; justify-content: space-between; margin-top: 5px; font-size: 11px; color: var(--text-2); }

.apply-box { display: flex; flex-direction: column; gap: 10px; }
.ap-head { display: flex; align-items: center; gap: 10px; }
.ap-ic { width: 40px; height: 40px; border-radius: 12px; background: var(--grad); color: #fff; display: grid; place-items: center; flex: none; }
.ap-head h2 { margin: 0; font-size: 16px; }
.ap-head small { font-size: 11.5px; }
.ap-btn { width: 100%; margin-top: 4px; }

.aff-wrap { display: flex; flex-direction: column; gap: 10px; }
.aff-hero { background: var(--grad); color: #fff; border-radius: var(--radius); padding: 14px; }
.ah-top { display: flex; justify-content: space-between; align-items: center; }
.ah-top small { display: block; font-size: 11px; opacity: .9; }
.ah-top b { font-size: 18px; }
.ah-rate { background: rgba(255, 255, 255, .22); padding: 4px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 700; }
.ah-stats { display: grid; grid-template-columns: repeat(2, 1fr); margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(255, 255, 255, .2); text-align: center; }
.ah-stats b { display: block; font-size: 18px; font-family: var(--font-display); }
.ah-stats span { font-size: 11px; opacity: .9; }
.aff-h { margin: 0 0 8px; font-size: 14.5px; }
.aff-item { display: flex; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px solid var(--line); }
.aff-item:last-child { border-bottom: 0; }
.aff-item img { width: 50px; height: 50px; object-fit: contain; border-radius: 8px; background: #fafafa; flex: none; }
.ai-body { flex: 1; min-width: 0; }
.ai-name { font-size: 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ai-meta { display: flex; align-items: center; gap: 6px; margin-top: 3px; }
.sh-btn { border: 0; background: var(--grad); color: #fff; border-radius: 99px; padding: 6px 12px; font-size: 11.5px; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; flex: none; }

.player-overlay {
  position: fixed; top: 0; bottom: 0; left: 50%; transform: translateX(-50%);
  width: 100%; max-width: var(--app-maxw); z-index: 200; background: #000;
}
.player-stage { position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; padding: 12px; color: #fff; }
.pl-top { display: flex; align-items: center; justify-content: space-between; z-index: 2; }
.pl-shop { display: flex; align-items: center; gap: 8px; background: rgba(0, 0, 0, .35); padding: 4px 10px 4px 4px; border-radius: 99px; }
.pl-av { width: 32px; height: 32px; border-radius: 50%; background: #fff; color: var(--brand); display: grid; place-items: center; font-weight: 800; }
.pl-shop b { display: block; font-size: 12.5px; line-height: 1.1; }
.pl-shop small { font-size: 10px; opacity: .9; }
.pl-close { width: 34px; height: 34px; border-radius: 50%; border: 0; background: rgba(0, 0, 0, .4); color: #fff; display: grid; place-items: center; cursor: pointer; }

.pl-center { flex: 1; display: grid; place-items: center; padding-bottom: 80px; }
.pl-showcase { display: flex; flex-direction: column; align-items: center; gap: 12px; max-width: 82%; text-align: center; }
.pl-showcase img { width: 210px; height: 210px; object-fit: contain; background: #fff; border-radius: 20px; padding: 12px; box-shadow: 0 14px 34px rgba(0, 0, 0, .32); }
.pl-caption { font-size: 15px; font-weight: 700; text-shadow: 0 2px 8px rgba(0, 0, 0, .4); }

.pl-side { position: absolute; right: 10px; bottom: 110px; display: flex; flex-direction: column; gap: 10px; z-index: 3; }
.ps-btn { border: 0; background: rgba(0, 0, 0, .4); color: #fff; border-radius: 12px; padding: 8px 6px; width: 58px; display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 10px; cursor: pointer; }
.ps-btn.liked { color: #ffca28; }
.ps-btn.comm { background: rgba(245, 63, 63, .9); }

.pl-bottom {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: calc(14px + env(safe-area-inset-bottom));
  display: flex;
  align-items: flex-end;
  gap: 10px;
  z-index: 3;
}
.bag-fab {
  position: relative;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  border: 0;
  background: linear-gradient(135deg, #ff6b00, #f53f3f);
  color: #fff;
  display: grid;
  place-items: center;
  flex: none;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(245, 63, 63, .4);
}
.bag-cnt {
  position: absolute;
  top: -5px;
  right: -5px;
  background: #ffca28;
  color: #5a3a00;
  font-size: 10.5px;
  font-weight: 800;
  min-width: 18px;
  height: 18px;
  border-radius: 99px;
  display: grid;
  place-items: center;
  padding: 0 4px;
}
.feat-card {
  flex: 1;
  max-width: 260px;
  background: rgba(255, 255, 255, .96);
  color: var(--ink);
  border-radius: 12px;
  padding: 6px;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  box-shadow: 0 6px 20px rgba(0, 0, 0, .24);
}
.feat-card img { width: 46px; height: 46px; object-fit: contain; border-radius: 8px; background: #f8f9fa; flex: none; }
.fc-info { flex: 1; min-width: 0; }
.fc-name { font-size: 11.5px; font-weight: 600; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.fc-bot { display: flex; align-items: center; justify-content: space-between; margin-top: 4px; gap: 6px; }
.fc-buy { border: 0; background: linear-gradient(90deg, #f53f3f 0%, #ff6b35 100%); color: #fff; border-radius: 99px; padding: 4px 10px; font-size: 11px; font-weight: 700; cursor: pointer; }

.pb-list { display: flex; flex-direction: column; gap: 8px; color: var(--ink); }
.pb-item { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px solid var(--line); color: var(--ink); }
.pb-item:last-child { border-bottom: 0; }
.pb-num { width: 18px; text-align: center; font-size: 12px; font-weight: 700; color: var(--text-3); flex: none; }
.pb-item img { width: 48px; height: 48px; object-fit: contain; border-radius: 8px; background: #fafafa; flex: none; }
.pbi-info { flex: 1; min-width: 0; }
.pbi-name { font-size: 11.5px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.pbi-acts { display: flex; align-items: center; gap: 4px; flex: none; }
.pbi-add { width: 28px; height: 28px; border-radius: 50%; border: 1px solid var(--brand); background: #fff; color: var(--brand); display: grid; place-items: center; cursor: pointer; }
.pbi-buy { border: 0; background: linear-gradient(90deg, #f53f3f 0%, #ff6b35 100%); color: #fff; border-radius: 99px; padding: 5px 10px; font-size: 11px; font-weight: 700; cursor: pointer; }
</style>
