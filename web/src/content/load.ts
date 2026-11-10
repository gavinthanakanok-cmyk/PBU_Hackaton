import { th } from '../i18n/th'
import type { LessonDef } from '../registry'
import { mergeContent } from './merge'
import type { FileContent, LessonContent } from './types'
import { validateContent } from './validate'

/**
 * Every content/<animal>/<system>.json is bundled automatically (alias
 * @content -> ../content, see vite.config.ts). A lesson lists one or more
 * content files; they are merged into one view. For each file the real file
 * is used when it exists and is valid; otherwise the lesson's dev fixture for
 * that file (dev server only).
 */
const contentFiles = import.meta.glob<unknown>('@content/*/*.json', { eager: true, import: 'default' })

export type FileSource = 'content' | 'fixture' | 'missing'

export interface LoadedContent {
  content: LessonContent
  /** Where each content path came from. */
  files: Record<string, FileSource>
  /** True when any file is a dev fixture (placeholder text). */
  usesFixture: boolean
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
    result = { content, files, usesFixture: Object.values(files).includes('fixture') }
  }
  cache.set(lesson.key, result)
  return result
}
