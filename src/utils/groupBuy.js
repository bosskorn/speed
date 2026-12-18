// คำนวณราคาแบบ Pinduoduo: ยิ่งซื้อเยอะยิ่งถูก (Bulk Tiers) + ยิ่งแชร์/ซื้อกลุ่มยิ่งถูก (Group Buy)

export const BULK_TIERS = [
  { min: 1, label: '1–2 ชิ้น', pct: 0 },
  { min: 3, label: '3–5 ชิ้น', pct: 5 },
  { min: 6, label: '6–11 ชิ้น', pct: 10 },
  { min: 12, label: '12+ ชิ้น', pct: 15 },
]

export const GROUP_EXTRA_PCT = 8

export function bulkPctForQty(qty = 1) {
  let pct = 0
  for (const t of BULK_TIERS) {
    if (qty >= t.min) pct = t.pct
  }
  return pct
}

export function tierPrice(basePrice, qty = 1, isGroup = false) {
  const bulk = bulkPctForQty(qty)
  const totalPct = Math.min(25, bulk + (isGroup ? GROUP_EXTRA_PCT : 0))
  return Math.max(1, Math.round(basePrice * (1 - totalPct / 100)))
}

// สร้างข้อมูลกลุ่มซื้อจำลองแบบคงที่ต่อรหัสสินค้า (เพื่อให้แสดงจำนวนคนรอครบกลุ่มได้สมจริง)
const NAMES = ['คุณสมชาย', 'คุณนิดา', 'บ.ไทยเจริญ', 'คุณพลอย', 'ออฟฟิศอารีย์', 'คุณกอล์ฟ', 'ทีมจัดซื้อ A', 'คุณเมย์']

export function groupRoomsFor(id = '') {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  const sold = 45 + (h % 480)
  return {
    sold,
    rooms: [
      { id: 1, host: NAMES[h % NAMES.length], need: 1, minsLeft: 12 + (h % 35) },
      { id: 2, host: NAMES[(h + 3) % NAMES.length], need: 1, minsLeft: 5 + ((h >> 2) % 25) },
    ],
  }
}
