import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createApp } from '../server/index.js';
import { importCatalog } from '../server/import-catalog.js';

const app = createApp({ DB_FILE: ':memory:', DEMO_MODE: '1', ADMIN_PASSWORD: 'adminpass123', ADMIN_PHONE: '0899999999', WEBHOOK_SECRET: 'testsecret', SHIPPING_SIM_SECONDS: '0' });
await new Promise((r) => app.server.listen(0, r));
const base = `http://127.0.0.1:${app.server.address().port}`;

class Client {
  cookie = '';
  async call(method, path, body, headers = {}) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', cookie: this.cookie, ...headers }, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
    const sc = res.headers.get('set-cookie'); if (sc) this.cookie = sc.split(';')[0];
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data };
  }
  get(p) { return this.call('GET', p); }
  post(p, b = {}) { return this.call('POST', p, b); }
  put(p, b = {}) { return this.call('PUT', p, b); }
}
const addr = { ship_name: 'ทดสอบ ระบบ', ship_phone: '0812345678', ship_address: '99/9 ถ.สุขุมวิท แขวงคลองเตย กทม. 10110' };
const register = async (name, phone, ref) => { const c = new Client(); const r = await c.post('/api/auth/register', { name, phone, password: 'password123', ref }); assert.equal(r.status, 200, JSON.stringify(r.data)); return c; };

let products; let cola; let party;
test.after(() => app.close());

test('สินค้า + ค่าตั้งต้น', async () => {
  const c = new Client();
  products = (await c.get('/api/products')).data;
  assert.equal(products.length, 6);
  cola = products.find((p) => p.slug === 'cola-pop-gummy');
  party = products.find((p) => p.slug === 'party-mix-box-500');
  assert.deepEqual(cola.tiers.map((t) => t.price), [8900, 7900, 6900, 5900]);
  const cfg = (await c.get('/api/config')).data;
  assert.equal(cfg.withdraw_fee, 1500);
});

test('ความปลอดภัยพื้นฐาน', async () => {
  const c = new Client();
  assert.equal((await c.get('/api/orders')).status, 401);
  assert.equal((await c.get('/api/admin/summary')).status, 401);
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
  assert.equal(r.status, 415);
  const u = await register('ลูกค้า ปกติ', '0811111111');
  assert.equal((await u.get('/api/admin/summary')).status, 403);
  assert.equal((await c.post('/api/webhooks/shipping', { tracking_no: 'x', status: 'delivered' }, { 'x-signature': 'bad' })).status, 401);
  assert.equal((await c.post('/api/auth/login', { phone: '0811111111', password: 'wrong-pass' })).status, 401);
});

const ctx = {};
test('กลุ่มซื้อ: ยิ่งคนเข้าราคายิ่งลด + คืนส่วนต่างเข้ากระเป๋า + ปรับค่าคอม', async () => {
  const A = await register('นายหน้า เอ', '0821111111'); ctx.A = A;
  const ar = (await A.post('/api/affiliate/join')).data.user; assert.ok(ar.ref_code);
  ctx.ref = ar.ref_code;
  const B = await register('บี ผู้เปิดกลุ่ม', '0822222222', ctx.ref); ctx.B = B;
  const C = await register('ซี เพื่อน', '0823333333'); ctx.C = C;
  const D = await register('ดี เพื่อน', '0824444444'); ctx.D = D;

  const ob = (await B.post('/api/orders', { product_id: cola.id, qty: 1, mode: 'start', ref: ctx.ref, ...addr })).data;
  assert.equal(ob.status, 'pending_payment'); assert.equal(ob.total, 8900 + 4000); // ยอด < 299 ต้องมีค่าส่ง
  const paid = (await B.post(`/api/orders/${ob.order_no}/demo-pay`)).data;
  assert.equal(paid.status, 'paid'); assert.ok(paid.tracking_no); assert.equal(paid.events.length, 2);
  ctx.group = paid.group.code; ctx.obNo = ob.order_no;
  assert.equal((await A.get('/api/wallet')).data.balance, Math.floor(8900 * 0.12)); // 1068

  const oc = (await C.post('/api/orders', { product_id: cola.id, qty: 1, mode: 'join', group_code: ctx.group, ...addr })).data;
  await C.post(`/api/orders/${oc.order_no}/demo-pay`);
  const dup = await C.post('/api/orders', { product_id: cola.id, qty: 1, mode: 'join', group_code: ctx.group, ...addr });
  assert.equal(dup.status, 409);
  let g = (await C.get(`/api/groups/${ctx.group}`)).data;
  assert.equal(g.size, 2); assert.equal(g.price_now, 8900); assert.equal(g.next_tier.need, 1);

  const od = (await D.post('/api/orders', { product_id: cola.id, qty: 1, mode: 'join', group_code: ctx.group, ...addr })).data;
  assert.equal(od.unit_price, 7900);
  await D.post(`/api/orders/${od.order_no}/demo-pay`);
  g = (await D.get(`/api/groups/${ctx.group}`)).data;
  assert.equal(g.size, 3); assert.equal(g.price_now, 7900);
  // B, C ได้คืน 1000 สตางค์*10 = ฿10
  assert.equal((await B.get('/api/wallet')).data.balance, 1000);
  assert.equal((await C.get('/api/wallet')).data.balance, 1000);
  assert.equal((await D.get('/api/wallet')).data.balance, 0);
  // ค่าคอมของ A ปรับตามราคาใหม่: floor(7900*.12)=948
  assert.equal((await A.get('/api/wallet')).data.balance, 948);
  const bo = (await B.get(`/api/orders/${ctx.obNo}`)).data;
  assert.equal(bo.unit_price, 7900); assert.equal(bo.refunded_total, 1000); assert.equal(bo.net_paid, 7900 + 4000);
});

