//! ข้อมูลและกติกาคิวโทร ไม่ผูกกับหน้าจอ จึงใช้ซ้ำในเซิร์ฟเวอร์ได้
use serde_json::{json, Map, Value};
use std::collections::{HashMap, HashSet};

pub const MIN: i64 = 60_000;
pub const DAY: i64 = 86_400_000;

/// สาเหตุที่ส่งไม่สำเร็จ ตามที่พนักงานส่งบันทึก
pub const FAILS: [(&str, &str); 3] = [("refused", "ปฏิเสธรับ"), ("noone", "ไม่มีผู้รับ"), ("unreach", "ติดต่อไม่ได้")];
/// ผลการโทร
pub const OUTS: [(&str, &str); 9] = [
    ("today", "รับวันนี้"), ("back", "คืนร้านได้"), ("staff", "ขอคุยกับเจ้าหน้าที่"), ("cb", "นัดโทรใหม่"), ("no", "ไม่รับสาย"),
    ("busy", "สายไม่ว่าง"), ("off", "ปิดเครื่อง"), ("bad", "เบอร์ผิด"), ("dnc", "ขอไม่ให้โทรอีก"),
];
/// เหตุผลที่ลูกค้าไม่รับ ตัวสุดท้ายบอกว่าลูกค้าคืนได้ เหตุผลอื่นระบบย้ำว่าไม่รับตีกลับแล้วส่งต่อเจ้าหน้าที่
pub const WHYS: [(&str, &str, bool); 6] = [
    ("notmine", "ไม่ได้สั่ง", true), ("wrong", "ของเสียหายหรือไม่ตรง", true), ("late", "รอนานเกินไป", false),
    ("mind", "เปลี่ยนใจ", false), ("cash", "เงินไม่พร้อม", false), ("away", "ไม่สะดวกรับของ", false),
];
pub fn label(list: &[(&'static str, &'static str)], k: &str) -> &'static str { list.iter().find(|x| x.0 == k).map_or("", |x| x.1) }
pub fn why(k: &str) -> &'static str { WHYS.iter().find(|x| x.0 == k).map_or("", |x| x.1) }
pub fn returnable(k: &str) -> bool { WHYS.iter().any(|x| x.0 == k && x.2) }
pub fn answered(o: &str) -> bool { matches!(o, "today" | "back" | "staff" | "cb" | "dnc") }
fn retryable(o: &str) -> bool { matches!(o, "no" | "busy" | "off") }

pub fn gs(v: &Value, k: &str) -> String { match &v[k] { Value::String(s) => s.clone(), Value::Number(n) => n.to_string(), _ => String::new() } }
pub fn gi(v: &Value, k: &str) -> i64 { v[k].as_i64().or_else(|| v[k].as_f64().map(|f| f as i64)).or_else(|| v[k].as_str().and_then(|s| s.trim().parse().ok())).unwrap_or(0) }

