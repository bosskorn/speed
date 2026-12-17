import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Router, fail, hashPassword, verifyPassword, rateLimit, str, THAI_PHONE, NO_RESPONSE, maskName } from './lib.js';
import { validateTiers, SHIP_LABEL, parseTiers, bkkMonth, marginTable } from './services.js';

const sha = (s) => createHash('sha256').update(s).digest('hex');
const SHAPES = ['pouch', 'jar', 'wrap', 'box'];
const COLOR = /^#[0-9a-f]{6}$/i;

export function buildRouter(S, hub, env) {
  const r = new Router();
  const demo = env.DEMO_MODE !== '0';
  const U = { auth: 'user' };
  const A = { auth: 'admin' };

  const userView = (u) => ({
    id: u.id, name: u.name, phone: u.phone, role: u.role, is_affiliate: !!u.is_affiliate, ref_code: u.ref_code,
    payout: { method: u.payout_method, promptpay: u.payout_promptpay, bank: u.payout_bank, account: u.payout_account, holder: u.payout_holder },
    balance: S.balance(u.id),
  });
  function startSession(res, userId) {
    const token = randomBytes(32).toString('base64url');
    const exp = Date.now() + 30 * 86400e3;
    S.q('INSERT INTO sessions(token,user_id,expires_at) VALUES(?,?,?)').run(sha(token), userId, exp);
    const secure = env.COOKIE_SECURE === '1' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 86400}${secure}`);
  }
  const ownOrder = (ctx, no) => {
    const o = S.q('SELECT * FROM orders WHERE order_no=?').get(no);
    if (!o) throw fail(404, 'ไม่พบออเดอร์');
    const phoneOk = ctx.query.phone && String(ctx.query.phone) === o.ship_phone;
    if (!(ctx.user && (ctx.user.id === o.user_id || ctx.user.role === 'admin')) && !phoneOk) throw fail(403, 'ไม่มีสิทธิ์ดูออเดอร์นี้');
    return o;
  };

  // ---------- public ----------
  r.get('/api/config', () => {
    const s = S.settings();
    return { store_name: s.store_name, shipping_fee: s.shipping_fee, free_shipping_over: s.free_shipping_over, withdraw_fee: s.withdraw_fee,
      withdraw_min: s.withdraw_min, group_hours: s.group_hours, max_qty: s.max_qty, demo, ship_labels: SHIP_LABEL };
  });
  r.get('/api/products', () => S.q('SELECT * FROM products WHERE active=1 ORDER BY sort,id').all().map(S.productView));
  r.get('/api/products/:slug', ({ params }) => {
    S.expireStale();
    const p = S.q('SELECT * FROM products WHERE slug=? AND active=1').get(params.slug);
    if (!p) throw fail(404, 'ไม่พบสินค้า');
    const groups = S.q("SELECT g.*, u.name creator FROM groups g JOIN users u ON u.id=g.creator_id WHERE g.product_id=? AND g.status='open' AND g.expires_at>? ORDER BY g.size DESC, g.expires_at LIMIT 6")
      .all(p.id, Date.now()).map((g) => ({ code: g.code, size: g.size, expires_at: g.expires_at, creator: maskName(g.creator) }));
    return { product: S.productView(p), open_groups: groups };
  });
  r.get('/api/groups/:code', ({ params }) => {
    S.expireStale();
    const g = S.q('SELECT * FROM groups WHERE code=?').get(params.code.toUpperCase());
    if (!g || g.status === 'pending') throw fail(404, 'ไม่พบกลุ่มนี้');
    return S.groupView(g);
  });
  r.get('/api/groups/:code/stream', ({ params, res }) => { hub.subscribe(`group:${params.code.toUpperCase()}`, res); return NO_RESPONSE; });
  r.post('/api/track/click', ({ body }) => { S.trackClick(body.ref); return { ok: true }; });
  r.post('/api/oem', ({ body, ip }) => {
    rateLimit(`oem:${ip}`, 5, 3600e3);
    const phone = str(body.phone, { min: 9, max: 12, name: 'เบอร์โทร' });
    if (!THAI_PHONE.test(phone)) throw fail(400, 'เบอร์โทรไม่ถูกต้อง');
    S.q('INSERT INTO leads(name,phone,company,quantity,message,created_at) VALUES(?,?,?,?,?,?)').run(
      str(body.name, { min: 2, max: 80, name: 'ชื่อ' }), phone, str(body.company, { max: 100 }), str(body.quantity, { max: 60 }), str(body.message, { max: 1000 }), Date.now());
    S.emit('admin', 'lead', {}); S.flush();
    return { ok: true };
  });
  r.get('/api/track', ({ query }) => {
    const o = S.q('SELECT * FROM orders WHERE order_no=?').get(String(query.order_no || '').toUpperCase());
    if (!o || String(query.phone || '') !== o.ship_phone) throw fail(404, 'ไม่พบออเดอร์ หรือเบอร์โทรไม่ตรง');
    return S.orderView(o, { events: true });
  });

  // ---------- auth ----------
  r.post('/api/auth/register', ({ body, res, ip }) => {
    rateLimit(`reg:${ip}`, 10, 3600e3);
    const name = str(body.name, { min: 2, max: 60, name: 'ชื่อ' });
    const phone = str(body.phone, { min: 9, max: 10, name: 'เบอร์โทร' });
    if (!THAI_PHONE.test(phone)) throw fail(400, 'เบอร์โทรไม่ถูกต้อง');
    const pw = str(body.password, { min: 8, max: 100, name: 'รหัสผ่านอย่างน้อย 8 ตัวอักษร' });
    if (S.q('SELECT 1 x FROM users WHERE phone=?').get(phone)) throw fail(409, 'เบอร์นี้สมัครไว้แล้ว กรุณาเข้าสู่ระบบ');
    const ref = body.ref ? S.q('SELECT id FROM users WHERE ref_code=? AND is_affiliate=1').get(String(body.ref).toUpperCase()) : null;
    const id = S.q('INSERT INTO users(name,phone,password_hash,referred_by,created_at) VALUES(?,?,?,?,?)').run(name, phone, hashPassword(pw), ref ? ref.id : null, Date.now()).lastInsertRowid;
    startSession(res, id);
    return { user: userView(S.q('SELECT * FROM users WHERE id=?').get(id)) };
  });
  r.post('/api/auth/login', ({ body, res, ip }) => {
    const phone = String(body.phone || '').trim();
    rateLimit(`login:${ip}:${phone}`, 10, 600e3);
    const u = S.q('SELECT * FROM users WHERE phone=?').get(phone);
    if (!u || !verifyPassword(String(body.password || ''), u.password_hash)) throw fail(401, 'เบอร์โทรหรือรหัสผ่านไม่ถูกต้อง');
    startSession(res, u.id);
    return { user: userView(u) };
  });
  r.post('/api/auth/logout', ({ req, res }) => {
    const m = /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie || '');
    if (m) S.q('DELETE FROM sessions WHERE token=?').run(sha(decodeURIComponent(m[1])));
    res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
    return { ok: true };
  });
  r.get('/api/me', ({ user }) => ({ user: user ? userView(user) : null }));

  // ---------- orders ----------
  r.post('/api/orders', ({ body, user }) => {
    const input = {
      product_id: body.product_id, qty: body.qty, mode: body.mode, group_code: body.group_code, ref: body.ref ? String(body.ref).slice(0, 12) : null,
      ship_name: str(body.ship_name, { min: 2, max: 80, name: 'ชื่อผู้รับ' }),
      ship_phone: str(body.ship_phone, { min: 9, max: 10, name: 'เบอร์ผู้รับ' }),
      ship_address: str(body.ship_address, { min: 10, max: 300, name: 'ที่อยู่จัดส่ง (ให้ครบถ้วน)' }),
      note: str(body.note, { max: 200 }),
    };
    if (!THAI_PHONE.test(input.ship_phone)) throw fail(400, 'เบอร์ผู้รับไม่ถูกต้อง');
    return S.orderView(S.createOrder(user, input), { events: true });
  }, U);
  r.get('/api/orders', ({ user }) => S.q('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 100').all(user.id).map((o) => S.orderView(o)), U);
  r.get('/api/orders/:no', (ctx) => { S.expireStale(); return S.orderView(ownOrder(ctx, ctx.params.no), { events: true }); });
  r.post('/api/orders/:no/cancel', (ctx) => {
    const o = ownOrder(ctx, ctx.params.no);
    if (o.user_id !== ctx.user?.id) throw fail(403, 'ไม่มีสิทธิ์');
    if (o.status !== 'pending_payment') throw fail(409, 'ยกเลิกได้เฉพาะออเดอร์ที่ยังไม่ชำระเงิน');
    return S.orderView(S.cancelOrder(o.id, 'ลูกค้ายกเลิก'));
  }, U);
  r.post('/api/orders/:no/demo-pay', (ctx) => {
    if (!demo) throw fail(404, 'ไม่พบ');
    const o = ownOrder(ctx, ctx.params.no);
    if (o.user_id !== ctx.user?.id) throw fail(403, 'ไม่มีสิทธิ์');
    if (o.status === 'cancelled') throw fail(409, 'ออเดอร์ถูกยกเลิกแล้ว');
    return S.orderView(S.markPaid(o.id, `DEMO-${Date.now()}`), { events: true });
  }, U);
  r.get('/api/orders/:no/stream', (ctx) => { ownOrder(ctx, ctx.params.no); hub.subscribe(`order:${ctx.params.no}`, ctx.res); return NO_RESPONSE; });
  r.get('/api/stream', ({ user, res }) => { hub.subscribe(`user:${user.id}`, res); return NO_RESPONSE; }, U);

  // ---------- affiliate & wallet ----------
  r.post('/api/affiliate/join', ({ user }) => ({ user: userView(S.makeAffiliate(user.id)) }), U);
  r.get('/api/affiliate/stats', ({ user }) => {
    if (!user.is_affiliate) throw fail(403, 'ยังไม่ได้สมัครเป็นนายหน้า');
    return { ...S.affiliateStats(user.id), ref_code: user.ref_code, balance: S.balance(user.id) };
  }, U);
  r.get('/api/wallet', ({ user }) => {
    const s = S.settings();
    return {
      balance: S.balance(user.id), fee: s.withdraw_fee, min: s.withdraw_min, auto: !!s.auto_payout,
      txs: S.q('SELECT id,type,amount,ref,note,created_at FROM wallet_tx WHERE user_id=? ORDER BY id DESC LIMIT 100').all(user.id),
      withdrawals: S.q('SELECT id,amount,fee,net,method,promptpay,bank,account,status,admin_note,txn_ref,created_at,processed_at FROM withdrawals WHERE user_id=? ORDER BY id DESC LIMIT 50').all(user.id),
      payout: userView(user).payout,
    };
  }, U);
  r.post('/api/wallet/withdraw', async ({ user, body, ip }) => {
    rateLimit(`wd:${user.id}`, 10, 3600e3);
    let w = S.requestWithdrawal(user, body);
    if (S.settings().auto_payout) w = await S.autoPayout(w);
    return { withdrawal: w, balance: S.balance(user.id) };
  }, U);

  // ---------- webhooks (ลงลายมือชื่อ HMAC-SHA256 ใน header x-signature) ----------
  function verifySig(ctx) {
    if (!env.WEBHOOK_SECRET) throw fail(503, 'ยังไม่ได้ตั้งค่า WEBHOOK_SECRET');
    const sig = String(ctx.req.headers['x-signature'] || '');
    const exp = createHmac('sha256', env.WEBHOOK_SECRET).update(ctx.raw).digest('hex');
    const a = Buffer.from(sig), b = Buffer.from(exp);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw fail(401, 'ลายเซ็นไม่ถูกต้อง');
  }
  r.post('/api/webhooks/payment', (ctx) => {
    verifySig(ctx);
    const o = S.q('SELECT id FROM orders WHERE order_no=?').get(String(ctx.body.order_no || ''));
    if (!o) throw fail(404, 'ไม่พบออเดอร์');
    if (ctx.body.status === 'paid') S.markPaid(o.id, String(ctx.body.txn_ref || 'gateway').slice(0, 80));
    return { ok: true };
  });
  r.post('/api/webhooks/shipping', (ctx) => { verifySig(ctx); S.applyShipmentEvent(ctx.body); return { ok: true }; });

  // ---------- admin ----------
  r.get('/api/admin/stream', ({ res }) => { hub.subscribe('admin', res); return NO_RESPONSE; }, A);
  r.get('/api/admin/summary', () => { S.expireStale(); return S.adminSummary(); }, A);
  r.get('/api/admin/orders', ({ query }) => {
    S.expireStale();
    const where = [], args = [];
    if (query.status) { where.push('o.status=?'); args.push(String(query.status)); }
    if (query.q) { where.push('(o.order_no LIKE ? OR o.ship_name LIKE ? OR o.ship_phone LIKE ? OR o.tracking_no LIKE ?)'); const k = `%${String(query.q).slice(0, 40)}%`; args.push(k, k, k, k); }
    const rows = S.q(`SELECT o.* FROM orders o ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY o.id DESC LIMIT 200`).all(...args);
    return rows.map((o) => S.orderView(o, { admin: true }));
  }, A);
  r.get('/api/admin/orders/:no', ({ params }) => {
    const o = S.q('SELECT * FROM orders WHERE order_no=?').get(params.no);
    if (!o) throw fail(404, 'ไม่พบออเดอร์');
    return S.orderView(o, { admin: true, events: true });
  }, A);
  r.post('/api/admin/orders/:no/pack', ({ params }) => {
    const o = S.q('SELECT * FROM orders WHERE order_no=?').get(params.no);
    if (!o || o.status !== 'paid') throw fail(409, 'แพ็กได้เฉพาะออเดอร์ที่ชำระแล้ว');
    S.q("UPDATE orders SET status='packed' WHERE id=?").run(o.id);
    S.q('INSERT INTO shipment_events(order_id,status,detail,created_at) VALUES(?,?,?,?)').run(o.id, 'packed', 'โรงงานแพ็กสินค้าเรียบร้อย รอขนส่งเข้ารับ', Date.now());
    S.emit(`order:${o.order_no}`, 'order', { order_no: o.order_no, status: 'packed' }); S.flush();
    return S.orderView(S.q('SELECT * FROM orders WHERE id=?').get(o.id), { admin: true, events: true });
  }, A);
  r.post('/api/admin/orders/:no/cancel', ({ params, body }) => {
    const o = S.q('SELECT * FROM orders WHERE order_no=?').get(params.no);
    if (!o) throw fail(404, 'ไม่พบออเดอร์');
    return S.orderView(S.cancelOrder(o.id, str(body.reason, { max: 100 }) || 'แอดมินยกเลิก'), { admin: true, events: true });
  }, A);
  r.post('/api/admin/orders/:no/simulate', ({ params }) => {
    if (!demo) throw fail(404, 'ไม่พบ');
    const o = S.q('SELECT * FROM orders WHERE order_no=?').get(params.no);
    if (!o) throw fail(404, 'ไม่พบออเดอร์');
    S.advanceDemoShipment(o.id);
    return S.orderView(S.q('SELECT * FROM orders WHERE id=?').get(o.id), { admin: true, events: true });
  }, A);

  const PRODUCT_FIELDS = ['slug', 'name', 'flavor', 'tagline', 'description', 'weight_g', 'price', 'tiers', 'stock', 'active', 'color1', 'color2', 'shape', 'commission_rate', 'sort', 'category', 'cost', 'ship_cost', 'unit'];
  function productInput(b) {
    const tiers = validateTiers(b.tiers);
    const rate = Number(b.commission_rate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) throw fail(400, 'ค่าคอมต้องอยู่ระหว่าง 0–50%');
    const slug = str(b.slug, { min: 2, max: 60, name: 'slug' }).toLowerCase();
    if (!/^[a-z0-9-]+$/.test(slug)) throw fail(400, 'slug ใช้ได้เฉพาะ a-z 0-9 และ -');
    if (!COLOR.test(b.color1 || '') || !COLOR.test(b.color2 || '')) throw fail(400, 'สีต้องเป็นรูปแบบ #rrggbb');
    if (!SHAPES.includes(b.shape)) throw fail(400, 'รูปทรงบรรจุภัณฑ์ไม่ถูกต้อง');
    const category = ['lollipop', 'candy', 'sour-candy', ''].includes(b.category || '') ? (b.category || null) : null;
    const stock = Number(b.stock), weight = Number(b.weight_g);
    if (!Number.isInteger(stock) || stock < 0) throw fail(400, 'สต็อกไม่ถูกต้อง');
    if (!Number.isInteger(weight) || weight < 1) throw fail(400, 'น้ำหนักไม่ถูกต้อง');
    const cost = Number(b.cost || 0), shipCost = Number(b.ship_cost || 0);
    if (!Number.isInteger(cost) || cost < 0 || !Number.isInteger(shipCost) || shipCost < 0) throw fail(400, 'ต้นทุนหรือค่าส่งไม่ถูกต้อง');
    // กันขาดทุน: ถ้าระบุต้นทุน ทุกขั้นราคา × ทุกจำนวนที่ซื้อได้ ต้องเหลือกำไรไม่ต่ำกว่าเกณฑ์
    if (cost > 0) {
      const s = S.settings();
      const m = marginTable({ tiers, cost, shipCost, rate }, s);
      if (!m.ok) {
        const w = m.worst;
        throw fail(400, `ราคานี้เสี่ยงขาดทุน: ขั้น ${w.people} คน ซื้อ ${w.qty} ${str(b.unit, { max: 10 }) || 'ชิ้น'} เหลือกำไร ${(w.profit / 100).toFixed(2)} บาท/ออเดอร์ (ขั้นต่ำที่ตั้งไว้ ${(s.min_profit / 100).toFixed(2)} บาท) — ลดค่าคอม ปรับขั้นราคา หรือปรับเกณฑ์ส่งฟรี`);
      }
    }
    return {
      slug, name: str(b.name, { min: 2, max: 100, name: 'ชื่อสินค้า' }), flavor: str(b.flavor, { max: 60 }), tagline: str(b.tagline, { max: 120 }), description: str(b.description, { max: 2000 }),
      weight_g: weight, price: tiers[0].price, tiers: JSON.stringify(tiers), stock, active: b.active === false || b.active === 0 ? 0 : 1, color1: b.color1, color2: b.color2, shape: b.shape,
      commission_rate: rate, sort: Number(b.sort) || 0, category, cost, ship_cost: shipCost, unit: str(b.unit, { max: 10 }) || 'ชิ้น',
    };
  }
  r.get('/api/admin/products', () => S.q('SELECT * FROM products ORDER BY sort,id').all().map(S.adminProductView), A);
  // พรีวิวกำไรตามราคาที่กำลังแก้ (ใช้สูตรเดียวกับตัวกันขาดทุน)
  r.post('/api/admin/products/margin', ({ body }) => {
    const tiers = validateTiers(body.tiers);
    const s = S.settings();
    const m = marginTable({ tiers, cost: Number(body.cost) || 0, shipCost: Number(body.ship_cost) || 0, rate: Number(body.commission_rate) || 0 }, s, [1, 2, 3, 5]);
    return { ...m, min_profit: s.min_profit, free_shipping_over: s.free_shipping_over, shipping_fee: s.shipping_fee, payment_fee_bp: s.payment_fee_bp };
  }, A);
  r.post('/api/admin/products', ({ body }) => {
    const v = productInput(body);
    try {
      const cols = PRODUCT_FIELDS;
      const id = S.q(`INSERT INTO products(${cols.join(',')},created_at) VALUES(${cols.map(() => '?').join(',')},?)`).run(...cols.map((c) => v[c]), Date.now()).lastInsertRowid;
      return S.adminProductView(S.q('SELECT * FROM products WHERE id=?').get(id));
    } catch (e) { if (/UNIQUE/.test(e.message)) throw fail(409, 'slug นี้ถูกใช้แล้ว'); throw e; }
  }, A);
  r.put('/api/admin/products/:id', ({ params, body }) => {
    const p = S.q('SELECT * FROM products WHERE id=?').get(Number(params.id));
    if (!p) throw fail(404, 'ไม่พบสินค้า');
    const v = productInput(body);
    try {
      S.q(`UPDATE products SET ${PRODUCT_FIELDS.map((c) => `${c}=?`).join(',')} WHERE id=?`).run(...PRODUCT_FIELDS.map((c) => v[c]), p.id);
    } catch (e) { if (/UNIQUE/.test(e.message)) throw fail(409, 'slug นี้ถูกใช้แล้ว'); throw e; }
    return S.adminProductView(S.q('SELECT * FROM products WHERE id=?').get(p.id));
  }, A);

  r.get('/api/admin/affiliates', () => S.q(`SELECT u.id,u.name,u.phone,u.ref_code,u.created_at FROM users u WHERE u.is_affiliate=1 ORDER BY u.id DESC`).all().map((u) => {
    const st = S.affiliateStats(u.id);
    return { ...u, balance: S.balance(u.id), earned: st.earned, this_month: st.this_month, clicks: st.clicks, orders: st.orders, sales: st.sales };
  }), A);
  r.get('/api/admin/commissions', ({ query }) => S.commissionReport(String(query.month || '')), A);
  r.get('/api/admin/commissions.csv', ({ query, res }) => {
    const rep = S.commissionReport(String(query.month || ''));
    const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
    const lines = [['เดือน', 'ชื่อ', 'โทร', 'รหัสนายหน้า', 'จำนวนออเดอร์', 'ค่าคอม(บาท)', 'ยอดคงเหลือในกระเป๋า(บาท)'].map(cell).join(',')];
    for (const x of rep.rows) lines.push([rep.month, x.name, x.phone, x.ref_code, x.orders, (x.earned / 100).toFixed(2), (x.balance / 100).toFixed(2)].map(cell).join(','));
    lines.push(['รวม', '', '', '', '', (rep.total / 100).toFixed(2), ''].map(cell).join(','));
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="commission-${rep.month}.csv"` });
    res.end('\ufeff' + lines.join('\n'));
    return NO_RESPONSE;
  }, A);
  r.get('/api/admin/withdrawals', ({ query }) => {
    const st = ['pending', 'paid', 'rejected'].includes(query.status) ? query.status : null;
    return S.q(`SELECT w.*, u.name user_name, u.phone user_phone FROM withdrawals w JOIN users u ON u.id=w.user_id ${st ? 'WHERE w.status=?' : ''} ORDER BY w.id DESC LIMIT 200`).all(...(st ? [st] : []));
  }, A);
  r.post('/api/admin/withdrawals/:id/pay', ({ params, body }) => S.markWithdrawalPaid(Number(params.id), str(body.ref, { max: 80 }), str(body.note, { max: 200 })), A);
  r.post('/api/admin/withdrawals/:id/reject', ({ params, body }) => S.rejectWithdrawal(Number(params.id), str(body.note, { max: 200 })), A);
  r.get('/api/admin/leads', () => S.q('SELECT * FROM leads ORDER BY id DESC LIMIT 200').all(), A);
  r.get('/api/admin/settings', () => S.settings(), A);
  r.put('/api/admin/settings', ({ body }) => S.saveSettings(body), A);
  return r;
}
