<script setup>
import { useCart } from '@/stores/cart'
defineProps({ c: Object, compact: Boolean })
const cart = useCart()
const claim = (c) => { cart.claim(c.code); ElMessage.success(`เก็บคูปองลด ฿${c.off} แล้ว ใช้อัตโนมัติตอนชำระเงิน`) }
</script>

<template>
  <div class="cp" :class="{ compact, got: cart.isClaimed(c.code) }">
    <div class="amt display"><small>฿</small>{{ c.off }}</div>
    <div class="cond">
      <b>คูปองส่วนลด</b>
      <span>ซื้อครบ ฿{{ c.min.toLocaleString() }}</span>
    </div>
    <button class="get" :disabled="cart.isClaimed(c.code)" @click="claim(c)">{{ cart.isClaimed(c.code) ? 'เก็บแล้ว' : 'เก็บ' }}</button>
  </div>
</template>

<style scoped>
.cp { position: relative; display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px; background: linear-gradient(90deg, #fff1ea, #ffe3e0); border: 1px solid #ffd2c2; color: var(--brand-2); overflow: hidden; }
.cp::before, .cp::after { content: ''; position: absolute; left: 64px; width: 12px; height: 12px; border-radius: 50%; background: #fff; }
.cp::before { top: -7px; } .cp::after { bottom: -7px; }
.amt { font-size: 28px; font-weight: 800; min-width: 52px; line-height: 1; }
.amt small { font-size: 14px; }
.cond { display: flex; flex-direction: column; font-size: 12px; flex: 1; border-left: 1px dashed #ffb39b; padding-left: 10px; }
.cond b { font-family: var(--font-display); font-size: 13px; }
.get { border: 0; border-radius: 99px; background: var(--grad); color: #fff; font-family: var(--font-display); font-weight: 600; font-size: 12px; padding: 5px 12px; cursor: pointer; }
.got .get { background: #ffd2c2; color: #b3401a; cursor: default; }
.compact { padding: 8px 10px; } .compact .amt { font-size: 22px; min-width: 44px; }
.compact::before, .compact::after { left: 54px; }
</style>
