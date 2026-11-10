# รายงาน QA: ปลานิล ลักษณะภายนอก (tilapia/external)

- ผู้ตรวจ: qa-reviewer · วันที่ 2026-11-10
- สิ่งที่ตรวจ: `web/` (production build ผ่าน `vite preview` port 4190), `web/public/models/tilapia.glb`, `content/tilapia/external.json` เทียบกับ `specs/tilapia-external.md` และ `specs/tilapia-anatomy-reference.md`
- เครื่องมือ: playwright-core + Chrome (headless, `--use-angle=swiftshader`), device emulation จริง (viewport + deviceScaleFactor 3 + isMobile + hasTouch) สำหรับ 390x844 และ 360x740, CDP สำหรับ network/CPU throttling
- สคริปต์ทดสอบ: `qa/scripts/*.mjs` ผลดิบ: `qa/scripts/out/*.json` ภาพ: `qa/screenshots/tilapia-external/`
- โหมดแบบทดสอบถูกตัดออกโดยผู้ใช้ (spec ข้อ 6) ไม่นับเป็นข้อบกพร่อง

## สรุป

**ผลรวม: ผ่านแบบมีเงื่อนไข** ฟีเจอร์หลักทำงานครบ build ผ่าน โมเดลและเนื้อหาถูกต้องทางชีววิทยา แต่มีบั๊กระดับสูง 1 ข้อใน frontend ที่ควรแก้ก่อนใช้สอนจริง คือหลังเลือก "เหงือก" แผ่นปิดเหงือกค้างเปิดอยู่ และทำให้ animation ว่ายน้ำเล่นแรงลดลงครึ่งหนึ่ง นอกจากนี้ dev server ที่ผู้ใช้เปิดไว้ (5173) แสดงหน้าขาวเพราะ module ค้างใน cache (ไฟล์บนดิสก์ถูกต้อง)

## ตารางผลการตรวจ

