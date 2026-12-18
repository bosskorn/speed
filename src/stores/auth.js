import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

const KEY = 'buddytook.auth.v1'
const ADDR_KEY = 'buddytook.addresses.v1'

export const useAuth = defineStore('auth', () => {
  const user = ref(JSON.parse(localStorage.getItem(KEY) || 'null'))
  watch(user, (v) => {
    if (v) localStorage.setItem(KEY, JSON.stringify(v))
    else localStorage.removeItem(KEY)
  }, { deep: true })

  const addresses = ref(JSON.parse(localStorage.getItem(ADDR_KEY) || '[]'))
  watch(addresses, (v) => localStorage.setItem(ADDR_KEY, JSON.stringify(v)), { deep: true })

  const isLoggedIn = computed(() => !!user.value?.userId)
  const defaultAddress = computed(() => addresses.value.find((a) => a.isDefault) || addresses.value[0] || null)

  function addAddress(addr) {
    const id = 'A' + Date.now().toString(36).toUpperCase()
    const isDefault = addr.isDefault || addresses.value.length === 0
    if (isDefault) addresses.value.forEach((a) => (a.isDefault = false))
    const item = { id, name: addr.name.trim(), phone: addr.phone.trim(), address: addr.address.trim(), isDefault }
    addresses.value.unshift(item)
    return item
  }

  function setDefaultAddress(id) {
    addresses.value.forEach((a) => (a.isDefault = a.id === id))
  }

  function removeAddress(id) {
    const wasDefault = addresses.value.find((a) => a.id === id)?.isDefault
    addresses.value = addresses.value.filter((a) => a.id !== id)
    if (wasDefault && addresses.value.length) addresses.value[0].isDefault = true
  }

  function loginWithLine(profile = {}) {
    const channelId = import.meta.env.VITE_LINE_CHANNEL_ID
    if (channelId && !profile.forceLocal) {
      const redirect = encodeURIComponent(`${window.location.origin}/account`)
      const state = Math.random().toString(36).slice(2)
      window.location.href = `https://access.line.me/oauth2/v2.1/authorize?response_type=code&client_id=${channelId}&redirect_uri=${redirect}&state=${state}&scope=profile%20openid`
      return
    }

    const name = (profile.displayName || '').trim() || 'สมาชิก LINE'
    user.value = {
      provider: 'line',
      userId: 'U' + Date.now().toString(36).toUpperCase(),
      displayName: name,
      memberNo: 'BT-' + String(Math.floor(100000 + Math.random() * 900000)),
      joinedAt: new Date().toISOString(),
      points: 120,
    }
  }

  function logout() {
    user.value = null
  }

  return {
    user, isLoggedIn, addresses, defaultAddress,
    addAddress, setDefaultAddress, removeAddress,
    loginWithLine, logout,
  }
})
