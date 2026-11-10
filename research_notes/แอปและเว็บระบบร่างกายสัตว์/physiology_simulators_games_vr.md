# Interactive Animal Physiology Simulators, Virtual Labs, Games and VR/AR (status as of Nov 2026)

Scope note: this file covers tools that model how animal bodies *function* (dynamic physiology), virtual labs that replace live-animal practicals, open-source/academic animal physiology models, games and VR/AR experiences about animal bodies, AI tutors, and evidence on learning outcomes. Static anatomy atlases are only mentioned where they are the software a vet school actually uses in VR. Research date: 10 Nov 2026.

---

## KQ1. Virtual animal physiology labs replacing live-animal experiments: which are alive in 2026 and what do they cost?

### Takeaway
The core "classic" animal-physiology simulators are still alive in 2026: the Marburg **Virtual Physiology** series (SimNerv/SimMuscle/SimVessel/SimHeart/SimNeuron, now Windows 7–11 plus browser versions, price on request), the **Strathclyde Pharmacology Simulations** (RatCVS, Virtual Cat, ObSim, Virtual Nerve, Virtual Twitch, Virtual NMJ, EPSim — free for academics, now on GitHub with Windows + Mac builds), **PhysioEx 10.0** (Pearson, 63 activities incl. a cardiovascular exercise historically based on the frog/turtle heart; ~US$33–37 for an access code) and **Labster** (12-simulation Animal Physiology collection incl. squid giant axon, mouse intestine, rabbit endocrinology, Weddell seal diving; institutional plans from US$5,000/yr). Hardware-based lab platforms (ADInstruments Lt, BIOPAC BSL) still assume *live* frog/earthworm/cockroach preparations rather than simulating them. Flash/Java-era products (Froguts, Virtual Frog Dissection Kit, VictoryXR frog) are dead or unavailable. The NORINA (3,500+ records) and InterNICHE (750+ studies) databases remain the live catalogues of alternatives.

### Cited Findings

