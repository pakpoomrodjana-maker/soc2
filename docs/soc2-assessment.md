# สเปกโครงการ SOC 2 Assessment

สถานะ: ร่าง 1 — หัวข้อที่มี `[ต้องยืนยัน]` ต้องสรุปก่อนลงโค้ดส่วนนั้น
เอกสารนี้ถูกโหลดอัตโนมัติผ่าน `opencode.json` (`instructions`) คู่กับ `AGENTS.md`

## 1. เป้าหมาย

เว็บแอปสำหรับทำแบบทดสอบความรู้ SOC 2 ผู้ใช้ทั่วไปทำข้อสอบและดูผลของตนเอง
แอดมินจัดการโจทย์/เฉลย ดูภาพรวมคะแนน และเขียนความเห็นในข้อที่ผู้ใช้ตอบผิด

## 2. บทบาทและสิทธิ์

| การกระทำ | user | admin |
| --- | --- | --- |
| เข้าสู่ระบบด้วย email/password หรือ Google | ✓ | ✓ |
| ดูโจทย์ที่เปิดใช้งาน (ไม่เห็นเฉลย) | ✓ | ✓ |
| ส่งคำตอบและดูคะแนนของตนเอง | ✓ | ✓ |
| ดูประวัติและรายละเอียด assessment ของตนเอง | ✓ | ✓ |
| ดู `admin_comment` ในข้อที่ตนเองตอบ | ✓ | ✓ |
| ดูคะแนน/ประวัติของผู้ใช้อื่น | — | ✓ |
| สร้าง/แก้ไข/ปิดใช้งานโจทย์และเฉลย | — | ✓ |
| เขียน/แก้ `admin_comment` ในคำตอบ | — | ✓ |
| ดู dashboard ภาพรวมและคะแนนเฉลี่ย | — | ✓ |

กฎเหล็ก:

- สิทธิ์ถูกบังคับที่ backend ทุกครั้ง การซ่อนเมนูใน UI ไม่ถือเป็นการป้องกัน
- role อ่านจากตาราง `profiles` ไม่ได้มาจากการส่งมาจาก client
- endpoint ของ admin ต้องตอบ `403` เมื่อผู้เรียกเป็น `user`

## 3. เส้นทางผู้ใช้

### user

1. `/login` — email/password หรือ Google
2. `/quiz` — ทำข้อสอบชุดปัจจุบัน
3. ส่งคำตอบ → เห็นคะแนนทันที
4. `/dashboard` — ประวัติการทำและคะแนนของตนเอง
5. `/dashboard/assessments/[id]` — ดูข้อที่ตอบ, เฉลย, และ `admin_comment`

### admin

1. `/admin` — จำนวนผู้ทำ, จำนวนครั้ง, คะแนนเฉลี่ย, สรุปภาพรวม
2. `/admin/questions` — รายการโจทย์, สร้าง/แก้ไข/ปิดใช้งาน
3. `/admin/assessments` — รายการ assessment ของผู้ใช้
4. `/admin/assessments/[id]` — ดูคำตอบรายข้อและเขียน `admin_comment`

## 4. โครงสร้างข้อมูล

ตารางหลัก 4 ตาราง: `profiles`, `questions`, `assessments`, `assessment_answers`

### profiles (กำหนดไว้แล้ว)

| คอลัมน์ | ชนิด | หมายเหตุ |
| --- | --- | --- |
| `id` | uuid PK | อ้าง `auth.users(id)` |
| `email` | text | |
| `full_name` | text | |
| `role` | text | `'user' \| 'admin'` |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

### questions (ยืนยันจากฐานข้อมูลจริง)

| คอลัมน์ | ชนิด | หมายเหตุ |
| --- | --- | --- |
| `id` | uuid PK | |
| `control_code` | text | เช่น `CC6.1` |
| `category` | text | หมวดของข้อสอบ เช่น `Security` |
| `question_text` | text | |
| `options` | jsonb | array ของ `{ "key": "A", "text": "..." }` |
| `correct_option` | text | key ของตัวเลือกที่ถูก |
| `explanation` | text | เฉลย/คำอธิบาย |
| `is_active` | boolean | ค่าเริ่มต้น `true`; ปิดใช้งานแทนการลบ |
| `created_by` | uuid nullable | ผู้สร้างโจทย์ |
| `created_at`, `updated_at` | timestamptz | |

### assessments (ยืนยันจากฐานข้อมูลจริง + migration)

| คอลัมน์ | ชนิด | หมายเหตุ |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid FK | อ้าง `profiles(id)` |
| `total_score` | integer | คะแนนที่ได้ คำนวณที่ server |
| `max_score` | integer | จำนวนข้อทั้งหมดของชุดนั้น |
| `score_percentage` | numeric(5,2) | ร้อยละของคะแนนรวม |
| `submitted_at` | timestamptz | |
| `is_passed` | boolean | ผลผ่านตามเกณฑ์ที่ใช้ตอนส่ง |
| `applied_min_overall` | numeric(5,2) | เกณฑ์คะแนนรวมที่ใช้ตอนส่ง |
| `applied_min_category` | numeric(5,2) | เกณฑ์แต่ละหมวดที่ใช้ตอนส่ง |

