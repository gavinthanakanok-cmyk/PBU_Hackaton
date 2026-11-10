# Spec: ปลานิล โครงสร้างภายใน (Tilapia, internal anatomy)

ต่อจาก `specs/tilapia-external.md` ใช้โมเดลเดียวกัน ไฟล์ .glb เดียวกัน และ armature เดียวกัน ผู้ใช้อนุมัติเมื่อ 2026-11-10

## 1. ชั้น (layer) และระบบ (system)

ทุกชิ้นส่วน ทั้งภายนอกและภายใน ต้องมี `layer` หนึ่งค่า และ `systems` อย่างน้อยหนึ่งค่า

| layer | ชื่อไทย | ชิ้นส่วน |
|---|---|---|
| `skin` | ผิวหนังและครีบ | `body`, `mouth`, `eye`, `nostril`, `operculum`, `gill`, `lateral_line`, `vent`, ครีบทั้ง 5 แบบ |
| `muscle` | กล้ามเนื้อ | ดูตารางข้อ 2 |
| `skeleton` | กระดูก | ดูตารางข้อ 2 |
| `organ` | อวัยวะ | ดูตารางข้อ 2 |

| system id | ชื่อไทยเบื้องต้น |
|---|---|
| `integumentary` | ระบบผิวหนัง |
| `movement` | การเคลื่อนที่ |
| `skeletal` | ระบบโครงกระดูก |
| `muscular` | ระบบกล้ามเนื้อ |
| `nervous` | ระบบประสาทและอวัยวะรับความรู้สึก |
| `circulatory` | ระบบหมุนเวียนเลือด |
| `respiratory` | ระบบหายใจ |
| `digestive` | ระบบย่อยอาหาร |
| `excretory` | ระบบขับถ่าย |
| `reproductive` | ระบบสืบพันธุ์ |
| `buoyancy` | การลอยตัว |

biology-content เลือกชื่อไทยตาม สสวท. และเสนอแก้ system id ได้ในรายงาน

## 2. ชิ้นส่วนภายใน (สัญญากลาง)

| รหัสในเนื้อหา | ชื่อ object ในโมเดล | layer | systems | ชื่อไทยเบื้องต้น |
|---|---|---|---|---|
| `skull` | `skull` | skeleton | skeletal | กะโหลกและขากรรไกร ส่วนขากรรไกรล่างต้องขยับตาม bone ขากรรไกรเดิม |
| `vertebral_column` | `vertebral_column` | skeleton | skeletal | กระดูกสันหลัง |
| `ribs` | `ribs_l`, `ribs_r` | skeleton | skeletal | ซี่โครง |
| `fin_rays` | `fin_rays` | skeleton | skeletal, movement | ก้านครีบ ทุกครีบรวมใน object เดียว ตรงกับตำแหน่งก้านครีบในครีบภายนอก |
| `fin_supports` | `fin_supports` | skeleton | skeletal, movement | กระดูกค้ำครีบ (pterygiophores) และกระดูกฐานครีบหาง |
| `pectoral_girdle` | `pectoral_girdle_l`, `pectoral_girdle_r` | skeleton | skeletal, movement | กระดูกฐานครีบอก |
| `pelvic_girdle` | `pelvic_girdle` | skeleton | skeletal, movement | กระดูกเชิงกราน |
| `myomeres` | `myomeres_l`, `myomeres_r` | muscle | muscular, movement | กล้ามเนื้อลำตัว รูปตัว W เรียงเป็นปล้อง |
| `red_muscle` | `red_muscle_l`, `red_muscle_r` | muscle | muscular, movement | กล้ามเนื้อสีแดง แถบตามแนวเส้นข้างลำตัว |
| `brain` | `brain` | organ | nervous | สมอง |
| `spinal_cord` | `spinal_cord` | organ | nervous | ไขสันหลัง |
| `sinus_venosus` | `sinus_venosus` | organ | circulatory | ไซนัสวีโนซัส |
| `atrium` | `atrium` | organ | circulatory | เอเทรียม |
| `ventricle` | `ventricle` | organ | circulatory | เวนตริเคิล |
| `bulbus_arteriosus` | `bulbus_arteriosus` | organ | circulatory | บัลบัสอาร์เทอริโอซัส |
| `esophagus` | `esophagus` | organ | digestive | หลอดอาหาร |
| `stomach` | `stomach` | organ | digestive | กระเพาะอาหาร |
| `intestine` | `intestine` | organ | digestive | ลำไส้ ขดยาวตามแบบปลากินพืช |
| `liver` | `liver` | organ | digestive | ตับ |
| `gallbladder` | `gallbladder` | organ | digestive | ถุงน้ำดี |
| `spleen` | `spleen` | organ | circulatory | ม้าม biology-content ยืนยันระบบ |
| `swim_bladder` | `swim_bladder` | organ | buoyancy | กระเพาะลม |
| `kidney` | `kidney` | organ | excretory | ไต |
| `urinary_bladder` | `urinary_bladder` | organ | excretory | กระเพาะปัสสาวะ |
| `gonad` | `gonad_l`, `gonad_r` | organ | reproductive | ต่อมเพศ |