test('นายหน้าไม่ได้ค่าคอมจากการซื้อของตัวเอง', async () => {
  const o = (await ctx.A.post('/api/orders', { product_id: cola.id, qty: 1, mode: 'solo', ref: ctx.ref, ...addr })).data;
  await ctx.A.post(`/api/orders/${o.order_no}/demo-pay`);
  assert.equal((await ctx.A.get('/api/wallet')).data.balance, 948);
});

test('ถอนเงิน: ขั้นต่ำ ค่าธรรมเนียม ฿15 และแอดมินจ่าย/ปฏิเสธ', async () => {
  const { A, B } = ctx;
  const o = (await B.post('/api/orders', { product_id: party.id, qty: 5, mode: 'solo', ref: ctx.ref, ...addr })).data;
  assert.equal(o.shipping_fee, 0); // ยอด ≥ ฿299 ส่งฟรี
  await B.post(`/api/orders/${o.order_no}/demo-pay`);
  ctx.partyNo = o.order_no;
  const bal = (await A.get('/api/wallet')).data.balance;
  assert.equal(bal, 948 + Math.floor(24900 * 5 * 0.10)); // +12450
  assert.equal((await A.post('/api/wallet/withdraw', { amount: 5000, method: 'promptpay', promptpay: '0821111111' })).status, 400); // ต่ำกว่าขั้นต่ำ
  assert.equal((await A.post('/api/wallet/withdraw', { amount: 99999999, method: 'promptpay', promptpay: '0821111111' })).status, 409);
  assert.equal((await A.post('/api/wallet/withdraw', { amount: 10000, method: 'promptpay', promptpay: '123' })).status, 400);
  const w = (await A.post('/api/wallet/withdraw', { amount: 10000, method: 'promptpay', promptpay: '0821111111' })).data;
  assert.equal(w.withdrawal.fee, 1500); assert.equal(w.withdrawal.net, 8500); assert.equal(w.balance, bal - 10000);
  const admin = new Client(); ctx.admin = admin;
  assert.equal((await admin.post('/api/auth/login', { phone: '0899999999', password: 'adminpass123' })).status, 200);
  const list = (await admin.get('/api/admin/withdrawals?status=pending')).data;
  assert.equal(list.length, 1);
  assert.equal((await admin.post(`/api/admin/withdrawals/${list[0].id}/pay`, { ref: 'BANK-123' })).data.status, 'paid');
  assert.equal((await admin.post(`/api/admin/withdrawals/${list[0].id}/pay`, { ref: 'again' })).status, 409);
  // ปฏิเสธ → คืนเงินเข้ากระเป๋า (ลดขั้นต่ำชั่วคราว)
  await admin.put('/api/admin/settings', { withdraw_min: 2000 });
  const w2 = (await A.post('/api/wallet/withdraw', { amount: 2000, method: 'bank', bank: 'กสิกรไทย', account: '1234567890', holder: 'นายหน้า เอ' })).data.withdrawal;
  const before = (await A.get('/api/wallet')).data.balance;
  await admin.post(`/api/admin/withdrawals/${w2.id}/reject`, { note: 'ชื่อบัญชีไม่ตรง' });
  assert.equal((await A.get('/api/wallet')).data.balance, before + 2000);
});

