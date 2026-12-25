#!/bin/sh
# ทดสอบ แล้วคอมไพล์ Rust เป็น web/app.wasm
set -e
cd "$(dirname "$0")"
cargo test -q
cargo build -q --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/autodialer.wasm web/app.wasm
ls -l web/app.wasm
