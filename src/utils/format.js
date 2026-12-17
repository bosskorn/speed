import { shop } from '@/config/shop'

export const sellPrice = (n) => (n == null ? null : Math.round(n * (1 + shop.markupPercent / 100)))
export const baht = (n) => (n == null ? '' : `${shop.currency}${Number(n).toLocaleString('th-TH')}`)
export const discountPct = (p) => (p.oldPrice && p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0)

// สุ่มแบบกำหนดผลได้ (เปลี่ยนชุดทุกวัน) — ใช้เลือก "ดีลวันนี้"
export function seeded(seed) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}
export const todaySeed = () => {
  const d = new Date()
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
}
