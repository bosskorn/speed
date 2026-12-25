//! ระบบโทรตามพัสดุ: ตรรกะและหน้าจอทั้งหมดอยู่ใน Rust
//! เบราว์เซอร์ส่งเหตุการณ์เข้ามาเป็น JSON แล้วรับรายการคำสั่งกลับไปทำ (ดู web/bridge.js)
pub mod app;
pub mod model;
pub mod sim;
pub mod view;

use std::cell::RefCell;
thread_local! { static APP: RefCell<Option<app::App>> = const { RefCell::new(None) }; static OUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) }; }

#[no_mangle]
pub extern "C" fn alloc(n: usize) -> *mut u8 { let mut v = Vec::<u8>::with_capacity(n.max(1)); let p = v.as_mut_ptr(); std::mem::forget(v); p }
#[no_mangle]
pub extern "C" fn out_len() -> usize { OUT.with(|o| o.borrow().len()) }
/// # Safety
/// `p` ต้องมาจาก `alloc(n)` และเขียนข้อมูลครบ `n` ไบต์แล้ว
#[no_mangle]
pub unsafe extern "C" fn handle(p: *mut u8, n: usize) -> *const u8 {
    let raw = Vec::from_raw_parts(p, n, n.max(1));
    let ev: serde_json::Value = serde_json::from_slice(&raw).unwrap_or_default();
    let cmds = APP.with(|a| a.borrow_mut().get_or_insert_with(|| app::App::new(&ev)).handle(&ev));
    OUT.with(|o| { *o.borrow_mut() = serde_json::to_vec(&cmds).unwrap_or_default(); o.borrow().as_ptr() })
}