#[derive(Clone, Default, Debug)]
pub struct Parcel { pub id: String, pub order: String, pub name: String, pub phone: String, pub zone: String, pub item: String, pub cod: i64, pub fail: String, pub at: i64, pub fin: String, pub ft: i64, pub book: String }
impl Parcel {
    pub fn json(&self) -> Value { json!({"o":self.order,"n":self.name,"p":self.phone,"z":self.zone,"i":self.item,"c":self.cod,"w":self.fail,"at":self.at,"f":self.fin,"ft":self.ft}) }
    pub fn from(id: &str, book: &str, v: &Value) -> Self {
        Parcel { id: id.into(), book: book.into(), order: gs(v, "o"), name: gs(v, "n"), phone: gs(v, "p"), zone: gs(v, "z"), item: gs(v, "i"), cod: gi(v, "c"), fail: gs(v, "w"), at: gi(v, "at"), fin: gs(v, "f"), ft: gi(v, "ft") }
    }
}
#[derive(Clone, Default, Debug)]
pub struct Call { pub id: String, pub tr: String, pub p: String, pub n: String, pub l: usize, pub s: i64, pub a: i64, pub e: i64, pub o: String, pub r: String, pub t: String, pub cb: i64 }
impl Call {
    pub fn json(&self) -> Value { json!({"tr":self.tr,"p":self.p,"n":self.n,"s":self.s,"a":self.a,"e":self.e,"o":self.o,"r":self.r,"t":self.t,"cb":self.cb}) }
    pub fn from(id: &str, v: &Value) -> Self {
        Call { id: id.into(), tr: gs(v, "tr"), p: gs(v, "p"), n: gs(v, "n"), l: 0, s: gi(v, "s"), a: gi(v, "a"), e: gi(v, "e"), o: gs(v, "o"), r: gs(v, "r"), t: gs(v, "t"), cb: gi(v, "cb") }
    }
}
#[derive(Clone, Debug)]
pub struct Cfg { pub brand: String, pub open: String, pub close: String, pub due: String, pub lines: i64, pub retries: i64, pub gap: i64, pub say: [String; 3], pub ask: String, pub offer: String }
impl Default for Cfg {
    fn default() -> Self {
        let tail = " เราต้องส่งให้สำเร็จภายในวันนี้ และเปิดดูสินค้าก่อนจ่ายเงินได้ กด 1 รับสินค้าวันนี้ กด 2 ยังไม่รับ กด 3 คุยกับเจ้าหน้าที่ กด 9 ไม่ต้องโทรมาอีก";
        let head = "สวัสดีค่ะ คุณ{ชื่อ} โทรจาก{ขนส่ง}ค่ะ พัสดุที่คุณสั่งจาก TikTok Shop เลขท้าย {เลขท้าย} ยอด {ยอด} บาท ";
        Cfg { brand: "ศูนย์กระจายสินค้า".into(), open: "08:30".into(), close: "18:30".into(), due: "20:00".into(), lines: 6, retries: 2, gap: 20,
            say: [format!("{head}ถูกบันทึกว่าปฏิเสธรับ{tail}"), format!("{head}ไปส่งแล้วไม่พบผู้รับ{tail}"), format!("{head}พนักงานส่งติดต่อคุณไม่ได้{tail}")],
            ask: "ขอทราบเหตุผลที่ยังไม่รับสินค้าค่ะ กด 1 ไม่ได้สั่ง กด 2 ของเสียหายหรือไม่ตรง กด 3 รอนานเกินไป กด 4 เปลี่ยนใจ กด 5 เงินไม่พร้อม กด 6 ไม่สะดวกรับของ".into(),
            offer: "เข้าใจค่ะ แต่พัสดุนี้คุณสั่งไว้และจัดส่งมาถึงพื้นที่แล้ว กรณีเปลี่ยนใจหรือไม่สะดวกรับ ทางเราไม่รับตีกลับนะคะ ขอให้รับสินค้าภายในวันนี้ เลือกช่วงเย็นได้ หากเปิดดูแล้วสินค้าไม่ตรงหรือเสียหาย แจ้งคืนได้ทันที กด 1 รับสินค้าวันนี้ กด 3 คุยกับเจ้าหน้าที่".into() }
    }
}
impl Cfg {
    pub fn json(&self) -> Value { json!({"brand":self.brand,"open":self.open,"close":self.close,"due":self.due,"lines":self.lines,"retries":self.retries,"gap":self.gap,"say0":self.say[0],"say1":self.say[1],"say2":self.say[2],"ask":self.ask,"offer":self.offer}) }
    pub fn from(v: &Value) -> Self {
        let d = Cfg::default();
        let s = |k: &str, d: &str| v[k].as_str().map_or(d.to_string(), |x| x.trim().to_string());
        let n = |k: &str, d: i64, a: i64, b: i64| if v[k].is_null() || v[k] == "" { d } else { gi(v, k).clamp(a, b) };
        Cfg { brand: s("brand", &d.brand), open: s("open", &d.open), close: s("close", &d.close), due: s("due", &d.due), lines: n("lines", d.lines, 1, 10), retries: n("retries", d.retries, 0, 9), gap: n("gap", d.gap, 1, 600), say: [s("say0", &d.say[0]), s("say1", &d.say[1]), s("say2", &d.say[2])], ask: s("ask", &d.ask), offer: s("offer", &d.offer) }
    }
    pub fn script(&self, p: &Parcel) -> String {
        let i = FAILS.iter().position(|f| f.0 == p.fail).unwrap_or(0);
        self.fill(&self.say[i], p)
    }
    pub fn fill(&self, t: &str, p: &Parcel) -> String {
        let tail: String = p.id.chars().rev().take(4).collect::<Vec<_>>().into_iter().rev().collect();
        // จ่ายเงินแล้ว ไม่ต้องพูดเรื่องยอดเก็บเงิน
        let t = if p.cod == 0 { t.replace("ยอด {ยอด} บาท", "ซึ่งชำระเงินแล้ว").replace(" และเปิดดูสินค้าก่อนจ่ายเงินได้", "") } else { t.into() };
        t.replace("{ชื่อ}", &p.name).replace("{ขนส่ง}", &self.brand).replace("{เลขท้าย}", &tail).replace("{ยอด}", &num(p.cod)).replace("{สินค้า}", &p.item)
    }
}
#[derive(Clone, Default)]
pub struct Hist { pub n: i64, pub out: String, pub why: String, pub at: i64, pub cb: i64 }
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)]
pub enum Stage { Wait, Later, Call, Go, Done, Staff, Back, Closed }
#[derive(Default)]
pub struct Store { pub parcels: Vec<Parcel>, pub ix: HashMap<String, usize>, pub calls: Vec<Call>, pub hist: HashMap<String, Hist>, pub live: Vec<Call>, pub dnc: HashSet<String>, pub cfg: Cfg, pub halt: bool, pub ready: bool }
impl Store {
    pub fn index(&mut self) { self.ix = self.parcels.iter().enumerate().map(|(i, p)| (p.id.clone(), i)).collect() }
    pub fn get(&self, id: &str) -> Option<&Parcel> { self.ix.get(id).map(|i| &self.parcels[*i]) }
    pub fn note(&mut self, c: &Call) {
        let h = self.hist.entry(c.tr.clone()).or_default();
        h.n += 1;
        if c.e >= h.at { h.at = c.e; h.out = c.o.clone(); h.why = c.r.clone(); h.cb = c.cb }
    }
    pub fn rebuild(&mut self) {
        self.hist.clear();
        self.calls.sort_by_key(|c| c.e);
        for c in std::mem::take(&mut self.calls) { self.note(&c); self.calls.push(c) }
    }
    pub fn stage(&self, p: &Parcel, t: i64) -> Stage {
        match p.fin.as_str() { "ok" => return Stage::Done, "ret" => return Stage::Closed, _ => {} }
        if self.live.iter().any(|c| c.tr == p.id) { return Stage::Call }
        let Some(h) = self.hist.get(&p.id) else { return if self.dnc.contains(&p.phone) || p.phone.is_empty() { Stage::Staff } else { Stage::Wait } };
        match h.out.as_str() {
            "today" => Stage::Go, "back" => Stage::Back, "staff" | "bad" | "dnc" => Stage::Staff,
            _ if self.dnc.contains(&p.phone) => Stage::Staff,
            "cb" => if t >= h.cb { Stage::Wait } else { Stage::Later },
            o if retryable(o) && h.n <= self.cfg.retries => if t >= h.at + self.cfg.gap * MIN { Stage::Wait } else { Stage::Later },
            _ => Stage::Staff,
        }
    }
    /// เบอร์ถัดไป: นัดโทรใหม่ก่อน แล้วโทรซ้ำที่ถึงเวลา แล้วของค้างนานสุด
    pub fn next(&self, t: i64, skip: &HashSet<String>) -> Option<&Parcel> {
        self.parcels.iter().filter(|p| !skip.contains(&p.id) && self.stage(p, t) == Stage::Wait)
            .min_by_key(|p| match self.hist.get(&p.id) { Some(h) if h.out == "cb" => (0, h.cb), Some(h) => (1, h.at), None => (2, p.at) })
    }
}