จำนวนข้อของแต่ละครั้งอ่านจาก `max_score` ซึ่งบันทึกตอนส่งคำตอบ

### assessment_answers (ยืนยันจากฐานข้อมูลจริง)

| คอลัมน์ | ชนิด | หมายเหตุ |
| --- | --- | --- |
| `id` | uuid PK | |
| `assessment_id` | uuid FK | `on delete cascade` |
| `question_id` | uuid FK | |
| `selected_option` | text | key ของตัวเลือก |
| `is_correct` | boolean | คำนวณที่ server |
| `admin_comment` | text nullable | เฉพาะ admin แก้ไข |
| `commented_by` | uuid nullable | admin ที่เขียนความเห็นล่าสุด |
| `commented_at` | timestamptz nullable | เวลาที่เขียนความเห็นล่าสุด |

เพิ่ม unique constraint `(assessment_id, question_id)` กันคำตอบซ้ำ

### assessment_settings (ยืนยัน)

| คอลัมน์ | ชนิด | หมายเหตุ |
| --- | --- | --- |
| `id` | integer PK | ค่าเริ่มต้น `1` (ใช้แถวเดียว) |
| `min_overall_percentage` | numeric(5,2) | ค่าเริ่มต้น `50.00` |
| `min_category_percentage` | numeric(5,2) | ค่าเริ่มต้น `50.00` |
| `updated_at` | timestamptz | |
| `updated_by` | uuid nullable | admin ที่แก้ไขล่าสุด |

ใช้แถวล่าสุดเพียงแถวเดียว; ถ้าไม่มีแถว backend ใช้ค่าเริ่มต้น 50/50

## 5. API ที่ต้องมี (path ยืนยันแล้ว)

ทุก path อยู่ใต้ `/api` และยกเว้นที่ระบุว่า public ต้องมี `Authorization: Bearer {supabase access token}`

### ผู้ใช้

| Method | Path | ผลลัพธ์ |
| --- | --- | --- |
| GET | `/me` | profile ของผู้เรียก |
| GET | `/questions` | โจทย์ที่ `is_active` — **ห้ามมี `correct_option` และ `explanation`** |
| POST | `/assessments` | รับ `{ answers: [{ questionId, selectedOption }] }` แล้วคืน `{ id, score, total }` |
| GET | `/assessments` | ประวัติของตนเอง |
| GET | `/assessments/:id` | รายละเอียดของตนเอง (เจ้าของเท่านั้น) |

### แอดมิน

| Method | Path | ผลลัพธ์ |
| --- | --- | --- |
| GET | `/admin/stats` | ภาพรวมและคะแนนเฉลี่ย |
| GET | `/admin/assessments` | รายการ assessment + ชื่อผู้ใช้ |
| GET | `/admin/assessments/:id` | รายละเอียดพร้อมคำตอบ |
| PATCH | `/admin/answers/:id` | บันทึก `admin_comment` |
| GET | `/admin/questions` | รวมข้อที่ปิดใช้งาน |
| POST | `/admin/questions` | สร้างโจทย์ |
| PATCH | `/admin/questions/:id` | แก้ไข/เปิด-ปิดใช้งาน |
| DELETE | `/admin/questions/:id` | ปิดใช้งาน (`is_active = false`) |
| GET | `/admin/settings` | เกณฑ์การผ่านปัจจุบัน |
| PATCH | `/admin/settings` | แก้ไขเกณฑ์การผ่าน |

หมายเหตุความปลอดภัย:

- การตรวจ JWT ใช้ key/secret ฝั่ง backend เท่านั้น
- `correct_option` และ `explanation` ส่งกลับได้เฉพาะหลังผู้ใช้ส่งคำตอบแล้ว และเฉพาะ assessment ที่ตนเป็นเจ้าของ หรือผู้เรียกเป็น admin
- คะแนนต้องคำนวณจากคำตอบที่บันทึกในฐานข้อมูล ห้ามรับ `score` จาก client

## 6. กติกาการให้คะแนน (ยืนยันแล้ว)

- ชนิดข้อสอบ: เลือกตอบข้อเดียว ตัวเลือกมี key `A`–`D` (backend รับ 2–6 ตัวเลือก)
- คะแนน: ข้อละ 1 คะแนน
- ดึงโจทย์ทั้งหมดที่ `is_active = true` ต่อครั้ง และไม่สุ่มลำดับข้อ
- เกณฑ์ผ่าน: ต้องผ่านทั้งสองเงื่อนไข
  - คะแนนรวม ≥ `min_overall_percentage`
  - คะแนนของทุกหมวดที่มีข้อสอบ ≥ `min_category_percentage`
