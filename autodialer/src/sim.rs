//! เครื่องจำลองสายโทรออก ใช้เฉพาะโหมดตัวอย่าง
use crate::model::*;
use std::collections::HashSet;

pub struct Rng(pub u64);
impl Rng {
    pub fn f(&mut self) -> f64 { self.0 = self.0.wrapping_mul(16807) % 2147483647; self.0 as f64 / 2147483647.0 }
    pub fn pick<'a, T>(&mut self, a: &'a [T]) -> &'a T { &a[((self.f() * a.len() as f64) as usize).min(a.len() - 1)] }
}
pub struct Sim { pub now: i64, pub rng: Rng, idle: [i64; 10], id: u64, ride: Vec<(i64, String)> }
impl Sim {
    /// สร้างพัสดุตัวอย่างและเดินเวลาไปจนกลางเช้า
    pub fn new(day: i64, s: &mut Store) -> Sim {
        let mut g = Rng(4242);
        let first: Vec<&str> = "กมล กานต์ ขวัญ จิรา ชนิดา ชัยวัฒน์ ณัฐ ดารุณี ธนา ธิดา นภา นิพนธ์ บุญมี ปกรณ์ ปรียา พงศ์ พิมพ์ ภัทร มานะ มาลี รัตนา วรรณา วิชัย ศิริ สมชาย สมหญิง สุชาติ สุดา อนันต์ อรทัย".split(' ').collect();
        let last: Vec<&str> = "ใจดี แก้วมณี ทองดี บุญเรือง ศรีสุข พรมมา สายทอง แสงจันทร์ รุ่งเรือง สุขสม คำแก้ว ชูศรี".split(' ').collect();
        let item = ["เสื้อยืด", "รองเท้าแตะ", "ลิปสติก", "หูฟังไร้สาย", "กระเป๋าสะพาย", "ครีมกันแดด", "เคสมือถือ", "ชุดนอน", "พัดลมพกพา", "หม้อทอด"];
        let price = [129, 199, 259, 390, 450, 590, 890, 1290];
        for i in 0..540u64 {
            let r = g.f();
            s.parcels.push(Parcel { id: format!("TH55{:08}", 10_450_000 + i * 137), order: format!("5555{:08}", 7_120_000 + i * 911), name: format!("{} {}", g.pick(&first), g.pick(&last)),
                phone: format!("0{}555{:04}", g.pick(&["81", "86", "89", "92", "95"]), 1000 + i * 9), zone: g.pick(&["บางนา", "ลาดพร้าว", "บางแค", "รังสิต", "ศรีราชา"]).to_string(), item: g.pick(&item).to_string(), cod: *g.pick(&price),
                fail: if r < 0.5 { "refused" } else if r < 0.8 { "noone" } else { "unreach" }.into(), at: day + if i < 38 { -DAY } else { 7 * 60 * MIN } + i as i64, ..Default::default() })
        }
        s.index(); s.ready = true;
        let mut m = Sim { now: day + 9 * 60 * MIN, rng: g, idle: [0; 10], id: 0, ride: vec![] };
        while m.now < day + (10 * 60 + 5) * MIN { m.step(s, 2000) }
        m
    }
    pub fn step(&mut self, s: &mut Store, ms: i64) {
        self.now += ms;
        let t = self.now;
        let (done, live): (Vec<_>, Vec<_>) = std::mem::take(&mut s.live).into_iter().partition(|c| c.e <= t);
        s.live = live;
        for c in done {
            self.idle[c.l.min(9)] = t + 3000 + (self.rng.f() * 8000.0) as i64;
            if c.o == "today" { let d = t + (14.0 + self.rng.f() * 70.0) as i64 * MIN; self.ride.push((d, c.tr.clone())) }
            if c.o == "dnc" { s.dnc.insert(c.p.clone()); }
            s.note(&c); s.calls.push(c)
        }
        let (due, rest): (Vec<_>, Vec<_>) = std::mem::take(&mut self.ride).into_iter().partition(|r| r.0 <= t);
        self.ride = rest;
        for (_, id) in due { if let Some(i) = s.ix.get(&id) { if s.parcels[*i].fin.is_empty() { s.parcels[*i].fin = "ok".into(); s.parcels[*i].ft = t } } }
        let m = t.rem_euclid(DAY) / MIN;
        if s.halt || m < mins(&s.cfg.open) || m >= mins(&s.cfg.close) { return }
        let none = HashSet::new();
        for l in 0..s.cfg.lines.clamp(1, 10) as usize {
            if self.idle[l] > t || s.live.iter().any(|c| c.l == l) { continue }
            let Some(p) = s.next(t, &none).cloned() else { break };
            let r = self.rng.f();
            let yes = if p.fail == "refused" { 0.36 } else { 0.56 };
            let no = yes + if p.fail == "refused" { 0.22 } else { 0.06 };
            let o = if r < yes { "today" } else if r < no { "back" } else if r < no + 0.07 { "staff" } else if r < no + 0.08 { "dnc" } else { *self.rng.pick(&["no", "no", "no", "no", "busy", "busy", "off", "bad"]) };
            // รับหลังได้ฟังข้อเสนอส่งซ้ำ ก็มีเหตุผลเดิมติดมาด้วย
            let asked = o == "back" || (o == "today" && p.fail == "refused" && self.rng.f() < 0.45);
            let why = if !asked { "" } else if o == "today" { *self.rng.pick(&["late", "cash", "cash", "away", "mind"]) } else { *self.rng.pick(&["notmine", "notmine", "wrong", "mind", "mind", "mind", "late", "late", "cash"]) };
            // เหตุผลที่คืนไม่ได้ ระบบไม่รับตีกลับ แต่ส่งต่อเจ้าหน้าที่
            let o = if o == "back" && !returnable(why) { "staff" } else { o };
            let ring = match o { "no" => 27.0, "busy" => 5.0, "off" | "bad" => 4.0, _ => 5.0 + self.rng.f() * 13.0 } * 1000.0;
            let talk = if answered(o) { 24.0 + self.rng.f() * 18.0 + if asked { 26.0 } else { 0.0 } } else { 0.0 } * 1000.0;
            self.id += 1;
            s.live.push(Call { id: format!("d{}", self.id), tr: p.id, p: p.phone, n: p.name, l, s: t, a: if talk > 0.0 { t + ring as i64 } else { 0 }, e: t + (ring + talk) as i64, o: o.into(), r: why.into(), ..Default::default() })
        }
    }
}
/// ขั้นของสายที่กำลังโทร: 0 เรียกสาย, 1 แจ้งพัสดุ, 2 ถามเหตุผล, 3 ได้คำตอบ
pub fn phase(c: &Call, t: i64) -> usize {
    if c.a == 0 || t < c.a { return 0 }
    let left = c.e - t;
    if left < 6000 { 3 } else if !c.r.is_empty() && t > c.a + 20_000 { 2 } else { 1 }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn a_day_closes() {
        let mut s = Store::default(); let mut m = Sim::new(20_000 * DAY, &mut s);
        assert!(!s.live.is_empty() && s.calls.len() > 100);
        while m.now < 20_000 * DAY + 20 * 60 * MIN { m.step(&mut s, 5000) }
        assert!(s.live.is_empty());
        assert!(s.parcels.iter().all(|p| !matches!(s.stage(p, m.now), Stage::Wait | Stage::Call)));
        assert!(s.calls.iter().all(|c| c.o != "back" || returnable(&c.r)) && s.calls.iter().any(|c| c.o == "staff" && !c.r.is_empty()));
        assert!(s.hist.values().all(|h| h.n <= s.cfg.retries + 1));
    }
}