// ---------- ตัวช่วย ----------
pub fn num(n: i64) -> String {
    let s = n.abs().to_string();
    let mut o = String::new();
    for (i, c) in s.chars().enumerate() { if i > 0 && (s.len() - i) % 3 == 0 { o.push(',') } o.push(c) }
    if n < 0 { format!("-{o}") } else { o }
}
pub fn mins(s: &str) -> i64 { let mut i = s.split(':').map(|x| x.parse::<i64>().unwrap_or(0)); i.next().unwrap_or(0) * 60 + i.next().unwrap_or(0) }
/// เวลา "ท้องถิ่น" คือ ms ที่บวก offset แล้ว
pub fn hm(local: i64) -> String { let m = local.rem_euclid(DAY) / MIN; format!("{:02}:{:02}", m / 60, m % 60) }
pub fn civil(days: i64) -> (i64, i64, i64) {
    let z = days + 719468; let era = z.div_euclid(146097); let doe = z.rem_euclid(146097);
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365; let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153; let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (yoe + era * 400 + (m <= 2) as i64, m, doy - (153 * mp + 2) / 5 + 1)
}
pub fn days_from(y: i64, m: i64, d: i64) -> i64 {
    let y = y - (m <= 2) as i64; let era = y.div_euclid(400); let yoe = y.rem_euclid(400);
    let doy = (153 * (if m > 2 { m - 3 } else { m + 9 }) + 2) / 5 + d - 1;
    era * 146097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719468
}
pub fn date(local: i64) -> String {
    let (_, m, d) = civil(local.div_euclid(DAY));
    format!("{d} {}", ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."][(m - 1) as usize])
}
/// "2026-12-25T18:00" เป็น ms ท้องถิ่น
pub fn parse_dt(s: &str) -> Option<i64> {
    let (d, t) = s.split_once('T')?;
    let v: Vec<i64> = d.split('-').filter_map(|x| x.parse().ok()).collect();
    if v.len() != 3 { return None }
    Some(days_from(v[0], v[1], v[2]) * DAY + mins(t) * MIN)
}
pub fn tel(p: &str) -> String {
    if !p.is_ascii() { return p.into() }
    match p.len() { 10 => format!("{}-{}-{}", &p[..3], &p[3..6], &p[6..]), 9 => format!("{}-{}-{}", &p[..2], &p[2..5], &p[5..]), _ => p.into() }
}
pub fn norm_phone(s: &str) -> Option<String> {
    let mut d: String = s.chars().filter(|c| c.is_ascii_digit()).collect();
    if let Some(r) = d.strip_prefix("0066") { d = r.into() } else if d.len() >= 10 { if let Some(r) = d.strip_prefix("66") { d = r.into() } }
    if !d.starts_with('0') && (d.len() == 8 || d.len() == 9) { d.insert(0, '0') }
    let b = d.as_bytes();
    let mobile = b.len() == 10 && matches!(b[1], b'6' | b'8' | b'9');
    let land = b.len() == 9 && matches!(b[1], b'2'..=b'5' | b'7');
    (b.first() == Some(&b'0') && (mobile || land)).then_some(d)
}
pub fn norm_track(s: &str) -> String { s.trim().to_uppercase().chars().filter(|c| c.is_ascii_alphanumeric() || *c == '-').take(40).collect() }

// ---------- นำเข้า ----------
#[derive(Default)]
pub struct Import { pub good: Vec<Parcel>, pub masked: usize, pub bad: Vec<String> }
fn rows(raw: &str) -> Vec<Vec<String>> {
    let raw = raw.trim_start_matches('\u{feff}');
    let first = raw.lines().find(|l| !l.trim().is_empty()).unwrap_or("");
    let sep = if first.contains('\t') { '\t' } else if first.matches(';').count() > first.matches(',').count() { ';' } else { ',' };
    let (mut out, mut row, mut c, mut q) = (vec![], vec![], String::new(), false);
    let mut it = raw.chars().peekable();
    while let Some(h) = it.next() {
        match h {
            '"' if q && it.peek() == Some(&'"') => { c.push('"'); it.next(); }
            '"' if q || c.trim().is_empty() => q = !q,
            '\n' if !q => { row.push(c.trim().to_string()); c.clear(); out.push(std::mem::take(&mut row)) }
            '\r' if !q => {}
            _ if h == sep && !q => { row.push(c.trim().to_string()); c.clear() }
            _ => c.push(h),
        }
    }
    row.push(c.trim().to_string()); out.push(row);
    out.retain(|r| r.iter().any(|x| !x.is_empty()));
    out
}
const HEADS: [(&str, &[&str]); 8] = [
    ("id", &["tracking", "เลขพัสดุ", "หมายเลขพัสดุ", "ติดตาม", "waybill", "awb"]), ("order", &["order id", "order no", "คำสั่งซื้อ", "ออเดอร์", "order"]),
    ("phone", &["phone", "เบอร์", "โทรศัพท์", "tel", "mobile"]), ("name", &["recipient", "ผู้รับ", "ชื่อ", "customer", "name"]),
    ("zone", &["zone", "เขต", "พื้นที่", "สาขา", "อำเภอ", "district", "route"]), ("item", &["product", "สินค้า", "item"]),
    ("cod", &["cod", "ปลายทาง", "ยอด", "amount", "ราคา"]), ("fail", &["reason", "สาเหตุ", "สถานะ", "status", "เหตุผล"]),
];
pub fn fail_of(s: &str) -> &'static str {
    let s = s.to_lowercase();
    if ["ไม่มีผู้รับ", "ไม่อยู่", "ไม่พบ", "noone", "not home", "absent"].iter().any(|k| s.contains(k)) { "noone" }
    else if ["ติดต่อไม่ได้", "ไม่รับสาย", "unreach", "contact"].iter().any(|k| s.contains(k)) { "unreach" } else { "refused" }
}
pub fn import(raw: &str, zone: &str, at: i64) -> Import {
    let mut r = Import::default();
    let mut seen: HashMap<String, usize> = HashMap::new();
    let mut t = rows(raw);
    if t.is_empty() { return r }
    let mut map: HashMap<&str, usize> = HashMap::new();
    let head = !t[0].iter().any(|c| norm_phone(c).is_some() && c.len() >= 8);
    if head {
        let mut used = HashSet::new();
        for (k, keys) in HEADS { for key in keys { if let Some(i) = t[0].iter().enumerate().position(|(i, c)| !used.contains(&i) && c.to_lowercase().contains(key)) { map.insert(k, i); used.insert(i); break } } }
        if map.contains_key("phone") || map.contains_key("id") { t.remove(0); } else { map.clear() }
    }
    for row in t {
        let c = |k: &str| map.get(k).and_then(|i| row.get(*i)).cloned().unwrap_or_default();
        let mut p = Parcel { at, ..Default::default() };
        let ph;
        if map.contains_key("phone") {
            ph = c("phone"); p.id = norm_track(&c("id")); p.order = c("order"); p.name = c("name"); p.zone = c("zone"); p.item = c("item"); p.fail = c("fail");
            p.cod = money(&c("cod"));
        } else {
            // ไม่มีหัวตาราง: เดาจากหน้าตาของแต่ละช่อง
            let pi = row.iter().position(|x| (x.contains('*') && x.chars().any(|c| c.is_ascii_digit())) || (norm_phone(x).is_some() && x.chars().all(|c| c.is_ascii_digit() || " +()-.".contains(c))));
            ph = pi.map(|i| row[i].clone()).unwrap_or_default();
            for (i, x) in row.iter().enumerate() {
                if Some(i) == pi || x.is_empty() { continue }
                let ascii = x.chars().all(|c| c.is_ascii_alphanumeric() || c == '-');
                if p.id.is_empty() && ascii && x.len() >= 8 && x.chars().any(|c| c.is_ascii_digit()) { p.id = norm_track(x) }
                else if p.cod == 0 && money(x) > 0 && x.chars().all(|c| c.is_ascii_digit() || ",. ฿".contains(c)) { p.cod = money(x) }
                else if FAILS.iter().any(|f| x.contains(f.1)) { p.fail = x.clone() }
                else if p.name.is_empty() { p.name = x.clone() } else if p.zone.is_empty() { p.zone = x.clone() } else if p.item.is_empty() { p.item = x.clone() }
            }
        }
        if ph.contains('*') { r.masked += 1; continue }
        let Some(phone) = norm_phone(&ph) else { r.bad.push(row.join(" ").chars().take(60).collect()); continue };
        if p.id.is_empty() { p.id = norm_track(&p.order) }
        if p.id.is_empty() { p.id = format!("T{phone}") }
        p.fail = fail_of(&p.fail).into();
        if p.name.is_empty() { p.name = tel(&phone) }
        if p.zone.is_empty() { p.zone = if zone.is_empty() { "ทั่วไป".into() } else { zone.into() } }
        for s in [&mut p.name, &mut p.zone, &mut p.item, &mut p.order] { *s = s.chars().take(90).collect() }
        p.phone = phone;
        match seen.get(&p.id) { Some(i) => r.good[*i] = p, None => { seen.insert(p.id.clone(), r.good.len()); r.good.push(p) } }
    }
    r
}
fn money(s: &str) -> i64 { let t: String = s.chars().filter(|c| c.is_ascii_digit() || *c == '.').collect(); t.parse::<f64>().unwrap_or(0.0).round() as i64 }
pub fn obj(items: Vec<(String, Value)>) -> Value { Value::Object(items.into_iter().collect::<Map<_, _>>()) }

