//! สร้าง HTML ของทุกหน้าจอ
use crate::{app::App, model::*, sim::phase};
use std::collections::HashMap;
use std::fmt::Write;

pub fn esc(s: &str) -> String {
    let mut o = String::with_capacity(s.len());
    for c in s.chars() { match c { '&' => o += "&amp;", '<' => o += "&lt;", '>' => o += "&gt;", '"' => o += "&quot;", '\'' => o += "&#39;", _ => o.push(c) } }
    o
}
const STAGES: [(Stage, &str, &str); 8] = [
    (Stage::Wait, "wait", "รอโทร"), (Stage::Later, "later", "รอโทรซ้ำ"), (Stage::Call, "call", "กำลังโทร"), (Stage::Staff, "staff", "เจ้าหน้าที่ต้องจัดการ"),
    (Stage::Go, "go", "รอส่งวันนี้"), (Stage::Done, "done", "ส่งสำเร็จ"), (Stage::Back, "back", "รอคืนร้าน"), (Stage::Closed, "closed", "คืนร้านแล้ว"),
];
fn st(s: Stage) -> (&'static str, &'static str) { STAGES.iter().find(|x| x.0 == s).map_or(("", ""), |x| (x.1, x.2)) }
fn span(ms: i64) -> String { let m = ms.max(0) / MIN; if m >= 60 { format!("{} ชม. {} นาที", m / 60, m % 60) } else { format!("{m} นาที") } }
fn sec(ms: i64) -> String { let s = ms.max(0) / 1000; format!("{}:{:02}", s / 60, s % 60) }

pub fn draw(a: &mut App) {
    let v = a.view.clone();
    a.put("view", "", v.clone());
    let (m, b) = if a.is_demo {
        ("โหมดตัวอย่าง ชื่อ เบอร์ และผลการโทรสมมติทั้งหมด ไม่มีสายออกจริง นาฬิกาเดินเร็ว 5 เท่า", match a.db.as_str() { "ok" => "<button data-a=real>เริ่มใช้กับพัสดุจริง</button>", "wait" => "", _ => "<span>เข้าสู่ระบบ Claude เพื่อใช้กับพัสดุจริง</span>" })
    } else { ("พัสดุจริงของคุณ ยังไม่ได้ต่อผู้ให้บริการโทรศัพท์ ระบบจัดคิวและบทพูดให้ แล้วคุณกดโทรเอง", "<button data-a=demo>ดูโหมดตัวอย่าง</button>") };
    a.put("text", "modeT", m.into()); a.put("html", "modeB", b.into());
    match v.as_str() { "parcels" => parcels(a), "report" => report(a), "script" => script(a), _ => live(a) }
}

