/**
 * ============================================================================
 * TEMPORARY FALLBACK (specs/tilapia-internal.md sections 1 and 2).
 * ============================================================================
 * Used ONLY where the content files do not yet carry the new fields:
 *   - a part without "layer" / "systems"  -> PART_LAYERS below
 *   - no top-level "layers"               -> LAYERS below
 *   - no top-level "systems_info"         -> SYSTEMS below
 * Every use is reported with console.warn. The names are the spec's
 * provisional Thai names ("ชื่อไทยเบื้องต้น"), not reviewed content, and the
 * descriptions are left empty. Delete this file once content/tilapia/*.json
 * carry layer, systems, layers and systems_info.
 */
import type { LayerId, LayerInfo, SystemInfoEntry } from './types'

export interface ContentFallback {
  partLayers: Record<string, { layer: LayerId; systems: string[] }>
  layers: LayerInfo[]
  systems: SystemInfoEntry[]
}

const L = (layer: LayerId, ...systems: string[]) => ({ layer, systems })

export const TILAPIA_FALLBACK: ContentFallback = {
  partLayers: {
    // External parts (spec section 2, last paragraph).
    body: L('skin', 'integumentary'),
    mouth: L('skin', 'digestive'),
    nostril: L('skin', 'nervous'),
    operculum: L('skin', 'respiratory'),
    lateral_line: L('skin', 'nervous'),
    vent: L('skin', 'digestive', 'excretory', 'reproductive'),
    fin_dorsal: L('skin', 'movement'),
    fin_pectoral: L('skin', 'movement'),
    fin_pelvic: L('skin', 'movement'),
    fin_anal: L('skin', 'movement'),
    fin_caudal: L('skin', 'movement'),
    eye: L('organ', 'nervous'),
    gill: L('organ', 'respiratory'),
    // Internal parts (spec section 2 table).
    skull: L('skeleton', 'skeletal'),
    vertebral_column: L('skeleton', 'skeletal'),
    ribs: L('skeleton', 'skeletal'),
    fin_rays: L('skeleton', 'skeletal', 'movement'),
    fin_supports: L('skeleton', 'skeletal', 'movement'),
    pectoral_girdle: L('skeleton', 'skeletal', 'movement'),
    pelvic_girdle: L('skeleton', 'skeletal', 'movement'),
    myomeres: L('muscle', 'muscular', 'movement'),
    red_muscle: L('muscle', 'muscular', 'movement'),
    brain: L('organ', 'nervous'),
    spinal_cord: L('organ', 'nervous'),
    sinus_venosus: L('organ', 'circulatory'),
    atrium: L('organ', 'circulatory'),
    ventricle: L('organ', 'circulatory'),
    bulbus_arteriosus: L('organ', 'circulatory'),
    esophagus: L('organ', 'digestive'),
    stomach: L('organ', 'digestive'),
    intestine: L('organ', 'digestive'),
    liver: L('organ', 'digestive'),
    gallbladder: L('organ', 'digestive'),
    spleen: L('organ', 'circulatory'),
    swim_bladder: L('organ', 'buoyancy'),
    kidney: L('organ', 'excretory'),
    urinary_bladder: L('organ', 'excretory'),
    gonad: L('organ', 'reproductive'),
  },
  layers: [
    { id: 'skin', name_th: 'ผิวหนังและครีบ', name_en: 'Skin and fins', lower: '', upper: '' },
    { id: 'muscle', name_th: 'กล้ามเนื้อ', name_en: 'Muscles', lower: '', upper: '' },
    { id: 'skeleton', name_th: 'กระดูก', name_en: 'Skeleton', lower: '', upper: '' },
    { id: 'organ', name_th: 'อวัยวะ', name_en: 'Organs', lower: '', upper: '' },
  ],
  systems: [
    { id: 'integumentary', name_th: 'ระบบผิวหนัง', name_en: 'Integumentary system', lower: '', upper: '' },
    { id: 'movement', name_th: 'การเคลื่อนที่', name_en: 'Movement', lower: '', upper: '' },
    { id: 'skeletal', name_th: 'ระบบโครงกระดูก', name_en: 'Skeletal system', lower: '', upper: '' },
    { id: 'muscular', name_th: 'ระบบกล้ามเนื้อ', name_en: 'Muscular system', lower: '', upper: '' },
    { id: 'nervous', name_th: 'ระบบประสาทและอวัยวะรับความรู้สึก', name_en: 'Nervous system and senses', lower: '', upper: '' },
    { id: 'circulatory', name_th: 'ระบบหมุนเวียนเลือด', name_en: 'Circulatory system', lower: '', upper: '' },
    { id: 'respiratory', name_th: 'ระบบหายใจ', name_en: 'Respiratory system', lower: '', upper: '' },
    { id: 'digestive', name_th: 'ระบบย่อยอาหาร', name_en: 'Digestive system', lower: '', upper: '' },
    { id: 'excretory', name_th: 'ระบบขับถ่าย', name_en: 'Excretory system', lower: '', upper: '' },
    { id: 'reproductive', name_th: 'ระบบสืบพันธุ์', name_en: 'Reproductive system', lower: '', upper: '' },
    { id: 'buoyancy', name_th: 'การลอยตัว', name_en: 'Buoyancy', lower: '', upper: '' },
  ],
}
