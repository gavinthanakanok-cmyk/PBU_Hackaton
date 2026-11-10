import type { LessonDef } from '../registry'
import type { LessonContent } from './types'
import { validateContent } from './validate'

/**
 * Every content/<animal>/<system>.json is bundled automatically (alias
 * @content -> ../content, see vite.config.ts). When the real file for a
 * lesson exists it is used; otherwise the lesson's dev fixture is used.
 */
const contentFiles = import.meta.glob<unknown>('@content/*/*.json', { eager: true, import: 'default' })

export interface LoadedContent {
  content: LessonContent
  /** 'content' = real file in content/, 'fixture' = dev placeholder. */
  source: 'content' | 'fixture'
}

const cache = new Map<string, LoadedContent | null>()

function findFile(contentPath: string): unknown {
  const suffix = `/${contentPath}.json`
  const key = Object.keys(contentFiles).find((k) => k.replaceAll('\\', '/').endsWith(suffix))
  return key ? contentFiles[key] : undefined
}

export function loadLessonContent(lesson: LessonDef): LoadedContent | null {
  if (cache.has(lesson.key)) return cache.get(lesson.key)!
  const label = `content ${lesson.contentPath}`
  let result: LoadedContent | null = null

  const raw = findFile(lesson.contentPath)
  if (raw !== undefined) {
    const v = validateContent(raw, lesson.expectedPartIds)
    if (v.warnings.length) console.warn(`[${label}] ${v.warnings.length} content warning(s):\n  - ${v.warnings.join('\n  - ')}`)
    if (v.content) result = { content: v.content, source: 'content' }
    else console.error(`[${label}] content/${lesson.contentPath}.json is not usable:\n  - ${v.errors.join('\n  - ')}`)
  } else {
    console.warn(`[${label}] content/${lesson.contentPath}.json not found.`)
  }

  if (!result && lesson.devFixture) {
    const v = validateContent(lesson.devFixture, lesson.expectedPartIds)
    if (v.content) {
      console.warn(`[${label}] USING DEV FIXTURE (placeholder text). Real content is not loaded.`)
      result = { content: v.content, source: 'fixture' }
    }
  }
  cache.set(lesson.key, result)
  return result
}
