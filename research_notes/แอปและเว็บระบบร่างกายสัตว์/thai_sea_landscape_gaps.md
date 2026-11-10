# Thai and Southeast Asian Landscape: Digital Tools for Animal Anatomy / Physiology ("ระบบร่างกายสัตว์") and Gaps for a Hackathon Team (as of Nov 2026)

Research date: 2026-11-10. Notes in English with Thai terms alongside. Every claim carries a source URL; items that could not be verified are listed under "Gaps". Conflicting figures are flagged.

Method note: ~45 web searches / fetches across Thai government portals (IPST/สสวท., Project 14, Scimath, DLTV), ThaiJO/TCI journals, Chulalongkorn / KKU / Mahidol vet-faculty pages, App Store listings, Thai business press (Infoquest, Thansettakij, Bangkok Post), WOAH/AAVS/SEAVSA documents, and SEA university journals (IPB Indonesia, UTHM Malaysia). Four Thai research PDFs were downloaded and text-extracted locally to verify sample sizes and results.

---

## Key Question A1: Does IPST (สสวท.) / Project 14 / DLTV / Scimath.org have interactive content on animal body systems?

### Takeaway
IPST's official digital offerings on animal body systems are video lessons (Project 14), static images, and PDF answer keys; no interactive simulation, 3D model, or virtual dissection of an animal from IPST was found. The only Thai "virtual frog dissection" found is a 2008 teacher-built Adobe Captivate project (Mahidol Wittayanusorn School, NSC 2008), now technologically obsolete (Flash-era).