#[cfg(test)]
mod tests {
    use super::*;
    fn store() -> Store { let mut s = Store { parcels: import("A1234567,สมชาย,0815550142,890\nB1234567,มาลี,865550177,250", "บางนา", 0).good, ..Default::default() }; s.index(); s }
    fn call(tr: &str, e: i64, o: &str, cb: i64) -> Call { Call { tr: tr.into(), e, o: o.into(), cb, ..Default::default() } }
    #[test] fn phones() {
        assert_eq!(norm_phone("+66 92 555 1234").as_deref(), Some("0925551234")); assert_eq!(norm_phone("865550177").as_deref(), Some("0865550177"));
        assert_eq!(norm_phone("02 555 1234").as_deref(), Some("025551234")); assert_eq!(norm_phone("12345"), None); assert_eq!(norm_phone("0115551234"), None);
    }
    #[test] fn imports() {
        let r = import("Order ID\tTracking ID\tRecipient\tPhone #\tCOD\tสาเหตุ\n576\tTH0001\t\"ก, ข\"\t0815550142\t1,290.00\tไม่มีผู้รับ\n577\tTH0002\tค\t(+66)81****42\t10\t\n578\tTH0003\tง\tx\t1\t", "บางนา", 5);
        assert_eq!((r.good.len(), r.masked, r.bad.len()), (1, 1, 1));
        let p = &r.good[0]; assert_eq!((p.id.as_str(), p.order.as_str(), p.name.as_str(), p.cod, p.fail.as_str(), p.zone.as_str()), ("TH0001", "576", "ก, ข", 1290, "noone", "บางนา"));
        let s = store(); assert_eq!(s.parcels.len(), 2); assert_eq!(s.parcels[1].phone, "0865550177"); assert_eq!(s.parcels[0].cod, 890); assert_eq!(s.parcels[0].id, "A1234567");
    }
    #[test] fn queue() {
        let mut s = store(); let none = HashSet::new(); let g = s.cfg.gap * MIN;
        assert_eq!(s.next(0, &none).unwrap().id, "A1234567");
        s.note(&call("A1234567", 10, "no", 0)); assert_eq!(s.next(20, &none).unwrap().id, "B1234567");
        assert_eq!(s.next(10 + g, &none).unwrap().id, "A1234567");
        s.note(&call("B1234567", 11, "cb", 500)); assert_eq!(s.next(500, &none).unwrap().id, "B1234567");
        s.note(&call("B1234567", 600, "today", 0)); assert_eq!(s.stage(&s.parcels[1], 700), Stage::Go);
        for i in 0..2 { s.note(&call("A1234567", 20 + i, "busy", 0)) } assert_eq!(s.stage(&s.parcels[0], 9 * DAY), Stage::Staff);
        s.dnc.insert("0815550142".into()); s.hist.clear(); assert!(s.next(0, &none).is_none_or(|p| p.id != "A1234567"));
    }
    #[test] fn dates() {
        assert_eq!(civil(days_from(2026, 12, 25)), (2026, 12, 25)); assert_eq!(days_from(1970, 1, 1), 0);
        let t = parse_dt("2026-12-25T18:05").unwrap(); assert_eq!((hm(t), date(t)), ("18:05".into(), "25 ธ.ค.".into())); assert_eq!(num(1234567), "1,234,567");
    }
}
