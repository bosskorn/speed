export const baht = (s) => {
  const n = (Number(s) || 0) / 100;
  return '฿' + n.toLocaleString('th-TH', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
};
export const num = (n) => Number(n || 0).toLocaleString('th-TH');
const fmt = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' });
export const dt = (ms) => (ms ? fmt.format(new Date(ms)) : '—');
export const pct = (base, p) => Math.round((1 - p / base) * 100);

export const ORDER_STATUS = {
  pending_payment: { label: 'รอชำระเงิน', type: 'warning', step: 0 },
  paid: { label: 'ชำระแล้ว รอแพ็ก', type: 'primary', step: 1 },
  packed: { label: 'แพ็กแล้ว รอขนส่ง', type: 'primary', step: 2 },
  shipped: { label: 'กำลังจัดส่ง', type: 'success', step: 3 },
  delivered: { label: 'จัดส่งสำเร็จ', type: 'success', step: 4 },
  cancelled: { label: 'ยกเลิก', type: 'info', step: -1 },
};
export const WALLET_TYPE = {
  commission: { label: 'ค่าคอมมิชชั่น', type: 'success' },
  commission_adjust: { label: 'ปรับค่าคอม', type: 'warning' },
  commission_reverse: { label: 'ยกเลิกค่าคอม', type: 'danger' },
  group_refund: { label: 'คืนส่วนต่างกลุ่ม', type: 'success' },
  withdraw: { label: 'ถอนเงิน', type: 'info' },
  withdraw_refund: { label: 'คืนเงินถอน', type: 'warning' },
  adjust: { label: 'ปรับยอด', type: 'info' },
};

// ผู้แนะนำ (ref) เก็บ 30 วัน
export function captureRef() {
  const ref = new URLSearchParams(location.search).get('ref');
  if (ref && /^[A-Za-z0-9]{4,12}$/.test(ref)) {
    localStorage.setItem('jsb_ref', JSON.stringify({ code: ref.toUpperCase(), t: Date.now() }));
    return ref.toUpperCase();
  }
  return null;
}
export function getRef() {
  try {
    const v = JSON.parse(localStorage.getItem('jsb_ref') || 'null');
    if (v && Date.now() - v.t < 30 * 86400e3) return v.code;
  } catch { /* ignore */ }
  return null;
}
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  }
}
export const lineShare = (text, url) => `https://line.me/R/share?text=${encodeURIComponent(text + '\n' + url)}`;
export const fbShare = (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
