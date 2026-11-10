/**
 * Types for content/<animal>/<system>.json.
 * Mirrors specs/tilapia-external.md section 4 (the shared contract).
 */

/** lower = ม.ต้น, upper = ม.ปลาย */
export type Level = 'lower' | 'upper'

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

export interface PartContent {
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

export type QuizLevel = Level | 'both'

interface QuizBase {
  id: string
  level: QuizLevel
  prompt_th: string
  prompt_en: string
  explanation_th: string
  explanation_en: string
}

export interface IdentifyQuestion extends QuizBase {
  type: 'identify'
  answer_part: string
  /** Real content uses [] / null here for identify questions. */
  choices_th?: string[]
  choices_en?: string[]
  answer_index?: number | null
}

export interface McqQuestion extends QuizBase {
  type: 'mcq'
  /** Real content uses null here for mcq questions. */
  answer_part?: string | null
  choices_th: string[]
  choices_en?: string[]
  answer_index: number
}

export type QuizQuestion = IdentifyQuestion | McqQuestion

export interface LessonContent {
  animal: AnimalInfo
  system: SystemInfo
  intro: Record<Level, string>
  parts: PartContent[]
  animations: AnimationContent[]
  quiz: QuizQuestion[]
  sources: Source[]
}