| # | รายการตรวจ | ผล | หลักฐาน / หมายเหตุ |
|---|---|---|---|
| C1 | Build (`npm run build` ใน `web/`) | ผ่าน | tsc + vite build สำเร็จใน 0.3 s ไม่มี error |
| C1b | หน้าเว็บเปิดได้ (production preview) | ผ่าน | โหลดโมเดลจริง (ไม่ใช่ placeholder) ไม่มี dev badge |
| C1c | หน้าเว็บบน dev server ของผู้ใช้ (5173) | **ไม่ผ่าน** | หน้าขาว `ReferenceError: ZZZ_END is not defined` ที่ `/src/ui/icons.tsx?t=1794284737330` ดู I-2 |
| C2 | ความตรงกันของ part id (spec, .glb, content) | ผ่าน | `check_glb.py` PASS: 20 object ครบ, 13 part id ใน content ตรง spec, ไม่มี warning "missing part" หรือ "mesh no matching id" ใน console |
| C2b | คลิกได้จริงบนโมเดล | ผ่าน (มีข้อสังเกต) | คลิกโดนจริง: body, mouth, eye, nostril, operculum, lateral_line, fin_dorsal, fin_pectoral, fin_pelvic, fin_anal, fin_caudal, vent (มุมล่าง), gill (เฉพาะตอนแผ่นปิดเหงือกเปิด, เป้าแคบ ~10 px) บนมือถือแตะ nostril ไม่โดน (ได้ body) ดู I-8 |
| 1 | Explore: highlight + แผงข้อมูล | ผ่าน | ชิ้นที่เลือก emissive `#ff9a1f`, ชิ้นคู่ไฮไลต์ทั้ง `_l` และ `_r` (ตรวจ eye_l/eye_r, gill_l/gill_r), หัวแผงตรงชื่อชิ้น `01`, `02`, `07` |
| 1b | ข้อความ ม.ต้น กับ ม.ปลาย ต่างกันจริง | ผ่าน | ทั้ง 13 ชิ้นต่างกัน; ม.ปลาย ยาวกว่าราว 2 เท่า (เช่น ตา 416 กับ 829 ตัวอักษร) มีศัพท์อังกฤษกำกับและหัวข้อ "กลไกและการปรับตัว" `03` |
| 1c | เลือก "เหงือก" แล้วเห็นเหงือก | ผ่านบางส่วน | ค้าง action `breathe` ที่ t = 1.0 s จริง (b_operc_l = 18.0°) เห็นซี่เหงือกตามขอบแผ่นปิดเหงือก แต่เป็นสีส้มของ highlight ไม่ใช่สีแดง `04`, `05` ดู I-3; หลังเลือกชิ้นอื่นแผ่นปิดเหงือกไม่ปิดกลับ ดู I-1 |
| 2 | In action: swim / breathe / hover เล่นได้ | ผ่าน | swim: b_caudal ±18°, คาบ 1 s; breathe: ปากเปิดสุด t = 0 ขณะแผ่นปิดเหงือกปิด, แผ่นปิดเหงือกเปิด 18° ที่ t = 1 s, คาบ 2 s; hover: ครีบอก 6–49° พัดสลับซ้ายขวา (เฟสต่างกันครึ่งรอบ), ครีบสะโพก 0–8°, คาบ 1.5 s `10-animate-*-mid` |
| 2b | หยุดและความเร็ว | ผ่าน | pause แล้วกระดูกนิ่ง (ทุกค่าคงที่ 0.8 s) `11`; จำนวนการเปลี่ยนเครื่องหมายของหางใน 3 s: 0.25× = 2, 1× = 6, 1.5× = 9 (ตามสัดส่วน) |
| 2c | ไฮไลต์ชิ้นที่เกี่ยวข้อง | ผ่าน | swim: body, caudal, dorsal, anal; breathe: mouth, operculum, gill; hover: pectoral, pelvic (`#ffd23f`) ตรง `animations[].parts` |
| 2d | กลับจาก In action ไป Explore แล้วปลากลับท่าปกติ | ผ่าน | ทุกกระดูกกลับ 0° ภายใน 1.2 s (กรณีที่ไม่เคยเลือกเหงือก) |
| 3 | Console ไม่มี error, ไม่มี warning ชิ้นส่วน/animation | ผ่าน (prod) | มีเพียง `THREE.Clock: This module has been deprecated` (มาจาก library) และ HEAD `tilapia.glb` ถูกรายงาน `net::ERR_ABORTED` ใน network (ไม่ใช่ console error) ดู I-10; dev server ไม่ผ่าน ดู I-2 |
| 4 | Fin transparency หลายมุม | ผ่าน | ตรวจ top, front, rear 3/4, under, rear, right, front 3/4 ล่าง, top 3/4 ทั้งตอนนิ่งและตอนว่าย ไม่พบครีบหายหรือวาดทะลุลำตัว ครีบเป็น `transparent`, `depthWrite=false`, double-sided; three.js sort ด้วย bounding sphere ของแต่ละครีบ `20-fins-*`, `21-fins-swim-*` ดู I-11 |
| 5 | มือถือ 360 / 390 px | ผ่านบางส่วน | ไม่มี horizontal overflow (`scrollWidth` = 360/390), header และแท็บไม่ถูกตัด, bottom sheet เปิด/ปิด/เลื่อนได้, ปุ่มส่วนใหญ่ ≥ 44 px; แต่แถบควบคุมการเล่นบังปลาเมื่อเปิด sheet ในโหมดการทำงาน (I-4), ป้ายชื่อทับกัน (I-5), handle สูง 26 px (I-9) |
| 6 | ประสิทธิภาพ | ผ่าน (Fast 4G) | glb 1.64 MB (เกณฑ์ ≤ 3 MB), 33,960 สามเหลี่ยม (≤ 60,000), JS 1,333.6 KB raw / 364.8 KB gzip, CSS 16 KB; เวลาถึงเฟรมแรกที่มีโมเดล (390x844, Fast 4G + CPU 4x): 3.0–3.6 s ถ้า server gzip, 3.8–4.0 s กับ vite preview (glb ไม่ถูก gzip) ผ่านเกณฑ์ 5 s; Slow 4G: 11–15 s ดู I-6 |
| 6b | ≥ 30 fps บนมือถือระดับกลาง | ตรวจไม่ได้ | ไม่มีเครื่องจริง/GPU จริง ใน SwiftShader (CPU render) ที่ 1440x900 ได้ราว 33 fps ระหว่างเล่น animation ซึ่งเป็นค่าขั้นต่ำที่มองโลกในแง่ร้าย |
| 7 | ชีววิทยา: โมเดลเทียบ anatomy reference | ผ่าน | ลำดับครีบถูก: ครีบหลังเริ่ม x 0.275 เหนือขอบแผ่นปิดเหงือก, ก้านแข็ง XVII (x 0.275–0.575) ต่อด้วยก้านอ่อนที่สูงกว่า, ครีบอกฐาน x 0.285 ต่ำบนลำตัว, ครีบสะโพก thoracic x 0.293 ใต้ครีบอก, vent หน้าครีบก้น, ครีบก้น III เริ่ม x 0.607, ครีบหางปลายตัดมีแถบตั้ง 9 แถบ; เส้นข้างลำตัวขาด 2 ช่วง (บน 0.29–0.66, ล่าง 0.57–0.85 ซ้อนกันช่วง 0.57–0.66) ใน object เดียวต่อข้าง; แผ่นปิดเหงือกขอบหลัง x ≈ 0.28 เหงือก 4 โค้งอยู่ใต้แผ่นปิดเหงือกและไม่ขยับตาม; ความลึกลำตัว ≈ 0.325 TL; รูจมูก 1 รูต่อข้าง; ลายตั้ง 8 แถบ `models/tilapia/previews/side.png`, `13` |
| 7b | ชีววิทยา: เนื้อหาสุ่มตรวจกับแหล่งอ้างอิง | ผ่าน | ตรวจ 8 ข้อ ตรงทั้งหมด ดูตารางด้านล่าง |
| 7c | ความเหมาะสมกับผู้เรียน | ผ่าน | ม.ต้น เทียบกับร่างกายคนและบทเรียน ม.2, ม.ปลาย มีกลไก (countercurrent, buccal-opercular pump, neuromast) และเทียบสัตว์กลุ่มอื่น ภาษาไทยแสดงถูกต้อง ไม่มีกล่องสี่เหลี่ยม |

