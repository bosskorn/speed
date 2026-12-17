// ธุรกิจหลัก: ออเดอร์ / กลุ่มซื้อ (ราคาลดตามจำนวนคน) / ค่าคอม / กระเป๋าเงิน / ถอนเงิน / ขนส่ง
import { randomBytes, randomInt } from 'node:crypto';
import { fail, tx, inTx } from './lib.js';

const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const rnd = (n) => Array.from({ length: n }, () => ALPHA[randomInt(ALPHA.length)]).join('');
const BKK = 7 * 3600e3;
export const bkkDay = (ms) => new Date(ms + BKK).toISOString().slice(0, 10);
export const bkkMonth = (ms) => new Date(ms + BKK).toISOString().slice(0, 7);

export const SETTING_DEFAULTS = {
  store_name: 'JSB Candy',
  shipping_fee: 4000,          // ค่าส่ง (สตางค์)
  free_shipping_over: 29900,   // ส่งฟรีเมื่อยอดสินค้าถึง
  group_hours: 24,             // กลุ่มเปิดกี่ชั่วโมง
  pending_pay_minutes: 30,     // เวลาจ่ายเงิน
  withdraw_fee: 1500,          // ค่าถอน (สตางค์) ต่อครั้ง
  withdraw_min: 10000,         // ถอนขั้นต่ำ (สตางค์)
  auto_payout: 0,              // 1 = โอนอัตโนมัติผ่าน payout provider
  max_qty: 20,
  payment_fee_bp: 250,         // ค่าธรรมเนียมรับชำระ (เบสิสพอยท์: 250 = 2.5%)
  min_profit: 2500,            // กำไรขั้นต่ำต่อออเดอร์ (สตางค์) — ต่ำกว่านี้ระบบไม่ให้บันทึกราคา
};

export const SHIP_SEQ = ['pickup_requested', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered'];
export const SHIP_LABEL = {
  created: 'ระบบสร้างรายการจัดส่ง',
  pickup_requested: 'เรียกขนส่งเข้ารับพัสดุแล้ว',
  picked_up: 'ขนส่งรับพัสดุจากโรงงานแล้ว',
  in_transit: 'พัสดุอยู่ระหว่างขนส่ง',
  out_for_delivery: 'พัสดุกำลังนำจ่าย',
  delivered: 'จัดส่งสำเร็จ',
  failed: 'จัดส่งไม่สำเร็จ',
  returned: 'พัสดุถูกส่งกลับ',
};

export function parseTiers(p) {
  return JSON.parse(p.tiers).sort((a, b) => a.min - b.min);
}
export function priceAt(tiers, n) {
  let price = tiers[0].price;
  for (const t of tiers) if (n >= t.min) price = t.price;
  return price;
}
export function validateTiers(raw) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 8) throw fail(400, 'ขั้นราคากลุ่มไม่ถูกต้อง');
  const t = raw.map((x) => ({ min: Number(x.min), price: Number(x.price) }));
  for (let i = 0; i < t.length; i++) {
    if (!Number.isInteger(t[i].min) || !Number.isInteger(t[i].price) || t[i].min < 1 || t[i].price < 100) throw fail(400, 'ขั้นราคาต้องเป็นจำนวนเต็ม และราคาไม่ต่ำกว่า ฿1');
    if (i === 0 && t[i].min !== 1) throw fail(400, 'ขั้นแรกต้องเริ่มที่ 1 คน');
    if (i > 0 && (t[i].min <= t[i - 1].min || t[i].price > t[i - 1].price)) throw fail(400, 'จำนวนคนต้องเพิ่มขึ้น และราคาต้องไม่สูงขึ้น');
  }
  return t;
}

// ----- เศรษฐศาสตร์ต่อออเดอร์ (ใช้ทั้งกันขาดทุนและประเมินกำไร) -----
// กำไร = ยอดรับ(สินค้า+ค่าส่งที่เก็บ) − ต้นทุน − ค่าคอม − ค่าธรรมเนียมรับเงิน − ค่าส่งจริง
export function orderProfit({ unit, qty, cost, shipCost, rate, s }) {
  const sub = unit * qty;
  const ship = sub >= s.free_shipping_over ? 0 : s.shipping_fee;
  const revenue = sub + ship;
  const commission = Math.floor((sub * rate) / 100);
  const payFee = Math.round((revenue * s.payment_fee_bp) / 10000);
  const shipReal = shipCost * qty;
  return { sub, ship, revenue, cost: cost * qty, commission, payFee, shipReal, profit: revenue - cost * qty - commission - payFee - shipReal };
}
// ตารางกำไรทุกขั้นราคากลุ่ม × จำนวนที่ซื้อ (กรณีแย่สุด: มีนายหน้ารับค่าคอมเต็ม)
export function marginTable({ tiers, cost, shipCost, rate }, s, showQty = [1, 2, 3, 5]) {
  const rows = []; let worst = null;
  for (const t of tiers) {
    for (let q = 1; q <= s.max_qty; q++) {
      const e = orderProfit({ unit: t.price, qty: q, cost, shipCost, rate, s });
      if (!worst || e.profit < worst.profit) worst = { people: t.min, qty: q, unit: t.price, ...e };
      if (showQty.includes(q)) rows.push({ people: t.min, qty: q, unit: t.price, ...e });
    }
  }
  return { rows, worst, ok: !!worst && worst.profit >= s.min_profit };
}

