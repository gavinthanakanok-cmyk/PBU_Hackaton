import { CAMERA_PRESETS, type CameraPresetId, type FlowDef, type StepDef } from './systemTypes'
import type { RawPartContent, Source } from './types'
import { validateParts } from './validate'

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isStr) : [])
const clamp01 = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d)

/** A system simulation file as validated (parts not yet resolved against the lesson). */
export interface RawSystemSim {
  system: { id: string; name_th: string; name_en: string }
  overview: { lower: string; upper: string }
  parts: RawPartContent[]
  flows: FlowDef[]
  steps: StepDef[]
  comparison: { upper: string } | null
  sources: Source[]
}

/**
 * Runtime check of content/<animal>/systems/<system>.json against
 * specs/tilapia-systems-circ-resp.md section 4. Lenient: unknown keys are
 * ignored, bad entries are dropped with a warning. Fatal only when there is
 * no system id or no usable step.
 */
export function validateSystemSim(raw: unknown): { sim: RawSystemSim | null; errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  if (!isObj(raw)) return { sim: null, errors: ['root is not an object'], warnings }
  const sys = raw.system
  if (!isObj(sys) || !isStr(sys.id)) errors.push('missing "system.id"')
  if (!Array.isArray(raw.steps) || raw.steps.length === 0) errors.push('"steps" must be a non-empty array')
  if (errors.length) return { sim: null, errors, warnings }
  const system = sys as Record<string, unknown>

  const parts = Array.isArray(raw.parts) ? validateParts(raw.parts, errors, warnings) : []
  if (!Array.isArray(raw.parts)) warnings.push('"parts" is missing; using []')
  for (const p of parts) if (!p.layer || !p.systems) warnings.push(`part "${p.id}" should carry "layer" and "systems"`)

  const flows: FlowDef[] = []
  ;(Array.isArray(raw.flows) ? raw.flows : []).forEach((f, i) => {
    if (!isObj(f) || !isStr(f.id)) return void warnings.push(`flows[${i}] has no string "id"`)
    const kind = f.kind === 'water' ? 'water' : 'blood'
    if (f.kind !== 'water' && f.kind !== 'blood') warnings.push(`flow "${f.id}" kind "${String(f.kind)}" is not blood | water; using blood`)
    const paths = strList(f.paths)
    if (!paths.length) warnings.push(`flow "${f.id}" has no paths`)
    const profile = parseProfile(f.o2_profile, f.id, warnings)
    flows.push({
      id: f.id,
      kind,
      paths,
      o2_start: clamp01(f.o2_start, kind === 'water' ? 1 : 0.5),
      o2_end: clamp01(f.o2_end, kind === 'water' ? 1 : 0.5),
      ...(profile ? { o2_profile: profile } : {}),
      speed: typeof f.speed === 'number' && f.speed > 0 ? f.speed : 1,
      label_th: isStr(f.label_th) ? f.label_th : f.id,
      label_en: isStr(f.label_en) ? f.label_en : '',
    })
  })
  const flowIds = new Set(flows.map((f) => f.id))

  const steps: StepDef[] = []
  ;(raw.steps as unknown[]).forEach((s, i) => {
    if (!isObj(s) || !isStr(s.id)) return void warnings.push(`steps[${i}] has no string "id"`)
    for (const k of ['title_th', 'lower', 'upper']) if (!isStr(s[k])) warnings.push(`step "${s.id}" missing ${k}`)
    const stepFlows = strList(s.flows)
    for (const f of stepFlows) if (!flowIds.has(f)) warnings.push(`step "${s.id}" refers to unknown flow "${f}"`)
    let camera: CameraPresetId | null = null
    if (isStr(s.camera)) {
      if ((CAMERA_PRESETS as readonly string[]).includes(s.camera)) camera = s.camera as CameraPresetId
      else warnings.push(`step "${s.id}" camera "${s.camera}" is not one of ${CAMERA_PRESETS.join(' | ')}`)
    }
    let inset: StepDef['inset'] = null
    if (s.inset === 'countercurrent') inset = 'countercurrent'
    else if (s.inset != null && s.inset !== 'null') warnings.push(`step "${s.id}" inset "${String(s.inset)}" is unknown; ignored`)
    steps.push({
      id: s.id,
      title_th: isStr(s.title_th) ? s.title_th : s.id,
      title_en: isStr(s.title_en) ? s.title_en : '',
      lower: isStr(s.lower) ? s.lower : '',
      upper: isStr(s.upper) ? s.upper : '',
      highlight: strList(s.highlight),
      flows: stepFlows.filter((f) => flowIds.has(f)),
      animations: strList(s.animations),
      camera,
      inset,
      duration: typeof s.duration === 'number' && s.duration > 0 ? s.duration : undefined,
    })
  })
  if (!steps.length) return { sim: null, errors: ['no usable steps'], warnings }

  const ov = isObj(raw.overview) ? raw.overview : {}
  if (!isObj(raw.overview)) warnings.push('"overview" is missing')
  const cmp = isObj(raw.comparison) && isStr(raw.comparison.upper) ? { upper: raw.comparison.upper } : null
  return {
    sim: {
      system: { id: system.id as string, name_th: isStr(system.name_th) ? system.name_th : (system.id as string), name_en: isStr(system.name_en) ? system.name_en : '' },
      overview: { lower: isStr(ov.lower) ? ov.lower : '', upper: isStr(ov.upper) ? ov.upper : '' },
      parts,
      flows,
      steps,
      comparison: cmp,
      sources: Array.isArray(raw.sources) ? (raw.sources.filter((x) => isObj(x)) as unknown as Source[]) : [],
    },
    errors,
    warnings,
  }
}

/**
 * Optional "o2_profile": [[t, o2], ...] with t 0..1 along the path, ascending
 * (spec section 4). Bad points are dropped with a warning; fewer than two good
 * points means no profile (o2_start / o2_end are used).
 */
function parseProfile(raw: unknown, flowId: string, warnings: string[]): [number, number][] | null {
  if (raw === undefined || raw === null) return null
  if (!Array.isArray(raw)) {
    warnings.push(`flow "${flowId}" o2_profile is not a list; ignored`)
    return null
  }
  const out: [number, number][] = []
  raw.forEach((pt, i) => {
    const ok = Array.isArray(pt) && pt.length === 2 && pt.every((x) => typeof x === 'number' && Number.isFinite(x))
    if (!ok) return void warnings.push(`flow "${flowId}" o2_profile[${i}] is not [t, o2]; dropped`)
    const [t, o2] = pt as [number, number]
    if (t < 0 || t > 1 || o2 < 0 || o2 > 1) warnings.push(`flow "${flowId}" o2_profile[${i}] outside 0..1; clamped`)
    const tc = Math.min(1, Math.max(0, t))
    if (out.length && tc < out[out.length - 1][0]) return void warnings.push(`flow "${flowId}" o2_profile[${i}] t is not ascending; dropped`)
    out.push([tc, Math.min(1, Math.max(0, o2))])
  })
  if (out.length < 2) {
    if (raw.length) warnings.push(`flow "${flowId}" o2_profile needs at least 2 points; using o2_start / o2_end`)
    return null
  }
  return out
}
