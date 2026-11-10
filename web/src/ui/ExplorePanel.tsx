import type { LessonContent, Level, PartContent, Source } from '../content/types'
import { th } from '../i18n/th'
import { IconChevronLeft, IconChevronRight, IconPlay } from './icons'

export function SourceList({ sources }: { sources?: Source[] }) {
  if (!sources?.length) return null
  return (
    <details className="sources">
      <summary>{th.explore.sources}</summary>
      <ul>
        {sources.map((s, i) => (
          <li key={i}>
            {s.url ? (
              <a href={s.url} target="_blank" rel="noreferrer noopener">
                {s.title || s.url}
              </a>
            ) : (
              s.title
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}

export function PartList({
  parts,
  selected,
  onSelect,
  modelPartIds,
}: {
  parts: PartContent[]
  selected: string | null
  onSelect: (id: string) => void
  modelPartIds: ReadonlySet<string> | null
}) {
  return (
    <ul className="part-list">
      {parts.map((p) => {
        const missing = modelPartIds !== null && !modelPartIds.has(p.id)
        return (
          <li key={p.id}>
            <button
              type="button"
              className={p.id === selected ? 'part-btn is-on' : 'part-btn'}
              aria-pressed={p.id === selected}
              onClick={() => onSelect(p.id)}
              title={missing ? `${p.id}: not in model` : undefined}
            >
              <span className="part-btn__th">{p.name_th}</span>
              <span className="part-btn__en">{p.name_en}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function PartDetail({
  part,
  level,
  animationName,
  onShowAnimation,
}: {
  part: PartContent
  level: Level
  animationName: string | null
  onShowAnimation: (() => void) | null
}) {
  const text = part[level]
  return (
    <article className="part-detail" lang="th">
      <p className="lead">{text?.summary}</p>
      {text?.function && (
        <section>
          <h3>{th.explore.function}</h3>
          <p>{text.function}</p>
        </section>
      )}
      {level === 'upper' && part.upper?.detail && (
        <section>
          <h3>{th.explore.detail}</h3>
          <p>{part.upper.detail}</p>
        </section>
      )}
      {part.fun_fact && (
        <aside className="fun-fact">
          <h3>{th.explore.funFact}</h3>
          <p>{part.fun_fact}</p>
        </aside>
      )}
      {onShowAnimation && animationName && (
        <button type="button" className="btn btn--primary" onClick={onShowAnimation}>
          <IconPlay /> {th.explore.showAnimation}: {animationName}
        </button>
      )}
      <SourceList sources={part.sources} />
    </article>
  )
}

export function explorePanel({
  content,
  level,
  selected,
  onSelect,
  onShowAnimation,
  availableAnimations,
  modelPartIds,
}: {
  content: LessonContent
  level: Level
  selected: string | null
  onSelect: (id: string | null) => void
  onShowAnimation: (animationId: string) => void
  availableAnimations: ReadonlySet<string>
  modelPartIds: ReadonlySet<string> | null
}) {
  const parts = content.parts
  const i = parts.findIndex((p) => p.id === selected)
  const part = i >= 0 ? parts[i] : null

  if (!part) {
    return {
      header: (
        <div className="ph">
          <p className="ph__eyebrow">
            {content.animal.name_en} · <i>{content.animal.scientific}</i>
          </p>
          <h2 className="ph__title">
            {content.animal.name_th} <span className="ph__en">{content.system.name_th}</span>
          </h2>
          <p className="ph__hint">{th.explore.hintShort}</p>
        </div>
      ),
      body: (
        <>
          <p className="intro">{content.intro?.[level]}</p>
          <h3 className="section-title">{th.explore.partList}</h3>
          <PartList parts={parts} selected={null} onSelect={onSelect} modelPartIds={modelPartIds} />
          <SourceList sources={content.sources} />
        </>
      ),
    }
  }

  const anim = part.animation ? content.animations.find((a) => a.id === part.animation) : null
  const canPlay = !!anim && availableAnimations.has(anim.id)
  const prev = parts[(i - 1 + parts.length) % parts.length]
  const next = parts[(i + 1) % parts.length]

  return {
    header: (
      <div className="ph">
        <p className="ph__eyebrow">
          {part.name_en}
          {part.paired && <span className="badge">{th.explore.paired}</span>}
        </p>
        <h2 className="ph__title">{part.name_th}</h2>
      </div>
    ),
    body: (
      <>
        <PartDetail
          part={part}
          level={level}
          animationName={anim ? anim.name_th : null}
          onShowAnimation={canPlay ? () => onShowAnimation(anim!.id) : null}
        />
        <nav className="detail-nav" aria-label={th.explore.partList}>
          <button type="button" className="btn" onClick={() => onSelect(prev.id)} aria-label={`${th.explore.prev}: ${prev.name_th}`}>
            <IconChevronLeft /> {th.explore.prev}
          </button>
          <button type="button" className="btn" onClick={() => onSelect(null)}>
            {th.explore.backToList}
          </button>
          <button type="button" className="btn" onClick={() => onSelect(next.id)} aria-label={`${th.explore.next}: ${next.name_th}`}>
            {th.explore.next} <IconChevronRight />
          </button>
        </nav>
      </>
    ),
  }
}