export function createServices(db, hub, env) {
  const q = (sql) => db.prepare(sql);
  const now = () => Date.now();
  const after = []; // เหตุการณ์ที่ต้อง publish หลัง commit
  const emit = (channel, event, data) => after.push([channel, event, data]);
  const flush = () => { while (after.length) { const [c, e, d] = after.shift(); hub.publish(c, e, d); } };
  const run = (fn) => {
    const mark = after.length;
    try { return tx(db, fn); }
    catch (e) { after.length = mark; throw e; }   // rollback → ทิ้งเหตุการณ์ที่ยังไม่ส่ง
    finally { if (!inTx()) flush(); }
  };

  // ---------- settings ----------
  function settings() {
    const s = { ...SETTING_DEFAULTS };
    for (const r of q('SELECT key,value FROM settings').all()) {
      if (r.key in SETTING_DEFAULTS) s[r.key] = typeof SETTING_DEFAULTS[r.key] === 'number' ? Number(r.value) : r.value;
    }
    return s;
  }
  function saveSettings(input) {
    const up = q('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
    for (const [k, def] of Object.entries(SETTING_DEFAULTS)) {
      if (!(k in input)) continue;
      let v = input[k];
      if (typeof def === 'number') {
        v = Number(v);
        if (!Number.isFinite(v) || v < 0 || v > 1e9) throw fail(400, `ค่า ${k} ไม่ถูกต้อง`);
        v = Math.round(v);
      } else v = String(v).trim().slice(0, 80);
      up.run(k, String(v));
    }
    return settings();
  }

  // ---------- wallet ----------
  function addTx(userId, type, amount, orderId = null, ref = null, note = null) {
    q('INSERT INTO wallet_tx(user_id,type,amount,order_id,ref,note,created_at) VALUES(?,?,?,?,?,?,?)').run(userId, type, amount, orderId, ref, note, now());
    emit(`user:${userId}`, 'wallet', { type, amount });
  }
  const balance = (userId) => q('SELECT COALESCE(SUM(amount),0) b FROM wallet_tx WHERE user_id=?').get(userId).b;

  // ---------- products ----------
  function productView(p) {
    return {
      id: p.id, slug: p.slug, name: p.name, tagline: p.tagline, description: p.description, flavor: p.flavor,
      weight_g: p.weight_g, price: p.price, tiers: parseTiers(p), stock: p.stock, active: !!p.active,
      color1: p.color1, color2: p.color2, shape: p.shape, commission_rate: p.commission_rate,
      category: p.category, image: p.image, is_new: !!p.is_new, is_best: !!p.is_best, priced: p.price > 0, unit: p.unit || 'ชิ้น',
    };
  }
  // มุมมองแอดมิน: เพิ่มต้นทุนและกำไร (ห้ามส่งให้หน้าร้านสาธารณะ)
  function adminProductView(p) {
    const v = productView(p);
    v.cost = p.cost; v.ship_cost = p.ship_cost;
    if (p.cost > 0 && p.price > 0) {
      const m = marginTable({ tiers: v.tiers, cost: p.cost, shipCost: p.ship_cost, rate: p.commission_rate }, settings());
      v.margin = { ok: m.ok, worst: m.worst && { people: m.worst.people, qty: m.worst.qty, profit: m.worst.profit } };
    } else v.margin = null;
    return v;
  }

  // ---------- groups ----------
  function expireStale() {
    run(() => {
      const t = now();
      q("UPDATE groups SET status='closed' WHERE status='open' AND expires_at<=?").run(t);
      const lapsed = q("SELECT * FROM orders WHERE status='pending_payment' AND expires_at<=?").all(t);
      for (const o of lapsed) cancelOrder(o.id, 'หมดเวลาชำระเงิน', { system: true });
    });
  }
  function groupView(g) {
    const p = q('SELECT * FROM products WHERE id=?').get(g.product_id);
    const tiers = parseTiers(p);
    const size = g.size;
    const next = tiers.find((t) => t.min > size) || null;
    const members = q(`SELECT u.name, o.paid_at FROM orders o JOIN users u ON u.id=o.user_id
      WHERE o.group_id=? AND o.payment_status='paid' AND o.status!='cancelled' ORDER BY o.paid_at`).all(g.id);
    return {
      code: g.code, status: g.status, size, expires_at: g.expires_at, created_at: g.created_at,
      product: productView(p),
      price_now: priceAt(tiers, Math.max(size, 1)),
      next_tier: next ? { min: next.min, price: next.price, need: next.min - size } : null,
      members: members.map((m) => ({ name: m.name.slice(0, 3) + '•••', at: m.paid_at })),
    };
  }
  function adjustCommission(o) {
    if (!o.ref_user_id) return;
    const fresh = q('SELECT * FROM orders WHERE id=?').get(o.id);
    const net = fresh.charged_subtotal - fresh.refunded_total;
    const target = Math.floor((net * fresh.commission_rate) / 100);
    const delta = target - fresh.commission_amount;
    if (delta !== 0) {
      addTx(fresh.ref_user_id, 'commission_adjust', delta, fresh.id, fresh.order_no, `ปรับค่าคอมตามราคากลุ่ม ${fresh.order_no}`);
      q('UPDATE orders SET commission_amount=? WHERE id=?').run(target, fresh.id);
    }
  }
  // คืนส่วนต่างให้ทุกคนในกลุ่มเมื่อราคาลงขั้นใหม่
  function rebalanceGroup(groupId) {
    const g = q('SELECT * FROM groups WHERE id=?').get(groupId);
    if (!g || g.size < 1) return 0;
    const p = q('SELECT * FROM products WHERE id=?').get(g.product_id);
    const target = priceAt(parseTiers(p), g.size);
    const members = q("SELECT * FROM orders WHERE group_id=? AND payment_status='paid' AND status!='cancelled'").all(g.id);
    let count = 0;
    for (const o of members) {
      if (o.unit_price <= target) continue;
      const refund = (o.unit_price - target) * o.qty;
      addTx(o.user_id, 'group_refund', refund, o.id, o.order_no, `กลุ่มราคาลดเหลือ ฿${target / 100}/ชิ้น คืนส่วนต่าง ${o.order_no}`);
      q('UPDATE orders SET unit_price=?, refunded_total=refunded_total+? WHERE id=?').run(target, refund, o.id);
      adjustCommission(o);
      emit(`order:${o.order_no}`, 'order', { order_no: o.order_no, refunded: refund });
      count++;
    }
    emit(`group:${g.code}`, 'group', { size: g.size, price: target });
    return count;
  }

  // ---------- orders ----------
  function orderView(o, { events = false, admin = false } = {}) {
    const g = o.group_id ? q('SELECT code,status,size,expires_at FROM groups WHERE id=?').get(o.group_id) : null;
    const v = {
      order_no: o.order_no, status: o.status, payment_status: o.payment_status,
      product_id: o.product_id, product_name: o.product_name, qty: o.qty,
      unit_price: o.unit_price, charged_subtotal: o.charged_subtotal, refunded_total: o.refunded_total,
      shipping_fee: o.shipping_fee, total: o.total, net_paid: o.total - o.refunded_total,
      group: g ? { ...g, mode: o.group_mode } : null,
      carrier: o.carrier, tracking_no: o.tracking_no,
      ship_name: o.ship_name, ship_phone: o.ship_phone, ship_address: o.ship_address, note: o.note,
      created_at: o.created_at, expires_at: o.expires_at, paid_at: o.paid_at, shipped_at: o.shipped_at, delivered_at: o.delivered_at,
    };
    if (events) v.events = q('SELECT status,detail,location,created_at FROM shipment_events WHERE order_id=? ORDER BY id DESC').all(o.id);
    if (admin) {
      const u = q('SELECT name,phone FROM users WHERE id=?').get(o.user_id);
      const r = o.ref_user_id ? q('SELECT name,ref_code FROM users WHERE id=?').get(o.ref_user_id) : null;
      Object.assign(v, { id: o.id, customer: u, affiliate: r, commission_amount: o.commission_amount, commission_rate: o.commission_rate, txn_ref: o.txn_ref });
    }
    return v;
  }

  function createOrder(user, input) {
    return run(() => {
      expireStale();
      const s = settings();
      const qty = Number(input.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > s.max_qty) throw fail(400, `จำนวนต้องอยู่ระหว่าง 1–${s.max_qty} ชิ้น`);
      const p = q('SELECT * FROM products WHERE id=? AND active=1').get(Number(input.product_id));
      if (!p) throw fail(404, 'ไม่พบสินค้า');
      if (p.price <= 0) throw fail(409, 'สินค้านี้ยังไม่เปิดขาย');
      if (p.stock < qty) throw fail(409, `สินค้าเหลือ ${p.stock} ชิ้น`);
      const mode = ['solo', 'start', 'join'].includes(input.mode) ? input.mode : 'solo';
      const tiers = parseTiers(p);
      const t = now();
      let group = null;
      let unit = tiers[0].price;
      if (mode === 'join') {
        group = q('SELECT * FROM groups WHERE code=?').get(String(input.group_code || '').toUpperCase());
        if (!group || group.status !== 'open' || group.expires_at <= t) throw fail(410, 'กลุ่มนี้ปิดไปแล้ว ลองเปิดกลุ่มใหม่ได้เลย');
        if (group.product_id !== p.id) throw fail(400, 'สินค้าไม่ตรงกับกลุ่ม');
        const dup = q("SELECT 1 x FROM orders WHERE group_id=? AND user_id=? AND status!='cancelled'").get(group.id, user.id);
        if (dup) throw fail(409, 'คุณอยู่ในกลุ่มนี้แล้ว');
        unit = priceAt(tiers, group.size + 1);
      } else if (mode === 'start') {
        const mine = q("SELECT COUNT(*) c FROM groups WHERE creator_id=? AND status IN ('pending','open')").get(user.id).c;
        if (mine >= 5) throw fail(429, 'เปิดกลุ่มพร้อมกันได้สูงสุด 5 กลุ่ม');
        const r = q("INSERT INTO groups(code,product_id,creator_id,status,size,created_at) VALUES(?,?,?,?,?,?)")
          .run(rnd(6), p.id, user.id, 'pending', 0, t);
        group = q('SELECT * FROM groups WHERE id=?').get(r.lastInsertRowid);
      }
      const subtotal = unit * qty;
      const shipping = subtotal >= s.free_shipping_over ? 0 : s.shipping_fee;
      // ผู้แนะนำ (นายหน้า): ลิงก์ที่ใช้ → ผู้แนะนำตอนสมัคร; ห้ามคอมให้ตัวเอง
      let refUser = null;
      const cand = input.ref ? q('SELECT id FROM users WHERE ref_code=? AND is_affiliate=1').get(String(input.ref).toUpperCase()) : null;
      if (cand && cand.id !== user.id) refUser = cand.id;
      else if (user.referred_by && user.referred_by !== user.id && q('SELECT 1 x FROM users WHERE id=? AND is_affiliate=1').get(user.referred_by)) refUser = user.referred_by;
      const orderNo = `JSB${bkkDay(t).slice(2).replace(/-/g, '')}-${rnd(5)}`;
      const r = q(`INSERT INTO orders(order_no,user_id,product_id,product_name,qty,unit_price,charged_subtotal,shipping_fee,total,status,group_id,group_mode,
          ref_user_id,commission_rate,ship_name,ship_phone,ship_address,note,created_at,expires_at,unit_cost,ship_cost_est) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(orderNo, user.id, p.id, p.name, qty, unit, subtotal, shipping, subtotal + shipping, 'pending_payment', group ? group.id : null, mode,
          refUser, refUser ? p.commission_rate : 0, input.ship_name, input.ship_phone, input.ship_address, input.note || null, t, t + s.pending_pay_minutes * 60e3,
          p.cost, p.ship_cost * qty);
      q('UPDATE products SET stock=stock-? WHERE id=?').run(qty, p.id);
      return q('SELECT * FROM orders WHERE id=?').get(r.lastInsertRowid);
    });
  }

  function markPaid(orderId, txn = 'manual') {
    return run(() => {
      const o = q('SELECT * FROM orders WHERE id=?').get(orderId);
      if (!o) throw fail(404, 'ไม่พบออเดอร์');
      if (o.status !== 'pending_payment') return o; // idempotent
      const t = now();
      const s = settings();
      q("UPDATE orders SET status='paid', payment_status='paid', paid_at=?, txn_ref=? WHERE id=?").run(t, txn, o.id);
      if (o.group_id) {
        const g = q('SELECT * FROM groups WHERE id=?').get(o.group_id);
        if (o.group_mode === 'start' && g.status === 'pending') {
          q("UPDATE groups SET status='open', size=1, expires_at=? WHERE id=?").run(t + s.group_hours * 3600e3, g.id);
        } else if (o.group_mode === 'join' && g.status === 'open' && g.expires_at > t) {
          q('UPDATE groups SET size=size+1 WHERE id=?').run(g.id);
        }
      }
      if (o.ref_user_id) {
        const c = Math.floor((o.charged_subtotal * o.commission_rate) / 100);
        if (c > 0) {
          addTx(o.ref_user_id, 'commission', c, o.id, o.order_no, `ค่าคอมออเดอร์ ${o.order_no}`);
          q('UPDATE orders SET commission_amount=? WHERE id=?').run(c, o.id);
        }
      }
      if (o.group_id) rebalanceGroup(o.group_id);
      createShipment(o.id);
      emit('admin', 'new_order', { order_no: o.order_no, total: o.total, product: o.product_name, qty: o.qty });
      emit(`order:${o.order_no}`, 'order', { order_no: o.order_no, status: 'paid' });
      return q('SELECT * FROM orders WHERE id=?').get(o.id);
    });
  }

  function cancelOrder(orderId, reason = 'ยกเลิก', { system = false } = {}) {
    return run(() => {
      const o = q('SELECT * FROM orders WHERE id=?').get(orderId);
      if (!o) throw fail(404, 'ไม่พบออเดอร์');
      if (o.status === 'cancelled') return o;
      if (['shipped', 'delivered'].includes(o.status)) throw fail(409, 'ออเดอร์ที่จัดส่งแล้วยกเลิกไม่ได้');
      const wasPaid = o.payment_status === 'paid';
      q("UPDATE orders SET status='cancelled', cancelled_at=?, payment_status=? WHERE id=?").run(now(), wasPaid ? 'refund_required' : 'unpaid', o.id);
      q('UPDATE products SET stock=stock+? WHERE id=?').run(o.qty, o.product_id);
      if (!wasPaid && o.group_id && o.group_mode === 'start') q("UPDATE groups SET status='expired' WHERE id=? AND status='pending'").run(o.group_id);
      if (wasPaid && o.commission_amount > 0) {
        addTx(o.ref_user_id, 'commission_reverse', -o.commission_amount, o.id, o.order_no, `ยกเลิกออเดอร์ ${o.order_no}`);
        q('UPDATE orders SET commission_amount=0 WHERE id=?').run(o.id);
      }
      if (wasPaid) q('INSERT INTO shipment_events(order_id,status,detail,created_at) VALUES(?,?,?,?)').run(o.id, 'cancelled', `ยกเลิกออเดอร์: ${reason}`, now());
      emit(`order:${o.order_no}`, 'order', { order_no: o.order_no, status: 'cancelled', reason });
      if (!system) emit('admin', 'order_update', { order_no: o.order_no });
      return q('SELECT * FROM orders WHERE id=?').get(o.id);
    });
  }

  // ---------- shipping (adapter) ----------
  // provider 'demo' จำลองขนส่ง; ต่อขนส่งจริง (Flash/Kerry/J&T/ไปรษณีย์ไทย) โดยเพิ่ม provider ที่นี่
  const shippingProviders = {
    demo: {
      carrier: 'JSB Express (ทดลอง)',
      createShipment(order) { return { carrier: this.carrier, trackingNo: `JSB${randomInt(1e9, 1e10)}TH` }; },
    },
  };
  function createShipment(orderId) {
    const o = q('SELECT * FROM orders WHERE id=?').get(orderId);
    if (!o || o.tracking_no) return;
    const prov = shippingProviders[env.SHIPPING_PROVIDER || 'demo'];
    if (!prov) throw fail(500, 'ไม่พบ shipping provider');
    const { carrier, trackingNo } = prov.createShipment(o);
    q('UPDATE orders SET carrier=?, tracking_no=? WHERE id=?').run(carrier, trackingNo, o.id);
    const ev = q('INSERT INTO shipment_events(order_id,status,detail,created_at) VALUES(?,?,?,?)');
    ev.run(o.id, 'created', `${carrier} · เลขพัสดุ ${trackingNo}`, now());
    ev.run(o.id, 'pickup_requested', 'นัดรับอัตโนมัติจากโรงงาน ไม่ต้องดำเนินการเอง', now() + 1);
  }
  function applyShipmentEvent({ tracking_no, status, detail, location }) {
    return run(() => {
      const o = q('SELECT * FROM orders WHERE tracking_no=?').get(String(tracking_no || ''));
      if (!o) throw fail(404, 'ไม่พบเลขพัสดุ');
      if (!SHIP_LABEL[status] || status === 'created') throw fail(400, 'สถานะไม่รู้จัก');
      if (o.status === 'cancelled') return o;
      if (q('SELECT 1 x FROM shipment_events WHERE order_id=? AND status=?').get(o.id, status)) return o; // กันซ้ำ
      const t = now();
      q('INSERT INTO shipment_events(order_id,status,detail,location,created_at) VALUES(?,?,?,?,?)').run(o.id, status, detail || SHIP_LABEL[status], location || null, t);
      if (['picked_up', 'in_transit', 'out_for_delivery'].includes(status) && ['paid', 'packed'].includes(o.status)) {
        q("UPDATE orders SET status='shipped', shipped_at=? WHERE id=?").run(t, o.id);
      } else if (status === 'delivered') {
        q("UPDATE orders SET status='delivered', delivered_at=?, shipped_at=COALESCE(shipped_at,?) WHERE id=?").run(t, t, o.id);
      }
      emit(`order:${o.order_no}`, 'order', { order_no: o.order_no, status, detail: detail || SHIP_LABEL[status] });
      emit('admin', 'order_update', { order_no: o.order_no });
      return q('SELECT * FROM orders WHERE id=?').get(o.id);
    });
  }
  const DEMO_PLACES = { picked_up: 'โรงงาน JSB Candy', in_transit: 'ศูนย์คัดแยกสินค้า', out_for_delivery: 'ศูนย์กระจายสินค้าปลายทาง', delivered: 'ที่อยู่ผู้รับ' };
  function advanceDemoShipment(orderId) {
    const o = q('SELECT * FROM orders WHERE id=?').get(orderId);
    if (!o || !o.tracking_no || o.status === 'cancelled' || o.status === 'delivered') return null;
    const done = new Set(q('SELECT status FROM shipment_events WHERE order_id=?').all(o.id).map((r) => r.status));
    const next = SHIP_SEQ.find((s) => !done.has(s));
    if (!next) return null;
    return applyShipmentEvent({ tracking_no: o.tracking_no, status: next, detail: SHIP_LABEL[next], location: DEMO_PLACES[next] });
  }
  function simulateAll() {
    const rows = q("SELECT id FROM orders WHERE carrier LIKE 'JSB Express%' AND status IN ('paid','packed','shipped')").all();
    for (const r of rows) advanceDemoShipment(r.id);
  }

  // ---------- withdrawals ----------
  const payoutProviders = {
    // โหมดทดลองสำเร็จทันที; ต่อธนาคาร/PromptPay payout จริงโดยเพิ่ม provider ที่นี่
    demo: { async send(w) { return { ok: true, ref: `DEMO-${w.id}-${randomBytes(3).toString('hex')}` }; } },
  };
  function requestWithdrawal(user, input) {
    const s = settings();
    const amount = Number(input.amount);
    if (!Number.isInteger(amount) || amount <= 0) throw fail(400, 'จำนวนเงินไม่ถูกต้อง');
    if (amount < s.withdraw_min) throw fail(400, `ถอนขั้นต่ำ ฿${s.withdraw_min / 100}`);
    const method = input.method === 'bank' ? 'bank' : 'promptpay';
    const info = { promptpay: null, bank: null, account: null, holder: null };
    if (method === 'promptpay') {
      const pp = String(input.promptpay || '').replace(/[\s-]/g, '');
      if (!/^(0\d{9}|\d{13})$/.test(pp)) throw fail(400, 'พร้อมเพย์ต้องเป็นเบอร์โทร 10 หลัก หรือเลขบัตรประชาชน 13 หลัก');
      info.promptpay = pp;
      info.holder = String(input.holder || '').trim().slice(0, 80) || user.name;
    } else {
      info.bank = String(input.bank || '').trim().slice(0, 40);
      info.account = String(input.account || '').replace(/[\s-]/g, '');
      info.holder = String(input.holder || '').trim().slice(0, 80);
      if (!info.bank || !/^\d{10,15}$/.test(info.account) || !info.holder) throw fail(400, 'กรอกธนาคาร เลขบัญชี (10–15 หลัก) และชื่อบัญชีให้ครบ');
    }
    const w = run(() => {
      if (balance(user.id) < amount) throw fail(409, 'ยอดเงินในกระเป๋าไม่พอ');
      const fee = s.withdraw_fee;
      if (amount <= fee) throw fail(400, 'ยอดถอนต้องมากกว่าค่าธรรมเนียม');
      const r = q('INSERT INTO withdrawals(user_id,amount,fee,net,method,promptpay,bank,account,holder,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
        .run(user.id, amount, fee, amount - fee, method, info.promptpay, info.bank, info.account, info.holder, now());
      addTx(user.id, 'withdraw', -amount, null, `W${r.lastInsertRowid}`, `ถอนเงิน (หักค่าธรรมเนียม ฿${fee / 100})`);
      q('UPDATE users SET payout_method=?, payout_promptpay=?, payout_bank=?, payout_account=?, payout_holder=? WHERE id=?')
        .run(method, info.promptpay, info.bank, info.account, info.holder, user.id);
      emit('admin', 'withdrawal', { id: r.lastInsertRowid, amount });
      return q('SELECT * FROM withdrawals WHERE id=?').get(r.lastInsertRowid);
    });
    return w;
  }
  async function autoPayout(w) {
    const prov = payoutProviders[env.PAYOUT_PROVIDER || 'demo'];
    if (!prov) return w;
    try {
      const r = await prov.send(w);
      if (r.ok) return markWithdrawalPaid(w.id, r.ref, 'โอนอัตโนมัติ');
    } catch (e) { console.error('[payout] failed', e.message); }
    return w; // ล้มเหลว → ค้างรอแอดมินจัดการ
  }
  function markWithdrawalPaid(id, ref, note) {
    return run(() => {
      const w = q('SELECT * FROM withdrawals WHERE id=?').get(id);
      if (!w) throw fail(404, 'ไม่พบรายการถอน');
      if (w.status !== 'pending') throw fail(409, 'รายการนี้จัดการแล้ว');
      q("UPDATE withdrawals SET status='paid', txn_ref=?, admin_note=?, processed_at=? WHERE id=?").run(ref || null, note || null, now(), id);
      emit(`user:${w.user_id}`, 'withdrawal', { id, status: 'paid' });
      return q('SELECT * FROM withdrawals WHERE id=?').get(id);
    });
  }
  function rejectWithdrawal(id, note) {
    return run(() => {
      const w = q('SELECT * FROM withdrawals WHERE id=?').get(id);
      if (!w) throw fail(404, 'ไม่พบรายการถอน');
      if (w.status !== 'pending') throw fail(409, 'รายการนี้จัดการแล้ว');
      q("UPDATE withdrawals SET status='rejected', admin_note=?, processed_at=? WHERE id=?").run(note || null, now(), id);
      addTx(w.user_id, 'withdraw_refund', w.amount, null, `W${id}`, `คืนเงินถอนที่ไม่สำเร็จ${note ? ': ' + note : ''}`);
      emit(`user:${w.user_id}`, 'withdrawal', { id, status: 'rejected' });
      return q('SELECT * FROM withdrawals WHERE id=?').get(id);
    });
  }

  // ---------- affiliate ----------
  function makeAffiliate(userId) {
    const u = q('SELECT * FROM users WHERE id=?').get(userId);
    if (u.is_affiliate) return u;
    let code;
    do { code = rnd(7); } while (q('SELECT 1 x FROM users WHERE ref_code=?').get(code));
    q('UPDATE users SET is_affiliate=1, ref_code=? WHERE id=?').run(code, userId);
    return q('SELECT * FROM users WHERE id=?').get(userId);
  }
  function trackClick(code) {
    const u = q('SELECT id FROM users WHERE ref_code=? AND is_affiliate=1').get(String(code || '').toUpperCase());
    if (!u) return;
    q('INSERT INTO ref_clicks(user_id,day,count) VALUES(?,?,1) ON CONFLICT(user_id,day) DO UPDATE SET count=count+1').run(u.id, bkkDay(now()));
  }
  const COMM_TYPES = "('commission','commission_adjust','commission_reverse')";
  function affiliateStats(userId) {
    const month = bkkMonth(now());
    const sumFor = (extra, ...args) => q(`SELECT COALESCE(SUM(amount),0) s FROM wallet_tx WHERE user_id=? AND type IN ${COMM_TYPES} ${extra}`).get(userId, ...args).s;
    const earned = sumFor('');
    const thisMonth = sumFor("AND strftime('%Y-%m', created_at/1000,'unixepoch','+7 hours')=?", month);
    const clicks = q('SELECT COALESCE(SUM(count),0) c FROM ref_clicks WHERE user_id=?').get(userId).c;
    const orders = q("SELECT COUNT(*) c, COALESCE(SUM(charged_subtotal-refunded_total),0) s FROM orders WHERE ref_user_id=? AND payment_status='paid'").get(userId);
    const recent = q(`SELECT o.order_no,o.product_name,o.qty,o.commission_amount,o.paid_at,o.status,u.name buyer FROM orders o JOIN users u ON u.id=o.user_id
      WHERE o.ref_user_id=? AND o.payment_status='paid' ORDER BY o.paid_at DESC LIMIT 20`).all(userId)
      .map((r) => ({ ...r, buyer: r.buyer.slice(0, 3) + '•••' }));
    return { earned, this_month: thisMonth, clicks, orders: orders.c, sales: orders.s, recent };
  }

  // รายงานค่าคอมรายเดือน (สำหรับเจ้าของร้านจ่ายเงิน)
  function commissionReport(month) {
    const months = q(`SELECT strftime('%Y-%m', created_at/1000,'unixepoch','+7 hours') m, SUM(amount) total, COUNT(DISTINCT user_id) affiliates,
      COUNT(DISTINCT CASE WHEN type='commission' THEN order_id END) orders FROM wallet_tx WHERE type IN ${COMM_TYPES} GROUP BY m ORDER BY m DESC LIMIT 24`).all();
    const m = month && /^\d{4}-\d{2}$/.test(month) ? month : (months[0]?.m || bkkMonth(now()));
    const rows = q(`SELECT u.id, u.name, u.phone, u.ref_code, SUM(w.amount) earned, COUNT(DISTINCT CASE WHEN w.type='commission' THEN w.order_id END) orders
      FROM wallet_tx w JOIN users u ON u.id=w.user_id WHERE w.type IN ${COMM_TYPES} AND strftime('%Y-%m', w.created_at/1000,'unixepoch','+7 hours')=?
      GROUP BY u.id ORDER BY earned DESC`).all(m).map((r) => ({ ...r, balance: balance(r.id) }));
    return { months, month: m, total: rows.reduce((a, r) => a + r.earned, 0), rows };
  }

  // ---------- admin ----------
  function adminSummary() {
    const t = now();
    const today = bkkDay(t);
    const month = bkkMonth(t);
    const paidToday = q("SELECT COUNT(*) c, COALESCE(SUM(total-refunded_total),0) s FROM orders WHERE payment_status='paid' AND strftime('%Y-%m-%d', paid_at/1000,'unixepoch','+7 hours')=?").get(today);
    const paidMonth = q("SELECT COUNT(*) c, COALESCE(SUM(total-refunded_total),0) s FROM orders WHERE payment_status='paid' AND strftime('%Y-%m', paid_at/1000,'unixepoch','+7 hours')=?").get(month);
    const comm = q(`SELECT COALESCE(SUM(amount),0) s FROM wallet_tx WHERE type IN ${COMM_TYPES} AND strftime('%Y-%m', created_at/1000,'unixepoch','+7 hours')=?`).get(month).s;
    const commAll = q(`SELECT COALESCE(SUM(amount),0) s FROM wallet_tx WHERE type IN ${COMM_TYPES}`).get().s;
    const wd = q("SELECT COUNT(*) c, COALESCE(SUM(net),0) s FROM withdrawals WHERE status='pending'").get();
    const owed = q("SELECT COALESCE(SUM(b),0) s FROM (SELECT SUM(amount) b FROM wallet_tx GROUP BY user_id HAVING SUM(amount)>0)").get().s;
    const s = settings();
    const profitSql = `SELECT COUNT(*) c, COALESCE(SUM((total-refunded_total) - unit_cost*qty - commission_amount - CAST(ROUND((total-refunded_total)*${s.payment_fee_bp}/10000.0) AS INTEGER) - ship_cost_est),0) p
      FROM orders WHERE payment_status='paid' AND status!='cancelled' AND unit_cost>0 AND strftime('%Y-%m', paid_at/1000,'unixepoch','+7 hours')=?`;
    const profitMonth = q(profitSql).get(month);
    const toShip = q("SELECT COUNT(*) c FROM orders WHERE status IN ('paid','packed')").get().c;
    const series = q("SELECT strftime('%Y-%m-%d', paid_at/1000,'unixepoch','+7 hours') d, COUNT(*) c, SUM(total-refunded_total) s FROM orders WHERE payment_status='paid' AND paid_at>=? GROUP BY d").all(t - 14 * 86400e3);
    const byDay = Object.fromEntries(series.map((r) => [r.d, r]));
    const days = [];
    for (let i = 13; i >= 0; i--) { const d = bkkDay(t - i * 86400e3); days.push({ day: d, orders: byDay[d]?.c || 0, revenue: byDay[d]?.s || 0 }); }
    return {
      today: { orders: paidToday.c, revenue: paidToday.s }, month: { orders: paidMonth.c, revenue: paidMonth.s, commission: comm, profit: profitMonth.p, profit_orders: profitMonth.c },
      commission_all: commAll, to_ship: toShip, pending_withdrawals: { count: wd.c, net: wd.s }, wallet_liability: owed,
      users: q("SELECT COUNT(*) c FROM users WHERE role='customer'").get().c, affiliates: q('SELECT COUNT(*) c FROM users WHERE is_affiliate=1').get().c,
      low_stock: q('SELECT id,name,stock FROM products WHERE active=1 AND stock<=30 ORDER BY stock').all(),
      open_groups: q("SELECT COUNT(*) c FROM groups WHERE status='open'").get().c,
      leads: q('SELECT COUNT(*) c FROM leads').get().c,
      days,
    };
  }

  return {
    q, now, run, flush, emit, settings, saveSettings, adminProductView, addTx, balance, productView, groupView, expireStale,
    orderView, createOrder, markPaid, cancelOrder, createShipment, applyShipmentEvent, advanceDemoShipment, simulateAll,
    requestWithdrawal, autoPayout, markWithdrawalPaid, rejectWithdrawal, makeAffiliate, trackClick, affiliateStats,
    commissionReport, adminSummary, rebalanceGroup,
  };
}
