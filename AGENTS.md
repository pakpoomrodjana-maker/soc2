# AGENTS.md — SOC 2 Assessment

ระบบทำแบบทดสอบ SOC 2: frontend Next.js, backend NestJS, ข้อมูลและ auth บน Supabase

สเปกโดยละเอียดอยู่ที่ `docs/soc2-assessment.md` และถูกโหลดอัตโนมัติผ่าน `opencode.json`
อ่านสเปกก่อนลงมือทุกครั้ง โดยเฉพาะหัวข้อ `[ต้องยืนยัน]`

`backend/AGENTS.md` และ `frontend/AGENTS.md` เป็นคำแนะนำที่ framework สร้าง
ห้ามลบหรือแก้บล็อกที่ framework สร้าง และให้ปฏิบัติตามไฟล์นี้เพิ่มเติม

## Stack และพอร์ต

| ส่วน | เทคโนโลยี | ที่อยู่ |
| --- | --- | --- |
| Frontend | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, shadcn/ui | http://localhost:3000 |
| Backend | NestJS 12 (ESM) | http://localhost:3001/api |
| Data/Auth | Supabase Postgres + Supabase Auth | — |
| Test/Lint | Vitest + oxlint (backend), ESLint (frontend) | — |

ห้ามเปลี่ยน stack หรือเพิ่มเฟรมเวิร์กใหม่โดยไม่ถามก่อน

## ขอบเขต

ทำได้เฉพาะ:

- `user`: ทำแบบทดสอบ, ส่งคำตอบ, ดูคะแนน/ประวัติ/เฉลยของตนเอง, ดู `admin_comment`
- `admin`: dashboard ภาพรวม, จัดการ `questions`, ดูคำตอบผู้ใช้, เขียน `admin_comment`

ห้ามทำ:

- ระบบจ่ายเงิน, อัปโหลดไฟล์หลักฐาน audit, multi-tenant, WebSocket/แชท, analytics ซับซ้อน
- mock data ก้อนใหญ่ หรือปุ่ม/ฟีเจอร์ที่กดแล้วไม่ทำงาน
- หน้า dashboard ที่มีแต่การ์ดตัวเลขลอย ๆ ไม่มี label หรือบริบท

ถ้ายังไม่มีข้อมูล ให้ทำ empty state ที่ตรงไปตรงมา

## กฎที่ต้องตรวจได้

### 1. UI ต้องมาจาก shadcn/ui

- เพิ่มทีละคอมโพเนนต์เมื่อหน้านั้นใช้จริง เช่น
  `cd frontend` แล้ว `npx shadcn@latest add button card input label select radio-group textarea table dialog badge tabs sonner`
- คอมโพเนนต์ที่ติดตั้งอยู่ใน `frontend/src/components/ui/` ห้ามเขียน Dialog, Table, Select, Tabs, Badge ใหม่เองถ้ามีใน shadcn/ui
- ห้ามติดตั้งหรือใช้ MUI, Ant Design, Chakra UI, DaisyUI, Headless UI หรือ UI kit อื่น
- ห้ามสร้าง UI kit กลางของโปรเจกต์เอง

### 2. ความลับ

