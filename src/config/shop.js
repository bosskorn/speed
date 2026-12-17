// ตั้งค่าร้าน — แก้ไขที่ไฟล์นี้ไฟล์เดียว
export const shop = {
  name: 'OfficeMate',
  tagline: 'อุปกรณ์สำนักงาน เครื่องเขียน ครบ จบในที่เดียว',

  // ราคาขาย = ราคาจากผู้จัดจำหน่าย × (1 + markupPercent/100)  (ปัดเป็นจำนวนเต็ม)
  // ตั้งเป็น 0 เพื่อใช้ราคาเดียวกับต้นทาง
  markupPercent: 0,

  // ค่าจัดส่ง: ซื้อครบ freeShippingOver บาท ส่งฟรี
  shippingFee: 50,
  freeShippingOver: 500,

  // ช่องทางติดต่อ / รับออเดอร์ (เปลี่ยนเป็นของจริง)
  phone: '02-000-0000',
  email: 'sales@example.com',
  lineId: '@yourshop', // ขึ้นต้นด้วย @ ใช้ส่งออเดอร์ทาง LINE
  address: '123 ถนนตัวอย่าง แขวง/เขต กรุงเทพฯ 10000',
  hours: 'จันทร์–เสาร์ 08:30–17:30 น.',

  pageSize: 24,
  currency: '฿',
}