### Cited Findings
- Project 14 (โครงการสอนออนไลน์ Project 14) is IPST's online-lesson platform; its homepage states lessons follow the 2560 (2017) revised science/math/tech standards under the 2551 core curriculum and consist of "วีดิทัศน์การสอน" (teaching videos). It lists Primary 1–6, Lower Secondary 1–3, Upper Secondary basic and "additional" (Physics, Chemistry, Biology, Earth Science). The homepage does not mention quizzes, simulations or interactive features. Biology section: https://proj14.ipst.ac.th/m4-6-biology/ ; ม.2 section: https://proj14.ipst.ac.th/m2/ — [Project 14 IPST](https://proj14.ipst.ac.th/)
- Scimath.org (IPST's teacher/student portal) hosts static image resources: "โครงสร้างภายนอกของสัตว์มีกระดูกสันหลังและไม่มีกระดูกสันหลัง" (external structure of vertebrates/invertebrates) targeted at ป.4 teachers/students — [Scimath item 7842](https://scimath.org/image-science/item/7842-1-3); companion internal-structure image item 7843 — [IPST UAT Scimath](https://uatscimath.ipst.ac.th/image-science/item/7843-1-3-7843)
- Scimath hosts an IPST answer key (เฉลย) for ชีววิทยา บทที่ 13 ระบบย่อยอาหาร (Biology Chapter 13, Digestive System), confirming the chapter belongs to IPST's upper-secondary biology series — [Scimath weblink 10264](https://scimath.org/component/flexicontent/weblink/64/10264/1)
- Scimath archives a 29-page NSC 2008 (การแข่งขันพัฒนาโปรแกรมคอมพิวเตอร์แห่งประเทศไทย ครั้งที่ 10) study report by นางสาวธัญญรัตน์ ดำเกาะ, biology teacher at โรงเรียนมหิดลวิทยานุสรณ์, titled "การใช้สื่ออิเล็กทรอนิกส์เพื่อทดแทนการใช้สัตว์ทดลองในการศึกษากายวิภาคศาสตร์และสรีรวิทยา" (Using e-media to replace lab animals in anatomy & physiology). Built in Adobe Captivate 3; components: pre-test, virtual frog dissection (การผ่าตัดเพื่อศึกษากายวิภาคของกบ), frog anatomy content, exercises, post-test. Result: students using the e-media vs. real frogs showed no difference in learning outcomes, BUT the majority of students still said anatomy should be learned on real animals, that ICT media substitutes poorly for tool-handling skills, and that it is better suited for pre-lesson preparation or review. Stated motivation: reduce lab-animal cost and let students study at their own time. (Text extracted locally from PDF.) — [Scimath PDF 399_1](https://scimath.org/file/upload/0/399_1.pdf)
- DLTV (ช่อง 31 การศึกษาทางไกลผ่านดาวเทียม) provides activity worksheets, e.g., a ม.2 science (ว22101) worksheet on "การทำงานของหัวใจด้วยแบบจำลอง" (modelling heart function) — PDF only — [DLTV file 66999](https://dltv.ac.th/utils/files/download/66999); another DLTV download appears in results for animal body systems — [DLTV file 200129](https://dltv.ac.th/utils/files/download/200129)
- Private/third-party Thai content: TruePlookpanya hosts a ~17-video series "ระบบในร่างกายมนุษย์และสัตว์" labelled upper-secondary biology — [TruePlookpanya 35282](https://www.trueplookpanya.com/learning/detail/35282); a 22-part "ระบบหมุนเวียนเลือด" video series by ormschool — [TruePlookpanya 8551](https://www.trueplookpanya.com/learning/detail/8551-013717); a page on ruminant four-chamber stomachs — [TruePlookpanya 35276](https://www.trueplookpanya.com/learning/detail/35276). All video/text, none interactive.

### Inferences
- Official Thai digital coverage of animal body systems is "watch and read" (video, images, PDFs). There is no state-provided interactive/3D/simulation layer, which is the layer a hackathon prototype could fill while still aligning to IPST chapter numbering and ตัวชี้วัด.
- The 2008 Mahidol Wittayanusorn result (equal learning outcomes but students still prefer real specimens for tool skills) is useful design evidence: a Thai digital tool is best positioned as pre-lab/review and physiology-process learning, not as a full replacement of hands-on dissection.

### Gaps
- Could not open the Project 14 biology sub-pages to list exact video titles for ระบบย่อยอาหาร/หมุนเวียนเลือด/หายใจ; coverage of those chapters is inferred from the site structure, not verified title-by-title.
- Did not find any IPST/Scimath interactive simulation (e.g., PhET-style) on animal physiology; absence is based on search results, not an exhaustive site crawl.

---

## Key Question A2: Thai edtech (StartDee, Learn Education, Vonder, OpenDurian, SkillLane, Thai MOOC, Chula MOOC, Mahidol Channel) and Thai mobile/AR/VR apps on animal anatomy

### Takeaway
No Thai consumer edtech product or MOOC specifically on animal anatomy/physiology was found. The only Thai-built animal-anatomy apps are university outputs from Chulalongkorn's Faculty of Veterinary Science (ARGBL Canine Head, AR ruminant stomach, 3D canine brain/eye models), targeted at vet students, not schoolchildren.

### Cited Findings
- **ARGBL Canine Head** (Chulalongkorn, Dept. of Anatomy, Faculty of Veterinary Science; developer Asst. Prof. Pawana Chuesiri / ผศ.ดร.ภาวนา เชื้อศิริ): mobile AR game teaching dog-head anatomy (skin, bones, muscles, salivary glands, lymph nodes, nerves, vessels, sensory organs); created 2022; on App Store and Google Play; patented with Thai DIP as an active-learning medium; awards include INVENTCOR 2022 Gold (Romania) and a 2023 NRCT education award of merit; developer aims to extend to "13 veterinary education institutions" and clinics; users get a trial session after registration; no user counts published. — [Nation Thailand, 11 May 2023](https://www.nationthailand.com/thailand/general/40027508); [Chula highlight](https://www.chula.ac.th/highlight/112335/)
- **AR Ruminant Stomach (กระเพาะสัตว์เคี้ยวเอื้อง)** (Chula Vet, led by Assoc. Prof. Kongkiat Srisuwatanasagul with Chula Learning Innovation Center; built by Chula Engineering alumni): web-based (browser, hosted on myCourseVille) 3D interactive model with two modes — digestion (food moving through rumen/reticulum/omasum/abomasum) and cross-section/anatomy with arteries; funded 400,000 THB by LIC; 6–12 months development; distributed to Kasetsart and Mahidol vet faculties; future plans include AR for endoscopy practice and shared inter-university content. Published 29 Apr 2025. — [Newswise / Chula](https://www.newswise.com/articles/ar-simulation-of-ruminant-stomachs-digital-teaching-media-for-veterinary-students); [Chula EN highlight 229077](https://www.chula.ac.th/en/highlight/229077/)
- **3D Dog Eye Anatomy Model** (Chula Vet, Pawana Chuesiri et al.): physical 3D-printed/resin kit plus AR QR codes for phone/tablet; Gold Award, International Innovation Week Africa 2020; used by all 130 first- and second-year vet students at the faculty; motivation explicitly cited: formaldehyde hazards, dog cadaver eyes are small/fragile/non-reusable, animal-welfare "replace and reduce"; Chula filed five petty patents on her inventions (3 granted, 2 pending at time of writing). — [WIPO IP Advantage](https://www.wipo.int/web/ip-advantage/w/stories/3d-dog-eye-anatomy-model-for-self-learning)
- **3D canine brain & intracranial vessels model set** (4 pieces) from Chula Vet Anatomy, awarded at INOVA 2020 — [Chula news 36624](https://www.chula.ac.th/news/36624/)
- Chula Vet runs a 360-degree virtual tour of its Veterinary Anatomy section (per search summary) — [Chula EN news 47328](https://www.chula.ac.th/en/news/47328)
- **Myco4Vet** (App Store, 17+): AR app for recognizing fungal lesions/colonies in veterinary mycology — pathology, not anatomy; developer origin not confirmed as Thai. — [App Store](https://apps.apple.com/us/app/id1546175843)
- **Chula MOOC**: free platform (mooc.chula.ac.th) with certificates; no animal-anatomy course surfaced in search. — [Chula LIC MOOC page](https://lic.chula.ac.th/en/chula-mooc)
- **Vonder X** (VONDER (THAILAND) CO., LTD.): App Store listing lists GAT Vocabulary, English Grammar, Modern History, Chemistry — no biology/animal content shown. — [App Store Vonder X](https://apps.apple.com/id/app/vonder-x/id1563389476?l=id)
- **OpenDurian – เปิด ดู เรียน**: free Thai study app (notes, highlighting, book library); no animal-anatomy content indicated. — [App Store OpenDurian](https://apps.apple.com/app/id6748681576)
- **StartDee**: launched 2020 by Parit Wacharasindhu as a free app during school closures (free 18 May–30 Jun 2563); >1.3M downloads after ~1 year; paid tier 499 THB/month; Brand Inside reported post-pandemic headwinds as schools returned on-site. — [Brand Inside](https://brandinside.asia/?p=132977); [Brand Inside 2nd year](https://brandinside.asia/startdee-2nd-year/). Current (2026) operating status NOT verified (see Gaps).
- Human-anatomy AR apps are available in the Thai App Store (e.g., MIS Human Body AR Poster) but are human-only — [App Store TH](https://apps.apple.com/th/app/mis-human-body-ar-poster/id1446131339?l=th)

### Inferences
- Thai edtech for K-12 is exam-prep oriented (GAT, chemistry, English); animal anatomy/physiology is an unserved niche for consumer apps.
- Chulalongkorn is the de facto center of Thai digital animal-anatomy innovation, and its model is "petty patent + international invention awards + faculty distribution", not public release or Thai-language school-level content. Its artifacts are single-species / single-organ (dog head, dog eye, dog brain, ruminant stomach).

### Gaps
- No Google Play Thai-keyword crawl was possible from this environment; search queries for "กายวิภาคสัตว์", "สรีรวิทยาสัตว์", "ผ่าตัดกบเสมือน" returned no Thai-developed consumer app. Treat "no Thai consumer app exists" as strongly indicated but not exhaustively proven.
- StartDee, Learn Education, SkillLane, Mahidol Channel, Thai MOOC: no animal-anatomy content found, but their catalogues were not crawled directly.
- ARGBL Canine Head UI language (Thai vs. English) was not stated in sources.

---

## Key Question B1: How Thai veterinary / animal-science faculties teach animal body systems and what digital tools they use; Thai research on AR/VR for animal anatomy

### Takeaway
Thai vet faculties still teach anatomy primarily with cadavers, organs and physical models; digital adjuncts exist at Chulalongkorn (AR/3D, above) and Khon Kaen (AR horse incisor models, n=24 satisfaction study). Thai peer-reviewed AR studies on animal anatomy are few, small (n=24–50), and all report positive outcomes; one (RMUTSV 2023) is explicitly framed as replacing lab animals in general biology.

### Cited Findings
- Khon Kaen University (มข.) Faculty of Veterinary Medicine farm-animal anatomy course (VM012203) lists cadavers, organs and models of cattle, goat, sheep, pig and horse as teaching specimens — [KKU course PDF](https://fvm.kku.ac.th/img/upload/yao/ed/nongfiles/2_2/VM012203.pdf)
- KKU study: satisfaction of veterinary students with horse incisor-teeth models combined with AR media in anatomy teaching; sample 24 students; concluded students learned and understood the content well. Published in Srinagarind Medical Journal (SMNJ) on thaidj.org — [SMNJ 11004](https://thaidj.org/index.php/smnj/article/view/11004); also indexed on ThaiJO — [ThaiJO SRIMEDJ 252569](https://li01.tci-thaijo.org/index.php/SRIMEDJ/article/view/252569)
- Mahidol Faculty of Veterinary Science 2568 syllabus "Structure and Function of the Body 1" (VSPA220) exists but the syllabus does not describe digital media — [Mahidol VSPA220](https://vs.mahidol.ac.th/new/assets/files/students/course-syllabus/course/2568/VSPA220.pdf)
- **RMUTSV AR animal-anatomy study (verified from PDF text):** "การสร้างและประเมินประสิทธิภาพนวัตกรรมสื่อการสอน เรื่องกายวิภาคพื้นฐานของสัตว์ โดยใช้เทคโนโลยีความเป็นจริงเสริม / Basics Animal Anatomy Instructional Media by Augmented Reality Technology Creation and Efficiency Evaluation", Worawitoo Meesook et al., Faculty of Science and Technology, Rajamangala University of Technology Srivijaya; Journal of Education Thaksin University vol. 24(1), DOI 10.55164/jedutsu.v24i1.260719; accepted 9 Nov 2023. Objectives: build AR media, use it in general biology instead of lab animals, assess satisfaction. Sample: students in 2565 academic year, control n=26, experimental n=24 (convenience sampling). Post-test means: experimental 20.10±2.96 vs control 13.92±4.04; gain 12.31±3.84 vs 7.58±5.42; difference significant (p=0.00); satisfaction 4.96±0.04 (very good). Stated limitation: AR app does not run on some phone models. — [ThaiJO eduthu 260719](https://so02.tci-thaijo.org/index.php/eduthu/article/download/260719/180394/1129265)
- **Primary-school AR (verified from PDF text):** "การพัฒนาสื่อเทคโนโลยีความเป็นจริงเสริม เรื่อง ระบบย่อยอาหารของสัตว์ไม่มีกระดูกสันหลัง ชั้นประถมศึกษาปีที่ 4" (AR media on invertebrate digestive systems, Grade 4), Warakorn Phumkalong et al., Computer Education, Roi Et Rajabhat University; Journal of the Greater Mekhong Subregion Research and Development 2(1), Jan–Apr 2023; sample ป.4 students at โรงเรียนสามัคคีบัวขาว (purposive); expert quality rating x̄=4.70, S.D.=0.22 (highest level); descriptive statistics only, no learning-outcome test. — [ThaiJO RDGMS 204](https://so14.tci-thaijo.org/index.php/RDGMSJournal/article/download/204/127/529)
- Adjacent Thai AR-anatomy research (human): Silpakorn AR skeletal system for sport-science students, n=36, 2024 academic year, Journal of Education Burapha University 36(3) 2025, DOI 10.14456/edubuu.2025.26 — post-test > pre-test, retention not significantly different from immediate post-test — [ThaiJO edubuu 278765](https://so02.tci-thaijo.org/index.php/edubuu/article/view/278765); KMUTT AR chemistry lab, n=137, efficiency 88.46/80.33, Journal of Information and Learning 2022 — [ThaiJO JIL 254483](https://so04.tci-thaijo.org/index.php/jil/article/download/254483/174379/943980)
- Thai legal context for animal use: พ.ร.บ. สัตว์เพื่องานทางวิทยาศาสตร์ พ.ศ. 2558 (Animals for Scientific Purposes Act), published in the Royal Gazette 13 Mar 2015, in force 180 days later (s.22(4) from 1 Jan 2017); licensing via NRCT (วช.) / ThaiIACUC; a 2568 licence guide exists. — [Mahidol licence guide 2568](https://sp.mahidol.ac.th/th/ethics-animal/pdf/2568-License_app_guide.pdf); [English text of Act](https://research.sc.mahidol.ac.th/caf/wp-content/uploads/2020/06/Animals-for-Scientific-Purposes-Act-English-version.pdf)
- Veterinary Council of Thailand (สัตวแพทยสภา) accredits vet degrees; an older MGR Online report noted four institutions (มทร.ศรีวิชัย, มทร.ตะวันออก, ม.เวสเทิร์น, ม.มหาสารคาม) had not yet passed accreditation due to faculty and equipment shortfalls (undated, likely 2011 by URL id) — [MGR Online](https://mgronline.com/qol/detail/9540000070768); the ARGBL developer refers to "13 veterinary education institutions" in Thailand (2023) — [Nation Thailand](https://www.nationthailand.com/thailand/general/40027508)

### Inferences
- Thai digital animal-anatomy research clusters in (a) vet faculties (Chula, KKU) and (b) Rajabhat/Rajamangala education & science faculties, using marker-based AR; none found uses physiology simulation (dynamic processes), and none is school-curriculum-wide.
- Small sample sizes and satisfaction-heavy designs mean a hackathon team could credibly differentiate by building a tool with built-in learning analytics (pre/post, retention) — a research-grade gap as much as a product gap.

### Gaps
- No Thai study found on VR (headset) animal anatomy; the Chula "virtual reality" wording in press refers to AR/3D on phones or browsers.
- No digital anatomy outputs found for Chiang Mai, Kasetsart (as developer rather than recipient), Mahanakorn, Prince of Songkla, Walailak, Maejo, or Rajamangala Tawan-ok vet programs; absence is from search, not confirmed.
- Current number of registered Thai veterinarians and the current list of accredited vet faculties were not retrievable (Veterinary Council site not surfaced in results).

---

## Key Question B2: Where "ระบบร่างกายสัตว์" sits in the Thai school curriculum and what official digital media is provided; teacher demand / dissection constraints

### Takeaway
Under the 2560-revised core curriculum, animal body-system content appears in ป.4 (animal structure/classification), ป.6 (digestive system, human-centred), ม.2 (human body systems) and most substantively in ม.5 additional biology (digestion, respiration, circulation/lymph, immunity, excretion compared across animals, IPST chapters ~13–17). Official media is video/PDF; teacher-built AR and the 2008 virtual-frog project show demand to replace live/preserved specimens, but no Thai ban on school dissection was found.

### Cited Findings
- ป.6 science (ว16101) unit structure under the 2551 core curriculum includes a "ร่างกายมนุษย์" unit covering organs and relationships among body systems; the 2560 revision lists 30 indicators for ป.6 (12 formative, 18 summative) — [GotoKnow course structure](https://www.gotoknow.org/posts/351927); [2560 indicator doc](https://docs.google.com/document/d/1WHgfLEJniuNNSfvbX9VaEOmDaOlwqlOG/export?format=pdf). TruePlookpanya hosts ป.6 digestive-system exercises — [TruePlookpanya exam 12726](https://www.trueplookpanya.com/examination2/doExam?id=12726)
- Scimath ป.4 image resources target animal external/internal structure (vertebrates vs invertebrates) — [Scimath 7842](https://scimath.org/image-science/item/7842-1-3)
- ม.2 (ว22101) DLTV heart-model activity worksheet — [DLTV 66999](https://dltv.ac.th/utils/files/download/66999)
- ม.5 term-2 additional biology covers digestive, respiratory, circulatory & lymphatic, immune and excretory systems (human and animal comparisons) — [TruePlookpanya 94993](https://www.trueplookpanya.com/knowledge/content/94993-edu-); IPST answer key confirms "บทที่ 13 ระบบย่อยอาหาร" numbering — [Scimath 10264](https://scimath.org/component/flexicontent/weblink/64/10264/1); a Surin Rajabhat course file labels "บทที่ 14 ระบบหายใจ" for ม.5 — [SRRU PDF](https://surinonline.srru.ac.th/pluginfile.php/59220/mod_resource/content/0/%E0%B8%9A%E0%B8%97%E0%B8%97%E0%B8%B5%E0%B9%88%2014%20%E0%B8%A3%E0%B8%B0%E0%B8%9A%E0%B8%9A%E0%B8%AB%E0%B8%B2%E0%B8%A2%E0%B9%83%E0%B8%88.pdf) (chapter numbering across sources is inconsistent; verify against the physical IPST เล่ม 4)
- Demand signals: the 2008 Mahidol Wittayanusorn virtual-frog project was motivated by lab-animal cost and scheduling flexibility — [Scimath PDF 399_1](https://scimath.org/file/upload/0/399_1.pdf); the 2023 RMUTSV AR project was motivated by replacing lab animals in biology — [ThaiJO eduthu](https://so02.tci-thaijo.org/index.php/eduthu/article/download/260719/180394/1129265); Chula's eye model cites formaldehyde hazard and specimen fragility — [WIPO](https://www.wipo.int/web/ip-advantage/w/stories/3d-dog-eye-anatomy-model-for-self-learning)
- Regional pressure on school dissection: PETA Asia delivered a synthetic "Kind Frog" to a Malaysian school after a live-frog escape video went viral, and debuted it in Indonesian classrooms — [PETA Asia Malaysia](https://www.petaasia.com/?p=21316); [PETA Asia Indonesia](https://www.petaasia.com/?p=21650). No equivalent Thai case found.

### Inferences
- The most content-dense and testable curriculum anchor for a Thai hackathon product is ม.5 additional biology (comparative animal systems), with secondary anchors at ป.4 (animal structure) and ม.2 (systems). Aligning to IPST chapter numbers and ตัวชี้วัด codes would make a tool adoptable by teachers.
- Thai demand to reduce animal use in teaching is evidenced by teacher- and faculty-initiated projects since 2008, not by regulation. Positioning as "ลดการใช้สัตว์ทดลอง" resonates with the Act's 3Rs framing and with vet-school ethics narratives.

### Gaps
- Exact wording of ตัวชี้วัด for animal systems (e.g., ว 1.2 ม.2/x, ชีววิทยาเพิ่มเติม ผลการเรียนรู้) was not retrieved from an official IPST/OBEC page.
- Whether Thai schools legally need NRCT licences for classroom dissection under the 2558 Act was not determined (exemption clauses not read).
- No Thai teacher survey on specimen shortage or dissection pain points was found.

---

## Key Question C1: Southeast Asian tools / startups and regional vet-ed collaborations (SEAVSA etc.)

### Takeaway
SEA activity is academic and nascent: a marker-based ruminant-anatomy AR app for Institut Veterinar Malaysia, a 2022 IPB (Indonesia) mini-review proposing VR anatomy, and Korean-led 3D surgical-video workshops at Nong Lam University (Vietnam). SEAVSA focuses on accreditation standards; digital-learning sessions appear under AAVS/VetEd Asia. No SEA startup commercializing animal anatomy/physiology learning was found.

### Cited Findings
- Malaysia: marker-based Android AR app in English for ruminant anatomy for Institut Veterinar Malaysia students, with a quiz module (UTHM AITCS journal) — [UTHM AITCS](https://penerbit.uthm.edu.my/periodicals/index.php/aitcs/article/download/7712/2872/53859)
- Indonesia: Cahyadi et al. 2022, "Virtual reality-based animal anatomy model: a new possible approach for veterinary education in Indonesia", ARSHI Veterinary Letters 6(1):11–12, IPB University (Vet Medicine + Computer Science); mini-review proposing VR, citing ethics of animal use and COVID distancing; no built system or evaluation reported — [IPB journal](https://journal.ipb.ac.id/index.php/arshivetlett/article/view/40050)
- Malaysia (human, context): JMIR Medical Education 2026 study of 284 premedical students using an AR anatomy app, median perception 4.92 (IQR 4.17–5.00) — [JMIR Med Educ 2026](https://mededu.jmir.org/2026/1/e64402/XML)
- Vietnam: 3D Medical Vision (Korea) with Konkuk University held a 3D live-video surgical workshop (thoracotomy/lung lobectomy) at Nong Lam University, HCMC, ~100 Vietnamese vets; MOU signed; plan to use VET-TV teaching platform; videos on Veterflix (May 2025) — [DailyVet KR](https://www.dailyvet.co.kr/?p=246816)
- SEAVSA (Southeast Asian Veterinary School Association): co-developed Southeast Asia Veterinary School Accreditation Standards with WOAH and AVSBN; president listed as Dr. Khongsak Thiangtum (Kasetsart) in 2024–2025; VetEd Asia 2025 at Universitas Gadjah Mada hosted AAVS and SEAVSA annual meetings — [WOAH RR-Asia VetEd Asia 2025](https://rr-asia.woah.org/en/events/strengthening-veterinary-education-and-engagement-in-asia/); [SEA accreditation standards](https://rr-asia.woah.org/app/uploads/2023/02/2-sea-vet-school-accr-stabdards.pdf); [VetEd Asia 2025 programme](https://aavs.jpn.org/wp/wp-content/uploads/2025/10/Provisional-programme-VetEd-Asia-2025_22-Oct-2025.pdf)
- AAVS CPD webinars included "AI and digital technologies to enhance learning of Gen Z veterinary students" and digital platforms/AI for case-based learning (2024) — [AAVS abstract book 2025](https://aavs.jpn.org/wp/wp-content/uploads/2025/11/Abstract-Book-1.pdf)
- Anatomage Table has a veterinary edition (commercial, imported) — [Anatomage Vet brochure](https://es.anatomage.com/wp-content/uploads/2023/02/2022-Anatomage-Table-Vet-brochure-2.pdf)

### Inferences
- The SEA landscape is fragmented by language and institution; an English+Thai (and extendable to Bahasa/Vietnamese) web tool would have no direct regional competitor at school level.
- VetEd Asia / AAVS–SEAVSA meetings are a plausible dissemination channel for a Thai-built tool.

### Gaps
- Nothing found for Philippines (UPLB) or Singapore on animal-anatomy digital tools.
- SEAVSA member roster and any SEAVSA digital-learning programme were not found.

---

## Key Question C2: Thai ecosystem signals — hackathons/competitions, grants, startups, pet and livestock market

### Takeaway
Thailand has active student-innovation pipelines (NSC 2026 by NSTDA; JUMP Thailand Hackathon 2026 by AIS Academy with NIA/MHESI/MOE on "AI for Thai Education", 603 teams; depa Coding Thailand 2026; NIA STEAM4INNOVATOR) and a pet market of ~92 billion THB (2025) heading past 100 billion THB in 2026, with a reported shortage of veterinarians. Livestock/aquaculture: chicken exports >100 billion THB (2025), shrimp output ~270,000 t.

### Cited Findings
- **NSC 2026** (28th National Software Contest / การแข่งขันพัฒนาโปรแกรมคอมพิวเตอร์แห่งประเทศไทย ครั้งที่ 28) organized by NSTDA with six regional coordinators; ICT Mahidol had 4 finalist teams and 2 honorable mentions (Lunaria Cafe — AI/CV for study focus; DepSecLens — LLM dependency security) — [ICT Mahidol finalists](https://news.ict.mahidol.ac.th/?p=105706); [ICT Mahidol results](https://news.ict.mahidol.ac.th/?p=108080)
- **JUMP Thailand Hackathon 2026** (AIS Academy with NIA, MHESI, MOE): theme "AI for the Future of Thai Education"; 10 finalist teams from 603 teams / 2,504 participants / 67 institutions; four regional bootcamps; prize pool reported ≥100,000 THB — [Khaosod English, 11 Sep 2026](https://www.khaosodenglish.com/sponsored/2026/09/11/ais-academy-kicks-off-ais-academy-for-thais-2026-highlights-three-shifts-to-harness-ai-for-real-results/); [Thansettakij](https://www.thansettakij.com/social-biz/663319)
- **depa Coding Thailand 2026: AI Inspires the Future** incl. regional AI competition and BMA teacher AI training — [PR Bangkok Coding Thailand](https://pr-bangkok.com/?p=611571); [PR Bangkok BMA–depa](https://pr-bangkok.com/?p=600655)
- **NIA**: STEAM4INNOVATOR curriculum; partnered Mahidol–Harvard Hackathon 2026 (medical innovation) — [thailand.go.th](https://thailand.go.th/event-detail/nia-partners-mahidolharvard-hackathon-2026-to-advance-thailands-medical-innovation-industry); NIA education innovation page — [NIA](https://www.nia.or.th/Innovation-education-estonia-singapore)
- Internal university grants are a proven funding route: Chula LIC gave 400,000 THB for the ruminant AR — [Newswise](https://www.newswise.com/articles/ar-simulation-of-ruminant-stomachs-digital-teaching-media-for-veterinary-students)
- **Pet market (ttb analytics, 3 Jul 2025):** 2025 ≈ 92,000 million THB (+13.2%); 2026 forecast ≈ 101,000 million THB; 2019–2025 average growth 18.9%/yr; pet food 62,400 M THB (+16.5%); veterinary & animal health services 6,990 M THB (6-yr avg growth 17.9%); accessories 21,300 M THB; pet-care services 1,040 M THB; "family-member" pets cost ~50,500 THB/pet/yr vs 7,910 THB for free-roaming — [Infoquest](https://www.infoquest.co.th/?p=510170). Note: a separate source cites ~71 billion THB for 2025 (different scope/analyst) — [Khaosod English, Thonglor Pet Hospital](https://www.khaosodenglish.com/news/business/2025/08/21/thonglor-pet-hospital-eyes-100-growth-through-tech-push/) — figures conflict; cite the analyst.
- **Kasikorn Research (KResearch):** domestic pet-food market 2025 ≈ 46,000 M THB (+12%) — [Infoquest 478674](https://www.infoquest.co.th/?p=478674). Thai pet-food exports 2025 = USD 3,276.26 M (107,470 M THB), +8.15% — [Thaipost](https://www.thaipost.net/economy-news/1098143/)
- **Vet shortage / clinic growth:** Bangkok Post (citing DLD) reported ~700 animal hospitals and clinics opened in 2023 leading to a shortage of veterinary professionals — [Bangkok Post](https://bangkokpost.com/business/general/2858916/pet-businesses-face-shortage-of-vets) (paywalled 402 on fetch; figure from search snippet); Thansettakij reports >500 new clinics/hospitals amid vet shortage — [Thansettakij 570724](https://www.thansettakij.com/business/marketing/570724); Brand Inside/Thonglor Pet Hospital: vets "never unemployed" — [Brand Inside](https://brandinside.asia/?p=234011). Unsourced aggregator figures (12,500 clinics, 25,000 vets) exist but are unreliable — [WorldMetrics](https://worldmetrics.org/thailand-pet-industry-statistics/).
- DLD projects 1.92 million stray dogs and cats by "ปี 70" (likely 2570), potentially 5 million in 20 years, in the context of a draft animal-welfare bill (2569 report) — [Thairath](https://www.thairath.co.th/news/society/2968973)
- **Pet-tech startups:** Buddy (Bangkok) raised 16M THB angel round for AI/ML + GPS pet collar — [Techsauce](https://techsauce.co/en/pr-news/deep-tech-petcare-buddy-raises-angel-round); AnyVet (PartnerHub) vet hospital-management/telemedicine platform, >880 partner hospitals, BOI approval Jan 2025 — [PartnerHub](https://yespress.io/partnerhub-thailand); Thonglor Pet Hospital "Smart Hospital" and Thammasat–Thonglor Pet Clinic — [Thonglor Pet](https://thonglorpet.com/en/news/thonglor31thsmart-hospital)
- **Livestock/aquaculture:** Thai chicken exports surpassed 100 billion THB in 2025 (secondary, citing Naewna) — [ASEAN Now](https://aseannow.com/topic/1377690-chicken-exports-surpass-100-billion-baht-despite-challenges/); KResearch projected 2025 chicken exports USD 4,445 M (+3.0%), ~70% processed — [KResearch](https://www.kasikornresearch.com/en/analysis/k-social-media/Pages/Chicken-Industry-IAO139-FB-26-06-25.aspx); Thai Shrimp Association: 2025 shrimp output 270,000 t, flat YoY; Jan–Oct 2025 shrimp to US 20,465 t / 7,975 M THB, Japan 25,008 t / 8,284 M THB, China 24,030 t / 7,843 M THB — [Thansettakij 646722](https://www.thansettakij.com/economy/trade-agriculture/646722); TPSO: fresh/chilled/frozen shrimp exports +5.9% Jan–Sep 2025 — [TPSO Sep 2025](https://uploads.tpso.go.th/1.2%20Press%20Release%20Eng%20Sep%2025-rev.pdf)
- DLD livestock counts (cattle, buffalo, pigs, chickens) are published as province-level open data 2564–2568 on data.go.th — [data.go.th beef cattle](https://dev.data.go.th/en/dataset/dld_01_0201); [data.go.th pigs](https://gdcc.data.go.th/en/dataset/dld_01_0501)

### Inferences
- Judging themes in 2026 Thai competitions (AI for education, AI/CV) favour an AI-tutor or adaptive-learning angle over pure 3D content.
- Rising vet demand plus ~130 students/year/faculty-cohort (Chula example) implies pre-vet / vet-prep learners are a real Thai audience; the much larger ป.4–ม.5 audience is reachable only via Thai-language, low-device-spec tools.

### Gaps
- No official total count of Thai vet clinics or registered vets was obtained (DLD registry / Veterinary Council not retrievable).
- National 2568 livestock head counts not aggregated (only provincial CSVs found).
- Full-year 2025 shrimp export value in THB not found.
- Thailand ICT Awards 2026 and Thai Livestock/agri-tech hackathons: no specific 2026 event found in searches.

---

## Key Question C3: Thai language support in major international anatomy apps

### Takeaway
None of the major veterinary 3D anatomy products (Biosphera) or human-anatomy leaders (Visible Body, Complete Anatomy) list Thai; only 3D Organon (human) lists Thai. Thai-language animal anatomy/physiology software is effectively absent.

### Cited Findings
- Complete Anatomy (Elsevier/3D4Medical): English, French, German, Spanish, Chinese — [Elsevier](https://www.elsevier.com/products/complete-anatomy); [3D4Medical FR/DE announcement](https://completeanatomy.cn/blog/now-available-in-french-and-german)
- Visible Body Human Anatomy Atlas: English, French, German, Italian, Spanish, Simplified Chinese, Japanese — [Visible Body librarians overview](https://www.visiblebody.com/librarians/overview)
- Biosphera 3D veterinary anatomy (cat/dog/horse/pig/goat): English, Portuguese, French, German, Japanese, Spanish, Latin (desktop); mobile titles vary; some App Store listings show English only — [Norecopa 3D anatomy software](https://norecopa.no/3rset-resources/3d-anatomy-software/); [InterNiche 3D Cat Anatomy](https://interniche.org/bg/node/5683); [App Store 3D Horse Anatomy](https://apps.apple.com/us/app/3d-horse-anatomy/id742451266)
- 3D Organon (human anatomy) lists Thai among its languages — [3D Organon](https://www.3dorganon.com/?p=10539)

### Inferences
- A Thai-language (bilingual Thai/English with Latin terms) animal anatomy & physiology tool would be first-of-kind for both school and vet-prep audiences.

### Gaps
- Visible Body Suite's "6 more" languages were not enumerated; Thai is unlikely but not disproven.

---

## Key Question D: Concrete gaps and opportunities (evidence-based)

### Takeaway
Evidence supports seven gaps: (1) no Thai-language interactive animal anatomy/physiology tool at any level; (2) IPST provides only video/PDF for the ม.5 comparative-systems chapters; (3) existing Thai/SEA tools are single-species/single-organ static anatomy (dog head, dog eye, ruminant stomach) with no physiology simulation; (4) no coverage of Thai-relevant species (buffalo, native cattle, shrimp, tilapia/catfish, elephant, poultry) beyond ruminant stomach; (5) hardware barriers — AR apps fail on some phones (RMUTSV), while vet faculties rely on cadavers; (6) no AI tutor or analytics layer; (7) no bridge product between school biology and vet-school anatomy despite rising vet demand.

### Cited Findings (evidence per gap)
- Gap 1 (Thai language): international leaders exclude Thai — [Visible Body](https://www.visiblebody.com/librarians/overview); [Biosphera via Norecopa](https://norecopa.no/3rset-resources/3d-anatomy-software/); Thai consumer apps surveyed cover exam subjects without biology/animal content — [Vonder X](https://apps.apple.com/id/app/vonder-x/id1563389476?l=id)
- Gap 2 (official media is passive): Project 14 describes itself as teaching videos — [Project 14](https://proj14.ipst.ac.th/); Scimath offers images and answer keys — [Scimath 7842](https://scimath.org/image-science/item/7842-1-3), [Scimath 10264](https://scimath.org/component/flexicontent/weblink/64/10264/1)
- Gap 3 (static, single-organ): ARGBL = dog head — [Nation](https://www.nationthailand.com/thailand/general/40027508); eye model — [WIPO](https://www.wipo.int/web/ip-advantage/w/stories/3d-dog-eye-anatomy-model-for-self-learning); brain/vessels — [Chula 36624](https://www.chula.ac.th/news/36624/). The ruminant AR is the only one with a process view (digestion animation) — [Newswise](https://www.newswise.com/articles/ar-simulation-of-ruminant-stomachs-digital-teaching-media-for-veterinary-students)
- Gap 4 (local species): no Thai/CMU elephant 3D anatomy found; only commercial generic elephant skeleton models on CGTrader/Superhive — [CGTrader elephant skeleton](https://www.cgtrader.com/3d-models/animal/mammal/elephant-skeleton-highly-detailed-anatomical-bone-structure); CMU's Center of Elephant and Wildlife Health appears only as a research/contact listing — [Asian Elephant Research](https://www.asianelephantresearch.com/?p=393). Shrimp economic weight: 270,000 t output and ~24 billion THB to top three markets Jan–Oct 2025 — [Thansettakij](https://www.thansettakij.com/economy/trade-agriculture/646722); chicken exports >100 billion THB — [ASEAN Now](https://aseannow.com/topic/1377690-chicken-exports-surpass-100-billion-baht-despite-challenges/). No shrimp/poultry anatomy learning tool found in any search.
- Gap 5 (hardware/device): RMUTSV notes AR app incompatibility with some phones — [ThaiJO eduthu](https://so02.tci-thaijo.org/index.php/eduthu/article/download/260719/180394/1129265); Chula's ruminant tool is browser-based, suggesting web delivery is the practical Thai distribution path — [Newswise](https://www.newswise.com/articles/ar-simulation-of-ruminant-stomachs-digital-teaching-media-for-veterinary-students); KKU still lists cadavers/organs/models as primary — [KKU VM012203](https://fvm.kku.ac.th/img/upload/yao/ed/nongfiles/2_2/VM012203.pdf)
- Gap 6 (AI tutor/analytics): 2026 Thai competitions emphasize AI for education (JUMP Thailand 2026) — [Khaosod English](https://www.khaosodenglish.com/sponsored/2026/09/11/ais-academy-kicks-off-ais-academy-for-thais-2026-highlights-three-shifts-to-harness-ai-for-real-results/); AAVS webinars on AI/digital for Gen Z vet students — [AAVS 2025 abstracts](https://aavs.jpn.org/wp/wp-content/uploads/2025/11/Abstract-Book-1.pdf); none of the Thai tools found advertise AI or analytics.
- Gap 7 (school-to-vet bridge): vet-services market 6.99 bn THB growing ~17.9%/yr — [Infoquest ttb](https://www.infoquest.co.th/?p=510170); ~700 clinics opened in 2023 with staff shortage — [Bangkok Post](https://bangkokpost.com/business/general/2858916/pet-businesses-face-shortage-of-vets); ARGBL developer's stated wish to reach 13 vet institutions and clinics — [Nation](https://www.nationthailand.com/thailand/general/40027508)
- Design evidence: students accept digital media for prep/review but want hands-on for tool skills (Mahidol Wittayanusorn 2008) — [Scimath PDF](https://scimath.org/file/upload/0/399_1.pdf); AR media produced significantly higher gains in a Thai general-biology class (RMUTSV 2023) — [ThaiJO eduthu](https://so02.tci-thaijo.org/index.php/eduthu/article/download/260719/180394/1129265)

### Inferences (opportunities, clearly inferred)
- Web-first (no app install, no VR headset), bilingual Thai/English, comparative "ระบบร่างกายสัตว์" tool aligned to IPST ม.5 chapters (digestion, circulation, respiration, excretion) with animated physiology would occupy an empty niche in Thailand and SEA.
- Including Thai-economy species (กระบือ/buffalo, โค, กุ้งขาว/shrimp, ปลานิล/tilapia, ไก่, ช้าง) is unopposed; shrimp and poultry anatomy also serve DLD/aquaculture training audiences.
- An AI tutor (Thai-language Q&A over the model, quiz generation, misconception detection) fits 2026 competition rubrics and would be unique among Thai animal-anatomy tools.
- Partnering with a vet faculty (Chula LIC-style internal grants ~400k THB; Chula/KKU/Mahidol already share tools) and submitting to NSC / JUMP Thailand are realistic routes to funding and validation.

### Gaps
- No Thai user research (teacher/student surveys) on animal-anatomy pain points was found; a hackathon team should run its own quick survey.
- Commercial pricing/licensing of ARGBL and Chula AR models is unknown; whether they are free to other institutions was not stated.
- Pet population census and official vet/clinic totals remain unavailable from primary sources in this pass.
