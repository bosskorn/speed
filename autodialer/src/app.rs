//! สถานะของแอปและการตอบสนองต่อเหตุการณ์
use crate::{model::*, sim::Sim, view};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

/// งานที่ต้องทำต่อเมื่อฐานข้อมูลตอบกลับ
enum Then { Nothing, Batch(usize), Claim(String), Logged(String), Start }
pub struct App {
    pub demo: Store, pub real: Store, pub is_demo: bool, pub sim: Sim, pub off: i64, utc: i64, pub w: HashMap<String, i64>, pub view: String,
    pub db: String, pub files: bool, started: bool, tab: String, seq: u64, then: HashMap<u64, Then>, batch: (usize, usize),
    pub cur: Option<(String, i64)>, pub busy: bool, skip: HashSet<String>, log_doc: (String, usize), trash: Option<Parcel>,
    pub q: HashMap<String, String>, pub page: i64, pub pick: Option<usize>, raw: String, cache: HashMap<String, String>, out: Vec<Value>, ticks: u64,
}
impl App {
    pub fn new(ev: &Value) -> Self {
        let off = gi(ev, "off") * MIN; let utc = gi(ev, "now"); let day = (utc + off).div_euclid(DAY) * DAY;
        let mut demo = Store::default(); let sim = Sim::new(day, &mut demo);
        let cur = ev["cur"].as_str().and_then(|s| s.split_once('|')).map(|(s, id)| (id.to_string(), s.parse().unwrap_or(0)));
        App { demo, real: Store::default(), is_demo: ev["hint"] != "real", sim, off, utc, w: HashMap::new(), view: "live".into(), db: "wait".into(), files: false, started: false, tab: gs(ev, "tab"), seq: 0, then: HashMap::new(), batch: (0, 0),
            cur, busy: false, skip: HashSet::new(), log_doc: Default::default(), trash: None, q: HashMap::new(), page: 0, pick: None, raw: String::new(), cache: HashMap::new(), out: vec![], ticks: 0 }
    }
    pub fn s(&self) -> &Store { if self.is_demo { &self.demo } else { &self.real } }
    fn sm(&mut self) -> &mut Store { if self.is_demo { &mut self.demo } else { &mut self.real } }
    /// เวลาท้องถิ่น (โหมดตัวอย่างใช้นาฬิกาจำลอง)
    pub fn now(&self) -> i64 { if self.is_demo { self.sim.now } else { self.utc + self.off } }
    pub fn qv(&self, k: &str) -> &str { self.q.get(k).map_or("", |s| s.as_str()) }
    pub fn cmd(&mut self, v: Value) { self.out.push(v) }
    /// ส่งเฉพาะส่วนที่เปลี่ยนจากครั้งก่อน
    pub fn put(&mut self, kind: &str, id: &str, v: String) {
        let k = format!("{kind}{id}");
        if self.cache.get(&k) != Some(&v) { self.out.push(json!([kind, id, v])); self.cache.insert(k, v); }
    }
    pub fn forget(&mut self, id: &str) { self.cache.retain(|k, _| !k.contains(id)) }
    pub fn cached(&self, id: &str) -> Option<&str> { self.cache.get(&format!("html{id}")).map(|s| s.as_str()) }
    pub fn set_quiet(&mut self, id: &str, v: String) { self.cache.insert(format!("html{id}"), v); }
    pub fn toast(&mut self, m: impl Into<String>) { let m = m.into(); self.cmd(json!(["toast", m])) }
    fn toast_undo(&mut self, m: String, a: &str, id: &str) { self.cmd(json!(["toast", m, {"a": a, "id": id}])) }
    fn uid(&mut self) -> String { self.seq += 1; format!("{}{:x}{}", self.tab, self.utc, self.seq) }
    fn db(&mut self, op: &str, path: String, data: Value, then: Then) { self.seq += 1; let k = self.seq; self.then.insert(k, then); self.cmd(json!(["db", op, path, data, k])) }

