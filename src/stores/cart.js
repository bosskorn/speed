import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { shop } from '@/config/shop'

const KEY = 'officemate.cart.v1'
const ORDERS = 'officemate.orders.v1'

export const useCart = defineStore('cart', () => {
  // เก็บสำเนาชื่อ/ราคา/รูปไว้ในตะกร้า เพื่อให้ตะกร้ายังแสดงได้แม้ข้อมูลสินค้าอัปเดต
  const lines = ref(JSON.parse(localStorage.getItem(KEY) || '[]'))
  watch(lines, (v) => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })

  const count = computed(() => lines.value.reduce((n, l) => n + l.qty, 0))
  const subtotal = computed(() => lines.value.reduce((n, l) => n + l.price * l.qty, 0))
  const shipping = computed(() =>
    !lines.value.length || subtotal.value >= shop.freeShippingOver ? 0 : shop.shippingFee,
  )
  const total = computed(() => subtotal.value + shipping.value)

  function add(p, qty = 1) {
    const l = lines.value.find((x) => x.id === p.id)
    if (l) l.qty = Math.min(999, l.qty + qty)
    else lines.value.push({ id: p.id, name: p.name, price: p.price, image: p.image, qty })
  }
  const setQty = (id, qty) => {
    const l = lines.value.find((x) => x.id === id)
    if (l) l.qty = Math.max(1, Math.min(999, qty || 1))
  }
  const remove = (id) => (lines.value = lines.value.filter((x) => x.id !== id))
  const clear = () => (lines.value = [])

  function placeOrder(customer) {
    const order = {
      no: 'OM' + Date.now().toString(36).toUpperCase(),
      at: new Date().toISOString(),
      customer,
      lines: lines.value.map((l) => ({ ...l })),
      subtotal: subtotal.value,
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

  return { lines, count, subtotal, shipping, total, add, setQty, remove, clear, placeOrder, getOrder }
})
