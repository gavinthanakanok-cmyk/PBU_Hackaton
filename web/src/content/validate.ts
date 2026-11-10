import type { LessonContent, PartContent, QuizQuestion } from './types'

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'

export interface ValidationResult {
  content: LessonContent | null
  /** Fatal problems: the file cannot be used. */
  errors: string[]
  /** Non-fatal problems: the page still works but something is off. */
  warnings: string[]
}

/**
 * Light runtime check of a content JSON file against the schema in
 * specs/tilapia-external.md section 4. JSON imports are untyped, so this is
 * the only place that guards against schema drift.
 */
export function validateContent(raw: unknown, expectedPartIds: readonly string[] = []): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []
  if (!isObj(raw)) return { content: null, errors: ['root is not an object'], warnings }

  for (const key of ['animal', 'system', 'intro'] as const) {
    if (!isObj(raw[key])) errors.push(`missing object "${key}"`)
  }
  if (!Array.isArray(raw.parts) || raw.parts.length === 0) errors.push('"parts" must be a non-empty array')
  if (errors.length) return { content: null, errors, warnings }

  const parts = raw.parts as unknown[]
  const partIds = new Set<string>()
  parts.forEach((p, i) => {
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
  })
  if (errors.length) return { content: null, errors, warnings }

  for (const id of expectedPartIds) if (!partIds.has(id)) warnings.push(`spec part id "${id}" is missing from content`)
  if (expectedPartIds.length)
    for (const id of partIds) if (!expectedPartIds.includes(id)) warnings.push(`content part id "${id}" is not in the spec part list`)

  const animations = Array.isArray(raw.animations) ? (raw.animations as unknown[]) : []
  if (!Array.isArray(raw.animations)) warnings.push('"animations" is missing; using []')
  const animIds = new Set<string>()
  animations.forEach((a, i) => {
    if (!isObj(a) || !isStr(a.id)) return warnings.push(`animations[${i}] has no id`)
    animIds.add(a.id)
    if (Array.isArray(a.parts))
      for (const pid of a.parts) if (!partIds.has(pid as string)) warnings.push(`animation "${a.id}" refers to unknown part "${String(pid)}"`)
  })
  for (const p of parts as Record<string, unknown>[]) {
    if (p.animation != null && !animIds.has(p.animation as string))
      warnings.push(`part "${String(p.id)}" refers to unknown animation "${String(p.animation)}"`)
  }

  const quiz = Array.isArray(raw.quiz) ? (raw.quiz as unknown[]) : []
  if (!Array.isArray(raw.quiz)) warnings.push('"quiz" is missing; using []')
  const validQuiz = quiz.filter((q, i): q is QuizQuestion => {
    if (!isObj(q) || !isStr(q.id)) {
      warnings.push(`quiz[${i}] has no id; skipped`)
      return false
    }
    if (q.level !== 'lower' && q.level !== 'upper' && q.level !== 'both') {
      warnings.push(`quiz "${q.id}" has invalid level "${String(q.level)}"; skipped`)
      return false
    }
    if (q.type === 'identify') {
      if (!isStr(q.answer_part) || !partIds.has(q.answer_part)) {
        warnings.push(`quiz "${q.id}" answer_part "${String(q.answer_part)}" is not a part id; skipped`)
        return false
      }
      return true
    }
    if (q.type === 'mcq') {
      const n = Array.isArray(q.choices_th) ? q.choices_th.length : 0
      if (n < 2 || typeof q.answer_index !== 'number' || q.answer_index < 0 || q.answer_index >= n) {
        warnings.push(`quiz "${q.id}" has bad choices_th / answer_index; skipped`)
        return false
      }
      return true
    }
    warnings.push(`quiz "${q.id}" has unknown type "${String(q.type)}"; skipped`)
    return false
  })
  for (const level of ['lower', 'upper'] as const) {
    const n = validQuiz.filter((q) => q.level === level || q.level === 'both').length
    if (n < 8) warnings.push(`only ${n} quiz questions for level "${level}" (spec asks for at least 8)`)
  }

  const content: LessonContent = {
    animal: raw.animal as unknown as LessonContent['animal'],
    system: raw.system as unknown as LessonContent['system'],
    intro: raw.intro as unknown as LessonContent['intro'],
    parts: (parts as unknown as PartContent[]).filter((p) => isObj(p) && isStr(p.id)),
    animations: animations.filter((a) => isObj(a) && isStr(a.id)) as unknown as LessonContent['animations'],
    quiz: validQuiz,
    sources: Array.isArray(raw.sources) ? (raw.sources as LessonContent['sources']) : [],
  }
  return { content, errors, warnings }
}