**Virtual Physiology series (Marburg / BM&T, Germany)**
- The series consists of five tools: SimNerv (nerve stimulation fundamentals), SimMuscle (striated muscle), SimVessel (smooth-muscle pharmacology/physiology in vessels and intestine), SimHeart (cardiac contractions), SimNeuron (ion-channel activity); producer is Biomedizin & Technik (BM&T), co-owned by Hans A. Braun, Weimar/Lahn; authors listed as H.A. Braun, A. Tchaptchet, J.R. Dell'Oro-Friedl, D. Mohnke, T. Braun, M.C. Hirsch; audience medical, dental, veterinary, biology and chemistry students; runs on Windows 7–11 (32/64-bit) with platform-independent online versions "some still under construction"; price "see Virtual-Physiology price page or email Hans Braun"; NORINA record updated 08 Apr 2026 — [Norecopa NORINA: Virtual Physiology Series](https://norecopa.no/norina/virtual-physiology-series/)
- Vendor site (© 2026, credited to BM&T) details: **SimHeart** = isolated perfused Langendorff heart; manipulable transmitters/drugs acetylcholine, adrenaline, propranolol, atropine, verapamil, g-strophanthin, plus a "drug lab" for dilution training; Windows 7–11 and online version. **SimVessel** = aorta and stomach-antrum smooth-muscle strips in an organ bath; phentolamine, propranolol, atropine, verapamil. **SimMuscle** = frog gastrocnemius nerve-muscle preparation; stimulus amplitude, single/double pulses, trains, pre-stretch weights, isometric/isotonic force; online beta. **SimNerv** = compound action potentials from frog sciatic nerve; electrode position, stimulus amplitude/duration, twin-pulse delay, temperature; online version "still under construction". **SimNeuron** = voltage-/current-clamp of a model neuron with a neuron editor; TTX, TEA, conductances; online beta. Licensed versions let instructors choose which features students may access; demo versions downloadable — [virtual-physiology.com](https://www.virtual-physiology.com/)
- The `/prices` page returned HTTP 404 at research time; the only published pricing guidance is "ask Hans Braun (braun@staff.uni-marburg.de)" (InterNICHE SimHeart II record) — [InterNICHE SimHeart II](https://interniche.org/et/node/493); an older InterNICHE entry describes the series as "Freeware (ask regional representatives of InterNICHE)" with time-limited (e.g. 3-month) institutional licences — [InterNICHE Virtual Physiology](https://www.interniche.org/en/alternatives/virtual-physiology)
- Historic provenance: originally five CD-ROMs by M.C. Hirsch, H.A. Braun, K. Voigt & H. Schneider, Institute of Normal and Pathological Physiology, University of Marburg; a 1997 Thieme SimHeart edition exists — [Schweitzer Online SimHeart listing](https://www.schweitzer-online.de/en/software/Hirsch/SimHeart/9783131112910/A17355085/)
- Peer-reviewed description of the Marburg virtual neurophysiology labs (action potentials, voltage/patch clamp) — [Braun et al., Adv Physiol Educ (PMC3704876)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3704876/)

**Strathclyde Pharmacology Simulations (John Dempster, University of Strathclyde, UK)**
- **RatCVS** v3.3.6 (2020): simulates a *pithed rat* (spinal pathways destroyed, so no central baroreflex) for studying drug effects on heart and circulation; chart-recorder display of blood pressure, left ventricular pressure, venous pressure, heart rate, contractile force; drugs applied at varying concentrations; Windows 95+ and Apple; **free for academic/non-commercial users**, commercial licence from Strathclyde; download via GitHub; NORINA page updated 03 Nov 2026. Sibling programs: ObSim (Virtual Organ Bath), Virtual Cat, Virtual Nerve, Virtual Twitch, EPSim (rat brain-slice epilepsy), Virtual NMJ — [Norecopa NORINA: RatCVS](https://norecopa.no/norina/strathclyde-pharmacology-simulations-ratcvs)
- GitHub release **RatCVSFMX V4.0.0** ("Latest", 18 Jul, year not shown): "Windows & Mac versions now available" — [github.com/johndempster/RatCVSFMX/releases](https://github.com/johndempster/RatCVSFMX/releases)
- **Virtual Cat** v3.0.0 (2021): anaesthetised cat for screening cardiovascular and skeletal-muscle effects; displays blood pressure, heart rate, skeletal muscle and nictitating-membrane contractions; same free-academic licence — [Norecopa NORINA: Virtual Cat](https://norecopa.no/norina/strathclyde-pharmacology-simulations-the-virtual-cat)
- Other NORINA records: OBSIM organ bath — [link](https://norecopa.no/norina/strathclyde-pharmacology-simulations-obsim-organ-bath-stimulation); Virtual Nerve — [link](https://norecopa.no/norina/strathclyde-pharmacology-simulations-virtual-nerve); Strathclyde software page — [spider.science.strath.ac.uk](https://spider.science.strath.ac.uk/sipbs/software_sims.htm) (returned 404 at research time; GitHub is the live distribution channel)

**PhysioEx 10.0 (Pearson, USA)**
- 12 exercises / 63 laboratory simulation activities, delivered in HTML (no Flash) — [Pearson curriculum guide 2024](https://online.flippingbook.com/view/1035335666/9/); [Pearson PhysioEx page](https://www.pearson.com/en-gb/higher-education/resources-by-discipline/anatomy-and-physiology/physioex.html)
- Exercise 6 "Cardiovascular Physiology" activities referenced in student/course materials: refractory period of cardiac muscle, vagus nerve stimulation, temperature and heart rate, effects of ions on heart rate (traditionally an amphibian-heart style simulation) — [irc.pcper.com PhysioEx 10 list](https://irc.pcper.com/physioex10.html); [CliffsNotes Exercise 6 Activity 1](https://www.cliffsnotes.com/study-notes/33538570) (user-uploaded; verify against Pearson)
- Pricing (varies by seller): access-code card ≈ US$36.65 list; lab manual + code US$59.99 list (rental US$54.14); manual without code US$90.98; also sold bundled inside Mastering A&P; standalone Premium Website ISBN 9780136447672 — [Miami U bookstore](https://campusstore.miamioh.edu/physioex-100-laboratory-simulations/bk/9780136447658); [bookstores.com access card](https://www.bookstores.com/books/website-access-code-card-for-physioex-10-0/9780136580362); [Central Methodist eCampus](https://centralmethodist.ecampus.com/website-access-code-card-physioex-100/bk/9780136580362)
- NORINA record exists for PhysioEx 10.0 — [Norecopa](https://norecopa.no/norina/physioex-tm-90-laboratory-simulations-in-physiology)

**Labster (Denmark/USA) — Animal Physiology collection**
- 12 simulations, tagged High School + Higher Education; "Plans start at $5,000/year, tailored to your institution". Animal-relevant titles: **Action Potential Lab** (dissect a squid, stimulate the giant neuron, identify a neurotoxin; 50 min), **Intestinal Glucose Transport** (everted mouse intestine; 35 min), **Endocrinology: How contraceptives work** (hormone doses and fertility in male/female rabbits; 30 min), **Cardio-respiratory Physiology** (Weddell seal: monitor three dives, compute oxygen-store dive time; 36 min), **Thermal Homeostasis** (deer in a metabolic chamber with Douglas bag; O2, humidity, volume vs temperature; 38 min), **Smooth Muscle** (gut contraction in vitro; 35 min), **Skeletal Muscle** (histochemistry + force transduction; 48 min), **Sensory Transduction** (in vitro/in vivo; choose an anaesthetic; 38 min), **Renal Physiology** (diuretic mode of action; 36 min); none of the 12 is VR — [labster.com/collections/animal-physiology](https://www.labster.com/collections/animal-physiology)
- Labster catalogue is "300+ virtual labs"; Northumbria uses it as supplementary interactive homework — [Labster course package](https://www.labster.com/course-packages/animal-physiology); [Northumbria case study](https://www.casestudies.com/company/labster/case-study/ap-students-at-northumbria-become-active-learners-with-labster-virtual-labs)
- A SICB abstract describes an online animal physiology course with ten 45-min simulation labs developed with Labster Inc. — [sicb.org](https://sicb.org/?p=43329)
- Labster's in-sim guide is the drone "Dr. One"; it also offers an AI syllabus-matching tool; no separate 2025 "AI tutor" launch found — [Labster blog: Meet Dr. One](https://www.labster.com/blog/meet-dr-one); [Labster match-your-syllabus](https://www.labster.com/match-your-syllabus)

**Hardware-based student lab platforms (not simulations, but the main "live prep" comparators)**
- **ADInstruments Lt LabStation – Animal Physiology collection**: lessons Animal Metabolism (indirect calorimetry), Cockroach Sensory Nerve, Cockroach Ventral Nerve Cord, Earthworm Action Potentials (*Lumbricus terrestris*, anaesthetised), Earthworm Smooth Muscle (gut), Frog Heart (in situ), Frog Nerve (isolated sciatic), Frog Neuromuscular Junction, Frog Skeletal Muscle (gastrocnemius), Gin Trap Closure Reflex (*Manduca sexta*); all use live/prepared tissue with PowerLab hardware; Windows 7+; no pricing listed — [ADInstruments Lt animal physiology](https://www.adinstruments.com/support/lt-labstation-resources/animal-physiology); Frog Heart LabChart experiment (double-pithed frog; temperature, tension, drugs, Starling's law, refractory period, vagal escape) — [ADInstruments](https://www.adinstruments.com/support/downloads/windows/frog-heart-labchart-experiment)
- **BIOPAC BSL**: lesson A04 Frog Heart – Cardiac Rate & Contractility (drug-dose regimen; developed with Univ. of Northern Iowa; requires a live frog) and A17 Frog Heart Intracellular Action Potentials (BSL 4.0.1+); BSL analysis software is a free student download; no virtual mode documented — [BIOPAC A04 PDF](https://biopac.com/wp-content/uploads/a04.pdf); [BIOPAC A17](https://biopac.com/?p=12566); [BIOPAC Animal Physiology category](https://biopac.com/product-category/education/systems-education/animal-physiology)

**Other virtual frog/animal preparations**
- InterNICHE-listed "Frog Heart" simulation: simulated video clips, students vary temperature, calcium, adrenaline, acetylcholine and observe heart rate/contractility and extrasystole; **£250 multi-user educational licence** — [InterNICHE Frog Heart](https://interniche.org/en/alternatives/frog-heart) (page sits behind a bot check; price from search summary)
- "Normal Cardiogram" (itch.io, free/indie): simulates the classic frog cardiogram on a smoked-drum kymograph with Starling heart lever, incl. temperature effects — [neurophysiology.itch.io](https://neurophysiology.itch.io/normal-cardiogram)
- **LabHEART** (Puglisi & Bers 2001): interactive LabVIEW model of the *rabbit ventricular myocyte* (ion channels, Ca transport, APs; sliders for conductances, concentrations, stimulus; voltage/current clamp); distributed free via labheart.org; the CellML version is in the Physiome repository — [ModelDB 84641](https://modeldb.science/84641); [Physiome exposure Puglisi–Bers 2001](https://models.physiomeproject.org/exposure/6e476eaa1f45f0ad607754b3ccd89a1a); used as a medical-student practical replacing wet-lab demonstrations on 3R grounds (Monteiro et al., Adv Physiol Educ 2021, Univ. of Dundee) — [Dundee Discovery](https://discovery.dundee.ac.uk/en/publications/computer-based-virtual-laboratory-simulations-labheart-cardiac-ph/)
- **ExAVir** (University of Angers, France): virtual animal-experimentation software developed in response to EU/French animal-welfare rules; simulates in vivo and ex vivo experiments for physiology, pharmacology, toxicology; evaluated with 3rd-year physiology students at Lyon 1 for vascular physiology (students reported significantly improved perceived vascular-physiology level; "complement, not replace" hands-on work) and with pharmacy students (Annales Pharmaceutiques Françaises 2024) — [PubMed 38579926](https://www.pubmed.gov/38579926/); [Angers PDF (Adv Physiol Educ)](https://labua.univ-angers.fr/wp-content/uploads/2023/09/article_advances_in_physiology_education.pdf); [Physoc feature](https://www.physoc.org/?p=130034)
- **Virtual3R** (France, CSEDU 2024, Abrache & Oubahssi): VR collaborative platform to train animal-experimentation gestures before real work in biological-engineering programmes; learners "generally satisfied"; no sample size given — [SciTePress](https://www.scitepress.org/PublishedPapers/2024/126055)

**Discontinued / legacy (flag)**
- Froguts required Flash Player (Flash 6 plug-in); browsers dropped Flash for security reasons, which killed many virtual dissections — [Biology Corner](https://www.biologycorner.com/2018/03/05/what-happened-to-virtual-dissections/); [Norecopa Froguts record](https://norecopa.no/norina/froguts-virtual-frog-dissection/)
- Norecopa marks "Virtual Frog Dissection (Virtual Lab)" as "no longer available" and the VictoryXR VR frog dissection as "Discontinued" — [Norecopa](https://norecopa.no/norina/virtual-frog-dissection-virtual-lab); [Ward's VictoryXR listing](https://www.wardsci.com/us/en/product/28747741/victoryxr-virtual-dissection)
- Older Virtual Physiology CD-ROMs were specified for Win XP–Win 10; current builds are Win 7–11 + browser — [Norecopa SimHeart](https://norecopa.no/norina/virtual-physiology-simheart/)

**Databases**
- **NORINA** (Norecopa, Norway): >3,500 records of audiovisual/non-animal teaching resources, started 1991, Norecopa-run since 2011, continuously updated (main page updated 14 Mar 2025); Norecopa does not sell products — [Norecopa NORINA](https://norecopa.no/NORINA); [inventory](https://norecopa.no/inventory3rs/norina/)
- **InterNICHE Studies Database**: free, >750 studies on humane education/alternatives, searchable by discipline/author/keyword (Norecopa page updated 1 Sep 2025) — [Norecopa 3R Guide](https://norecopa.no/3r-guide/interniche-studies-database); InterNICHE also runs an alternatives database and a loan scheme — [norecopa.no/databases](https://norecopa.no/databases/)

### Inferences
- Pricing for the Marburg series is deliberately opaque (quote-only); institutions should budget for a quote and may be able to obtain free/time-limited licences through InterNICHE.
- The Strathclyde suite is the most accessible fully free, actively maintained (GitHub, Mac build added) set of *whole-animal* pharmacology/physiology simulators (rat, cat, nerve, NMJ, organ bath).
- Labster is the only major commercial provider with truly *non-mammalian/comparative* physiology scenarios (squid, seal, deer), but it is a scenario-driven "virtual lab" rather than a parameter-rich physiological model.
- Commercial hardware vendors (ADInstruments, BIOPAC) have not replaced live preps with simulations; replacement is left to the software products above.

### Gaps
- Exact current prices for Virtual Physiology (SimHeart etc.) — vendor price page 404; must email vendor.
- Exact release year of RatCVSFMX V4.0.0 (GitHub page truncated).
- Full text of the ExAVir Adv Physiol Educ paper (PDF not parseable) — sample size and exact experiments simulated not captured.
- Confirmed PhysioEx 10.0 Exercise 6 activity list from Pearson (only third-party/student sources found).
- Labster per-seat pricing beyond "from $5,000/yr".

---

## KQ2. Open-source / academic physiology models of animals (Physiome/CellML, OpenWorm, Virtual Fly Brain, digital-twin livestock)

### Takeaway
Open animal-physiology models are research-grade rather than classroom products: the Physiome/CellML repository holds 500+ curated models (many animal cardiac cell models), OpenWorm remains active but only reproduces basic *C. elegans* locomotion, Virtual Fly Brain integrates the 2025 complete adult fly CNS connectomes (and shipped an LLM/MCP interface), and INRAE's inSiliCow (2024–2028) is the flagship mechanistic dairy-cow digital twin.

### Cited Findings
- **Physiome Model Repository / CellML**: Physiome pages variously state "over 200 CellML examples" and "more than 500 published models"; organised by Electrophysiology, Excitation–Contraction Coupling, Myofilament Mechanics etc.; cardiac diagram page lists ~28 classic cardiac models (Beeler–Reuter 1977, Luo–Rudy 1991/94, Courtemanche 1998, ten Tusscher 2004) and a 2025 CellML workshop — [models.physiomeproject.org](https://models.physiomeproject.org); [physiomeproject.org data repositories](https://physiomeproject.org/data-repositories/physiome-model-repository); [CellML cardiac diagrams](https://www.cellml.org/model/repository-info/repository_diagrams/Cardiac); Physiome Journal publishes reproducibility articles with CellML files (e.g., 2025 atrial muscle models) — [Physiome Journal S000032](https://journal.physiomeproject.org/articles/S000032)
- Species-specific CellML examples: Puglisi–Bers 2001 rabbit ventricular myocyte (see KQ1) — [Physiome exposure](https://models.physiomeproject.org/exposure/6e476eaa1f45f0ad607754b3ccd89a1a)
- **OpenWorm**: goal is a complete adult hermaphrodite *C. elegans* with 959 cells validated against data (end of Phase 4, not yet achieved); Sibernetic (C++/OpenCL PCISPH fluid-body model, ~100K particles) coupled with c302 (NeuroML nervous system) runs 15 ms of locomotion; active sub-projects: Sibernetic, c302, OpenWorm Browser, DevoWorm, Docker stack; Geppetto and optimisation engine "maintained, less active" — [OpenWorm docs: projects](https://docs.openworm.org/projects/); [roadmap](https://docs.openworm.org/preview/integrate-design-documents/design_documents/DD_PHASE_ROADMAP); [PMC4697589 overview paper](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4697589/)
- Independent 2025 review: OpenWorm demonstrates basic locomotion; chemotaxis, thermotaxis and learning remain future goals; information flows one-way from neural sim to body, sensory feedback in development — [State of Brain Emulation Report 2025 (arXiv 2510.15745)](https://arxiv.org/pdf/2510.15745)
- **Virtual Fly Brain (VFB)**: "FAIR, queryable view of the *Drosophila melanogaster* nervous system — neuroanatomy, imaging, connectomics and expression, on one set of template brains"; release labels v4 2025.07.30 and v26.09.02; the full male CNS connectome (2025) is integrated; self-led 7-session connectome workshop; **VFB MCP tool** lets users "explore Virtual Fly Brain data directly through your favorite LLM" — [virtualflybrain.org](https://www.virtualflybrain.org/); [VFB blog: male CNS video](https://virtualflybrain.org/blog/2026/09/03/video-the-first-complete-map-of-a-male-flys-entire-central-nervous-system/); [VFB MCP tool launch](https://flybrain-ndb.virtualflybrain.org/blog/news/); context on complete adult CNS connectomes — [Wikipedia: Drosophila connectome](https://en.wikipedia.org/wiki/Drosophila_connectome)
- **inSiliCow (INRAE, France, flagship 2024–2028)**: individual-based, multi-scale dairy-cow simulator; layers = energy-flow model (intake, body reserves, gestation, lactation), a virtual-cow model coupling "priority dynamics" and energy flows (genotype→phenotype), and a reproduction layer generating offspring; the productive model GARUNS is coupled to a new reproductive-function model driven by energy balance (EB) and processed metabolisable energy per kg BW (TPEW); aims to go from digital model to farm-scale digital twin; a Galaxy wrapper exists but access is restricted to the inSiliCow SIWAA group — [INRAE DIGIT-BIO project page](https://eng-digitbio.hub.inrae.fr/news/flagship-project-insilicow-2024-2028); [AGRIS record](https://agris.fao.org/search/ar/records/671262707f591113e2a63122); [HAL hal-04617235](https://hal.inrae.fr/hal-04617235v1/document); [GARUNS+RFM coupling](https://hal.inrae.fr/hal-02628906); [Galaxy toolshed](https://toolshed-siwaa.toulouse.inrae.fr/repos/siwaa/insilicow/file/7bf632fdc738/insilicow.xml?revcount=3)
- Heat-stress cow digital twin (arXiv 2604.04098, 2026): physics-informed twin combining an ODE thermoregulation model, Gaussian-process cow-specific deviations and a Kalman filter synchronised with sensors; tested on the MmCows dataset for core-temperature forecasting — [arXiv 2604.04098](https://arxiv.org/abs/2604.04098)
- 2025 review frames dairy digital twins as simulating individual cow physiology/behaviour for precision nutrition and health prediction — [Preprints.org 202506.2401](https://www.preprints.org/manuscript/202506.2401)

### Inferences
- None of these open models is packaged for teaching; a hackathon/educational product could wrap CellML cardiac models or Strathclyde-style whole-animal models into a game-like UI — the gap between research models and classroom simulators is wide.
- The VFB MCP tool is an early concrete example of "AI-assisted exploration" of an animal nervous-system dataset, relevant to the AI-tutor question.

### Gaps
- No 2025–2026 release notes found for the Physiome repository itself.
- GARUNS priority rules (how maintenance/growth/lactation/reserves are ranked) not located in English sources.
- No open-source *whole-body* mammalian physiology model (e.g., a dog or cat "HumMod"-equivalent) was found in this search.

---

## KQ3. Games and gamified apps about animal bodies/physiology

### Takeaway
Commercial games touching animal bodies are mostly *evolution/genetics* (Niche, Cell to Singularity) or *vet-clinic* simulations (VetVR with Colorado State's teaching hospital; X-Ray Pet Hospital due 2026); genuine physiology mechanics are thin. University serious games for vets (Utrecht clinical reasoning game, Liège backyard-poultry game, Territory Game, Veterinary DialogueTrainer) target clinical reasoning or communication, not organ-system physiology. Froggipedia remains the best-known AR frog anatomy/dissection app (€3.99).

### Cited Findings
- **Niche – a genetics survival game** (Stray Fawn Studio): Steam base price US$17.99 (frequently discounted to US$3.59–7.19); Mendelian genetics/evolution of a fictional species — [SteamDB app 440650](https://steamdb.info/app/440650); [Deku Deals](https://www.dekudeals.com/items/niche-a-genetics-survival-game?format=digital)
- **Cell to Singularity: Evolution Never Ends** (Computer Lunch): free-to-play idle/clicker on Steam since 3 Nov 2021; evolution tech-tree from single cell → fish, reptiles, mammals, primates, humans → singularity; ~89–90% positive from ~21–27.5k reviews; ~5.5k concurrent players, peak ~7k; est. 1–2 M owners; Windows/Mac — [Steam app 977400](https://store.steampowered.com/app/977400); [SteamSpy](https://www.steamspy.com/app/977400); [press kit](https://celltosingularity.com/press/index.html)
- **VetVR Veterinary Simulator** (Liekos Studio): Steam Early Access since 6 Mar 2023, developed "in association with the Colorado State University Veterinary Teaching Hospital"; emergency care, wound healing, diagnosing illnesses, reading X-rays/blood tests, administering drugs; dogs and exotics; VR-only (Reverb G2, Vive, Index, Rift S); listed ฿400 (Thai store); 8 reviews; last update "over 2 years ago" (stalled) — [Steam app 2210500](https://store.steampowered.com/app/2210500)
- **X-Ray Pet Hospital**: animal-hospital sim with real-time X-ray diagnosis, planned Q2 2026 — [Steam app 4436020](https://store.steampowered.com/app/4436020/XRay_Pet_Hospital); **Veterinary Clinic Simulator**: release TBA — [Steam app 1563240](https://store.steampowered.com/app/1563240)
- **Froggipedia** (Designmate, now Indiavidual Learning/Embibe): iPad AR frog life-cycle, anatomy and layer-by-layer virtual dissection; €3.99; Apple iPad App of the Year 2018; version 3.31 bug-fix update; no 2025 feature news — [App Store](https://apps.apple.com/us/app/id1348306157?l=en-us); [PETA on award](https://www.peta.org/news/froggipedia-top-apple-ipad-app/); [Norecopa record](https://norecopa.no/3rset-resources/froggipedia/)
- **Utrecht clinical-reasoning serious game** (2017): veterinary students work through interactive cases with stepwise feedback; built with computing-science students — [Laumen et al., J Eur Honors Council](https://jehc.eu/index.php/jehc/article/view/23)
- **Backyard poultry point-and-click game** (Univ. of Liège): decision points and deliberate traps for debrief; qualitative study found it supported active learning and clinical reasoning — [ORBi Liège](https://orbi.uliege.be/handle/2268/308659); [avian article](https://orbi.uliege.be/bitstream/2268/336908/1/Avian%20article.pdf)
- **Territory Game** (Irabor et al., JVME 2024): multiplayer systems-thinking game in a master's vet course — [UniversityXP summary](https://www.universityxp.com/research/2025/6/12/exploring-the-potential-of-a-serious-game-framework-in-developing-systems-thinking-skills)
- **Veterinary DialogueTrainer**: avatar-based clinical-communication serious game, used by practitioners and some curricula — [Frontiers Vet Sci 2023](https://www.frontiersin.org/articles/10.3389/fvets.2023.1192598)
- 2024 scoping review of games for clinical reasoning in health professions: all reviewed games "showed potential"; recommends pairing with an explicit reflective clinical-reasoning model — [PMC10896137](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10896137/)
- **RVC Virtual Vet Clinic** app (VetCompass, free iOS/Android, launched June 2021 as a COVID placement substitute; clinical reasoning) — [RVC news](https://rvc-web-app01.live01.azure.rvc.ac.uk/vetcompass/news/royal-veterinary-college-enable-students-to-learn-from-virtual-veterinary-experiences-in-a-new-phone-app?page=239)

### Inferences
- There is no widely-played game whose core loop is *animal organ-system physiology* (e.g., controlling a dog's cardiovascular or renal system); the market niche appears open.
- Vet serious games with published evaluations are small qualitative studies; none reports validated learning-outcome effect sizes.

### Gaps
- No evidence found of classroom adoption or learning-outcome studies for Niche or Cell to Singularity.
- Mobile "pet vet" casual games were not catalogued (low physiological content; out of scope).

---

## KQ4. VR/AR in veterinary and biology education: which vet schools, which software?

### Takeaway
Vet-school VR is overwhelmingly *anatomy*, not physiology: Virginia-Maryland's open-licence Unreal-Engine VR dog (2018) is reused at Guelph (dog + cow, two headsets, from 2022); Edinburgh's Dick Vet has offered 3D/VR content since 2018; Cornell and Glasgow/NC State built AR anatomy apps; Penn Vet uses AR for a spinal-cord procedure; the RVC's contribution is haptic simulators (Haptic Cow). Commercial headset apps appeared in 2024–2025 (Immersive Learning Factory "Veterinary Anatomy and Physiology" for Quest; "Animal Anatomy VR" for PS VR2/Quest, Nov 2025, ~¥3,900). No vet school was found running a VR *physiology* lab; no VR evidence was found for Surrey (vet), Nottingham, Murdoch or LMU Munich.

### Cited Findings
- **Virginia-Maryland CVM (Virginia Tech)**: VR dog built in Unreal Engine by Thomas Tucker (School of Visual Arts) in 2018, showing organs inside the skeleton of a mid-sized dog; students see tissue layers, zoom, step inside the body; used in first-year physical-exam lab; 83% of students said they could transfer locations from the VR dog to a live dog; software available to schools under an open licence — [Today's Veterinary Practice](https://todaysveterinarypractice.com/news/virtual-reality-brings-dogs-anatomy-to-life-for-veterinary-students/); [JMLA article](https://jmla.pitt.edu/ojs/jmla/article/view/1057/1157); [Eurekalert](https://www.eurekalert.org/news-releases/472157)
- **University of Guelph (OVC)**: adopted the Virginia Tech open-licence software for dog and cow anatomy; paid only for two VR headsets + hardware; dedicated room next to anatomy lab; students book time, strip bone layers, label, rotate, magnify, take built-in quizzes; "first use of VR for anatomy at a Canadian vet college"; no formal outcome study; article posted Mar 2022, updated Feb 2026 — [U of Guelph news](https://news.uoguelph.ca/2022/03/veterinary-students-learning-anatomy-through-virtual-reality)
- **Royal (Dick) School of Veterinary Studies, Edinburgh**: 3D models since 2015, VR-viewable content since 2018 "in a limited sense"; a virtual slaughterhouse for H&S teaching; e-learning developer Brian Mather: a full virtual practical "is still a way off"; Digital Education Unit lists a "VR & Simulations" project — [Dick Vet Electric Sheep feature](https://vet.ed.ac.uk/news-events/focus/electric-sheep); [VR & Simulations project](https://vet.ed.ac.uk/research/divisions/veterinary-medical-education/digital-education-unit/projects/vr-simulations)
- **Cornell CVM**: college-built AR app (iPad) for equine carpus radiograph positioning, funded by an internal Educational Technology Innovation Grant (2019) — [Cornell Vet news](https://www.vet.cornell.edu/news/20190508/college-designed-ar-app-sparks-new-level-learning-veterinary-students)
- **University of Glasgow + NC State**: AR canine-head anatomy tool, proof-of-concept in PLoS One; not commercially available — [VRroom archive](https://archive.vrroom.studio/?p=16740)
- **Penn Vet**: AR programme to manipulate an animated spinal cord and practise a precise procedure — [Today's Veterinary Practice](https://todaysveterinarypractice.com/news/virtual-reality-brings-dogs-anatomy-to-life-for-veterinary-students/)
- **RVC (London)**: haptic VR simulators (Haptic Cow, Sarah Baillie; cat kidney and horse GI palpation) for procedural training; not anatomy/physiology VR — [Science in School: Haptic Cow](https://scienceinschool.org/?p=50090); [InterNICHE Haptic Cow](https://interniche.org/cs/node/5247)
- **Colorado State**: Virtual Canine Anatomy (2003, cadaver-image based, not VR) — [Today's Veterinary Practice](https://todaysveterinarypractice.com/news/virtual-reality-brings-dogs-anatomy-to-life-for-veterinary-students/)
- **Univ. of Sarajevo** (Frontiers Vet Sci, Oct 2025): 3D-scanned meat-cut models + VR tested with 4th-year vet students (2024/25) — [Frontiers fvets.2025.1680785](https://www.frontiersin.org/articles/10.3389/fvets.2025.1680785/full)
- **Univ. of Giessen (Germany)**: integrating VR into its Skills Lab and planning to combine simulators with VR/AR, including respiratory anatomy and physiology — [uni-giessen.de](https://www.uni-giessen.de/resolveuid/ac42e7e9e608401b85747da2565b404f)
- **LMU Munich**: teaching uses dummies/simulations in the VetSkillsLab and computer models; no VR physiology course found — [LMU Tierversuche verstehen](https://www.lmu.de/de/forschung/ethik-in-der-forschung/tierversuche-verstehen/aus-und-fortbildung/)
- **University of Surrey**: XR anatomy work is in its *School of Medicine* (opened Sept 2024, with VRiMS), not the vet school — [Surrey stories](https://stories.surrey.ac.uk/training-doctors-of-the-future/index.html)
- **Commercial headset apps**: "Veterinary Anatomy and Physiology" (Immersive Learning Factory) on Meta Quest 2/Pro/3/3S, 2024 release, 4.8★ from 8 reviews, free for 30 days per a 2024 article, planned animations of muscle-joint interaction and heart function — [Meta store](https://www.meta.com/experiences/veterinary-anatomy-and-physiology/27397711593177910/); [Veterinary Practice 2024](https://www.veterinary-practice.com/2024/revolutionary-vr-anatomy-and-physiology-app-for-veterinary-education-now-available-for-free); "VET VR Anatomy Demo" (canine MSK/neurovascular, quizzes, 2024 early access) — [QuestStoreDB](https://queststoredb.com/app/vet-vr-anatomy-demo/8288848687897700); "Animal Anatomy XR" US$24.99 (dog, cat) — [Meta Anatomy XR bundle](https://www.meta.com/en-gb/experiences/anatomy-xr-bundle/2352048235252501/)
- **Animal Anatomy VR** (Virtual Medicine): PS VR2 (and Meta Quest), released ~10 Nov 2025; dog and cat models, Slice Mode, 40× "Ant Mode", quizzes, "15 body systems"; ¥3,850 PS VR2 / ¥3,900 Quest; 4.92★ from 12 ratings — [PlayStation Store](https://store.playstation.com/concept/10017002/); [Denfaminicogamer (JP)](https://news.denfaminicogamer.jp/news/2511132w)
- Caution: a McMaster study found VR/MR inferior to physical models in (human) anatomy learning with cost/functionality disadvantages — [MyVetCandy summary](https://www.myvetcandy.com/news/2019-11-22-virtual-and-mixed-reality-inferior-to-traditional-learning-in-anatomy-education)

### Inferences
- The dominant pattern is a single open-licence asset (Virginia Tech dog) reused across schools; schools buy headsets, not software.
- "Physiology" in commercial vet VR apps so far means planned *animations* (heart beating, muscle-joint motion), not manipulable physiological models.

### Gaps
- No sources found for VR use at Nottingham, Murdoch or Surrey vet schools (two targeted searches returned nothing).
- Edinburgh VR project page content could not be parsed (menu-only); software names unknown.
- Whether the Immersive Learning Factory app is still free beyond the 30-day trial is unconfirmed.

---

## KQ5. AI-tutor / chatbot tools for animal physiology learning (2024–2026)

### Takeaway
The clearest animal-physiology AI tutor is Iowa State's custom tutor for ANS 2140L Domestic Animal Anatomy & Physiology Lab (soft launch spring 2025): voluntary users scored +4.6 percentage points, heavy users +9.1 points (unpublished, June 2026). Other efforts are generic LLM use in vet anatomy/clinical reasoning (Madrid, Switzerland), a 2026 Zurich course-specific vet lab-medicine chatbot, Texas A&M's VetClinPathGPT, and the VFB MCP tool for LLM access to fly-brain data. No peer-reviewed RCT of a chatbot tutor for animal physiology was found.

### Cited Findings
- **Iowa State University**: AI tutor for ANS 2140L (160–180 students/semester), led by Karl Kerns with graduate students; soft launch spring 2025, full use the following semester; ~40% of students used it voluntarily; features: weekly content review, flashcards, guided practice with interactive feedback on wrong answers (which Canvas cannot do); users +4.6 pp final grade, ≥4 sessions +9.1 pp (~one letter grade); funded by CELT Miller Fellowship; platform not named; teaching manuscript planned; article dated 2 Jun 2026 — [Iowa State CALS news](https://www.cals.iastate.edu/news/2026/ai-tutor-supports-student-learning)
- **Universidad Complutense de Madrid** (2025): 297 first-year vet students used ChatGPT as a "virtual peer" in cardiovascular/respiratory anatomy; students valued reinforcement but flagged inaccuracies; peer collaboration more influential than chatbot — [UCM Docta](https://docta.ucm.es/bitstreams/a607b190-bb40-4e69-966c-895f11b0a498/download)
- **Swiss controlled study**: 60 fourth-year vet students alternated AI-supported vs traditional case-based learning; 68% agreed AI gave relevant inputs not previously considered; verification burden can offset benefits without AI literacy — [JMIR preprint 102422](https://preprints.jmir.org/preprint/102422)
- **University of Zurich (2026 project)**: course-specific chatbot plus microlearning and AI-generated questions for 2nd-year veterinary laboratory medicine — [UZH ULF project](https://ulf.uzh.ch/de/vergangene-Projekte/oi2026_10.html)
- **Texas A&M VetClinPathGPT**: ChatGPT-based study aid for clinical pathobiology — [MDPI 2813-141X/4/3/34](https://mdpi.com/2813-141X/4/3/34)
- **Virtual Fly Brain MCP tool**: explore VFB connectome/anatomy data "directly through your favorite LLM" — [VFB news](https://flybrain-ndb.virtualflybrain.org/blog/news/)
- Labster's "Dr. One" is a scripted in-sim guide, not an LLM tutor; no 2025 LLM-tutor launch found — [Labster blog](https://www.labster.com/blog/meet-dr-one)

### Inferences
- The Iowa State result is the only quantitative signal tied to *animal physiology* specifically, and it is self-selected (voluntary use), so the effect is confounded with motivation.
- The trend is toward course-specific, instructor-curated chatbots rather than generic ChatGPT, driven by accuracy concerns reported by students.

### Gaps
- Underlying platform/model of the Iowa State tutor not disclosed.
- No peer-reviewed, controlled trial of an LLM tutor for animal/vet physiology found as of Nov 2026.

---

## KQ6. Published evidence: simulations vs live-animal labs

### Takeaway
Across ~50 comparative studies, humane alternatives (including computer simulations) yield learning outcomes superior to (30%), equivalent to (60%) or inferior to (10%) harmful animal use (Zemanova & Knight 2021). For virtual *physiology* labs specifically, the Monash systematic review (11 studies) finds strong support for conceptual learning, inconclusive evidence for motivation and technical skills, with students sometimes perceiving animal use as more motivating; blended designs perform at least as well as live labs.

### Cited Findings
- Zemanova & Knight (2021, *Animals* 11(1):114) systematic review: humane teaching methods produced outcomes superior (30%), equivalent (60%) or inferior (10%) to traditional harmful animal use — [MDPI Animals](https://mdpi.com/2076-2615/11/1/114)
- Earlier evidence summarised by Knight (2008): of 15 medical-student comparisons, 4 superior and 11 equivalent; for vet students, 2 superior surgical-skill results and 3 equivalent — [Knight 2008 (InterNICHE PDF)](https://interniche.org/fr/system/files/protected/Partners/Studies/knight_a_-_2008_-_humane_teaching_methods_prove_efficacious_within_veterinary_and_other_biomedical_education.pdf)
- Zhang, Al-Mekhled & Choate (2021, *Adv Physiol Educ*, Monash) "Are virtual physiology laboratories effective for student learning?": 11 studies; conceptual learning effective in 9/10; technical skills 3/3 positive but inconclusive; motivation 5/6 positive but subjective; 7/11 blended; Durand et al.: students viewed animal use as more effective for motivation; Wang et al.: virtual animal experiments less appealing than physical/blended; lab models poorly described — [PMC8238440](https://pmc.ncbi.nlm.nih.gov/articles/PMC8238440)
- Comparison table in that review: live-tissue and blended labs more effective than virtual for conceptual learning in one study; all three equally effective for technical learning — [PMC8238440 Table 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC8238440/table/T3)
- Pharmacology (2021): digital tools replacing live rat diuresis experiments did not affect students' motivation or knowledge acquisition — [PMC8929359](https://pmc.ncbi.nlm.nih.gov/articles/PMC8929359)
- Quiroga & Choate: a virtual run of the isolated rabbit ileum experiment before the live class improved understanding of concepts and design — [CAS library record](https://katalog.lib.cas.cz/KNAV/EdsRecord/cmedm,31553643)
- InterNICHE summary: computer simulations fulfil many wet-lab objectives but are "not effective in teaching animal handling, surgical/dissection skills" — [InterNICHE study record](https://interniche.org/de/studies/computer-based-alternatives-using-animals-teaching-physiology-and-pharmacology-undergraduate)
- Cardiovascular physiology teaching: computer simulations vs animal demonstrations (classic comparison study record) — [InterNICHE](https://interniche.org/el/studies/cardiovascular-physiology-teaching-computer-simulations-vs-animal-demonstrations)
- ExAVir (Lyon/Angers, 2023–2025 data): significant improvement in perceived vascular-physiology knowledge; engaging, effective, ethically valuable; complement not replacement — [PubMed 38579926](https://www.pubmed.gov/38579926/)
- Indonesian animal-physiology course study (May 2026): virtual-lab learning transfers to real lab performance but hands-on instrument experience remains essential for motor skills — [JMSC-Edu ULM](https://ppjp.ulm.ac.id/journals/index.php/jmsc-edu/article/download/18352/9786)
- 2013 argument piece: simulations allow repetition and avoid the "emotional overhead" of animal demonstrations (argument, not data) — [EIMJ 2013](https://eduimed.usm.my/EIMJ20130501/EIMJ20130501_09.pdf)
- Vet simulator literature gap: Veenema et al. 2024 call for a review linking simulator characteristics to outcomes — [Frontiers Vet Sci 2024](https://www.frontiersin.org/journals/veterinary-science/articles/10.3389/fvets.2024.1463642/pdf)
- Bovine reproductive-procedure simulators scoping review (2025/26) — [PMC12785041](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12785041/)

### Inferences
- The evidence favours a *blended* design (simulation before/alongside a reduced live component) over pure replacement when psychomotor skills are a learning objective; for concept-only objectives, simulation alone is defensible.
- Most studies are small, post-test-only, and describe the software poorly, so product-specific claims (e.g., for SimNerv or PhysioEx) cannot be made from the literature.

### Gaps
- No outcome study naming SimNerv/SimHeart or the Strathclyde simulations was found.
- No meta-analysis isolating *veterinary* physiology (as opposed to medical/biology) virtual labs.

---

## Technology approaches observed (cross-cutting summary with sources)
- Mechanistic physiological models driving a 2D "virtual instrument" UI: Virtual Physiology (Windows + web) — [virtual-physiology.com](https://www.virtual-physiology.com/); Strathclyde RatCVS/Virtual Cat (Delphi/FMX, Windows + Mac) — [GitHub](https://github.com/johndempster/RatCVSFMX/releases); LabHEART (LabVIEW) — [ModelDB](https://modeldb.science/84641)
- Standards-based cell models: CellML/Physiome — [models.physiomeproject.org](https://models.physiomeproject.org)
- Multiphysics body simulation: OpenWorm Sibernetic (SPH, OpenCL GPU) + c302 (NeuroML) — [OpenWorm docs](https://docs.openworm.org/projects/)
- Scenario-based 3D virtual labs (browser, non-VR): Labster — [Labster](https://www.labster.com/collections/animal-physiology); HTML5 simulations: PhysioEx 10.0 — [Pearson](https://www.pearson.com/en-gb/higher-education/resources-by-discipline/anatomy-and-physiology/physioex.html)
- Video-clip-driven simulation: InterNICHE Frog Heart — [InterNICHE](https://interniche.org/en/alternatives/frog-heart)
- Game engines + VR headsets: Unreal Engine VR dog (Virginia Tech) — [Today's Veterinary Practice](https://todaysveterinarypractice.com/news/virtual-reality-brings-dogs-anatomy-to-life-for-veterinary-students/); PS VR2/Quest Animal Anatomy VR — [PlayStation Store](https://store.playstation.com/concept/10017002/)
- Haptics: RVC Haptic Cow — [Science in School](https://scienceinschool.org/?p=50090)
- AR on tablets: Froggipedia (Apple ARKit) — [App Store](https://apps.apple.com/us/app/id1348306157?l=en-us); Cornell equine AR — [Cornell](https://www.vet.cornell.edu/news/20190508/college-designed-ar-app-sparks-new-level-learning-veterinary-students)
- Digital twins (ODE + ML + sensor assimilation): inSiliCow — [INRAE](https://eng-digitbio.hub.inrae.fr/news/flagship-project-insilicow-2024-2028); heat-stress twin — [arXiv 2604.04098](https://arxiv.org/abs/2604.04098)
- AI tutors / LLM access layers: Iowa State AI tutor — [ISU CALS](https://www.cals.iastate.edu/news/2026/ai-tutor-supports-student-learning); VFB MCP tool — [VFB](https://flybrain-ndb.virtualflybrain.org/blog/news/)
