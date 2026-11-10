import { useCallback, useEffect, useRef, useState } from 'react'
import { loadLessonContent } from '../content/load'
import type { Level } from '../content/types'
import { th } from '../i18n/th'
import { GROUP_IDS, LESSONS, lessonsInGroup, type LessonDef } from '../registry'
import { IconClose, IconMenu } from './icons'
import Segmented from './Segmented'

function lessonNames(l: LessonDef) {
  const c = loadLessonContent(l)?.content
  return {
    animalTh: c?.animal.name_th ?? l.animalId,
    animalEn: c?.animal.name_en ?? '',
    systemTh: c?.system.name_th ?? l.systemId,
    systemEn: c?.system.name_en ?? '',
  }
}

function GroupMenu({ current, onSelect, onClose }: { current: LessonDef; onSelect: (key: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (ref.current && !ref.current.contains(t) && !(t as Element).closest?.('.menu-btn')) onClose()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    ref.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [onClose])

  return (
    <div className="menu" ref={ref} role="dialog" aria-label={th.menu.groups}>
      <div className="menu__head">
        <h2 className="menu__title">{th.menu.groups}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={th.menu.close}>
          <IconClose />
        </button>
      </div>
      <ul className="menu__groups">
        {GROUP_IDS.map((g) => {
          const lessons = lessonsInGroup(g)
          const label = th.groups[g]
          const active = lessons.length > 0
          const animals = [...new Set(lessons.map((l) => l.animalId))]
          return (
            <li key={g} className={active ? 'menu__group' : 'menu__group is-soon'}>
              <div className="menu__group-name">
                <span>{label.th}</span>
                <span className="en">{label.en}</span>
                {!active && <span className="badge badge--soon">{th.menu.soon}</span>}
              </div>
              {active &&
                animals.map((a) => {
                  const sys = lessons.filter((l) => l.animalId === a)
                  const names = lessonNames(sys[0])
                  return (
                    <div key={a} className="menu__animal">
                      <div className="menu__animal-name">
                        {names.animalTh} <span className="en">{names.animalEn}</span>
                      </div>
                      <div className="menu__systems" role="group" aria-label={th.menu.systems}>
                        {sys.map((l) => {
                          const n = lessonNames(l)
                          const on = l.key === current.key
                          return (
                            <button
                              key={l.key}
                              type="button"
                              className={on ? 'chip is-on' : 'chip'}
                              aria-current={on ? 'page' : undefined}
                              onClick={() => {
                                onSelect(l.key)
                                onClose()
                              }}
                            >
                              {n.systemTh}
                              <span className="en">{n.systemEn}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default function Header({
  lesson,
  level,
  onLevel,
  onSelectLesson,
}: {
  lesson: LessonDef
  level: Level
  onLevel: (l: Level) => void
  onSelectLesson: (key: string) => void
}) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const names = lessonNames(lesson)
  const systems = LESSONS.filter((l) => l.animalId === lesson.animalId)
  const group = th.groups[lesson.groupId]

  return (
    <header className="topbar">
      <button
        type="button"
        className="icon-btn menu-btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={th.menu.open}
        onClick={() => setOpen((o) => !o)}
      >
        <IconMenu />
        <span className="menu-btn__text">{group.th}</span>
      </button>
      <div className="brand">
        <h1 className="brand__title">{th.appTitle}</h1>
        <p className="brand__sub">
          {names.animalTh} · {names.systemTh}
        </p>
      </div>
      <nav className="system-tabs" aria-label={th.menu.systems}>
        {systems.map((l) => {
          const n = lessonNames(l)
          const on = l.key === lesson.key
          return (
            <button
              key={l.key}
              type="button"
              className={on ? 'chip is-on' : 'chip'}
              aria-current={on ? 'page' : undefined}
              onClick={() => onSelectLesson(l.key)}
            >
              {n.systemTh}
              <span className="en">{n.systemEn}</span>
            </button>
          )
        })}
      </nav>
      <Segmented
        className="level-toggle"
        label={th.level.label}
        value={level}
        onChange={onLevel}
        options={[
          { value: 'lower', label: th.level.lower },
          { value: 'upper', label: th.level.upper },
        ]}
      />
      {open && <GroupMenu current={lesson} onSelect={onSelectLesson} onClose={close} />}
    </header>
  )
}