ชิ้นส่วนภายนอกเดิมใช้ layer และ systems ดังนี้: `body` skin/integumentary, `mouth` skin/digestive, `nostril` skin/nervous, `operculum` skin/respiratory, `lateral_line` skin/nervous, `vent` skin/digestive+excretory+reproductive, ครีบทุกครีบ skin/movement, `eye` skin/nervous, `gill` skin/respiratory (อยู่ชั้นผิวเพื่อให้หน้าแรกมีตา และเห็นเหงือกตอนหายใจ แก้เมื่อ 2026-11-10)

ถ้า biology-content เห็นว่าควรเพิ่ม ตัด หรือแยกชิ้นส่วน ให้เสนอในรายงานก่อน ห้ามเปลี่ยนรหัสเอง

## 3. โมเดล

- เพิ่มทุกชิ้นส่วนในข้อ 2 ลงใน `models/tilapia/build_tilapia.py` ตัวเดิม ส่งออกเป็น `web/public/models/tilapia.glb` ไฟล์เดียว
- ชิ้นส่วนภายในทุกชิ้นต้อง skin กับ armature เดิม เพื่อให้โค้งตามลำตัวใน `swim` และ animation เดิมทั้ง 3 ท่าต้องทำงานเหมือนเดิม
- วางตำแหน่งและขนาดตาม `specs/tilapia-anatomy-reference.md` ส่วนภายใน ที่ biology-content เขียน อวัยวะต้องอยู่ภายในผิวลำตัวทั้งหมด และไม่ทะลุกัน
- สีอ้างอิงตามธรรมชาติ: กระดูกสีขาวงาช้าง กล้ามเนื้อขาวอมชมพู กล้ามเนื้อสีแดงเป็นแดงเข้ม และอวัยวะแต่ละชิ้นตามสีใน anatomy reference
- วัสดุทุกชิ้นต้องแยกกันต่อชิ้นส่วน เพื่อให้หน้าเว็บปรับความโปร่ง ตัดด้วย clipping plane และไฮไลต์ทีละชิ้นได้
- เกณฑ์ใหม่: ไฟล์ .glb ไม่เกิน 5 MB และรวมทั้งโมเดลไม่เกิน 120,000 สามเหลี่ยม ไม่ใช้ Draco
- เรนเดอร์ภาพตัวอย่างแยกแต่ละชั้น และภาพผ่าซีก ลงใน `models/tilapia/previews/`

## 4. เนื้อหา