test('ขนส่ง: webhook อัปเดตสถานะ + ซิมูเลเตอร์', async () => {
  const o = (await ctx.B.get(`/api/orders/${ctx.partyNo}`)).data;
  const post = (payload) => { const raw = JSON.stringify(payload); return new Client().call('POST', '/api/webhooks/shipping', raw, { 'x-signature': createHmac('sha256', 'testsecret').update(raw).digest('hex') }); };
  assert.equal((await post({ tracking_no: o.tracking_no, status: 'picked_up', location: 'โรงงาน' })).status, 200);
  assert.equal((await ctx.B.get(`/api/orders/${ctx.partyNo}`)).data.status, 'shipped');
  await post({ tracking_no: o.tracking_no, status: 'delivered' });
  const done = (await ctx.B.get(`/api/orders/${ctx.partyNo}`)).data;
  assert.equal(done.status, 'delivered'); assert.ok(done.events.length >= 4);
  assert.equal((await ctx.admin.post(`/api/admin/orders/${ctx.partyNo}/cancel`, {})).status, 409); // จัดส่งแล้วยกเลิกไม่ได้
  // ติดตามด้วยเบอร์โทร
  assert.equal((await new Client().get(`/api/track?order_no=${o.order_no}&phone=${addr.ship_phone}`)).status, 200);
  assert.equal((await new Client().get(`/api/track?order_no=${o.order_no}&phone=0800000001`)).status, 404);
});

test('ยกเลิกออเดอร์ที่จ่ายแล้ว → ดึงค่าคอมคืน + คืนสต็อก', async () => {
  const { A, admin } = ctx;
  const o = (await ctx.C.post('/api/orders', { product_id: cola.id, qty: 2, mode: 'solo', ref: ctx.ref, ...addr })).data;
  await ctx.C.post(`/api/orders/${o.order_no}/demo-pay`);
  const stockBefore = (await new Client().get('/api/products')).data.find((p) => p.id === cola.id).stock;
  const bal = (await A.get('/api/wallet')).data.balance;
  const r = await admin.post(`/api/admin/orders/${o.order_no}/cancel`, { reason: 'ลูกค้าขอยกเลิก' });
  assert.equal(r.data.status, 'cancelled'); assert.equal(r.data.payment_status, 'refund_required');
  assert.equal((await A.get('/api/wallet')).data.balance, bal - Math.floor(8900 * 2 * 0.12));
  assert.equal((await new Client().get('/api/products')).data.find((p) => p.id === cola.id).stock, stockBefore + 2);
});

test('หลังบ้าน: สรุป รายงานค่าคอมรายเดือน CSV จัดการสินค้า', async () => {
  const { admin } = ctx;
  const s = (await admin.get('/api/admin/summary')).data;
  assert.ok(s.today.orders >= 5); assert.equal(s.pending_withdrawals.count, 0); assert.equal(s.days.length, 14);
  const rep = (await admin.get('/api/admin/commissions')).data;
  assert.equal(rep.rows.length, 1); assert.equal(rep.rows[0].name, 'นายหน้า เอ'); assert.equal(rep.total, rep.rows[0].earned);
  assert.equal(s.month.commission, rep.total);
  const csv = await fetch(`${base}/api/admin/commissions.csv`, { headers: { cookie: admin.cookie } });
  assert.match(csv.headers.get('content-type'), /text\/csv/); assert.match(await csv.text(), /นายหน้า เอ/);
  const p = { ...cola, tiers: [{ min: 1, price: 9900 }, { min: 4, price: 8000 }], stock: 77 };
  const up = await admin.put(`/api/admin/products/${cola.id}`, p); assert.equal(up.status, 200); assert.equal(up.data.price, 9900);
  assert.equal((await admin.put(`/api/admin/products/${cola.id}`, { ...p, tiers: [{ min: 1, price: 5000 }, { min: 3, price: 6000 }] })).status, 400); // ราคาห้ามสูงขึ้น
  assert.equal((await admin.put('/api/admin/settings', { withdraw_fee: 2000 })).data.withdraw_fee, 2000);
});

test('ลูกค้าส่งฟอร์ม OEM → แอดมินเห็น lead', async () => {
  assert.equal((await new Client().post('/api/oem', { name: 'บริษัท ก', phone: '0855555555', company: 'ก จำกัด', quantity: '5,000 ชิ้น', message: 'สนใจผลิตลูกอมแบรนด์ตัวเอง' })).status, 200);
  assert.equal((await ctx.admin.get('/api/admin/leads')).data.length, 1);
});

