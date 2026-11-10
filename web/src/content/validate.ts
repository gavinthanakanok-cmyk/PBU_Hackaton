import { isLayerId, LAYER_IDS, type FileContent, type LayerInfo, type RawPartContent, type SystemInfoEntry } from './types'

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'

export interface ValidationResult {
  content: FileContent | null
  /** Fatal problems: the file cannot be used. */
  errors: string[]
  /** Non-fatal problems: the page still works but something is off. */
  warnings: string[]
}

type Info = { id: string; name_th: string; name_en: string; lower: string; upper: string }

/** { id, name_th, name_en, lower, upper } entries of "layers" / "systems_info". */
function infoList(raw: unknown, key: string, warnings: string[]): Info[] | undefined {
  if (raw === undefined) return undefined
  if (!Array.isArray(raw)) {
    warnings.push(`"${key}" is not an array; ignored`)
    return undefined
  }
  const out: Info[] = []
  raw.forEach((e, i) => {
    if (!isObj(e) || !isStr(e.id)) return void warnings.push(`${key}[${i}] has no string "id"`)
    for (const k of ['name_th', 'name_en', 'lower', 'upper']) if (!isStr(e[k])) warnings.push(`${key} "${e.id}" missing ${k}`)
    out.push({
      id: e.id,
      name_th: isStr(e.name_th) ? e.name_th : e.id,
      name_en: isStr(e.name_en) ? e.name_en : '',
      lower: isStr(e.lower) ? e.lower : '',
      upper: isStr(e.upper) ? e.upper : '',
    })
  })
  return out
}

/** Check a "parts" array (shared by lesson files and system simulation files). */
export function validateParts(list: unknown[], errors: string[], warnings: string[]): RawPartContent[] {
  const partIds = new Set<string>()
  const parts: RawPartContent[] = []
  list.forEach((p, i) => {
    if (!isObj(p) || !isStr(p.id)) {
      errors.push(`parts[${i}] has no string "id"`)
      return
    }
    if (partIds.has(p.id)) warnings.push(`duplicate part id "${p.id}"`)
    partIds.add(p.id)
    for (const k of ['name_th', 'name_en']) if (!isStr(p[k])) warnings.push(`part "${p.id}" missing ${k}`)
    if (typeof p.paired !== 'boolean') warnings.push(`part "${p.id}" missing boolean "paired"`)
    if (!isObj(p.lower) || !isStr(p.lower.summary) || !isStr(p.lower.function))
      warnings.push(`part "${p.id}" missing lower.summary / lower.function`)
    if (!isObj(p.upper) || !isStr(p.upper.summary) || !isStr(p.upper.function) || !isStr(p.upper.detail))
      warnings.push(`part "${p.id}" missing upper.summary / upper.function / upper.detail`)
    if (/_(l|r)$/.test(p.id)) warnings.push(`part id "${p.id}" ends with _l/_r; content should use the base id`)

    const part = { ...p } as unknown as RawPartContent
    if (p.layer !== undefined && !isLayerId(p.layer)) {
      warnings.push(`part "${p.id}" has unknown layer "${String(p.layer)}" (expected ${LAYER_IDS.join(' | ')})`)
      delete part.layer
    }
    if (p.systems !== undefined && !(Array.isArray(p.systems) && p.systems.length > 0 && p.systems.every(isStr))) {
      warnings.push(`part "${p.id}" "systems" must be a non-empty array of strings`)
      delete part.systems
    }
    parts.push(part)
  })
  return parts
}

/**
 * Light runtime check of one content JSON file against the schema in
 * specs/tilapia-external.md section 4 and specs/tilapia-internal.md section 4.
 * JSON imports are untyped, so this is the only place that guards against
 * schema drift. Keys not in the schema (e.g. a leftover "quiz" array) are
 * ignored. Cross-file checks (expected part ids, animation references) are
 * done after merging, see merge.ts.
 */
export function validateContent(raw: unknown): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []
  if (!isObj(raw)) return { content: null, errors: ['root is not an object'], warnings }

  for (const key of ['animal', 'system', 'intro'] as const) {
    if (!isObj(raw[key])) errors.push(`missing object "${key}"`)
  }
  if (!Array.isArray(raw.parts) || raw.parts.length === 0) errors.push('"parts" must be a non-empty array')
  if (errors.length) return { content: null, errors, warnings }

  const parts = validateParts(raw.parts as unknown[], errors, warnings)
  if (errors.length) return { content: null, errors, warnings }

  const animations = Array.isArray(raw.animations) ? (raw.animations as unknown[]) : []
  if (!Array.isArray(raw.animations)) warnings.push('"animations" is missing; using []')
  animations.forEach((a, i) => {
    if (!isObj(a) || !isStr(a.id)) warnings.push(`animations[${i}] has no id`)
  })

  let layers = infoList(raw.layers, 'layers', warnings)
  if (layers) {
    for (const l of layers) if (!isLayerId(l.id)) warnings.push(`layers: unknown layer id "${l.id}"`)
    layers = layers.filter((l) => isLayerId(l.id))
  }

  const content: FileContent = {
    animal: raw.animal as unknown as FileContent['animal'],
    system: raw.system as unknown as FileContent['system'],
    intro: raw.intro as unknown as FileContent['intro'],
    parts,
    animations: animations.filter((a) => isObj(a) && isStr(a.id)) as unknown as FileContent['animations'],
    sources: Array.isArray(raw.sources) ? (raw.sources as FileContent['sources']) : [],
    layers: layers as LayerInfo[] | undefined,
    systems_info: infoList(raw.systems_info, 'systems_info', warnings) as SystemInfoEntry[] | undefined,
  }
  return { content, errors, warnings }
}
