import type { ReactNode } from 'react'
import type { LessonContent, Level } from '../content/types'
import { th } from '../i18n/th'
import type { ModelKind } from '../three/types'

export function animatePanel({
  content,
  level,
  active,
  onChoose,
  availableAnimations,
  selected,
  onSelectPart,
  onOpenPart,
  modelKind,
  playback,
  systemsHeader,
  systemsBody,
  compactHeader = false,
}: {
  content: LessonContent
  level: Level
  active: string | null
  onChoose: (id: string) => void
  availableAnimations: ReadonlySet<string>
  selected: string | null
  onSelectPart: (id: string) => void
  onOpenPart: (id: string) => void
  modelKind: ModelKind | null
  /** Phones: play / speed controls shown in the sheet header so they never cover the fish (QA I-4). */
  playback?: ReactNode
  /** Checked simulated systems: their step player (header) and step text (body), shown with the animation. */
  systemsHeader?: ReactNode
  systemsBody?: ReactNode
  /** Phones with a system shown: drop the animation title from the peek (the list in the body shows it). */
  compactHeader?: boolean
}) {
  const anim = content.animations.find((a) => a.id === active) ?? null
  const part = selected ? content.parts.find((p) => p.id === selected) : null
  const partName = (id: string) => content.parts.find((p) => p.id === id)

  return {
    header: (
      <div className="ph">
        {compactHeader ? (
          <h2 className="visually-hidden">{anim ? anim.name_th : th.animate.choose}</h2>
        ) : (
          <>
            <p className="ph__eyebrow">{anim ? anim.name_en : th.animate.choose}</p>
            <h2 className="ph__title">{anim ? anim.name_th : th.animate.choose}</h2>
          </>
        )}
        {playback}
        {systemsHeader && <div className="ph__systems">{systemsHeader}</div>}
      </div>
    ),
    body: (
      <>
        {content.animations.length === 0 ? (
          <p className="intro">{th.animate.none}</p>
        ) : (
          <div className="anim-list" role="radiogroup" aria-label={th.animate.choose}>
            {content.animations.map((a) => {
              const ok = availableAnimations.has(a.id)
              const on = a.id === active
              return (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={!ok}
                  className={on ? 'anim-btn is-on' : 'anim-btn'}
                  onClick={() => onChoose(a.id)}
                >
                  <span className="anim-btn__th">{a.name_th}</span>
                  <span className="anim-btn__en">{ok ? a.name_en : th.animate.notInModel}</span>
                </button>
              )
            })}
          </div>
        )}

        {anim && (
          <>
            <p className="intro" lang="th">
              {anim[level]}
            </p>
            {anim.parts.length > 0 && (
              <>
                <h3 className="section-title">{th.animate.relatedParts}</h3>
                <div className="chip-row">
                  {anim.parts.map((id) => {
                    const p = partName(id)
                    if (!p) return null
                    return (
                      <button key={id} type="button" className={id === selected ? 'chip chip--related is-on' : 'chip chip--related'} onClick={() => onSelectPart(id)}>
                        {p.name_th}
                        <span className="en">{p.name_en}</span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </>
        )}

        {systemsBody && <section className="animate-systems">{systemsBody}</section>}

        {part && (
          <section className="mini-card">
            <h3 className="section-title">{th.animate.selectedPart}</h3>
            <p className="mini-card__name">
              {part.name_th} <span className="en">{part.name_en}</span>
            </p>
            <p>{part[level]?.summary}</p>
            <button type="button" className="btn" onClick={() => onOpenPart(part.id)}>
              {th.animate.openInExplore}
            </button>
          </section>
        )}

        {modelKind === 'placeholder' && <p className="note">{th.animate.placeholderMotion}</p>}
      </>
    ),
  }
}