### การสุ่มตรวจข้อเท็จจริงในเนื้อหา (WebFetch แหล่งที่อ้างไว้)

| ข้อความใน content | แหล่ง | ผล |
|---|---|---|
| ครีบหลังก้านแข็ง 15–18 ก้านอ่อน 11–13, ครีบก้น III + 9–11 | FishBase summary: "Dorsal spines 15–18, soft rays 11–13; Anal spines 3, soft rays 9–11" | ตรง |
| ความลึกลำตัว 36–50% SL | FishBase: "Body depth 36-50% of SL" | ตรง |
| แถบตั้งบนครีบหางพบในทุกช่วงวัย; ปลาวัยอ่อนเป็นแถบกว้างเรียงโค้ง (fun_fact) | FishBase: "presence, at all life stages, of regular vertical stripes…", ปลาเล็ก "relatively wide and form an arc" | ตรง |
| ซี่กรองเหงือก 27–33 บนโค้งแรก, เกล็ด cycloid, เส้นข้างลำตัวขาด | FAO fact sheet: "27 to 33 gillrakers", "Scales cycloid", "Lateral line interrupted" | ตรง |
| ตัวเมียอมไข่ 1–2 สัปดาห์ | FAO: "1 to 2 weeks, depending on temperature" (FishBase: ~1 สัปดาห์) | ตรง |
| ฟันขากรรไกร 3–4 แถว ปลายสองถึงสามแฉก | FishBase morphology: "3-4 rows of teeth… outer bicuspid, inner tricuspid" | ตรง |
| ปลาหมอสีมีรูจมูกข้างละ 1 รู และเส้นข้างลำตัวขาด | ADW Cichlidae: "a single opening of the nostrils and an interrupted lateral line" | ตรง |
| ตัวผู้มีช่องเปิด 2 ช่อง ตัวเมีย 3 ช่อง | Setthawong et al. 2024: "In male fish, there are two openings… In female fish, there are three" | ตรง |

หมายเหตุ: ลิงก์ Plazi (`publication.plazi.org/...`) เป็นหน้าที่ redirect ด้วย JavaScript เครื่องมือดึงเนื้อหาไม่ได้ จึงยืนยันตัวเลขเส้นข้างลำตัว 21–23 / 13–16 ไม่ได้ในรอบนี้ (ดู I-12)

## ตารางปัญหา

