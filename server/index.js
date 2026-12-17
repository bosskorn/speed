import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomBytes } from 'node:crypto';
import { openDb, seed } from './db.js';
import { Hub, HttpError, parseCookies, NO_RESPONSE } from './lib.js';
import { createServices } from './services.js';
import { buildRouter } from './routes.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env };
if (!env.WEBHOOK_SECRET && env.DEMO_MODE !== '0') {
  env.WEBHOOK_SECRET = randomBytes(16).toString('hex');
  console.log(`[JSB] โหมดทดลอง: WEBHOOK_SECRET ชั่วคราว = ${env.WEBHOOK_SECRET}`);
}

export function createApp(opts = {}) {
  const e = { ...env, ...opts };
  const db = openDb(e.DB_FILE || path.join(root, 'data', 'jsb.db'));
  seed(db, e);
  const hub = new Hub();
  const S = createServices(db, hub, e);
  const router = buildRouter(S, hub, e);
  const dist = path.join(root, 'web', 'dist');
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
  const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

  function sendJson(res, status, data) {
    const body = JSON.stringify(data);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
  }
  function readBody(req) {
    return new Promise((resolve, reject) => {
      const chunks = []; let n = 0;
      req.on('data', (c) => { n += c.length; if (n > 200_000) { reject(new HttpError(413, 'ข้อมูลใหญ่เกินไป')); req.destroy(); } else chunks.push(c); });
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      req.on('error', reject);
    });
  }
  function serveStatic(req, res, pathname) {
    if (!fs.existsSync(dist)) { res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('ยังไม่ได้ build หน้าเว็บ: รัน  cd web && npm install && npm run build'); }
    let file = path.join(dist, path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, ''));
    if (!file.startsWith(dist)) { res.writeHead(403); return res.end(); }
    const isAsset = fs.existsSync(file) && fs.statSync(file).isFile();
    if (!isAsset) {
      if (path.extname(pathname)) { res.writeHead(404); return res.end('Not found'); }
      file = path.join(dist, 'index.html'); // SPA fallback
    }
    const ext = path.extname(file);
    const hashed = /\/assets\//.test(file);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache' });
    fs.createReadStream(file).pipe(res);
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy', CSP);
    const url = new URL(req.url, 'http://x');
    const ip = (e.TRUST_PROXY === '1' && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?';
    try {
      if (!url.pathname.startsWith('/api/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
        return serveStatic(req, res, url.pathname);
      }
      const m = router.match(req.method, url.pathname);
      if (!m) return sendJson(res, 404, { error: 'ไม่พบ API' });
      // session
      let user = null;
      const sid = parseCookies(req).sid;
      if (sid) {
        const row = S.q('SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?').get(createHash('sha256').update(sid).digest('hex'));
        if (row && row.expires_at > Date.now()) user = row;
      }
      const { auth } = m.route.opts;
      if (auth && !user) return sendJson(res, 401, { error: 'กรุณาเข้าสู่ระบบ' });
      if (auth === 'admin' && user.role !== 'admin') return sendJson(res, 403, { error: 'สำหรับแอดมินเท่านั้น' });
      let body = {}, raw = '';
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        // บังคับ JSON เพื่อกัน CSRF จากฟอร์มข้ามเว็บ
        if (!/^application\/json/i.test(req.headers['content-type'] || '')) return sendJson(res, 415, { error: 'ต้องส่งเป็น application/json' });
        raw = await readBody(req);
        try { body = raw ? JSON.parse(raw) : {}; } catch { return sendJson(res, 400, { error: 'JSON ไม่ถูกต้อง' }); }
        if (body === null || typeof body !== 'object' || Array.isArray(body)) body = {};
      }
      const out = await m.route.handler({ req, res, ip, params: m.params, query: Object.fromEntries(url.searchParams), body, raw, user });
      if (out === NO_RESPONSE) return;
      S.flush();
      sendJson(res, 200, out);
    } catch (err) {
      if (err instanceof HttpError) return res.headersSent ? res.end() : sendJson(res, err.status, { error: err.message });
      console.error('[error]', req.method, req.url, err);
      if (!res.headersSent) sendJson(res, 500, { error: 'เกิดข้อผิดพลาดภายในระบบ' });
    }
  });

  const timers = [setInterval(() => { try { S.expireStale(); } catch (x) { console.error(x); } }, 30e3)];
  if (Number(e.SHIPPING_SIM_SECONDS) > 0) timers.push(setInterval(() => { try { S.simulateAll(); } catch (x) { console.error(x); } }, Number(e.SHIPPING_SIM_SECONDS) * 1000));
  timers.forEach((t) => t.unref());
  return { server, db, S, close: () => new Promise((r) => { timers.forEach(clearInterval); server.closeAllConnections?.(); server.close(() => { db.close(); r(); }); }) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = createApp({ SHIPPING_SIM_SECONDS: env.SHIPPING_SIM_SECONDS ?? (env.DEMO_MODE === '0' ? '0' : '25') });
  const port = Number(env.PORT || 3000);
  app.server.listen(port, () => console.log(`[JSB] เปิดที่ http://localhost:${port}  (${env.DEMO_MODE === '0' ? 'PRODUCTION' : 'โหมดทดลอง'})`));
}