- ใช้เกณฑ์ปัจจุบัน ณ เวลาที่ส่ง และบันทึกค่าเกณฑ์ที่ใช้ลงใน assessment
- ทำซ้ำได้ไม่จำกัด; แต่ละครั้งเป็น assessment ใหม่
- หลังปิดใช้งานโจทย์ ข้อนั้นไม่ถูกดึงไปทำใหม่ แต่ประวัติเดิมยังอ้างอิงได้

## 7. หน้าจอและจำนวนข้อมูล

| หน้า | ต้องมี | สถานะว่าง |
| --- | --- | --- |
| `/login` | ฟอร์ม email/password, ปุ่ม Google, error ที่อ่านรู้เรื่อง | — |
| `/quiz` | รายการคำถาม, เลือกคำตอบ, แถบความคืบหน้า, ปุ่มส่ง | "ยังไม่มีโจทย์ที่เปิดใช้งาน" |
| `/dashboard` | ตาราง/รายการประวัติของตนเอง + คะแนน | "ยังไม่เคยทำแบบทดสอบ" |
| `/dashboard/assessments/[id]` | สรุปคะแนน, คำตอบ, เฉลย, `admin_comment` | — |
| `/admin` | ตัวเลขภาพรวมที่มี label และช่วงเวลา | "ยังไม่มีข้อมูลการทำแบบทดสอบ" |
| `/admin/questions` | ตารางโจทย์ + สถานะ + ปุ่มแก้ไข | "ยังไม่มีโจทย์" |
| `/admin/assessments` | ตารางผู้ทำและคะแนน | "ยังไม่มีผู้ส่งคำตอบ" |
| `/admin/assessments/[id]` | คำตอบรายข้อ + ฟอร์มความเห็น | — |

ทุกหน้าที่ดึงข้อมูลต้องมี loading, error และ empty state ไม่ปล่อยให้จอว่างโดยไม่บอกสาเหตุ

## 8. Acceptance criteria

### Auth และสิทธิ์

- [ ] ล็อกอิน email/password และ Google ได้ และ session อยู่หลัง refresh
- [ ] ออกจากระบบแล้วเรียก endpoint ที่ต้องยืนยันตัวตนได้ `401`
- [ ] `user` เรียก endpoint admin ได้ `403`
- [ ] `user` เปิด assessment ของคนอื่นไม่ได้
- [ ] role มาจาก `profiles` เท่านั้น

### Quiz

- [ ] network response ของโจทย์ไม่มี `correct_option`/`explanation`
- [ ] ส่งคำตอบแล้วได้คะแนนที่ตรงกับเฉลยในฐานข้อมูล
- [ ] ส่งซ้ำ/แก้คำตอบหลังส่งแล้วไม่ทำให้คะแนนเพี้ยน
- [ ] ไม่มีโจทย์ active แสดง empty state ไม่ error

### Dashboard และ admin

- [ ] user เห็นเฉพาะประวัติของตนเอง
- [ ] admin เห็นคะแนนเฉลี่ยตรงกับข้อมูลจริง
- [ ] admin สร้าง/แก้โจทย์แล้วสะท้อนในหน้า quiz
- [ ] `admin_comment` ที่ admin บันทึกปรากฏให้เจ้าของ assessment เห็น
- [ ] ตัวเลขทุกตัวมี label และขอบเขตข้อมูลชัดเจน

### คุณภาพ

- [ ] `frontend`: `npm run lint` และ `npm run build` ผ่าน
- [ ] `backend`: `npm run lint`, `npm test`, `npm run build` ผ่าน
- [ ] ข้อความ UI เป็นภาษาไทย กระชับ และไม่มีคำโฆษณา
- [ ] ใช้งานบนความกว้างมือถือได้ และตาราง admin เลื่อนแนวนอนได้
- [ ] ไม่มี secret หรือ `.env` ในไฟล์ที่เปลี่ยนแปลง

## 9. สิ่งที่ตัดสินใจแล้ว

1. สคีมาจริงของ `questions`, `assessments`, `assessment_answers` และ `assessment_settings`
2. ชนิดข้อสอบ: เลือกตอบข้อเดียว, ดึงทุกข้อที่ active, ไม่สุ่ม
3. เกณฑ์ผ่าน: ภาพรวมและรายหมวดตาม `assessment_settings`; จำนวนข้อต่อครั้ง = ทุกข้อ active
4. `/admin` แสดงจำนวนผู้ใช้, ผู้ที่เคยทำ, จำนวนครั้ง, คะแนนเฉลี่ยร้อยละ, อัตราผ่าน
5. การสร้าง `profiles` เมื่อสมัครใหม่ยังต้องตั้ง trigger ฝั่ง Supabase (ไม่อยู่ในขอบเขต backend)
6. Supabase project และ env keys ตั้งค่าแล้ว; Google OAuth ต้องเปิดใน Supabase dashboard
7. ปิดใช้งานโจทย์ด้วย `is_active = false` ไม่ลบจริง