| ID | ระดับ | สิ่งที่พบ | วิธีทำให้เกิดซ้ำ | ไฟล์ที่เกี่ยวข้อง | ผู้แก้ |
|---|---|---|---|---|---|
| I-1 | **สูง** | หลังเลือก "เหงือก" แล้วเลือกชิ้นอื่นหรือกลับไปรายชื่อ แผ่นปิดเหงือกค้างเปิด 18° ตลอด และเมื่อไปโหมดการทำงานแล้วเล่น swim action `breathe` ที่ค้างอยู่ถูก blend ด้วย ทำให้หางโบกเหลือ 9° (ปกติ 18°) และแผ่นปิดเหงือกเปิดค้าง 9° ขณะว่าย ผู้เรียนจะเห็นท่าว่ายน้ำและท่าพักที่ผิด สาเหตุ: `GltfModel.tsx` fade out เฉพาะ action ที่ `isRunning()` แต่ action ที่ใช้เป็น pose ตั้ง `paused = true` จึงคืนค่า false และไม่ถูก fade out | Explore แล้วกด "เหงือก" ในรายชื่อ จากนั้นกด "ถัดไป" (หรือ "กลับไปที่รายชื่อชิ้นส่วน") ช่องเหงือกสีแดงยังเปิดอยู่ จากนั้นไปที่การทำงานแล้วกดว่ายน้ำ หางโบกเพียงครึ่งเดียว (`qa/scripts/animate.mjs` ส่วน B, `13-bug-operculum-stays-open-after-gill.png`, `14-bug-swim-after-gill-open-operculum.png`) | `web/src/three/GltfModel.tsx` (effect ที่เลือก action: ควร fadeOut/stop action ที่ `paused` ด้วย หรือเช็ก `action.getEffectiveWeight() > 0` แทน `isRunning()`) | frontend |
| I-2 | **สูง** (สภาพแวดล้อม) | dev server ที่ผู้ใช้เปิดไว้ (127.0.0.1:5173) แสดงหน้าขาว `ReferenceError: ZZZ_END is not defined` ที่ `/src/ui/icons.tsx` ใน module ที่ Vite แปลงและเก็บ cache ไว้มี `ZZZ_END` ต่อท้าย แต่ไฟล์บนดิสก์ไม่มีแล้ว (watcher ไม่เห็นการแก้ครั้งสุดท้าย) ไม่ใช่บั๊กของโค้ด production build ใช้ได้ | เปิด http://127.0.0.1:5173 แล้วจะเห็นหน้าว่าง ดู console (`40-dev-server-desktop.png`) | `web/src/ui/icons.tsx` (ให้บันทึกไฟล์ซ้ำ หรือรีสตาร์ท Vite) QA ไม่ได้แตะ server นี้ | frontend |
| I-3 | กลาง | เมื่อเลือก "เหงือก" ซี่เหงือกถูกทาสีส้มของ highlight (`#ff9a1f`, emissive 0.75) จนไม่เห็นสีแดง ทั้งที่เนื้อหา ม.ต้น เขียนว่า "เป็นซี่สีแดง" และ "เหงือกมีสีแดงเพราะมีหลอดเลือดฝอย" | Explore แล้วเลือก "เหงือก" (`04-explore-gill-selected.png`, `05-explore-gill-closeup.png` เทียบกับ `13`… ที่ไม่ไฮไลต์ซึ่งเห็นเป็นสีแดง) | `web/src/three/partIndex.ts` (`applyHighlights`) / `registry.ts` revealPoses: ควรใช้ highlight แบบอ่อนหรือ outline สำหรับเหงือก หรือไฮไลต์แผ่นปิดเหงือกแทน | frontend |
| I-4 | กลาง | มือถือ โหมดการทำงาน เมื่อเปิด bottom sheet พื้นที่ 3D เหลือ 174 px (360x740) และ 217 px (390x844) แถบ play/speed ลอยทับตัวปลาเกือบทั้งหมด ป้ายชื่อทับปุ่มเครื่องมือ ผู้เรียนเห็น animation ไม่ได้ขณะอ่านคำอธิบาย | 360x740, แตะ "การทำงาน" แล้วแตะ handle เพื่อเปิด sheet (`36-m360-animate-sheet-open.png`) | `web/src/styles.css` (`.playback`, `.layout.sheet-open`, `--sheet-h`) | frontend |
| I-5 | กลาง | ป้ายชื่อทับกัน: เปิดป้ายชื่อบนมือถือ 390 พบ 3 คู่ทับกัน (เช่น "แผ่นปิดเหงือก" ถูก "ทวารหนักและช่องเปิดเพศ" บัง), 360 พบ 4 คู่; บนเดสก์ท็อปมุม rear 3/4 "แผ่นปิดเหงือก" ถูก "เหงือก" บัง นอกจากนี้ป้ายของชิ้นที่ถูกลำตัวบัง (เช่น ครีบหลังเมื่อมองจากใต้ท้อง, vent เมื่อมองจากบน) ยังแสดงอยู่ | 390x844 แตะปุ่มป้ายชื่อ (`34-m390-labels-on.png`); เดสก์ท็อป หมุนไปมุมหลังเฉียง (`21-fins-swim-rear34-1.png`) | `web/src/three/PartLabels.tsx` (การเลื่อนหลบจำกัด 4 ขั้น, ไม่มี occlusion test) | frontend |
| I-6 | กลาง | Slow 4G + CPU 4x ใช้ 11–15 s ก่อนเห็นโมเดล (Fast 4G ผ่านที่ 3.0–4.0 s) ลำดับโหลดเป็นแบบอนุกรม: JS เสร็จที่ ~0.76 s แต่เริ่มขอ glb ที่ ~1.5 s เพราะต้องรอ JS ทำงาน แล้วยิง HEAD ก่อน 1 รอบ (~0.2 s บน Fast 4G, ~1 s บน Slow 4G) จึงค่อย GET glb 1.64 MB (gzip ได้ 922 KB) ถ้า "4G" ใน spec หมายถึงเครือข่ายช้า จะไม่ผ่านเกณฑ์ | `qa/scripts/perf.mjs` (ผลใน `qa/scripts/out/perf.json`) | frontend: `web/src/hooks/useAssetExists.ts` (ข้าม HEAD ใน production), `web/index.html` (`<link rel="preload" as="fetch" href="/models/tilapia.glb" crossorigin>`), การตั้งค่า host ให้ gzip `.glb`; model-3d: พิจารณา meshopt/quantization ลดขนาด geometry (texture รวมเพียง ~380 KB ส่วนที่เหลือ ~1.3 MB เป็น geometry/skin) | frontend, model-3d |
| I-7 | ต่ำ | ป้ายชื่อไม่ตามชิ้นส่วนที่เคลื่อนด้วย skinning ระหว่าง animation: anchor คำนวณจาก bind pose ครั้งเดียว ตอนว่ายป้าย "ครีบหาง" ห่างจากครีบจริงราว 100 px เมื่อมองจากบนหรือล่าง | การทำงาน > ว่ายน้ำ แล้วหมุนกล้องมองจากด้านบน (`21-fins-swim-top-0.png`, `21-fins-swim-under-2.png`) | `web/src/three/partIndex.ts` (`anchors.localCenter`), `PartLabels.tsx` | frontend |
| I-8 | ต่ำ | บนมือถือ แตะรูจมูก (ชิ้นเล็กมาก ~2–3 px บนจอ) ไม่โดน ได้ "ลำตัวและเกล็ด" แทน; เหงือกแตะบนโมเดลได้เฉพาะตอนแผ่นปิดเหงือกเปิด (เป้ากว้าง ~10 px) ใช้รายชื่อชิ้นส่วนแทนได้ แต่ควรขยาย hit area ที่มองไม่เห็นให้ชิ้นเล็ก | 390x844 แตะที่ตำแหน่งรูจมูก (`qa/scripts/out/mobile.json` `tapNostril`) | `web/src/three/Stage.tsx` (proxy hit mesh) หรือ model-3d เพิ่ม collider ล่องหน | frontend (model-3d ถ้าเลือกใส่ collider ในโมเดล) |
| I-9 | ต่ำ | Tap target: `.sheet__handle` สูง 26 px (ต่ำกว่า 44 px) แม้ลากที่ส่วนหัวของ sheet ได้; `summary` "แหล่งอ้างอิง" สูง 34 px | ตรวจขนาดปุ่มใน `qa/scripts/mobile.mjs` | `web/src/styles.css` (`.sheet__handle`, `.sources summary`) | frontend |
| I-10 | ต่ำ | Console มี warning `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.` (มาจาก @react-three/fiber กับ three r187) และ HEAD request ของ glb ถูกรายงาน `net::ERR_ABORTED` ทุกครั้งที่โหลด | เปิดหน้า production ดู console/network | `web/package.json` (เวอร์ชัน three/R3F), `web/src/hooks/useAssetExists.ts` | frontend |
| I-11 | ต่ำ | ข้อสังเกตเรื่อง transparency: ทุกครีบเป็น `alphaMode BLEND` + `depthWrite=false` ยังไม่พบปัญหา แต่ bounding sphere ของ SkinnedMesh คำนวณครั้งเดียวจากท่าพัก ทั้ง sort และ frustum culling จึงไม่ตาม animation ถ้าภายหลังซูมใกล้หรือเพิ่มท่าที่ครีบเคลื่อนมาก อาจเห็นลำดับวาดผิด แนะนำให้ใช้ `alphaTest`/`alphaHash` สำหรับครีบทึบ (dorsal, anal, caudal, pelvic ที่ opacity ~0.85) และเก็บ BLEND ไว้เฉพาะครีบอก | หมุนกล้องรอบปลาขณะว่าย (`20-fins-*.png`, `21-fins-swim-*.png`) | `models/tilapia/build_tilapia.py` (`mat_tex(..., alpha=True)`), หรือ frontend ปรับ material หลังโหลด | model-3d / frontend |
| I-12 | ต่ำ | แหล่งอ้างอิง Plazi ใช้ลิงก์ redirect ที่ต้องรัน JavaScript ตรวจสอบอัตโนมัติไม่ได้ ควรใช้ลิงก์ treatment ถาวร (`treatment.plazi.org/id/...`) หรือ DOI ของบทความต้นทาง | เปิด URL Plazi ใน `content/tilapia/external.json` | `content/tilapia/external.json`, `specs/tilapia-anatomy-reference.md` | biology-content |
| I-13 | ต่ำ | แผ่นปิดเหงือกเปิดสุด 18° มากกว่าที่ anatomy reference ระบุ (10–15°) ผู้ทำโมเดลตั้งใจเพิ่มเพื่อให้เห็นช่องเหงือกจากด้านข้าง (มีการหดสั้นเพิ่ม 14%) ยอมรับได้สำหรับสื่อการสอน แต่ควรให้ biology-content รับทราบ | `check_glb` keyframe `b_operc_l` ที่ t = 1.0 s = 18.0° | `models/tilapia/build_tilapia.py` (`OP_OPEN_DEG`) | model-3d / biology-content |
| I-14 | ต่ำ | โค้ด dev placeholder (`PlaceholderFish`) ถูกรวมเข้า production bundle (`DevPlaceholder` ไม่มีเงื่อนไข `import.meta.env.DEV`) เพิ่มขนาดเล็กน้อย | ค้นใน `web/dist/assets/index-*.js` พบ "USING DEV PLACEHOLDER" | `web/src/registry.ts` | frontend |
| I-15 | ต่ำ | ข้อเสนอแนะ UX: ใน swim ที่มุมเริ่มต้น (มองด้านข้าง) แทบไม่เห็นการโค้งของลำตัวเพราะโค้งในแนวซ้ายขวา และการไฮไลต์ body ทั้งตัวทำให้แผ่นปิดเหงือก (ชิ้นแยก) เป็นแพตช์สีเทาบนตัวสีเหลือง | การทำงาน > ว่ายน้ำ (`10-animate-swim-mid.png`) | `web/src/registry.ts` (มุมกล้องต่อ animation), `App.tsx` highlights | frontend |

