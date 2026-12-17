import { shop } from '@/config/shop'

export const sellPrice = (n) => (n == null ? null : Math.round(n * (1 + shop.markupPercent / 100)))
export const baht = (n) => (n == null ? '' : `${shop.currency}${Number(n).toLocaleString('th-TH')}`)
export const discountPct = (p) => (p.oldPrice && p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0)
