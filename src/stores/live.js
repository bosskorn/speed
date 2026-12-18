import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useAuth } from './auth'

const APP_KEY = 'buddytook.liveApps.v1'
const AFF_KEY = 'buddytook.affiliate.v1'

const SEED_STREAMS = [
  {
    id: 'L1',
    shopName: 'ตราช้าง Official',
    isOfficial: true,
    isLive: true,
    title: 'แจกโปรแฟ้มเอกสาร & เครื่องเขียนยกแพ็ก ลดแรง!',
    viewers: 1280,
    likes: 4320,
    commissionPct: 8,
    accent: ['#165dff', '#2b7cff'],
    query: { cat: 'stationery' },
  },
  {
    id: 'L2',
    shopName: 'Home & Kitchen Deal',
    isOfficial: false,
    isLive: true,
    title: 'ไลฟ์สดของใช้ในครัว & กล่องถนอมอาหาร ราคาโรงงาน',
    viewers: 845,
    likes: 2190,
    commissionPct: 10,
    accent: ['#f53f3f', '#ff6b35'],
    query: { cat: 'kitchenware' },
  },
  {
    id: 'V1',
    shopName: 'Master Art Studio',
    isOfficial: true,
    isLive: false,
    title: 'รีวิวสีไม้ & อุปกรณ์วาดเขียน เซ็ตเปิดเทอมสุดคุ้ม',
    viewers: 3420,
    likes: 890,
    commissionPct: 7,
    accent: ['#7c3aed', '#ec4899'],
    query: { cat: 'color' },
  },
  {
    id: 'V2',
    shopName: 'OfficePro Gadgets',
    isOfficial: false,
    isLive: false,
    title: 'แกะกล่องอุปกรณ์สำนักงานจัดโต๊ะทำงานให้เป็นระเบียบ',
    viewers: 2150,
    likes: 640,
    commissionPct: 6,
    accent: ['#059669', '#0891b2'],
    query: { cat: 'office-supplies' },
  },
]

export const useLive = defineStore('live', () => {
  const auth = useAuth()
  const sellerApps = ref(JSON.parse(localStorage.getItem(APP_KEY) || '[]'))
  watch(sellerApps, (v) => localStorage.setItem(APP_KEY, JSON.stringify(v)), { deep: true })

  const affiliateStats = ref(JSON.parse(localStorage.getItem(AFF_KEY) || '{"shares":0,"earned":0,"history":[]}'))
  watch(affiliateStats, (v) => localStorage.setItem(AFF_KEY, JSON.stringify(v)), { deep: true })

  const refCode = computed(() => auth.user?.memberNo || 'BT-GUEST')

  const streams = computed(() => [
    ...sellerApps.value.map((a) => ({
      id: a.id,
      shopName: a.shopName,
      isOfficial: false,
      isLive: true,
      title: a.channelTitle,
      viewers: 120,
      likes: 45,
      commissionPct: 8,
      accent: ['#165dff', '#00b86b'],
      query: { cat: a.category || 'stationery' },
    })),
    ...SEED_STREAMS,
  ])

  function applySeller(form) {
    const item = {
      id: 'SL' + Date.now().toString(36).toUpperCase(),
      shopName: form.shopName.trim(),
      contactName: form.contactName.trim(),
      phone: form.phone.trim(),
      category: form.category || 'stationery',
      channelTitle: form.channelTitle.trim(),
      createdAt: new Date().toISOString(),
    }
    sellerApps.value.unshift(item)
    return item
  }

  function shareForCommission(itemTitle, price = 100, pct = 8) {
    const est = Math.max(2, Math.round((price * pct) / 100))
    affiliateStats.value.shares += 1
    affiliateStats.value.earned += est
    affiliateStats.value.history.unshift({
      title: itemTitle,
      est,
      pct,
      at: new Date().toISOString(),
    })
    affiliateStats.value.history = affiliateStats.value.history.slice(0, 10)
    return est
  }

  return { streams, sellerApps, affiliateStats, refCode, applySeller, shareForCommission }
})