- ไฟล์ใหม่ `content/tilapia/internal.json` ใช้ schema เดียวกับ `external.json` โดยมีสิ่งที่เพิ่มดังนี้
  - ใน `system` ใช้ `{ "id": "internal", "name_th": "โครงสร้างภายใน", "name_en": "Internal anatomy" }`
  - ทุก part มี `"layer": "skeleton | muscle | organ"` และ `"systems": ["..."]`
  - มี key ระดับบนสุด `"layers"` เป็นรายการ `{ "id", "name_th", "name_en", "lower", "upper" }` ครบทั้ง 4 ชั้น รวม `skin`
  - มี key ระดับบนสุด `"systems_info"` เป็นรายการ `{ "id", "name_th", "name_en", "lower", "upper" }` ครบทุก system id ในข้อ 1
- แก้ `content/tilapia/external.json` ให้ทุก part มี `layer` และ `systems` ตามข้อ 2
- เนื้อหาแต่ละชิ้นส่วนมี 2 ระดับเหมือนเดิม ระดับ ม.ปลาย ควรเปรียบเทียบกับสัตว์กลุ่มอื่นเมื่อเหมาะสม เช่น หัวใจ 2 ห้องของปลาเทียบกับ 3 และ 4 ห้อง กระเพาะลมเทียบกับปอด

## 5. หน้าเว็บ

- **หน้าเดียวต่อสัตว์:** รวมเนื้อหาจาก `external.json` และ `internal.json` เข้าเป็นมุมมองเดียวของปลานิล ไม่แยกแท็บภายนอกกับภายใน
- **ปุ่มชั้น 4 ปุ่ม:** ผิวหนังและครีบ กล้ามเนื้อ กระดูก และอวัยวะ เปิดปิดแยกกันอิสระ ค่าเริ่มต้นเปิดเฉพาะผิวหนังและครีบ
- **แถบปรับความโปร่งของผิว:** ปรับความโปร่งของชั้นผิวหนังและครีบได้ตั้งแต่ทึบจนเกือบมองไม่เห็น
- **ผิวจางเมื่อซูม:** ทำงานเฉพาะเมื่อเปิดชั้นภายในอย่างน้อยหนึ่งชั้น ยิ่งซูมใกล้ ผิวยิ่งจาง ปิดความสามารถนี้ได้ ถ้าเปิดเฉพาะผิว การซูมต้องไม่ทำให้ผิวจาง
- **มุมมองผ่าซีก 3 แบบ:**
  - ไม่ผ่า
  - เปิดผนังลำตัวด้านใกล้ผู้ดู: ตัดเฉพาะผิวและกล้ามเนื้อซีกที่หันเข้าหากล้อง อวัยวะและกระดูกยังเต็มชิ้น เหมือนการผ่าปลาในแล็บ
  - ผ่าครึ่งตามแนวกลางตัว: ตัดทุกชั้นตามระนาบกลางลำตัว
  - ใช้ clipping plane และทำให้ผิวที่ถูกตัดดูทึบ ไม่เห็นเป็นเปลือกกลวง
- **ตัวกรองตามระบบ:** เลือกระบบได้ทีละระบบ ชิ้นส่วนในระบบนั้นเด่นขึ้น ส่วนชิ้นอื่นจางลง และแผงข้อมูลแสดงคำอธิบายระบบจาก `systems_info`
- **การคลิก:** คลิกทะลุชั้นที่ปิดหรือจางเกินครึ่งได้ เพื่อเลือกอวัยวะข้างในโดยไม่ต้องปิดผิวก่อน
- **รายชื่อชิ้นส่วน:** จัดกลุ่มตามชั้น และแสดงเฉพาะชั้นที่เปิดอยู่
- **ป้ายชื่อ:** แสดงเฉพาะชิ้นส่วนในชั้นที่เปิด และไม่รกเมื่อเปิดหลายชั้น
- **ความเร็ว:** หน้าแรกยังโหลดเสร็จใน 5 วินาทีบน 4G และได้อย่างน้อย 30 fps บนมือถือระดับกลางเมื่อเปิดทุกชั้น
