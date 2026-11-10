import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadLessonContent } from './content/load'
import type { Level } from './content/types'
import { th } from './i18n/th'
import LessonView from './LessonView'
import { findLesson } from './registry'
import Header from './ui/Header'

const LEVEL_KEY = 'abs.level'
function readLevel(): Level {
  try {
    return localStorage.getItem(LEVEL_KEY) === 'upper' ? 'upper' : 'lower'
  } catch {
    return 'lower'
  }
}

function lessonKeyFromHash() {
  return decodeURIComponent(window.location.hash.replace(/^#\/?/, '')) || null
}

export default function App() {
  const [lessonKey, setLessonKey] = useState(() => findLesson(lessonKeyFromHash()).key)
  const [level, setLevel] = useState<Level>(readLevel)
  const lesson = findLesson(lessonKey)
  const loaded = useMemo(() => loadLessonContent(lesson), [lesson])

  useEffect(() => {
    const onHash = () => setLessonKey(findLesson(lessonKeyFromHash()).key)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const selectLesson = useCallback((key: string) => {
    window.location.hash = `/${key}`
    setLessonKey(findLesson(key).key)
  }, [])

  const changeLevel = useCallback((l: Level) => {
    setLevel(l)
    try {
      localStorage.setItem(LEVEL_KEY, l)
    } catch {
      /* storage unavailable: keep in memory only */
    }
  }, [])

  useEffect(() => {
    document.title = loaded ? `${loaded.content.animal.name_th} · ${loaded.content.system.name_th} | ${th.appTitle}` : th.appTitle
  }, [loaded])

  return (
    <div className="app">
      <Header lesson={lesson} level={level} onLevel={changeLevel} onSelectLesson={selectLesson} />
      {loaded ? (
        <LessonView key={lesson.key} lesson={lesson} loaded={loaded} level={level} />
      ) : (
        <main className="fatal">
          <p>Content for “{lesson.key}” could not be loaded. See the browser console.</p>
        </main>
      )}
    </div>
  )
}
