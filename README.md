# Soc2 Starter — Next.js + NestJS

โปรเจกต์เริ่มต้นแบบ frontend/backend แยกกัน

## แนวทางการพัฒนา

- `AGENTS.md` — กติกาการทำงานของ agent ในโปรเจกต์นี้
- `docs/soc2-assessment.md` — สเปกและ acceptance criteria ของระบบ SOC 2 Assessment
  (โหลดอัตโนมัติผ่าน `opencode.json`)

อ่านทั้งสองไฟล์ก่อนเริ่มงาน และอัปเดตเมื่อขอบเขตหรือข้อตกลงเปลี่ยน

| ส่วน | เทคโนโลยี | โฟลเดอร์ | URL |
| --- | --- | --- | --- |
| Frontend | Next.js 16 (App Router, TypeScript, Tailwind CSS 4) | `frontend/` | http://localhost:3000 |
| Backend | NestJS 12 (TypeScript, ESM) | `backend/` | http://localhost:3001/api |

## สิ่งที่ต้องมี

- Node.js 22.22.3+ หรือ 24.15+ (เครื่องนี้ใช้ v24.14.1 — ใช้งานได้ แต่ Nest CLI จะมี warning เรื่อง engine)
- npm

## วิธีรัน (2 terminal)

```powershell
# Terminal 1 — backend
cd C:\soc2\backend
npm run start:dev

# Terminal 2 — frontend
cd C:\soc2\frontend
npm run dev
```

หรือจาก root `C:\soc2`:

```powershell
npm run dev:backend    # terminal 1
npm run dev:frontend   # terminal 2
```

เปิด http://localhost:3000 จะถูกพาไปหน้าเข้าสู่ระบบ (`/login`)

## การเตรียมฐานข้อมูล

ตารางหลักมีอยู่แล้วใน Supabase ให้รัน migration เพิ่มคอลัมน์และปิดการเข้าถึงตารางตรงจาก client:

```powershell
# รันไฟล์นี้ใน Supabase SQL Editor
supabase/migrations/202611230001_scoring_and_access.sql
```

Migration นี้เพิ่ม `max_score`, `score_percentage`, `is_passed`,
`applied_min_overall`, `applied_min_category`, สร้างแถวเริ่มต้นของ
`assessment_settings` (50/50) และ revoke สิทธิ์ตารางจาก
`anon`/`authenticated` เพื่อไม่ให้เรียก PostgREST ตรงแล้วเห็น `correct_option`

## API

ทุก path อยู่ใต้ `http://localhost:3001/api` และต้องส่ง
`Authorization: Bearer <supabase access token>` ยกเว้น `/` กับ `/health`

| Method | Path | คำอธิบาย |
| --- | --- | --- |
| GET | `/me` | profile ของผู้เรียก |
| GET | `/questions` | โจทย์ที่ active (ไม่มีเฉลย) |
| POST | `/assessments` | ส่งคำตอบและคำนวณคะแนนที่ server |
| GET | `/assessments` | ประวัติของตนเอง |
| GET | `/assessments/:id` | รายละเอียดของตนเอง |
| GET | `/admin/stats` | ภาพรวมและอัตราผ่าน |
| GET | `/admin/assessments` | รายการ assessment ทั้งหมด |
| GET | `/admin/assessments/:id` | รายละเอียดพร้อมคำตอบ |
| PATCH | `/admin/answers/:id` | บันทึก `admin_comment` |
| GET, PATCH | `/admin/settings` | อ่าน/แก้เกณฑ์การผ่าน |
| GET, POST | `/admin/questions` | ดู/สร้างโจทย์ |
| PATCH, DELETE | `/admin/questions/:id` | แก้ไข/ปิดใช้งานโจทย์ |

ทดสอบเร็ว ๆ:

```powershell
curl http://localhost:3001/api/health
```

## โครงสร้างไฟล์สำคัญ

```
C:\soc2
├─ package.json              # สคริปต์ช่วยรันจาก root
├─ docs/soc2-assessment.md   # สเปกที่ยืนยันแล้ว
├─ supabase/migrations/      # SQL ที่ต้องรันใน Supabase
├─ frontend/
│  ├─ src/app/login/         # เข้าสู่ระบบ
│  ├─ src/app/quiz/          # ทำแบบทดสอบ
│  ├─ src/app/dashboard/     # ประวัติและรายละเอียดผล
│  ├─ src/app/admin/         # ภาพรวม, จัดการโจทย์, ตรวจคำตอบ
│  ├─ src/components/ui/     # shadcn/ui
│  ├─ src/lib/api.ts         # fetch helper แนบ Bearer token
│  └─ .env.example           # NEXT_PUBLIC_*
└─ backend/
   ├─ src/auth/              # AuthGuard, AdminGuard, /me
   ├─ src/questions/         # โจทย์สำหรับ user และ admin
   ├─ src/assessments/       # การส่งคำตอบและคำนวณคะแนน
   ├─ src/admin/             # stats, รายการ, comment, settings
   ├─ src/settings/          # เกณฑ์การผ่าน
   ├─ src/supabase/          # REST/auth client ฝั่ง server
   └─ .env.example           # PORT, FRONTEND_URL, SUPABASE_*, OBSERVE_*
```

## ค่าที่ตั้งไว้ให้แล้ว

- Backend ทำงานที่พอร์ต **3001** (เปลี่ยนได้ด้วย env `PORT`)
- Route ทั้งหมดของ backend อยู่ใต้ prefix **`/api`**
- เปิด **CORS** ให้ origin `http://localhost:3000` (เปลี่ยนได้ด้วย env `FRONTEND_URL`)
- Frontend เรียก API ผ่าน `NEXT_PUBLIC_API_URL` (ค่าเริ่มต้น `http://localhost:3001`)
- `frontend/.env.local` ใช้เฉพาะค่าสาธารณะ: `NEXT_PUBLIC_API_URL`,
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Backend ใช้ `SUPABASE_SECRET_KEY` เท่านั้นและไม่ส่งค่านี้ออกไปยัง client

> หมายเหตุ: NestJS ไม่ได้โหลด `.env` อัตโนมัติในโปรเจกต์นี้ ถ้าต้องการใช้ไฟล์ `.env`
> ให้รัน `npm run start:dev -- --env-file .env` (คัดลอกจาก `.env.example` ก่อน)

## คำสั่งที่มีประโยชน์

```powershell
cd C:\soc2\frontend
npm run dev        # dev server
npm run build      # production build
npm run lint       # eslint

cd C:\soc2\backend
npm run start:dev  # dev server (watch mode)
npm run build      # compile ไปที่ dist/
npm test           # unit tests (Vitest)
npm run test:e2e   # e2e tests (Vitest + supertest)
```

## ตัวอย่างการเพิ่ม endpoint ใหม่

`backend/src/app.controller.ts`

```ts
@Get('hello/:name')
sayHello(@Param('name') name: string) {
  return { message: `Hello ${name}` };
}
```

เรียกจาก frontend: `fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/hello/somchai`)`

## หมายเหตุ

- NestJS Observe (telemetry) ถูก scaffold มาให้แต่ยังไม่เชื่อม ถ้าต้องการใช้ให้รัน
  `npx @nestjs/observe link` ในโฟลเดอร์ `backend` (ไม่บังคับ) — ถ้าไม่ใช้สามารถลบ
  `ObserveModule` ใน `src/app.module.ts` ออกได้
- เครื่องนี้ยังไม่ได้ติดตั้ง Git โปรเจกต์จึงยังไม่เป็น git repo
