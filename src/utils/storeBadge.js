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