test('นำเข้าสินค้าจากเว็บทางการเป็นฉบับร่าง: ซ่อนจากหน้าร้าน ขายไม่ได้จนกว่าจะตั้งราคา', async () => {
  const r = importCatalog(app.db); assert.equal(r.added, 39);
  assert.equal(importCatalog(app.db).added, 0); // รันซ้ำไม่ซ้ำซ้อน
  assert.equal((await new Client().get('/api/products')).data.length, 6); // ยังเห็นเฉพาะตัวอย่าง
  const list = (await ctx.admin.get('/api/admin/products')).data;
  const bomb = list.find((p) => p.slug === 'jsb-14708065'); assert.equal(bomb.priced, true); assert.equal(bomb.active, false); assert.equal(bomb.cost, 55000); assert.equal(bomb.margin.ok, true);
  const draft = list.find((p) => p.slug.startsWith('jsb-') && !p.priced); assert.equal(draft.priced, false); assert.ok(draft.image); assert.ok(['lollipop', 'candy', 'sour-candy'].includes(draft.category));
  assert.equal((await new Client().get(`/api/products/${draft.slug}`)).status, 404);
  // เปิดขายโดยยังไม่ใส่ราคาไม่ได้
  assert.equal((await ctx.admin.put(`/api/admin/products/${draft.id}`, { ...draft, active: true, weight_g: 100, tiers: [{ min: 1, price: 0 }] })).status, 400);
  // ตั้งราคาแล้วเปิดขายได้
  const ok = await ctx.admin.put(`/api/admin/products/${draft.id}`, { ...draft, active: true, weight_g: 100, stock: 10, tiers: [{ min: 1, price: 5000 }, { min: 5, price: 4000 }] });
  assert.equal(ok.status, 200); assert.equal(ok.data.priced, true);
  assert.equal((await new Client().get('/api/products')).data.length, 7);
});

test('กันขาดทุน: ระบุต้นทุนแล้วราคา/ค่าคอม/ส่งฟรีที่ทำให้กำไรต่ำกว่าเกณฑ์ถูกปฏิเสธ + ไม่รั่วต้นทุนให้สาธารณะ', async () => {
  const bomb = (await ctx.admin.get('/api/admin/products')).data.find((p) => p.slug === 'jsb-14708065');
  const save = (patch) => ctx.admin.put(`/api/admin/products/${bomb.id}`, { ...bomb, stock: 50, tiers: bomb.tiers, ...patch });
  // ค่าคอม 10% ที่ราคา 700-670 → ขาดทุน
  const bad = await save({ commission_rate: 10 }); assert.equal(bad.status, 400); assert.match(bad.data.error, /เสี่ยงขาดทุน/);
  // ขั้นลดลึก 600 → ขาดทุน
  assert.equal((await save({ tiers: [{ min: 1, price: 70000 }, { min: 10, price: 60000 }] })).status, 400);
  // ส่งฟรีทุกออเดอร์ (เกณฑ์ ฿299) ทำให้ลัง 700 ที่ขั้นลึกขาดทุน
  await ctx.admin.put('/api/admin/settings', { free_shipping_over: 29900 });
  assert.equal((await save({})).status, 400);
  await ctx.admin.put('/api/admin/settings', { free_shipping_over: 200000 });
  const ok = await save({ active: true }); assert.equal(ok.status, 200); assert.equal(ok.data.margin.ok, true);
  // พรีวิวกำไร
  const pv = (await ctx.admin.post('/api/admin/products/margin', { tiers: bomb.tiers, cost: 55000, ship_cost: 6000, commission_rate: 5 })).data;
  assert.ok(pv.worst.profit >= pv.min_profit); assert.ok(pv.rows.length > 0);
  // หน้าร้านสาธารณะต้องไม่เห็นต้นทุน
  const pub = (await new Client().get('/api/products/jsb-14708065')).data.product;
  assert.equal(pub.cost, undefined); assert.equal(pub.ship_cost, undefined); assert.equal(pub.margin, undefined); assert.equal(pub.unit, 'ลัง');
  // สั่งซื้อ 1 ลัง: เก็บ snapshot ต้นทุน → สรุปกำไรเดือนนี้เห็นกำไรประมาณการ
  const u = await register('ลูกค้า ลัง', '0831110000');
  const o = (await u.post('/api/orders', { product_id: bomb.id, qty: 1, mode: 'solo', ...addr })).data; assert.equal(o.total, 70000 + 4000);
  await u.post(`/api/orders/${o.order_no}/demo-pay`);
  const sum = (await ctx.admin.get('/api/admin/summary')).data;
  assert.ok(sum.month.profit_orders >= 1 && sum.month.profit > 0);
});
