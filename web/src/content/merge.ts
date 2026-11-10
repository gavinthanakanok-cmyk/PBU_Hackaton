import type { ContentFallback } from './fallback'
import { LAYER_IDS, type FileContent, type LayerInfo, type LessonContent, type PartContent, type Source, type SystemInfoEntry } from './types'

/**
 * Merge several content files (e.g. tilapia/external + tilapia/internal) into
 * the single view of one animal (specs/tilapia-internal.md section 5).
 * - parts: concatenated; on a duplicate id the first file wins.
 * - animations: union by id; for a shared id the first file's texts are kept
 *   and the related part lists are unioned.
 * - layers / systems_info: from whichever file has them, else the fallback.
 * - every part gets a layer and systems: from the file, else the fallback,
 *   else layer 'skin' with a warning.
 */
export function mergeContent(
  files: FileContent[],
  opts: { expectedPartIds?: readonly string[]; fallback?: ContentFallback; joinNames: (names: string[]) => string },
): { content: LessonContent; warnings: string[] } {
  const { expectedPartIds = [], fallback, joinNames } = opts
  const warnings: string[] = []
  const first = files[0]

  const parts: PartContent[] = []
  const seen = new Set<string>()
  const fromFallback: string[] = []
  for (const f of files) {
    for (const p of f.parts) {
      if (seen.has(p.id)) {
        warnings.push(`part "${p.id}" appears in more than one file; keeping the first`)
        continue
      }
      seen.add(p.id)
      const fb = fallback?.partLayers[p.id]
      if (!p.layer || !p.systems) {
        if (fb) fromFallback.push(p.id)
        else warnings.push(`part "${p.id}" has no layer/systems and no fallback; using layer "skin"`)
      }
      parts.push({ ...p, layer: p.layer ?? fb?.layer ?? 'skin', systems: p.systems ?? fb?.systems ?? [] })
    }
  }
  if (fromFallback.length)
    warnings.push(`FALLBACK layer/systems (src/content/fallback.ts) used for ${fromFallback.length} part(s): ${fromFallback.join(', ')}`)

  const animations = new Map<string, FileContent['animations'][number]>()
  // Same id in several files: keep the first file's texts, union the related parts.
  for (const f of files)
    for (const a of f.animations) {
      const cur = animations.get(a.id)
      if (!cur) animations.set(a.id, { ...a, parts: [...(a.parts ?? [])] })
      else for (const pid of a.parts ?? []) if (!cur.parts.includes(pid)) cur.parts.push(pid)
    }

  const layersRaw = files.find((f) => f.layers?.length)?.layers
  if (!layersRaw) warnings.push('no file has "layers"; using FALLBACK layer names (src/content/fallback.ts)')
  const layers: LayerInfo[] = LAYER_IDS.map((id) => {
    const l = layersRaw?.find((x) => x.id === id)
    if (layersRaw && !l) warnings.push(`"layers" is missing layer "${id}"; using fallback`)
    return l ?? fallback?.layers.find((x) => x.id === id) ?? { id, name_th: id, name_en: id, lower: '', upper: '' }
  })

  const sysRaw = files.find((f) => f.systems_info?.length)?.systems_info
  if (!sysRaw) warnings.push('no file has "systems_info"; using FALLBACK system names (src/content/fallback.ts)')
  const systems_info: SystemInfoEntry[] = [...(sysRaw ?? fallback?.systems ?? [])]
  const sysIds = new Set(systems_info.map((s) => s.id))
  for (const p of parts)
    for (const s of p.systems)
      if (!sysIds.has(s)) {
        warnings.push(`part "${p.id}" refers to system "${s}" that is not in systems_info`)
        sysIds.add(s)
        systems_info.push(fallback?.systems.find((x) => x.id === s) ?? { id: s, name_th: s, name_en: s, lower: '', upper: '' })
      }

  const sources: Source[] = []
  const srcKeys = new Set<string>()
  for (const f of files)
    for (const s of f.sources) {
      const k = s.url || s.title
      if (srcKeys.has(k)) continue
      srcKeys.add(k)
      sources.push(s)
    }

  // Cross-file checks.
  const ids = new Set(parts.map((p) => p.id))
  for (const id of expectedPartIds) if (!ids.has(id)) warnings.push(`spec part id "${id}" is missing from content`)
  if (expectedPartIds.length)
    for (const id of ids) if (!expectedPartIds.includes(id)) warnings.push(`content part id "${id}" is not in the spec part list`)
  for (const a of animations.values())
    for (const pid of a.parts ?? []) if (!ids.has(pid)) warnings.push(`animation "${a.id}" refers to unknown part "${String(pid)}"`)
  for (const p of parts)
    if (p.animation != null && !animations.has(p.animation)) warnings.push(`part "${p.id}" refers to unknown animation "${p.animation}"`)

  const fileSystems = files.map((f) => f.system)
  const content: LessonContent = {
    animal: first.animal,
    system:
      files.length === 1
        ? first.system
        : {
            id: fileSystems.map((s) => s.id).join('+'),
            name_th: joinNames(fileSystems.map((s) => s.name_th)),
            name_en: fileSystems.map((s) => s.name_en).join(' + '),
          },
    fileSystems,
    intro: {
      lower: files.map((f) => f.intro?.lower).filter((t): t is string => !!t),
      upper: files.map((f) => f.intro?.upper).filter((t): t is string => !!t),
    },
    parts,
    animations: [...animations.values()],
    sources,
    layers,
    systems_info,
  }
  return { content, warnings }
}
