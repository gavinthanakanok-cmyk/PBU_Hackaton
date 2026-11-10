/**
 * Types for content/<animal>/<system>.json.
 * Mirrors specs/tilapia-external.md section 4 and specs/tilapia-internal.md
 * section 4 (the shared contract).
 */

/** lower = ม.ต้น, upper = ม.ปลาย */
export type Level = 'lower' | 'upper'

/** Anatomical layers, specs/tilapia-internal.md section 1, outer to inner. */
export const LAYER_IDS = ['skin', 'muscle', 'skeleton', 'organ'] as const
export type LayerId = (typeof LAYER_IDS)[number]
export const isLayerId = (v: unknown): v is LayerId => typeof v === 'string' && (LAYER_IDS as readonly string[]).includes(v)

export interface Source {
  title: string
  url: string
}

export interface AnimalInfo {
  id: string
  group_id: string
  group_th: string
  group_en: string
  name_th: string
  name_en: string
  scientific: string
}

export interface SystemInfo {
  id: string
  name_th: string
  name_en: string
}

export interface PartLowerText {
  summary: string
  function: string
}

export interface PartUpperText {
  summary: string
  function: string
  detail: string
}

/** A part as written in a content file (layer / systems may still be missing in older files). */
export interface RawPartContent {
  /** Base part id. Model objects are `id` or `id_l` / `id_r` when paired. */
  id: string
  name_th: string
  name_en: string
  paired: boolean
  lower: PartLowerText
  upper: PartUpperText
  /** glTF action name that shows this part working, or null. */
  animation: string | null
  fun_fact?: string | null
  sources?: Source[]
  layer?: LayerId
  systems?: string[]
}

/** A part after loading: layer and systems are always resolved. */
export interface PartContent extends RawPartContent {
  layer: LayerId
  /** System ids (see LessonContent.systems_info). At least one. */
  systems: string[]
}

export interface AnimationContent {
  /** glTF action name, e.g. swim / breathe / hover. */
  id: string
  name_th: string
  name_en: string
  lower: string
  upper: string
  /** Part ids highlighted while this animation plays. */
  parts: string[]
}

/** Entry of the top-level "layers" list (internal.json). */
export interface LayerInfo {
  id: LayerId
  name_th: string
  name_en: string
  lower: string
  upper: string
}

/** Entry of the top-level "systems_info" list (internal.json). */
export interface SystemInfoEntry {
  id: string
  name_th: string
  name_en: string
  lower: string
  upper: string
}

/** One content file after validation. */
export interface FileContent {
  animal: AnimalInfo
  system: SystemInfo
  intro: Record<Level, string>
  parts: RawPartContent[]
  animations: AnimationContent[]
  sources: Source[]
  layers?: LayerInfo[]
  systems_info?: SystemInfoEntry[]
}

/** A lesson as the page uses it: one or more content files merged into one view. */
export interface LessonContent {
  animal: AnimalInfo
  /** Combined name of the merged files' systems (e.g. external + internal). */
  system: SystemInfo
  /** The systems of the merged files, in file order. */
  fileSystems: SystemInfo[]
  /** One intro paragraph per merged file, per level. */
  intro: Record<Level, string[]>
  parts: PartContent[]
  animations: AnimationContent[]
  sources: Source[]
  /** All 4 layers, in LAYER_IDS order (outer to inner). */
  layers: LayerInfo[]
  systems_info: SystemInfoEntry[]
}
