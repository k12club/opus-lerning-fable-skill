# ui-rubric — palm-ui-rubric measurement harness

เครื่องมือวัด UI เชิงกลสำหรับ skill `palm-ui-rubric` (สร้าง 2026-07-07)

## ไฟล์

- `measure.js` — ฟังก์ชันวัดที่รันใน browser (ผ่าน playwright `browser_evaluate`) คืน JSON ตาม rubric: R1 scrollWidth, R2 ข้อมูลครบ+visible (ใช้ `document.body.innerText` แบบ strip whitespace — อย่าเก็บจาก leaf elements เอง เคยเป็น false positive), R3 min Thai font, R4 contrast (WCAG 4.5:1 / 3:1 large), R5 hue families (รายงานอย่างเดียว ไม่ gate — semantic status trio เป็นเรื่องปกติ), R6 per-element Thai overflow
- `validation/golden.html` — ผ่านทุกมิติ / `validation/bad.html` — fail 5/6 มิติ (ใช้ validate ตัววัดก่อนทุกรอบ)
- R0 (meta charset + viewport) วัดแบบ static grep จาก source — **ห้ามวัดจาก render**: desktop window ที่ 380px ใช้ media query เสมอแม้ไม่มี viewport meta แต่มือถือจริงไม่ใช้

## วิธีรัน

1. เสิร์ฟ dir ผ่าน localhost (playwright MCP บล็อก file://): `python3 -m http.server <port>`
2. navigate → resize 380x800 (เช็ค vw ใน result ว่า 380 จริง — browser restart จะรีเซ็ต viewport) → evaluate measure fn
3. เกณฑ์ pass: R0 ครบ ∧ r1≤390 ∧ r2=0 ∧ r3min≥14 ∧ r4n=0 ∧ r6=0

## ผลทดสอบ 2026-07-07 (opus 4.8, งาน dashboard ไทย)

| รอบ | ผล |
|---|---|
| RED (no skill) | 0/3 pass — R0 หาย 2/3, Thai 11.8-13.5px ทั้งสาม (13.5 = ตัวเลข incident gitra จริง), contrast 2.56-4.4 ทั้งสาม, hue 4-7 families |
| GREEN (with skill) | 3/3 pass ทุกมิติ (min Thai = 14.00 เป๊ะ) |
| SHIP (5 reps) | 5/5 pass ทุกมิติ + trigger 12/12 + over-app 3/3 (typo fix ไม่มี ceremony, diff ยืนยันแก้คำเดียว) |

Gotchas ที่เจอระหว่างรอบ: ship agents แชร์ playwright browser กับ session หลักแล้ว navigate ชนกัน (สอง agent จับได้เองว่า render หน้าผิดผ่าน screenshot) และ agent หนึ่งปิด http server ของ harness ตอน cleanup — รอบหน้าให้ agent ใช้ headless chrome ของตัวเองหรือรันวัดหลัง workflow จบ
