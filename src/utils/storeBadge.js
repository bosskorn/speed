import { brandByKey } from '@/utils/brands'

// แยกประเภทผู้ขาย: ร้านค้าทางการ (Official) เทียบกับ ร้านค้าทั่วไป (General)
export function getStoreBadge(product) {
  const isOfficialBrand = !!(product?.brand && brandByKey[product.brand])
  if (isOfficialBrand || product?.source === 'sm') {
    return {
      isOfficial: true,
      shortLabel: 'Official',
      fullLabel: 'ร้านค้าทางการ (Official Store)',
      desc: 'รับประกันสินค้าของแท้ 100% จากตัวแทนจำหน่ายอย่างเป็นทางการ',
    }
  }
  return {
    isOfficial: false,
    shortLabel: 'ร้านทั่วไป',
    fullLabel: 'ร้านค้าทั่วไป (General Store)',
    desc: 'จำหน่ายโดยร้านค้าพาร์ทเนอร์ที่ผ่านการตรวจสอบคุณภาพแล้ว',
  }
}

// ตรวจสอบว่าสินค้านี้เป็นสินค้าที่ร้านค้ายิงโฆษณา (Sponsored / Ad) หรือไม่
export function isSponsoredProduct(product) {
  if (!product?.id) return false
  if (product.sponsored) return true
  let h = 0
  for (let i = 0; i < product.id.length; i++) h = (h * 33 + product.id.charCodeAt(i)) >>> 0
  return h % 5 === 0
}

// ตรวจสอบแหล่งจัดส่งสินค้า: ต่างประเทศ (จีน) เทียบกับ ในประเทศ (ไทย)
export function getOriginInfo(product) {
  if (!product?.id) {
    return { isOverseas: false, country: 'TH', shortLabel: 'ส่งจากไทย', badge: '🇹🇭 ส่งจากไทย', fullLabel: 'จัดส่งจากในประเทศ (ไทย)', eta: 'ได้รับภายใน 1–3 วัน' }
  }
  let isCN = product.origin === 'CN'
  if (!product.origin) {
    let h = 0
    for (let i = 0; i < product.id.length; i++) h = (h * 37 + product.id.charCodeAt(i)) >>> 0
    isCN = h % 3 === 0
  }
  if (isCN) {
    return {
      isOverseas: true,
      country: 'CN',
      shortLabel: 'ส่งจากจีน',
      badge: '🇨🇳 ส่งจากจีน',
      fullLabel: 'จัดส่งจากต่างประเทศ (ประเทศจีน)',
      eta: 'ถึงไทยภายใน 5–9 วัน · รวมค่าภาษีนำเข้าแล้ว',
    }
  }
  return {
    isOverseas: false,
    country: 'TH',
    shortLabel: 'ส่งจากไทย',
    badge: '🇹🇭 ส่งจากไทย',
    fullLabel: 'จัดส่งจากคลังสินค้าในไทย',
    eta: 'จัดส่งไว 1–3 วันถึง',
  }
}