/// กองพัสดุ หนึ่งกล่องคือหนึ่งชิ้น เลือกขนาดกล่องให้กองไม่สูงเกินที่กำหนด
fn pile(n: usize, w: i64, max: i64, cls: &str) -> String {
    if n == 0 || w < 20 { return String::new() }
    let (mut z, mut per) = (6, 1);
    for s in [20, 17, 14, 12, 10, 8, 6] { let c = (w / s).max(1); if (n as i64 + c - 1) / c * s <= max { z = s; break } z = s }
    let c = (w / z).max(1);
    while (n as i64 / per + c - 1) / c * z > max { per *= if per == 1 { 5 } else { 2 } }
    let k = (n as i64 + per - 1) / per; let (rows, rest) = (k / c, k % c);
    let mut o = String::new();
    if rest > 0 { let _ = write!(o, "<i class='bx {cls}' style='--z:{z}px;width:{}px;height:{z}px'></i>", rest * z); }
    if rows > 0 { let _ = write!(o, "<i class='bx {cls}' style='--z:{z}px;width:{}px;height:{}px'></i>", c * z, rows * z); }
    if per > 1 { let _ = write!(o, "<small>1 กล่อง = {per} ชิ้น</small>"); }
    o
}
fn live(a: &mut App) {
    let t = a.now(); let today = t.div_euclid(DAY) * DAY;
    let (n, over) = {
        let s = a.s(); let mut n: HashMap<Stage, usize> = HashMap::new(); let mut over = 0;
        for p in &s.parcels { let g = s.stage(p, t); if matches!(g, Stage::Done | Stage::Closed) && p.ft < today { continue } *n.entry(g).or_default() += 1; if p.at < today && matches!(g, Stage::Wait | Stage::Later | Stage::Staff | Stage::Go | Stage::Call) { over += 1 } }
        (n, over)
    };
    let g = |s: Stage| n.get(&s).copied().unwrap_or(0);
    let wait = g(Stage::Wait) + g(Stage::Later); let left = wait + g(Stage::Call) + g(Stage::Staff) + g(Stage::Go); let back = g(Stage::Back) + g(Stage::Closed);
    let due = a.s().cfg.due.clone(); let empty = a.s().parcels.is_empty(); let ready = a.s().ready;
    let head = if empty { if ready { "ยังไม่มีพัสดุที่ต้องโทรตาม".into() } else { "กำลังโหลดพัสดุ".into() } } else if left == 0 { "ปิดงานครบแล้ววันนี้".to_string() } else { format!("ต้องปิดอีก {} ชิ้น ก่อน {due} น.", num(left as i64)) };
    a.put("text", "h-title", head);
    let rem = today + mins(&due) * MIN - t;
    let mut sub = if rem > 0 { format!("ตอนนี้ {} น. เหลือเวลา {}", hm(t), span(rem)) } else { format!("ตอนนี้ {} น. เลยเวลาตัดรอบแล้ว", hm(t)) };
    if over > 0 { let _ = write!(sub, " · ค้างจากวันก่อน {} ชิ้น", num(over)); }
    a.put("text", "h-sub", sub);
    let btn = if a.is_demo { format!("<button data-a=halt class=blk>{}</button>", if a.demo.halt { "โทรต่อ" } else { "หยุดโทรทุกสาย" }) } else { "<button data-a=import class=blk>นำเข้าพัสดุ</button>".into() };
    a.put("html", "h-btn", btn);
    let w = |k: &str| a.w.get(k).copied().unwrap_or(200);
    let later = g(Stage::Later);
    let items = [("p-wait", wait, "b-wait", 236, if later > 0 { format!("รอโทร รวมรอโทรซ้ำ {}", num(later as i64)) } else { "รอโทร".into() }, "wait"), ("p-go", g(Stage::Go), "b-go", 84, "รอส่งวันนี้".into(), "go"), ("p-done", g(Stage::Done), "b-done", 84, "ส่งสำเร็จ".into(), "done"), ("p-staff", g(Stage::Staff), "b-staff", 84, "เจ้าหน้าที่ต้องจัดการ".into(), "staff"), ("p-back", back, "b-back", 84, "คืนร้าน".into(), "back")];
    let hs: Vec<_> = items.iter().map(|(id, n, c, m, l, k)| (*id, format!("<div class=pl>{}</div><button data-a=goto data-id={k}><b>{}</b> {l}</button>", pile(*n, w(id), *m, c), num(*n as i64)))).collect();
    for (id, h) in hs { a.put("html", id, h) }
    if a.is_demo { belts(a, t) } else { desk(a, t) }
    work(a, t); whys(a, today)
}
const POS: [i64; 4] = [0, 25, 50, 75];
fn belts(a: &mut App, t: i64) {
    a.forget("deskkey");
    let k = a.demo.cfg.lines.clamp(1, 10) as usize;
    let mut h = String::from("<div class=steps><span>เรียกสาย</span><span>แจ้งพัสดุ</span><span>ถามเหตุผล</span><span>ได้คำตอบ</span></div>");
    for l in 0..k { let _ = write!(h, "<button class=belt data-a=line data-id={l} aria-label='ดูบทสนทนาสาย {}'><span class=box id=ln{l}><b id=ln{l}n></b><small id=ln{l}s></small></span></button>", l + 1); }
    if a.cache_miss("h-mid", &h) { for l in 0..k { a.forget(&format!("ln{l}")) } }
    a.put("html", "h-mid", h);
    for l in 0..k {
        let c = a.demo.live.iter().find(|c| c.l == l).cloned();
        let (n, s, x, cls) = match &c {
            None => (String::new(), String::new(), 0, "box off".to_string()),
            Some(c) => { let p = phase(c, t); let s = match p { 0 => format!("เรียก {}", sec(t - c.s)), 3 => label(&OUTS, &c.o).to_string(), _ => format!("คุย {}", sec(t - c.a)) }; (c.n.split(' ').next().unwrap_or("").to_string(), s, POS[p], format!("box s{p} o-{}", if p == 3 { c.o.as_str() } else { "" })) }
        };
        let on = a.pick == Some(l) && c.is_some();
        a.put("text", &format!("ln{l}n"), n); a.put("text", &format!("ln{l}s"), s); a.put("left", &format!("ln{l}"), format!("{x}%")); a.put("class", &format!("ln{l}"), if on { format!("{cls} pick") } else { cls })
    }
    // บทสนทนาของสายที่เลือก หรือสายที่คุยนานสุด
    let c = a.pick.and_then(|l| a.demo.live.iter().find(|c| c.l == l)).or_else(|| a.demo.live.iter().filter(|c| c.a > 0 && c.a <= t).min_by_key(|c| c.a)).or(a.demo.live.first()).cloned();
    let h = match c.as_ref().and_then(|c| a.demo.get(&c.tr).map(|p| (c, p))) {
        None => "<div class=lab><p>ไม่มีสายที่กำลังโทร</p></div>".into(),
        Some((c, p)) => {
            let ph = phase(c, t); let cf = &a.demo.cfg; let mut m = String::new();
            let mut say = |who: &str, x: &str| { let _ = write!(m, "<p class={who}>{}</p>", esc(x)); };
            if ph == 0 { say("sys", "กำลังรอปลายสายรับ") } else { say("us", &cf.script(p)) }
            if !c.r.is_empty() && ph >= 2 { say("them", "กด 2 ยังไม่รับ"); say("us", &cf.ask); }
            if ph == 3 {
                if !c.r.is_empty() { let i = ["notmine", "wrong", "late", "mind", "cash", "away"].iter().position(|x| *x == c.r).unwrap_or(0) + 1; say("them", &format!("กด {i} {}", why(&c.r))); if !returnable(&c.r) { say("us", &cf.offer) } }
                if c.r.is_empty() || !returnable(&c.r) { say("them", match c.o.as_str() { "today" => "กด 1 รับสินค้าวันนี้", "staff" => "กด 3 คุยกับเจ้าหน้าที่", _ => "กด 9 ไม่ต้องโทรมาอีก" }) }
            }
            format!("<div class=lab><div>{}</div><div class=talk>{m}</div></div>", tag(p, &format!("สาย {}", c.l + 1)))
        }
    };
    a.put("html", "ticket", h)
}
fn tag(p: &Parcel, top: &str) -> String {
    format!("<div class=tag><p>{} · {}</p><h2>{}</h2><p class=ph>{}</p><dl><dt>เลขพัสดุ</dt><dd>{}</dd><dt>สินค้า</dt><dd>{}</dd><dt>พื้นที่</dt><dd>{}</dd><dt>เก็บปลายทาง</dt><dd>{}</dd></dl></div>",
        esc(top), label(&FAILS, &p.fail), esc(&p.name), tel(&p.phone), esc(&p.id), esc(if p.item.is_empty() { "–" } else { &p.item }), esc(&p.zone), if p.cod > 0 { format!("{} บาท", num(p.cod)) } else { "จ่ายแล้ว".into() })
}
fn desk(a: &mut App, t: i64) {
    a.put("html", "ticket", String::new());
    let dis = if a.busy { "disabled" } else { "" };
    let h = match a.cur.as_ref().and_then(|c| a.real.get(&c.0)) {
        Some(p) => {
            let n = a.real.hist.get(&p.id).map_or("โทรครั้งแรก".to_string(), |h| format!("โทรแล้ว {} ครั้ง ล่าสุด{}", h.n, label(&OUTS, &h.out)));
            let mut h = format!("<div class=desk><div>{}<div class=row><a class='btn blk' id=dial data-a=dial href='tel:{}'>โทรออก</a><button data-a=copy>คัดลอกเบอร์</button><button data-a=skip {dis}>ข้าม</button></div></div><div><blockquote>{}</blockquote><div class=outs><button class=yes data-a=fin data-o=today {dis}>รับวันนี้</button><button data-a=fin data-o=staff {dis}>ต้องคุยต่อ</button></div><h3>ไม่รับ เพราะ</h3><div class=outs>", tag(p, &n), esc(&p.phone), esc(&a.real.cfg.script(p)));
            for w in WHYS { let _ = write!(h, "<button data-a=fin data-o={} data-r={} {dis}>{}</button>", if w.2 { "back" } else { "staff" }, w.0, w.1); }
            let _ = write!(h, "</div><blockquote style='margin-top:10px'>ถ้าไม่ใช่ “ไม่ได้สั่ง” หรือ “ของเสียหาย” ให้ย้ำก่อนบันทึก: {}</blockquote>", esc(&a.real.cfg.fill(&a.real.cfg.offer, p)));
            h += "<h3>ไม่ได้คุย</h3><div class=outs>";
            for o in ["no", "busy", "off", "bad", "dnc"] { let _ = write!(h, "<button data-a=fin data-o={o} {dis}>{}</button>", label(&OUTS, o)); }
            let (y, m, d) = civil(t.div_euclid(DAY));
            let _ = write!(h, "</div><label>บันทึก<input id=d-note maxlength=300></label><div class=row><label>นัดโทรใหม่<input id=d-cb type=datetime-local value='{y}-{m:02}-{d:02}T{}'></label><button data-a=fin data-o=cb {dis}>บันทึกนัด</button></div></div></div>", hm((t + 60 * MIN).min(t.div_euclid(DAY) * DAY + DAY - MIN)));
            // เวลานัดเดินทุกนาที จึงไม่วาดทับระหว่างที่กำลังกรอก
            let key = format!("{}{dis}{n}", p.id);
            if a.cache_miss("deskkey", &key) { a.forget("deskkey"); a.set_quiet("deskkey", key) } else { return }
            h
        }
        None => {
            a.forget("deskkey");
            if a.real.parcels.is_empty() { if a.real.ready { "<div class=desk0><h2>เริ่มจากไฟล์พัสดุที่ส่งไม่สำเร็จ</h2><p>ใช้ไฟล์จากระบบขนส่งที่มีเลขพัสดุ ชื่อ เบอร์โทร และยอดเก็บปลายทาง</p><button class=blk data-a=import>นำเข้าพัสดุ</button></div>".into() } else { "<div class=desk0><h2>กำลังโหลดพัสดุ</h2></div>".into() } }
            else if !a.in_hours() { format!("<div class=desk0><h2>อยู่นอกเวลาโทร</h2><p>ตั้งไว้ให้โทร {}–{} น. แก้ได้ที่หน้าบทโทร</p></div>", esc(&a.real.cfg.open), esc(&a.real.cfg.close)) }
            else { format!("<div class=desk0><h2>พร้อมโทร</h2><p>ระบบเลือกพัสดุถัดไปให้ เริ่มจากนัดโทรใหม่ ของที่ถึงเวลาโทรซ้ำ แล้วของค้างนานสุด</p><button class=blk data-a=take {dis}>ขอพัสดุชิ้นถัดไป</button></div>") }
        }
    };
    a.put("html", "h-mid", h)
}
fn work(a: &mut App, t: i64) {
    let s = a.s();
    let mut x: Vec<_> = s.parcels.iter().filter(|p| s.stage(p, t) == Stage::Staff).collect();
    let rank = |p: &Parcel| s.hist.get(&p.id).map_or((3, 0), |h| (match h.out.as_str() { "staff" => 0, "no" | "busy" | "off" => 1, _ => 2 }, -h.at));
    x.sort_by_key(|p| rank(p));
    let n = x.len(); let mut o = String::new();
    for p in x.iter().take(5) {
        let why_ = s.hist.get(&p.id).map_or("ห้ามโทรเบอร์นี้".to_string(), |h| match h.out.as_str() { "staff" if !h.why.is_empty() => format!("ยังไม่รับ: {}", why(&h.why)), "staff" | "bad" | "dnc" => label(&OUTS, &h.out).into(), _ => format!("โทรครบ {} ครั้งแล้วไม่ติด", h.n) });
        let _ = write!(o, "<li><div><h3>{}</h3><p><span class=num>{}</span> · {} · {} บาท</p><p class=why>{}</p></div><div class=row><button data-a=agree data-id='{id}'>รับวันนี้</button><button data-a=refuse data-id='{id}'>คืนร้าน</button></div></li>", esc(&p.name), tel(&p.phone), esc(&p.zone), num(p.cod), why_, id = esc(&p.id));
    }
    let h = if n == 0 { "<p class=m>ไม่มีงานค้างให้เจ้าหน้าที่</p>".into() } else { format!("<ul class=work>{o}</ul>{}", if n > 5 { format!("<button class=lnk data-a=goto data-id=staff>ดูทั้งหมด {} ชิ้น</button>", num(n as i64)) } else { String::new() }) };
    a.put("html", "work", h)
}
fn bars(x: &[(String, i64, &str)]) -> String {
    let m = x.iter().map(|v| v.1).max().unwrap_or(0).max(1);
    x.iter().fold(String::new(), |mut o, (l, n, c)| { let _ = write!(o, "<div class=br><span>{}</span><i class='{c}' style='width:{}%'></i><b>{}</b></div>", esc(l), (n * 100 / m).max((*n > 0) as i64), num(*n)); o })
}
fn reasons(a: &App, from: i64) -> Vec<(String, i64, &'static str)> {
    let mut v: Vec<_> = WHYS.iter().map(|w| (w.1.to_string(), a.s().calls.iter().filter(|c| c.e >= from && c.r == w.0).count() as i64, if w.2 { "hard" } else { "" })).collect();
    v.sort_by_key(|x| -x.1); v
}
fn whys(a: &mut App, from: i64) {
    let v = reasons(a, from); let h = if v[0].1 == 0 { "<p class=m>ยังไม่มีคำตอบจากลูกค้าวันนี้</p>".into() } else { bars(&v) + "<p class=m>แถบแดงคือเหตุผลที่คืนร้านได้ เหตุผลอื่นระบบย้ำว่าไม่รับตีกลับ แล้วส่งต่อเจ้าหน้าที่</p>" };
    a.put("html", "whys", h)
}
fn opts(first: &str, xs: &[(String, String)], cur: &str) -> String { xs.iter().fold(format!("<option value=''>{first}</option>"), |mut o, (k, l)| { let _ = write!(o, "<option value='{}' {}>{}</option>", esc(k), if k == cur { "selected" } else { "" }, esc(l)); o }) }
fn zones(s: &Store) -> Vec<(String, String)> { let mut z: Vec<_> = s.parcels.iter().map(|p| p.zone.clone()).collect(); z.sort(); z.dedup(); z.into_iter().map(|x| (x.clone(), x)).collect() }
fn parcels(a: &mut App) {
    let t = a.now(); let s = a.s(); let (q, z, g) = (a.qv("q-text").trim().to_lowercase(), a.qv("q-zone"), a.qv("q-stage"));
    let dig: String = q.chars().filter(|c| c.is_ascii_digit()).collect();
    let x: Vec<(&Parcel, Stage)> = s.parcels.iter().rev().filter(|p| z.is_empty() || p.zone == z).map(|p| (p, s.stage(p, t)))
        .filter(|(_, k)| g.is_empty() || st(*k).0 == g || (g == "wait" && *k == Stage::Later) || (g == "back" && *k == Stage::Closed))
        .filter(|(p, _)| q.is_empty() || p.name.to_lowercase().contains(&q) || p.id.to_lowercase().contains(&q) || p.order.contains(&q) || (dig.len() > 2 && p.phone.contains(&dig))).collect();
    let n = x.len() as i64; let pg = if a.page * 50 >= n { 0 } else { a.page };
    let mut h = String::new();
    if n == 0 { h = if s.parcels.is_empty() { "<div class=desk0><h2>ยังไม่มีพัสดุ</h2><p>นำเข้าไฟล์พัสดุที่ส่งไม่สำเร็จเพื่อเริ่มโทร</p></div>".into() } else { "<div class=desk0><h2>ไม่พบพัสดุที่ตรงกับตัวกรอง</h2></div>".into() } }
    else {
        h += "<table class=stack><thead><tr><th>ผู้รับ</th><th>พัสดุ</th><th>เก็บปลายทาง</th><th>พื้นที่</th><th>สถานะ</th><th></th></tr></thead><tbody>";
        for (p, k) in x.iter().skip((pg * 50) as usize).take(50) {
            let id = esc(&p.id); let (c, l) = st(*k);
            let info = s.hist.get(&p.id).map_or(label(&FAILS, &p.fail).to_string(), |h| { let mut o = format!("โทร {} ครั้ง ล่าสุด{} {}", h.n, label(&OUTS, &h.out), hm(h.at)); if !h.why.is_empty() { let _ = write!(o, " · {}", why(&h.why)); } if *k == Stage::Later { let _ = write!(o, " · โทรอีก {}", hm(if h.out == "cb" { h.cb } else { h.at + s.cfg.gap * MIN })); } o });
            let act = match k { Stage::Go => format!("<button data-a=ok data-id='{id}'>ส่งสำเร็จ</button>"), Stage::Back => format!("<button data-a=ret data-id='{id}'>คืนร้านแล้ว</button>"), Stage::Done | Stage::Closed => format!("<button class=lnk data-a=reopen data-id='{id}'>เปิดงานใหม่</button>"), Stage::Staff => format!("<button data-a=agree data-id='{id}'>รับวันนี้</button><button data-a=refuse data-id='{id}'>คืนร้าน</button>"), _ => String::new() };
            let _ = write!(h, "<tr><td data-l=ผู้รับ><b>{}</b><br><span class=num>{}</span></td><td data-l=พัสดุ><span class=num>{id}</span><br><small>{}</small></td><td data-l=เก็บปลายทาง class=num>{}</td><td data-l=พื้นที่>{}</td><td data-l=สถานะ><span class='st g-{c}'>{l}</span><br><small>{info}</small></td><td class=act>{act}<button class=lnk data-a=edit data-id='{id}'>แก้ไข</button><button class=lnk data-a=del data-id='{id}'>ลบ</button></td></tr>", esc(&p.name), tel(&p.phone), esc(&p.item), if p.cod > 0 { num(p.cod) } else { "จ่ายแล้ว".into() }, esc(&p.zone));
        }
        h += "</tbody></table>";
        if n > 50 { let _ = write!(h, "<div class=row><button data-a=pg data-id=-1 {}>ก่อนหน้า</button><span class=m>หน้า {} จาก {}</span><button data-a=pg data-id=1 {}>ถัดไป</button></div>", if pg == 0 { "disabled" } else { "" }, pg + 1, (n + 49) / 50, if (pg + 1) * 50 >= n { "disabled" } else { "" }); }
    }
    let so = opts("ทุกสถานะ", &STAGES.iter().map(|x| (x.1.to_string(), x.2.to_string())).collect::<Vec<_>>(), g); let zo = opts("ทุกพื้นที่", &zones(s), z);
    a.page = pg; a.put("text", "p-count", format!("{} ชิ้น", num(n))); a.put("html", "q-stage", so); a.put("html", "q-zone", zo); a.put("html", "p-table", h)
}
fn report(a: &mut App) {
    let t = a.now(); let from = match a.qv("q-span") { "7" => t.div_euclid(DAY) * DAY - 6 * DAY, "all" => 0, _ => t.div_euclid(DAY) * DAY };
    let s = a.s(); let cs: Vec<_> = s.calls.iter().filter(|c| c.e >= from).collect();
    let got = cs.iter().filter(|c| answered(&c.o)).count();
    let done: Vec<_> = s.parcels.iter().filter(|p| p.fin == "ok" && p.ft >= from).collect();
    let cod: i64 = done.iter().map(|p| p.cod).sum(); let go: i64 = s.parcels.iter().filter(|p| s.stage(p, t) == Stage::Go).map(|p| p.cod).sum();
    let head = format!("กู้ส่งสำเร็จ {} ชิ้น เก็บเงินได้ {} บาท", num(done.len() as i64), num(cod));
    let sub = format!("โทร {} สาย รับสาย {}% · รอส่งวันนี้อีก {} บาท", num(cs.len() as i64), if cs.is_empty() { 0 } else { got * 100 / cs.len() }, num(go));
    let outs: Vec<_> = OUTS.iter().map(|o| (o.1.to_string(), cs.iter().filter(|c| c.o == o.0).count() as i64, match o.0 { "today" => "go", "back" => "hard", _ => "" })).filter(|x| x.1 > 0).collect();
    let mut z = String::new();
    for (k, _) in zones(s) {
        let ps: Vec<_> = s.parcels.iter().filter(|p| p.zone == k && (p.at >= from || p.fin.is_empty() || p.ft >= from)).map(|p| s.stage(p, t)).collect();
        if ps.is_empty() { continue }
        let c = |f: &[Stage]| ps.iter().filter(|x| f.contains(x)).count(); let (d, g, b) = (c(&[Stage::Done]), c(&[Stage::Go]), c(&[Stage::Back, Stage::Closed])); let n = ps.len(); let r = n - d - g - b;
        let pc = |x: usize| x as f64 * 100.0 / n as f64;
        let _ = write!(z, "<div class=zn><h3>{} <span class=m>{} ชิ้น</span></h3><div class=sb><i class=b-done style='width:{:.1}%'></i><i class=b-go style='width:{:.1}%'></i><i class=b-back style='width:{:.1}%'></i></div><p>ส่งสำเร็จ {} · รอส่ง {} · คืนร้าน {} · ยังไม่จบ {}</p></div>", esc(&k), num(n as i64), pc(d), pc(g), pc(b), d, g, b, r);
    }
    let r = reasons(a, from); let none = "<p class=m>ยังไม่มีข้อมูลในช่วงนี้</p>".to_string();
    let rb = if r[0].1 == 0 { none.clone() } else { bars(&r) };
    a.put("text", "r-head", head); a.put("text", "r-sub", sub); a.put("html", "r-out", if outs.is_empty() { none.clone() } else { bars(&outs) }); a.put("html", "r-why", rb); a.put("html", "r-zone", if z.is_empty() { none } else { z });
    let f = a.files; a.put("show", "r-csv", if f { "1".into() } else { String::new() })
}
fn script(a: &mut App) {
    let c = &a.s().cfg;
    let area = |id: &str, k: usize, l: &str, v: &str, r: usize| format!("<div><label>{l}<textarea id={id} rows={r} maxlength=900>{}</textarea></label><button type=button class=lnk data-a=say data-id={k}>ฟังเสียงอ่าน</button></div>", esc(v));
    let inp = |id: &str, l: &str, ty: &str, v: &str| format!("<label>{l}<input id={id} type={ty} required value='{}'></label>", esc(v));
    let h = format!("<form id=cfg data-form=cfg><div class=flow>{}{}{}</div><h2>ถ้าลูกค้ากดไม่รับ</h2><div class=flow>{}{}</div><p class=m>ใช้ {{ชื่อ}} {{ขนส่ง}} {{เลขท้าย}} {{ยอด}} {{สินค้า}} แทนข้อมูลของแต่ละชิ้น ถ้าไม่ได้สั่ง หรือของเสียหายไม่ตรง ระบบจะส่งเรื่องคืนร้าน เหตุผลอื่นจะย้ำว่าไม่รับตีกลับ ถ้ายังไม่รับจะส่งต่อเจ้าหน้าที่</p><h2>กติกาการโทร</h2><div class=f4>{}{}{}{}{}{}{}</div><button class=blk>บันทึกบทโทรและกติกา</button></form>",
        area("say0", 0, "ลูกค้าปฏิเสธรับ", &c.say[0], 9), area("say1", 1, "ไปส่งแล้วไม่มีผู้รับ", &c.say[1], 9), area("say2", 2, "พนักงานส่งติดต่อไม่ได้", &c.say[2], 9), area("ask", 3, "ถามเหตุผล", &c.ask, 5), area("offer", 4, "ย้ำว่าไม่รับตีกลับ", &c.offer, 5),
        inp("brand", "ชื่อขนส่งที่ใช้แนะนำตัว", "text", &c.brand), inp("open", "เริ่มโทร", "time", &c.open), inp("close", "หยุดโทร", "time", &c.close), inp("due", "ต้องส่งสำเร็จก่อน", "time", &c.due),
        inp("lines", "โทรพร้อมกัน (สาย)", "'number' min=1 max=10", &c.lines.to_string()), inp("retries", "โทรซ้ำได้อีก (ครั้ง)", "'number' min=0 max=9", &c.retries.to_string()), inp("gap", "เว้นก่อนโทรซ้ำ (นาที)", "'number' min=1 max=600", &c.gap.to_string()));
    a.put("html", "s-form", h)
}
const FOOT: &str = "<p class=err id=f-err></p><div class='row end'><button type=button data-a=close>ยกเลิก</button>";
pub fn import_form(a: &App) -> String {
    let z = zones(a.s()).iter().fold(String::new(), |o, x| o + &format!("<option value='{}'>", esc(&x.0)));
    format!("<form data-form=import><h2>นำเข้าพัสดุที่ส่งไม่สำเร็จ</h2><p class=m>วางตารางจาก Excel พร้อมหัวตาราง หรือเลือกไฟล์ CSV ต้องมีเบอร์โทรเต็ม ไฟล์จาก TikTok Seller Center มักปิดเบอร์ด้วย * จึงใช้โทรไม่ได้</p><label>ตาราง<textarea id=f-raw rows=8 placeholder='เลขพัสดุ, ชื่อผู้รับ, เบอร์โทร, พื้นที่, สินค้า, ยอดเก็บปลายทาง, สาเหตุ&#10;TH550001, สมชาย ใจดี, 0815550142, บางนา, หูฟัง, 390, ปฏิเสธรับ'></textarea></label><label>ไฟล์ CSV<input id=f-file type=file accept='.csv,.tsv,.txt'></label><label>พื้นที่ สำหรับแถวที่ไม่ได้ระบุ<input id=f-zone list=zl maxlength=60></label><datalist id=zl>{z}</datalist><p id=f-sum>ยังไม่มีรายการ</p>{FOOT}<button class=blk>นำเข้า</button></div></form>")
}
pub fn many_form() -> String { format!("<form data-form=many><h2>ปิดงานหลายชิ้น</h2><label>เลขพัสดุ บรรทัดละเลข<textarea id=f-many rows=8></textarea></label><label>ผลสุดท้าย<select id=f-as><option value=ok>ส่งสำเร็จ</option><option value=ret>คืนร้านแล้ว</option></select></label>{FOOT}<button class=blk>ปิดงาน</button></div></form>") }
pub fn edit_form(p: &Parcel) -> String {
    format!("<form data-form=edit><h2>แก้ไขพัสดุ</h2><label>เลขพัสดุ<input id=f-id readonly value='{}'></label><label>ผู้รับ<input id=f-name required maxlength=90 value='{}'></label><label>เบอร์โทร<input id=f-phone type=tel required value='{}'></label><label>พื้นที่<input id=f-zone required maxlength=60 value='{}'></label><label>เก็บปลายทาง (บาท) ใส่ 0 ถ้าจ่ายแล้ว<input id=f-cod type=number min=0 value='{}'></label>{FOOT}<button class=blk>บันทึก</button></div></form>", esc(&p.id), esc(&p.name), tel(&p.phone), esc(&p.zone), p.cod)
}
pub fn csv(a: &App) -> String {
    let q = |s: &str| { let s = if s.starts_with(['=', '+', '-', '@', '\t']) { format!("'{s}") } else { s.into() }; format!("\"{}\"", s.replace('"', "\"\"")) };
    let t = a.now(); let s = a.s();
    let mut o = String::from("\u{feff}เลขพัสดุ,คำสั่งซื้อ,ผู้รับ,เบอร์โทร,พื้นที่,สินค้า,เก็บปลายทาง,สาเหตุที่ส่งไม่สำเร็จ,สถานะ,จำนวนครั้งที่โทร,ผลล่าสุด,เหตุผลลูกค้า,โทรล่าสุด\r\n");
    for p in &s.parcels {
        let h = s.hist.get(&p.id).cloned().unwrap_or_default(); let when = if h.at > 0 { format!("{} {}", date(h.at), hm(h.at)) } else { String::new() };
        let r = [&p.id, &p.order, &p.name, &tel(&p.phone), &p.zone, &p.item, &p.cod.to_string(), label(&FAILS, &p.fail), st(s.stage(p, t)).1, &h.n.to_string(), label(&OUTS, &h.out), why(&h.why), &when].map(q);
        o += &r.join(","); o += "\r\n"
    }
    o
}
impl App {
    fn cache_miss(&self, id: &str, v: &str) -> bool { self.cached(id) != Some(v) }
}
