import { th } from '../i18n/th'
import type { LessonDef } from '../registry'
import { mergeContent } from './merge'
import type { SystemSimContent } from './systemTypes'
import { validateSystemSim, type RawSystemSim } from './systemValidate'
import { isLayerId, type FileContent, type LessonContent, type PartContent } from './types'
import { validateContent } from './validate'

/**
 * Every content/<animal>/<system>.json is bundled automatically (alias
 * @content -> ../content, see vite.config.ts). A lesson lists one or more
 * content files; they are merged into one view. For each file the real file
 * is used when it exists and is valid; otherwise the lesson's dev fixture for
 * that file (dev server only).
 */
const contentFiles = import.meta.glob<unknown>(['@content/*/*.json', '@content/*/systems/*.json'], { eager: true, import: 'default' })

export type FileSource = 'content' | 'fixture' | 'missing'

export interface LoadedContent {
  content: LessonContent
  /** Where each content path came from. */
  files: Record<string, FileSource>
  /** True when any file is a dev fixture (placeholder text). */
  usesFixture: boolean
  /** System simulations (content/<animal>/systems/<system>.json) that loaded, in lesson order. */
  sims: SystemSimContent[]
}

const cache = new Map<string, LoadedContent | null>()

function findFile(contentPath: string): unknown {
  const suffix = `/${contentPath}.json`
  const key = Object.keys(contentFiles).find((k) => k.replaceAll('\\', '/').endsWith(suffix))
  return key ? contentFiles[key] : undefined
}

function loadFile(lesson: LessonDef, path: string): { file: FileContent | null; source: FileSource } {
  const label = `content ${path}`
  const raw = findFile(path)
  if (raw !== undefined) {
    const v = validateContent(raw)
    if (v.warnings.length) console.warn(`[${label}] ${v.warnings.length} content warning(s):\n  - ${v.warnings.join('\n  - ')}`)
    if (v.content) return { file: v.content, source: 'content' }
    console.error(`[${label}] content/${path}.json is not usable:\n  - ${v.errors.join('\n  - ')}`)
  } else {
    console.warn(`[${label}] content/${path}.json not found.`)
  }
  const fixture = lesson.devFixtures?.[path]
  if (fixture) {
    const v = validateContent(fixture)
    if (v.content) {
      console.warn(`[${label}] USING DEV FIXTURE (placeholder text). Real content is not loaded.`)
      return { file: v.content, source: 'fixture' }
    }
  }
  return { file: null, source: 'missing' }
}

function loadSimFile(lesson: LessonDef, path: string): { sim: RawSystemSim | null; source: FileSource } {
  const label = `system ${path}`
  const raw = findFile(path)
  if (raw !== undefined) {
    const v = validateSystemSim(raw)
    if (v.warnings.length) console.warn(`[${label}] ${v.warnings.length} content warning(s):\n  - ${v.warnings.join('\n  - ')}`)
    if (v.sim) return { sim: v.sim, source: 'content' }
    console.error(`[${label}] content/${path}.json is not usable:\n  - ${v.errors.join('\n  - ')}`)
  } else {
    console.warn(`[${label}] content/${path}.json not found.`)
  }
  const fixture = lesson.simulation?.devFixtures?.[path]
  if (fixture) {
    const v = validateSystemSim(fixture)
    if (v.sim) {
      console.warn(`[${label}] USING DEV FIXTURE (placeholder text). Real content is not loaded.`)
      return { sim: v.sim, source: 'fixture' }
    }
    console.error(`[${label}] dev fixture is not usable:\n  - ${v.errors.join('\n  - ')}`)
  }
  return { sim: null, source: 'missing' }
}

/**
 * Add the parts of the system files to the lesson (first definition of an id
 * wins) so they are clickable, layered and listed like any other part.
 */
function addSimParts(content: LessonContent, raws: RawSystemSim[], lesson: LessonDef): SystemSimContent[] {
  const warnings: string[] = []
  const byId = new Map(content.parts.map((p) => [p.id, p]))
  const sysIds = new Set(content.systems_info.map((s) => s.id))
  const out: SystemSimContent[] = []
  for (const r of raws) {
    const parts: PartContent[] = []
    for (const p of r.parts) {
      const cur = byId.get(p.id)
      if (cur) {
        parts.push(cur)
        continue
      }
      const layer = p.layer && isLayerId(p.layer) ? p.layer : 'organ'
      const systems = p.systems?.length ? p.systems : [r.system.id]
      if (!p.layer || !p.systems) warnings.push(`system "${r.system.id}" part "${p.id}": no layer/systems, using ${layer} / ${systems.join(',')}`)
      const part: PartContent = { ...p, layer, systems }
      content.parts.push(part)
      byId.set(p.id, part)
      parts.push(part)
      for (const s of systems)
        if (!sysIds.has(s)) {
          sysIds.add(s)
          content.systems_info.push({ id: s, name_th: s, name_en: s, lower: '', upper: '' })
          warnings.push(`part "${p.id}" refers to system "${s}" that is not in systems_info`)
        }
    }
    for (const st of r.steps) for (const id of st.highlight) if (!byId.has(id)) warnings.push(`system "${r.system.id}" step "${st.id}" highlights unknown part "${id}"`)
    out.push({ ...r, parts })
  }
  for (const id of lesson.simulation?.expectedPartIds ?? []) if (!byId.has(id)) warnings.push(`spec part id "${id}" (systems spec) is missing from content`)
  if (warnings.length) console.warn(`[content ${lesson.key} systems] ${warnings.length} warning(s):\n  - ${warnings.join('\n  - ')}`)
  return out
}

export function loadLessonContent(lesson: LessonDef): LoadedContent | null {
  if (cache.has(lesson.key)) return cache.get(lesson.key)!
  const files: Record<string, FileSource> = {}
  const loaded: FileContent[] = []
  for (const path of lesson.contentPaths) {
    const r = loadFile(lesson, path)
    files[path] = r.source
    if (r.file) loaded.push(r.file)
  }
  let result: LoadedContent | null = null
  if (loaded.length) {
    const { content, warnings } = mergeContent(loaded, {
      expectedPartIds: lesson.expectedPartIds,
      fallback: lesson.contentFallback,
      joinNames: th.joinNames,
    })
    if (warnings.length) console.warn(`[content ${lesson.key}] ${warnings.length} merge warning(s):\n  - ${warnings.join('\n  - ')}`)
    const raws: RawSystemSim[] = []
    for (const s of lesson.simulation?.systems ?? []) {
      const r = loadSimFile(lesson, s.contentPath)
      files[s.contentPath] = r.source
      if (r.sim) {
        if (r.sim.system.id !== s.id) console.warn(`[system ${s.contentPath}] system.id is "${r.sim.system.id}", expected "${s.id}"`)
        raws.push({ ...r.sim, system: { ...r.sim.system, id: s.id } })
      }
    }
    const sims = addSimParts(content, raws, lesson)
    result = { content, files, usesFixture: Object.values(files).includes('fixture'), sims }
  }
  cache.set(lesson.key, result)
  return result
}
