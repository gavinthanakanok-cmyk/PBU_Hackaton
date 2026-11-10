/**
 * All UI strings (buttons, menus, hints). Academic text (part names,
 * descriptions) must come from content/*.json, never from here.
 * Thai first; `en` is the small English companion label.
 */
export const th = {
  appTitle: 'จำลองระบบร่างกายสัตว์',
  appTitleEn: 'Animal Body Systems',
  /** Joins the names of merged content files, e.g. "ลักษณะภายนอก และโครงสร้างภายใน". */
  joinNames: (names: string[]) => names.join(' และ'),

  menu: {
    open: 'เปิดเมนูเลือกสัตว์และระบบ',
    close: 'ปิดเมนู',
    groups: 'กลุ่มสัตว์',
    systems: 'ระบบ',
    soon: 'เร็ว ๆ นี้',
  },

  groups: {
    fish: { th: 'ปลา', en: 'Fish' },
    amphibian: { th: 'สัตว์สะเทินน้ำสะเทินบก', en: 'Amphibians' },
    reptile: { th: 'สัตว์เลื้อยคลาน', en: 'Reptiles' },
    bird: { th: 'นก', en: 'Birds' },
    mammal: { th: 'สัตว์เลี้ยงลูกด้วยนม', en: 'Mammals' },
  } as Record<string, { th: string; en: string }>,

  level: {
    label: 'ระดับชั้น',
    lower: 'ม.ต้น',
    upper: 'ม.ปลาย',
  },

  modes: {
    label: 'โหมด',
    view: {
    open: 'ชั้นและมุมมอง',
    openEn: 'Layers & view',
    close: 'ปิดแผงชั้นและมุมมอง',
    layers: 'ชั้น',
    layersEn: 'Layers',
    tabLayers: 'ชั้น',
    tabCut: 'ผ่าซีก',
    tabSystem: 'ระบบ',
    layerNotInModel: 'ยังไม่มีในโมเดล',
    layerNoContent: 'ยังไม่มีข้อมูล',
    skinOpacity: 'ความทึบของผิว',
    zoomFade: 'ผิวจางเมื่อซูมเข้า',
    zoomFadeHint: 'ทำงานเมื่อเปิดชั้นภายในอย่างน้อย 1 ชั้น',
    cutaway: 'มุมมองผ่าซีก',
    cut: {
      none: { th: 'ไม่ผ่า', en: 'Whole' },
      window: { th: 'เปิดผนังลำตัวด้านใกล้ผู้ดู', en: 'Open near body wall' },
      half: { th: 'ผ่าครึ่งตามแนวกลางตัว', en: 'Midline half' },
    },
    cutHint: 'ด้านที่ถูกเปิดจะหันเข้าหาผู้ดูเสมอเมื่อหมุนโมเดล',
    system: 'ตัวกรองตามระบบ',
    systemEn: 'System filter',
    allSystems: 'ทุกระบบ (ไม่กรอง)',
  },

  explore: { th: 'สำรวจ', en: 'Explore' },
    animate: { th: 'การทำงาน', en: 'In action' },
  },

  stage: {
    canvasLabel: 'โมเดล 3 มิติ ใช้ลูกศรซ้ายขวาเพื่อเลือกชิ้นส่วน แล้วกด Enter',
    loading: 'กำลังโหลดโมเดล…',
    labelsOn: 'ป้ายชื่อ: เปิด',
    labelsOff: 'ป้ายชื่อ: ปิด',
    resetView: 'มุมมองเริ่มต้น',
    placeholderModel: 'โมเดลตัวอย่าง (placeholder)',
    placeholderContent: 'เนื้อหาตัวอย่าง (dev fixture)',
    loadFailed: 'โหลดโมเดลไม่สำเร็จ ลองรีเฟรชหน้า',
    gestureHint: 'ลากเพื่อหมุน · บีบหรือเลื่อนล้อเพื่อซูม',
  },

  sheet: {
    expand: 'ขยายแผงข้อมูล',
    collapse: 'ย่อแผงข้อมูล',
  },

  view: {
    open: 'ชั้นและมุมมอง',
    openEn: 'Layers & view',
    close: 'ปิดแผงชั้นและมุมมอง',
    layers: 'ชั้น',
    layersEn: 'Layers',
    tabLayers: 'ชั้น',
    tabCut: 'ผ่าซีก',
    tabSystem: 'ระบบ',
    layerNotInModel: 'ยังไม่มีในโมเดล',
    layerNoContent: 'ยังไม่มีข้อมูล',
    skinOpacity: 'ความทึบของผิว',
    zoomFade: 'ผิวจางเมื่อซูมเข้า',
    zoomFadeHint: 'ทำงานเมื่อเปิดชั้นภายในอย่างน้อย 1 ชั้น',
    cutaway: 'มุมมองผ่าซีก',
    cut: {
      none: { th: 'ไม่ผ่า', en: 'Whole' },
      window: { th: 'เปิดผนังลำตัวด้านใกล้ผู้ดู', en: 'Open near body wall' },
      half: { th: 'ผ่าครึ่งตามแนวกลางตัว', en: 'Midline half' },
    },
    cutHint: 'ด้านที่ถูกเปิดจะหันเข้าหาผู้ดูเสมอเมื่อหมุนโมเดล',
    system: 'ตัวกรองตามระบบ',
    systemEn: 'System filter',
    allSystems: 'ทุกระบบ (ไม่กรอง)',
  },

  explore: {
    hintShort: 'แตะชิ้นส่วนเพื่อดูข้อมูล',
    partList: 'รายชื่อชิ้นส่วน',
    backToList: 'กลับไปที่รายชื่อชิ้นส่วน',
    paired: 'มีทั้งซ้ายและขวา',
    function: 'หน้าที่',
    detail: 'กลไกและการปรับตัว',
    funFact: 'รู้หรือไม่',
    sources: 'แหล่งอ้างอิง',
    showAnimation: 'ดูการทำงาน',
    prev: 'ก่อนหน้า',
    next: 'ถัดไป',
    layer: 'ชั้น',
    systemsOfPart: 'ระบบที่เกี่ยวข้อง',
    systemEyebrow: 'ตัวกรองระบบ',
    partsInSystem: 'ชิ้นส่วนในระบบนี้',
    clearSystem: 'ล้างตัวกรองระบบ',
    hiddenLayersNote: 'ชั้นที่ปิดอยู่ไม่แสดงในรายชื่อ เปิดได้ที่ปุ่ม “ชั้นและมุมมอง”',
    hiddenMembers: (n: number) => `มีอีก ${n} ชิ้นในชั้นที่ปิดอยู่`,
    showHidden: 'เปิดชั้นเหล่านั้น',
    noVisibleParts: 'ไม่มีชิ้นส่วนในชั้นที่เปิดอยู่',
  },

  animate: {
    choose: 'เลือกการทำงาน',
    notInModel: 'ยังไม่มีในโมเดล',
    relatedParts: 'ชิ้นส่วนที่เกี่ยวข้อง',
    selectedPart: 'ชิ้นส่วนที่เลือก',
    openInExplore: 'อ่านข้อมูลเต็ม',
    play: 'เล่น',
    pause: 'หยุดชั่วคราว',
    speed: 'ความเร็ว',
    none: 'ยังไม่มี animation ในบทเรียนนี้',
    placeholderMotion: 'การเคลื่อนไหวจำลองชั่วคราว รอโมเดลจริง',
  },
}
