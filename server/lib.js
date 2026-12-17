// ยูทิลิตี้พื้นฐาน: error, รหัสผ่าน, router, SSE hub, rate limit, transaction
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => new HttpError(status, message);

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const h = scryptSync(pw, salt, 64);
  return `s1$${salt.toString('hex')}$${h.toString('hex')}`;
}
export function verifyPassword(pw, stored) {
  const [v, s, h] = String(stored).split('$');
  if (v !== 's1' || !s || !h) return false;
  const hh = scryptSync(pw, Buffer.from(s, 'hex'), 64);
  const hb = Buffer.from(h, 'hex');
  return hh.length === hb.length && timingSafeEqual(hh, hb);
}

// transaction (รองรับซ้อน: ชั้นนอกสุดเท่านั้นที่ BEGIN/COMMIT)
let depth = 0;
export function tx(db, fn) {
  if (depth > 0) return fn();
  depth++;
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    throw e;
  } finally { depth--; }
}

export const inTx = () => depth > 0;

export const NO_RESPONSE = Symbol('handled');

export class Router {
  routes = [];
  add(method, pattern, handler, opts = {}) {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:([a-zA-Z_]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    this.routes.push({ method, re, keys, handler, opts });
  }
  get(p, h, o) { this.add('GET', p, h, o); }
  post(p, h, o) { this.add('POST', p, h, o); }
  put(p, h, o) { this.add('PUT', p, h, o); }
  match(method, path) {
    for (const r of this.routes) {
      if (r.method !== method) continue;
      const m = r.re.exec(path);
      if (m) {
        const params = {};
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return { route: r, params };
      }
    }
    return null;
  }
}

// SSE hub สำหรับอัปเดตแบบเรียลไทม์
export class Hub {
  channels = new Map();
  subscribe(channel, res) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('retry: 3000\n\n');
    let set = this.channels.get(channel);
    if (!set) this.channels.set(channel, (set = new Set()));
    set.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 25000);
    res.on('close', () => { clearInterval(ping); set.delete(res); if (!set.size) this.channels.delete(channel); });
  }
  publish(channel, event, data = {}) {
    const set = this.channels.get(channel);
    if (!set) return;
    const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of set) res.write(msg);
  }
}

// rate limit แบบง่ายในหน่วยความจำ
const hits = new Map();
export function rateLimit(key, max, windowMs) {
  const t = Date.now();
  const arr = (hits.get(key) || []).filter((x) => t - x < windowMs);
  if (arr.length >= max) { hits.set(key, arr); throw fail(429, 'ลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่'); }
  arr.push(t); hits.set(key, arr);
}
setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (!v.some((x) => t - x < 3600e3)) hits.delete(k); }, 600e3).unref();

export function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export const THAI_PHONE = /^0\d{8,9}$/;
export function str(v, { min = 0, max = 200, name = 'ข้อมูล' } = {}) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length < min) throw fail(400, `กรุณากรอก${name}`);
  if (s.length > max) throw fail(400, `${name}ยาวเกินไป`);
  return s;
}
export function int(v, { min = 0, max = 1e9, name = 'ตัวเลข' } = {}) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw fail(400, `${name}ไม่ถูกต้อง`);
  return n;
}
export const maskName = (n) => { const s = String(n || '').trim(); return s ? s.slice(0, 3) + '•••' : '•••'; };
