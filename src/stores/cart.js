import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { shop } from '@/config/shop'
import { tierPrice } from '@/utils/groupBuy'
import { getOriginInfo } from '@/utils/storeBadge'

const KEY = 'buddytook.cart.v1'
const ORDERS = 'buddytook.orders.v1'
const COUPONS = 'buddytook.coupons.v1'

export const useCart = defineStore('cart', () => {
  // เก็บสำเนาชื่อ/ราคา/รูปไว้ในตะกร้า เพื่อให้ตะกร้ายังแสดงได้แม้ข้อมูลสินค้าอัปเดต
  const lines = ref(JSON.parse(localStorage.getItem(KEY) || '[]'))
  watch(lines, (v) => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })

  const count = computed(() => lines.value.reduce((n, l) => n + l.qty, 0))
  const subtotal = computed(() => lines.value.reduce((n, l) => n + l.price * l.qty, 0))
  const shipping = computed(() =>
    !lines.value.length || subtotal.value >= shop.freeShippingOver ? 0 : shop.shippingFee,
  )
  // คูปอง: เก็บแล้วใช้ใบที่ลดได้มากที่สุดอัตโนมัติ
  const claimed = ref(JSON.parse(localStorage.getItem(COUPONS) || '[]'))
  watch(claimed, (v) => localStorage.setItem(COUPONS, JSON.stringify(v)), { deep: true })
  const isClaimed = (code) => claimed.value.includes(code)
  const claim = (code) => { if (!isClaimed(code)) claimed.value.push(code) }
  const coupon = computed(() =>
    shop.coupons.filter((c) => isClaimed(c.code) && subtotal.value >= c.min).sort((a, b) => b.off - a.off)[0] || null)
  const nextCoupon = computed(() =>
    shop.coupons.filter((c) => subtotal.value < c.min).sort((a, b) => a.min - b.min)[0] || null)
  const discount = computed(() => coupon.value?.off || 0)
  const total = computed(() => Math.max(0, subtotal.value - discount.value) + shipping.value)

  function add(p, qty = 1, isGroup = false) {
    const base = p.basePrice ?? p.price
    const l = lines.value.find((x) => x.id === p.id)
    if (l) {
      l.basePrice = l.basePrice ?? l.price
      l.qty = Math.min(999, l.qty + qty)
      l.isGroup = l.isGroup || isGroup
      l.price = tierPrice(l.basePrice, l.qty, l.isGroup)
    } else {
      const origin = getOriginInfo(p)
      lines.value.push({
        id: p.id,
        name: p.name,
        basePrice: base,
        price: tierPrice(base, qty, isGroup),
        isGroup,
        isOverseas: origin.isOverseas,
        image: p.image,
        qty,
      })
    }
  }
  const setQty = (id, qty) => {
    const l = lines.value.find((x) => x.id === id)
    if (l) {
      l.basePrice = l.basePrice ?? l.price
      l.qty = Math.max(1, Math.min(999, qty || 1))
      l.price = tierPrice(l.basePrice, l.qty, l.isGroup)
    }
  }
  const remove = (id) => (lines.value = lines.value.filter((x) => x.id !== id))
  const clear = () => (lines.value = [])

  function placeOrder(customer) {
    const order = {
      no: 'BT' + Date.now().toString(36).toUpperCase(),
      at: new Date().toISOString(),
      customer,
      lines: lines.value.map((l) => ({ ...l })),
      subtotal: subtotal.value,
      coupon: coupon.value ? { ...coupon.value } : null,
      discount: discount.value,
      shipping: shipping.value,
      total: total.value,
    }
    const all = JSON.parse(localStorage.getItem(ORDERS) || '[]')
    all.unshift(order)
    localStorage.setItem(ORDERS, JSON.stringify(all.slice(0, 50)))
    clear()
    return order
  }
  const getOrder = (no) => JSON.parse(localStorage.getItem(ORDERS) || '[]').find((o) => o.no === no)

  return { lines, count, subtotal, shipping, total, claimed, isClaimed, claim, coupon, nextCoupon, discount, add, setQty, remove, clear, placeOrder, getOrder }
})