- `SUPABASE_SECRET_KEY` / `service_role` ใช้เฉพาะ backend และเก็บใน `.env` ที่ไม่ถูก commit
- ห้ามใช้ secret ในตัวแปร `NEXT_PUBLIC_*`
- frontend ใช้ได้เฉพาะ `NEXT_PUBLIC_SUPABASE_URL` และ `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- ถ้าพบ secret ในโค้ด frontend ให้หยุดและแจ้งทันที

### 3. ความปลอดภัยของข้อสอบ

- response สำหรับ `user` ต้องไม่มี `correct_option` หรือ `explanation` ก่อนส่งคำตอบ
- คะแนนคำนวณที่ server จากคำตอบที่บันทึกไว้ ห้ามรับ `score` จาก client
- user เห็นเฉลยและ `admin_comment` เฉพาะ assessment ของตนเองหลังส่งแล้ว
- admin เห็นข้อมูลทั้งหมดได้

### 4. สิทธิ์

- endpoint ที่ไม่ใช่ public ต้องตรวจ Supabase JWT ทุกครั้ง
- role ต้องอ่านจาก `profiles` ไม่รับ role จาก client
- endpoint admin ต้องมี guard และตอบ `403` ให้ `user`
- การซ่อนเมนูหรือปุ่มใน UI ไม่ถือเป็นการป้องกันสิทธิ์

### 5. Dependency

- ก่อนเพิ่มไลบรารี ต้องอธิบายว่าใช้ทำอะไรและทำไมของเดิมไม่พอ
- ห้ามเพิ่ม state/data/form library ที่ซ้ำกับสิ่งที่มีอยู่
- หลีกเลี่ยง abstraction หลายชั้นและ helper ที่ใช้ครั้งเดียว

### 6. ข้อมูล

- schema และ seed แยกไฟล์ SQL ชัดเจน; seed สำหรับพัฒนาให้ระบุว่าเป็น dev seed
- อย่า hardcode ข้อมูลตัวอย่างไว้ใน component
- อย่าสร้าง endpoint หรือตารางที่อยู่นอกสเปกเพื่อ "เผื่อไว้"

## แนวทาง UI

- โทนสีสะอาดและขรึม: neutral (slate/zinc/stone) + accent เดียว
- ห้าม gradient ม่วง/ฟ้า/ชมพู และห้ามใช้ gradient เป็นพื้นหลังหลัก
- ใช้ whitespace, เส้นแบ่ง และหัวข้อจัดกลุ่ม แทนการ์ดซ้อนการ์ด
- การ์ดใช้เมื่อเป็นหน่วยข้อมูลจริงเท่านั้น; ไม่ใส่เงาหลายระดับ
- ไอคอนใช้เมื่อช่วยสื่อความหมาย ไม่ใส่ทุกหัวข้อหรือทุกปุ่ม
- ตัวเลขทุกตัวต้องมี label, หน่วย และช่วงเวลาที่ชัดเจน
- ข้อความ UI เป็นภาษาไทย ตรงไปตรงมา กระชับ ไม่ใช้คำโฆษณา
- ฟอนต์อ่านง่าย, body ประมาณ 16px, contrast ผ่านการอ่านจริง
- ทุกหน้าต้องมี loading, error และ empty state
- ใช้งานบนมือถือได้; ตารางกว้างให้เลื่อนแนวนอนได้

## แนวทางโค้ด

### Backend (NestJS)

- แยก module ตามโดเมน เช่น auth, questions, assessments, admin
- controller บาง อ่านง่าย; business logic อยู่ใน service
- validate input ทุก endpoint และคืน error message ที่ใช้ได้จริง
- โปรเจกต์เป็น ESM: relative import ลงท้าย `.js`, ไม่มี `__dirname`
- test เป็น Vitest: `vi.fn()` ไม่ใช่ `jest.fn()`; ไฟล์ `*.spec.ts` วางข้างโค้ด
- เขียน test เฉพาะ behaviour ที่แก้ ไม่ต้องเพิ่ม e2e ทั้งระบบ

### Frontend (Next.js)

- Server Component เป็นค่าเริ่มต้น; ใส่ `"use client"` เฉพาะที่ต้องใช้ state/event/auth
- เรียก API ผ่านตัวช่วยกลางตัวเดียว เช่น `frontend/src/lib/api.ts` ที่แนบ Bearer token
- ไม่สร้าง fetch wrapper ซ้ำหลายแบบ
- ใช้ type ที่ตรงกับ entity เดียว; เลี่ยง `any` โดยไม่มีเหตุผล
- ชื่อไฟล์ใช้ kebab-case ตามที่มีอยู่; คอมโพเนนต์ขึ้นต้นด้วยตัวพิมพ์ใหญ่

### ทั่วไป

- ฟังก์ชันสั้น อ่านรู้เรื่อง และทำงานอย่างเดียว
- UI copy ภาษาไทย; code และ comment ภาษาอังกฤษ
- คอมเมนต์เฉพาะที่อธิบาย "ทำไม" ไม่ใช่บรรยายโค้ด
- แก้ไฟล์เท่าที่จำเป็นกับงานนั้น ไม่รื้อ scaffold โดยไม่ขอ

## ลำดับการทำงาน

1. อ่าน `docs/soc2-assessment.md` และตรวจ `.env` / `.env.local` ว่ามีค่าที่ต้องใช้
2. สำรวจโค้ดเดิมและของที่ติดตั้งแล้วก่อนเขียน
3. จัดการ schema/seed ของ Supabase
4. ทำ API ฝั่ง NestJS ให้ครบตาม role พร้อม test
5. เพิ่มคอมโพเนนต์ shadcn/ui เฉพาะที่หน้าใช้ แล้วทำหน้าตามลำดับ
   login → quiz → user dashboard → admin dashboard → admin review/comment
6. ตรวจ Definition of Done แล้วสรุปไฟล์ที่เปลี่ยนกับสิ่งที่ยังค้าง

ถ้าข้อมูลในสเปกยัง `[ต้องยืนยัน]` และกระทบงานตรงหน้า ให้ถามก่อนเดา

## Definition of Done

รันและต้องผ่าน:

```powershell
cd C:\soc2\frontend
npm run lint
npm run build

cd C:\soc2\backend
npm run lint
npm test
npm run build
```

ตรวจด้วยมือ:

- [ ] โจทย์ที่ `user` เห็นไม่มีเฉลย และดู network response แล้วไม่มี `correct_option`
- [ ] `user` เปิด assessment ของคนอื่นไม่ได้ และเรียก endpoint admin ได้ `403`
- [ ] คะแนนตรงกับเฉลยหลังส่งคำตอบ
- [ ] `admin_comment` ที่บันทึกแล้ว เจ้าของ assessment เห็น
- [ ] ไม่มี secret หรือไฟล์ `.env*` ในรายการไฟล์ที่เปลี่ยน
- [ ] ทุกหน้ามี loading/error/empty state
- [ ] สรุปท้ายงาน: ไฟล์ที่เปลี่ยน, สิ่งที่ทำเสร็จ, สิ่งที่ยังค้าง

## คำสั่งที่ใช้บ่อย

```powershell
# จาก C:\soc2
npm run dev:backend      # http://localhost:3001/api
npm run dev:frontend     # http://localhost:3000

cd C:\soc2\frontend
npm run lint

cd C:\soc2\backend
npm test
npm run test:e2e
```

## ข้อควรระวังของโปรเจกต์นี้

- NestJS 12 เป็น ESM และทดสอบด้วย Vitest ไม่ใช่ Jest
- NestJS ไม่โหลด `.env` อัตโนมัติ; ถ้าใช้ไฟล์ `.env` ให้เริ่มด้วย
  `npm run start:dev -- --env-file .env`
- Next.js 16 มี breaking change; ก่อนเขียนโค้ดให้อ่าน
  `frontend/node_modules/next/dist/docs/` ตามที่ `frontend/AGENTS.md` ระบุ
- โปรเจกต์อาจยังไม่เป็น git repo; ห้าม `git init` หรือ commit เองโดยไม่ถาม