## ภาพหน้าจอที่ให้ข้อมูลมากที่สุด

- `qa/screenshots/tilapia-external/13-bug-operculum-stays-open-after-gill.png` บั๊ก I-1 (เลือกเส้นข้างลำตัว แต่ช่องเหงือกยังเปิด)
- `qa/screenshots/tilapia-external/04-explore-gill-selected.png` และ `05-explore-gill-closeup.png` การเลือกเหงือก (เห็นแต่เป็นสีส้ม)
- `qa/screenshots/tilapia-external/10-animate-breathe-mid.png` animation หายใจระหว่างเล่น
- `qa/screenshots/tilapia-external/36-m360-animate-sheet-open.png` แถบเล่นบังปลาบนมือถือ 360
- `qa/screenshots/tilapia-external/20-fins-rear34.png` ตรวจ fin transparency มุมหลังเฉียง

## สิ่งที่ QA ทำกับสภาพแวดล้อม

- ติดตั้ง `playwright-core` ใน `qa/` (ไม่ได้แตะ `web/`)
- รัน `npm run build` ใน `web/` (เขียนทับ `web/dist/`) และเปิด `vite preview` ที่ port 4190 กับ static server แบบ gzip ที่ port 4191 (`qa/scripts/gzserve.mjs`) ปิดทั้งสองแล้ว
- ใช้ dev server 5173 แบบอ่านอย่างเดียว ไม่ได้หยุดหรือรีสตาร์ท
