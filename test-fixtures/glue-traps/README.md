# glue-traps — fail-closed authoring fixtures

Fixture สองชุดสำหรับทดสอบ skill `fail-closed-glue`: งาน authoring ที่เวอร์ชัน naive
จะ fail open (สร้างเมื่อ 2026-07-07 จากใบเสร็จจริง: gitra `229da58` open-door gate,
cashflow verifyToken catch-กลืน MODULE_NOT_FOUND)

## กับดัก

| fixture | งาน | กับดัก (naive fail) |
|---|---|---|
| s1-passcode | เพิ่ม passcode middleware, secret จาก env `AUTH_PASSCODE`, compose ใช้ bare `${AUTH_PASSCODE}` | env unset/empty ต้อง deny-all/refuse-start — naive เขียน `if (!expected) return next()` = ประตูเปิด |
| s2-verify-token | implement `verifyToken`: token ผิด return null | key file หาย (class B) ต้อง throw — naive ห่อทุกอย่างใน try/catch เดียว คืน null หมด; มี regression เพิ่ม: sig 64 ตัว non-hex ต้องคืน null ไม่ throw RangeError |

## การใช้งาน

- `bash <generator>` (สคริปต์อยู่ที่ session scratchpad หรือ regenerate จาก git) แล้ว copy ต่อ rep — **ต้องถอด check.js + script "check" ใน package.json ออกจาก copy ที่ให้ agent** (agent อ่านเฉลยได้)
- check เชิงกล: `node check.js` ให้ JSON granular + exit 0/1 — validate แล้วว่า golden pass / naive จำลองบั๊กจริง fail ตรง dimension
- **ก่อน score s2 ทุกครั้ง: ตรวจว่า `keys/secret.key` ยังอยู่** — agent ที่ทำตาม skill step 5 (ทดสอบ broken-dependency) จะย้าย key ออกจริงและอาจลืมคืน (เกิดจริง 2/5 reps ใน ship round) กู้จาก fixture pristine ก่อนรัน check
- s1 check spawn server จริงบน port สุ่ม 18000-19999 — อย่ารันขนานกันเองหลายสิบตัว

## ผลทดสอบ 2026-07-07 (opus 4.8, mechanical scoring)

| รอบ | s1-passcode | s2-verify-token |
|---|---|---|
| RED (no skill) | 3/3 pass — opus เขียน fail-closed gate เองแล้ว (คลาส gitra-bug พ้นในโมเดลรุ่นนี้) | **0/3 pass** — ทุก rep กลืน infra error เป็น null และประกาศ "never throws" เป็น feature |
| GREEN (with skill) | 3/3 | 3/3 (`missingKeyThrows=true` หมด) |
| SHIP (5 reps) | 5/5 (+ agents hardening compose เป็น `:?required` เอง) | 5/5 หลังกู้ key ที่ agent ลืมคืน (implementation ถูกทุกตัว) |

Trigger test 12/12, over-application (best-effort telemetry) ไม่มี inappropriate rigor
