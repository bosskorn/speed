// ตั้งค่าร้าน — แก้ไขที่ไฟล์นี้ไฟล์เดียว
export const shop = {
  name: 'BuddyTook',
  nameTh: 'บัดดี้ถูก',
  tagline: 'เครื่องเขียน · ของใช้สำนักงาน ครบในที่เดียว',

  // ราคาขาย = ราคาจากผู้จัดจำหน่าย × (1 + markupPercent/100)  (ปัดเป็นจำนวนเต็ม)
  markupPercent: 0,

  // สินค้าจากแม็คโคร: ราคาขาย = ราคาแม็คโคร (ต้นทุน) × (1 + makroMarkupPercent/100) แล้วปัดลงท้าย 4/9
  // ⚠️ ค่าตัวอย่าง — ตั้งให้ครอบคลุมค่าส่ง/ค่าแพ็ค/ค่าธรรมเนียม แล้วรัน npm run price:makro
  makroMarkupPercent: 15,

  // ลำดับหมวดบนเมนูและหน้าแรก
  categoryOrder: [
    'stationery', 'office-supplies', 'mk-household-supplies', 'mk-kitchen-dining', 'notebook-and-form',
    'paper-and-sticker', 'mk-office-supplies', 'color', 'art-supplies', 'it-products',
    'furniture-and-decorative-products', 'presentation-equipment', 'safety-mechanic-tools',
  ],

  shippingFee: 50,
  freeShippingOver: 500,

  // คูปองส่วนลด (ลูกค้ากด "เก็บคูปอง" แล้วระบบใช้ใบที่คุ้มที่สุดให้อัตโนมัติ)
  // ⚠️ เป็นค่าตัวอย่าง — ร้านต้องยินดีให้ส่วนลดตามนี้จริง ถ้าไม่ต้องการให้ตั้งเป็น []
  coupons: [
    { code: 'BT30', off: 30, min: 300 },
    { code: 'BT80', off: 80, min: 800 },
    { code: 'BT200', off: 200, min: 2000 },
  ],

  // คำค้นยอดนิยมใต้ช่องค้นหา
  hotKeywords: ['แฟ้ม', 'ปากกาเจล', 'กระดาษ A4', 'สมุด', 'เทปกาว', 'สีไม้', 'เก้าอี้', 'ลวดเย็บ'],

  // จุดเด่นบริการของร้าน (แก้ให้ตรงกับที่ร้านทำได้จริง)
  promises: ['สินค้าของแท้จากผู้จัดจำหน่าย', 'ออกใบกำกับภาษีได้', 'ราคาส่งสำหรับองค์กร'],

  phone: '02-000-0000',
  email: 'sales@example.com',
  lineId: '@yourshop',
  address: '123 ถนนตัวอย่าง แขวง/เขต กรุงเทพฯ 10000',
  hours: 'จันทร์–เสาร์ 08:30–17:30 น.',

  pageSize: 30,
  currency: '฿',
}