    pub fn handle(&mut self, ev: &Value) -> Vec<Value> {
        if ev["now"].is_i64() { self.utc = gi(ev, "now") }
        match ev["t"].as_str().unwrap_or("") {
            "init" | "nav" => { self.view = match ev["view"].as_str() { Some(v @ ("parcels" | "report" | "script")) => v.into(), _ => "live".into() }; self.page = 0 }
            "size" => { if let Some(o) = ev["w"].as_object() { self.w = o.iter().map(|(k, v)| (k.clone(), v.as_f64().unwrap_or(0.0) as i64)).collect() } }
            "tick" => {
                self.ticks += 1;
                if self.is_demo { self.sim.step(&mut self.demo, gi(ev, "dt").min(1500) * 5) }
                if self.view != "live" && !self.ticks.is_multiple_of(if self.view == "script" { 1 << 40 } else { 8 }) { return vec![] }
            }
            "caps" => {
                self.db = gs(ev, "db"); self.files = ev["files"] == true; self.started |= ev["started"] == true;
                if self.started && ev["demo"] != true { self.to_real() } else if self.db != "ok" || ev["demo"] == true || !self.started { self.is_demo = true }
            }
            "snap" => self.snap(ev),
            "done" => self.done(ev),
            "input" => {
                let (id, v) = (gs(ev, "id"), gs(ev, "v"));
                if id == "f-raw" { self.raw = v; let m = self.summary(&import(&self.raw, "", 0)); self.cmd(json!(["text", "f-sum", m])); return std::mem::take(&mut self.out) }
                self.q.insert(id, v); self.page = 0
            }
            "submit" => self.submit(ev),
            "click" => self.click(ev),
            _ => {}
        }
        view::draw(self);
        std::mem::take(&mut self.out)
    }
    fn to_real(&mut self) {
        self.is_demo = false; self.started = true;
        self.cmd(json!(["sub"])); self.cmd(json!(["store", "local", "tt-real", "1"])); self.cmd(json!(["store", "session", "tt-demo", null]))
    }
    fn snap(&mut self, ev: &Value) {
        let off = self.off;
        let empty = vec![];
        let docs = ev["docs"].as_array().unwrap_or(&empty);
        let r = &mut self.real;
        match ev["col"].as_str().unwrap_or("") {
            "parcels" => {
                r.parcels.clear();
                for d in docs { if let Some(o) = d["data"]["rows"].as_object() { for (k, v) in o { if v["x"] != 1 { let mut p = Parcel::from(k, d["id"].as_str().unwrap_or(""), v); p.at += off; if p.ft > 0 { p.ft += off } r.parcels.push(p) } } } }
                r.parcels.sort_by(|a, b| a.at.cmp(&b.at).then_with(|| a.id.cmp(&b.id))); r.index()
            }
            "logs" => {
                r.calls.clear();
                for d in docs { if let Some(o) = d["data"]["items"].as_object() { for (k, v) in o { let mut c = Call::from(k, v); c.s += off; c.e += off; if c.a > 0 { c.a += off } if c.cb > 0 { c.cb += off } r.calls.push(c) } } }
                r.rebuild()
            }
            "nocall" => r.dnc = docs.iter().map(|d| gs(d, "id")).collect(),
            "conf" => if let Some(d) = docs.iter().find(|d| d["id"] == "main") { r.cfg = Cfg::from(&d["data"]["cfg"]) },
            _ => {}
        }
        r.ready = ev["ready"] == true;
    }
    fn done(&mut self, ev: &Value) {
        let ok = ev["ok"] == true;
        if !ok { let m = match ev["code"].as_str() { Some("quota_exceeded") => "พื้นที่เก็บข้อมูลเต็ม ลบพัสดุเก่าก่อน", Some("invalid_argument") => "บันทึกไม่ได้ บัญชีนี้อาจไม่มีสิทธิ์แก้ไข", _ => "บันทึกไม่สำเร็จ ลองอีกครั้ง" }; self.toast(m) }
        match self.then.remove(&(gi(ev, "k") as u64)) {
            Some(Then::Batch(n)) => { self.batch.0 = self.batch.0.saturating_sub(1); if !ok { self.batch.1 = 0 } if self.batch.0 == 0 && ok && self.batch.1 > 0 { self.cmd(json!(["close"])); self.toast(format!("นำเข้าแล้ว {} ชิ้น", num(n as i64))) } }
            Some(Then::Claim(id)) => { self.busy = false; if ok { if ev["got"] == true { self.set_cur(Some((id, 0))) } else { self.skip.insert(id); self.take() } } }
            Some(Then::Logged(id)) => { self.busy = false; if ok { self.db("delete", format!("claims/{id}"), Value::Null, Then::Nothing); self.set_cur(None); self.skip.insert(id); self.take(); } else { self.log_doc.1 = 0 } }
            Some(Then::Start) if ok => self.to_real(),
            _ => {}
        }
    }
    fn set_cur(&mut self, c: Option<(String, i64)>) {
        let v = c.as_ref().map(|(id, s)| format!("{s}|{id}")); self.cur = c; self.forget("h-mid"); self.forget("deskkey"); self.cmd(json!(["store", "session", "tt-cur", v]))
    }
    pub fn in_hours(&self) -> bool { let m = self.now().rem_euclid(DAY) / MIN; let c = &self.s().cfg; m >= mins(&c.open) && m < mins(&c.close) }
    fn take(&mut self) {
        if self.busy || self.is_demo { return }
        if !self.in_hours() { return self.toast("ตอนนี้อยู่นอกเวลาโทรที่ตั้งไว้") }
        let t = self.now();
        // เบอร์ที่ถึงเวลาโทรซ้ำกลับเข้าคิวได้ แม้เคยข้ามในรอบนี้
        let id = self.real.next(t, &self.skip).or_else(|| self.real.parcels.iter().find(|p| self.real.hist.contains_key(&p.id) && self.real.stage(p, t) == Stage::Wait)).map(|p| p.id.clone());
        match id { Some(id) => { self.busy = true; self.db("acquire", format!("claims/{id}"), json!({"holder": self.tab, "ttlMs": 600000}), Then::Claim(id)) } None => self.toast("ไม่มีพัสดุที่ถึงเวลาโทรแล้ว") }
    }
    /// บันทึกผลการโทรหนึ่งสาย
    fn log(&mut self, mut c: Call, then: Then) {
        c.id = self.uid();
        if self.is_demo { if c.o == "dnc" { self.demo.dnc.insert(c.p.clone()); } self.demo.note(&c); self.demo.calls.push(c); return }
        if c.o == "dnc" { self.db("set", format!("nocall/{}", c.p), json!({"at": self.utc}), Then::Nothing) }
        c.s -= self.off; c.e -= self.off; if c.a > 0 { c.a -= self.off } if c.cb > 0 { c.cb -= self.off }
        let fresh = self.log_doc.1 == 0 || self.log_doc.1 >= 700;
        if fresh { self.log_doc = (self.uid(), 0) }
        self.log_doc.1 += 1;
        let d = json!({"items": obj(vec![(c.id.clone(), c.json())])});
        self.db(if fresh { "set" } else { "update" }, format!("logs/{}", self.log_doc.0), d, then)
    }
    fn row(&mut self, p: &Parcel, patch: Value) {
        if self.is_demo { return }
        self.db("update", format!("parcels/{}", p.book), json!({"rows": obj(vec![(p.id.clone(), patch)])}), Then::Nothing)
    }
    fn finish(&mut self, id: &str, f: &str) -> bool {
        let t = if f.is_empty() { 0 } else { self.now() };
        let s = self.sm();
        let Some(i) = s.ix.get(id).copied() else { return false };
        s.parcels[i].fin = f.into(); s.parcels[i].ft = t;
        let p = s.parcels[i].clone();
        self.row(&p, json!({"f": f, "ft": if t > 0 { t - self.off } else { 0 }})); true
    }
    fn save(&mut self, list: Vec<Parcel>) {
        if self.is_demo {
            for p in list { match self.demo.ix.get(&p.id) { Some(i) => { let i = *i; self.demo.parcels[i] = p } None => { self.demo.ix.insert(p.id.clone(), self.demo.parcels.len()); self.demo.parcels.push(p) } } }
            return
        }
        let mut n: HashMap<String, usize> = HashMap::new();
        for p in &self.real.parcels { *n.entry(p.book.clone()).or_default() += 1 }
        let mut cur = n.iter().find(|x| *x.1 < 300).map(|x| x.0.clone());
        let (mut plan, mut fresh): (Vec<(String, Vec<(String, Value)>)>, HashSet<String>) = (vec![], HashSet::new());
        let total = list.len();
        for mut p in list {
            p.at -= self.off; if p.ft > 0 { p.ft -= self.off }
            let b = match self.real.get(&p.id) { Some(o) => o.book.clone(), None => {
                let c = match &cur { Some(c) if n[c] < 300 => c.clone(), _ => { let c = self.uid(); fresh.insert(c.clone()); n.insert(c.clone(), 0); cur = Some(c.clone()); c } };
                *n.get_mut(&c).unwrap() += 1; c } };
            let e = (p.id.clone(), p.json());
            match plan.iter_mut().find(|x| x.0 == b) { Some(x) => x.1.push(e), None => plan.push((b, vec![e])) }
        }
        self.batch = (plan.len(), total);
        for (b, r) in plan { let op = if fresh.contains(&b) { "set" } else { "update" }; self.db(op, format!("parcels/{b}"), json!({"rows": obj(r)}), Then::Batch(total)) }
    }
    fn summary(&self, r: &Import) -> String {
        if self.raw.trim().is_empty() { return "ยังไม่มีรายการ".into() }
        let old = r.good.iter().filter(|p| self.s().ix.contains_key(&p.id)).count();
        let mut m = format!("พร้อมนำเข้า {} ชิ้น", num(r.good.len() as i64));
        if old > 0 { m += &format!(" · มีอยู่แล้ว {} ชิ้น จะอัปเดตข้อมูล", num(old as i64)) }
        if r.masked > 0 { m += &format!(" · เบอร์ถูกปิดด้วย * {} แถว โทรไม่ได้ ใช้ไฟล์จากระบบขนส่งแทน", num(r.masked as i64)) }
        if let Some(b) = r.bad.first() { m += &format!(" · อ่านเบอร์ไม่ได้ {} แถว เช่น “{b}”", num(r.bad.len() as i64)) }
        m
    }
    fn submit(&mut self, ev: &Value) {
        let v = &ev["v"];
        match ev["form"].as_str().unwrap_or("") {
            "import" => {
                let r = import(v["f-raw"].as_str().unwrap_or(""), v["f-zone"].as_str().unwrap_or("").trim(), self.now());
                if r.good.is_empty() { return self.cmd(json!(["text", "f-sum", "ยังไม่มีแถวที่อ่านเบอร์ได้ ตรวจว่ามีเบอร์โทรเต็มอยู่ในแต่ละแถว"])) }
                let n = r.good.len();
                // ชิ้นที่มีอยู่แล้วเก็บวันที่เดิมไว้ และเปิดงานใหม่ถ้าเคยปิด
                let list = r.good.into_iter().map(|mut p| { if let Some(o) = self.s().get(&p.id) { p.at = o.at; p.fin = o.fin.clone(); p.ft = o.ft } p }).collect();
                self.raw.clear(); self.save(list);
                if self.is_demo { self.cmd(json!(["close"])); self.toast(format!("นำเข้าในโหมดตัวอย่างแล้ว {} ชิ้น", num(n as i64))) }
            }
            "many" => {
                let ids: Vec<String> = v["f-many"].as_str().unwrap_or("").split(|c: char| c.is_whitespace() || c == ',' || c == ';').map(norm_track).filter(|s| !s.is_empty()).collect();
                let f = if v["f-as"] == "ret" { "ret" } else { "ok" };
                let (mut n, mut miss) = (0, vec![]);
                for id in ids { if self.finish(&id, f) { n += 1 } else { miss.push(id) } }
                if n == 0 && miss.is_empty() { return self.cmd(json!(["text", "f-err", "ใส่เลขพัสดุอย่างน้อยหนึ่งเลข"])) }
                if !miss.is_empty() { let m = format!("ปิดแล้ว {n} ชิ้น ไม่พบ {} เลข: {}", miss.len(), miss[..miss.len().min(5)].join(", ")); return self.cmd(json!(["text", "f-err", m])) }
                self.cmd(json!(["close"])); self.toast(format!("ปิดงานแล้ว {n} ชิ้น"))
            }
            "edit" => {
                let Some(mut p) = self.s().get(v["f-id"].as_str().unwrap_or("")).cloned() else { return };
                let Some(ph) = norm_phone(v["f-phone"].as_str().unwrap_or("")) else { return self.cmd(json!(["text", "f-err", "เบอร์โทรไม่ถูกต้อง ใช้เบอร์ไทย 9 หรือ 10 หลัก"])) };
                p.phone = ph; p.name = gs(v, "f-name").trim().into(); p.zone = gs(v, "f-zone").trim().into(); p.cod = gi(v, "f-cod").max(0);
                if self.is_demo { self.save(vec![p]) } else { let d = json!({"n":p.name,"p":p.phone,"z":p.zone,"c":p.cod}); self.row(&p, d) }
                self.cmd(json!(["close"])); self.toast("แก้ไขแล้ว")
            }
            "cfg" => {
                let c = Cfg::from(v);
                if mins(&c.open) >= mins(&c.close) { return self.toast("เวลาหยุดโทรต้องอยู่หลังเวลาเริ่มโทร") }
                if mins(&c.close) > mins(&c.due) { return self.toast("เวลาตัดรอบต้องไม่ก่อนเวลาหยุดโทร") }
                if self.is_demo { self.demo.cfg = c } else { let d = json!({"started": self.utc, "cfg": c.json()}); self.real.cfg = c; self.db("set", "conf/main".into(), d, Then::Nothing) }
                self.toast("บันทึกบทโทรและกติกาแล้ว")
            }
            _ => {}
        }
    }
    fn click(&mut self, ev: &Value) {
        let d = &ev["d"]; let id = gs(d, "id"); let v = &ev["v"]; let t = self.now();
        match d["a"].as_str().unwrap_or("") {
            "real" => if self.started { self.to_real() } else { let c = self.real.cfg.json(); self.db("set", "conf/main".into(), json!({"started": self.utc, "cfg": c}), Then::Start) },
            "demo" => { self.is_demo = true; self.cmd(json!(["store", "session", "tt-demo", "1"])) }
            "halt" => self.demo.halt = !self.demo.halt,
            "line" => self.pick = Some(gi(d, "id") as usize),
            "import" => { self.raw.clear(); let h = view::import_form(self); self.cmd(json!(["dialog", h])) }
            "many" => self.cmd(json!(["dialog", view::many_form()])),
            "edit" => if let Some(p) = self.s().get(&id) { let h = view::edit_form(p); self.cmd(json!(["dialog", h])) },
            "ok" | "ret" => { let a = gs(d, "a"); if self.finish(&id, &a) { self.toast_undo(if a == "ok" { "บันทึกว่าส่งสำเร็จแล้ว".into() } else { "บันทึกว่าคืนร้านแล้ว".into() }, "reopen", &id) } }
            "reopen" => { self.finish(&id, ""); }
            "agree" | "refuse" => if let Some(p) = self.s().get(&id).cloned() {
                let r = self.s().hist.get(&id).map(|h| h.why.clone()).unwrap_or_default();
                let o = if d["a"] == "agree" { "today" } else { "back" };
                self.log(Call { tr: p.id, p: p.phone, n: p.name, s: t, a: t, e: t, o: o.into(), r, t: "เจ้าหน้าที่ติดต่อเอง".into(), ..Default::default() }, Then::Nothing);
                self.toast(if o == "today" { "ย้ายไปรอส่งวันนี้แล้ว" } else { "ย้ายไปรอคืนร้านแล้ว" })
            },
            "del" => if let Some(p) = self.s().get(&id).cloned() {
                if self.is_demo { self.demo.parcels.retain(|x| x.id != id); self.demo.index() } else { self.row(&p, json!({"x": 1})) }
                self.toast_undo(format!("ลบ {id} แล้ว"), "undel", &id); self.trash = Some(p)
            },
            "undel" => if let Some(p) = self.trash.take() { if self.is_demo { self.save(vec![p]) } else { self.row(&p, json!({"x": 0})) } },
            "take" => self.take(),
            "dial" => if let Some((c, s)) = self.cur.clone() { if s == 0 { self.cur = Some((c.clone(), t)); self.cmd(json!(["store", "session", "tt-cur", format!("{t}|{c}")])) } },
            "copy" => if let Some(p) = self.cur.as_ref().and_then(|c| self.real.get(&c.0)) { let ph = p.phone.clone(); self.cmd(json!(["copy", ph])) },
            "skip" => if let Some((c, _)) = self.cur.clone() { self.db("delete", format!("claims/{c}"), Value::Null, Then::Nothing); self.skip.insert(c); self.set_cur(None); self.take() },
            "fin" => if let Some((c, s)) = self.cur.clone() { if !self.busy {
                let Some(p) = self.real.get(&c).cloned() else { return self.set_cur(None) };
                let o = gs(d, "o"); let mut cb = 0;
                if o == "cb" { match v["d-cb"].as_str().and_then(parse_dt) { Some(x) if x > t => cb = x, _ => return self.toast("เลือกเวลานัดโทรใหม่ที่ยังมาไม่ถึง") } }
                let s = if s > 0 { s } else { t };
                self.busy = true;
                self.log(Call { tr: c.clone(), p: p.phone, n: p.name, s, a: if answered(&o) { s } else { 0 }, e: t, o, r: gs(d, "r"), t: gs(v, "d-note").chars().take(300).collect(), cb, ..Default::default() }, Then::Logged(c))
            } },
            "say" => { let p = Parcel { id: "TH5501234".into(), name: "สมชาย".into(), cod: 390, ..Default::default() }; let c = Cfg::from(v); let k = id.parse().unwrap_or(0usize); let m = c.fill(match k { 0..=2 => &c.say[k], 3 => &c.ask, _ => &c.offer }, &p); self.cmd(json!(["say", m])) }
            "goto" => { self.q.insert("q-stage".into(), id); self.page = 0; self.cmd(json!(["hash", "parcels"])) }
            "pg" => { self.page = (self.page + gi(d, "id")).max(0); self.cmd(json!(["top"])) }
            "csv" => { let c = view::csv(self); let n = if self.is_demo { "ตัวอย่าง-ผลโทรตามพัสดุ.csv" } else { "ผลโทรตามพัสดุ.csv" }; self.cmd(json!(["save", n, c])) }
            _ => {}
        }
    }
}
