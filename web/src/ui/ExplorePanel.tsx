import type { LayerId, LessonContent, Level, PartContent, Source, SystemInfoEntry } from '../content/types'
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

/** Parts grouped by layer (outer to inner), only for layers that are on. */
export function LayeredPartList({
  content,
  parts,
  visible,
  level,
  onSelect,
  modelPartIds,
}: {
  content: LessonContent
  parts: PartContent[]
  visible: Record<LayerId, boolean>
  level: Level
  onSelect: (id: string) => void
  modelPartIds: ReadonlySet<string> | null
}) {
  const groups = content.layers
    .filter((l) => visible[l.id])
    .map((l) => ({ layer: l, parts: parts.filter((p) => p.layer === l.id) }))
    .filter((g) => g.parts.length > 0)
  if (!groups.length) return <p className="note">{th.explore.noVisibleParts}</p>
  return (
    <>
      {groups.map(({ layer, parts: ps }) => (
        <section key={layer.id} className={`layer-group layer-group--${layer.id}`} aria-labelledby={`lg-${layer.id}`}>
          <h4 className="layer-group__title" id={`lg-${layer.id}`}>
            <span className="layer-dot" aria-hidden="true" />
            {layer.name_th} <span className="en">{layer.name_en}</span>
          </h4>
          {layer[level] && <p className="layer-group__text">{layer[level]}</p>}
          <PartList parts={ps} selected={null} onSelect={onSelect} modelPartIds={modelPartIds} />
        </section>
      ))}
    </>
  )
}

export function PartDetail({
  part,
  level,
  animationName,
  onShowAnimation,
  systems,
  activeSystem,
  onSystem,
}: {
  part: PartContent
  level: Level
  animationName: string | null
  onShowAnimation: (() => void) | null
  systems: SystemInfoEntry[]
  activeSystem: string | null
  onSystem: (id: string | null) => void
}) {
  const text = part[level]
  const partSystems = part.systems.map((id) => systems.find((s) => s.id === id)).filter((s): s is SystemInfoEntry => !!s)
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
      {partSystems.length > 0 && (
        <section>
          <h3>{th.explore.systemsOfPart}</h3>
          <div className="chip-row">
            {partSystems.map((s) => (
              <button
                key={s.id}
                type="button"
                className={s.id === activeSystem ? 'chip chip--system is-on' : 'chip chip--system'}
                aria-pressed={s.id === activeSystem}
                onClick={() => onSystem(s.id === activeSystem ? null : s.id)}
              >
                {s.name_th}
                <span className="en">{s.name_en}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <SourceList sources={part.sources} />
    </article>
  )
}

export interface ExploreArgs {
  content: LessonContent
  level: Level
  selected: string | null
  onSelect: (id: string | null) => void
  onShowAnimation: (animationId: string) => void
  availableAnimations: ReadonlySet<string>
  modelPartIds: ReadonlySet<string> | null
  /** Effective layer visibility (unavailable layers are false). */
  visible: Record<LayerId, boolean>
  /** Systems that have parts in the model. */
  systems: SystemInfoEntry[]
  system: string | null
  onSystem: (id: string | null) => void
  /** Switch on these layers (e.g. those holding the chosen system's hidden parts). */
  onShowLayers: (layers: LayerId[]) => void
}

export function explorePanel(a: ExploreArgs) {
  const { content, level, selected, onSelect, visible, system } = a
  const sys = system ? (content.systems_info.find((s) => s.id === system) ?? null) : null
  const inSystem = (p: PartContent) => !sys || p.systems.includes(sys.id)
  const inModel = (p: PartContent) => !a.modelPartIds || a.modelPartIds.has(p.id)
  // Navigation order: visible layers outer to inner, then content order.
  const navParts = content.layers.flatMap((l) => (visible[l.id] ? content.parts.filter((p) => p.layer === l.id && inSystem(p)) : []))
  const part = selected ? (content.parts.find((p) => p.id === selected) ?? null) : null

  if (!part) {
    const hidden = sys ? content.parts.filter((p) => inSystem(p) && inModel(p) && !visible[p.layer]) : []
    const hiddenLayers = [...new Set(hidden.map((p) => p.layer))]
    const hasHiddenLayers = content.layers.some((l) => !visible[l.id])
    return {
      header: sys ? (
        <div className="ph">
          <p className="ph__eyebrow">
            {th.explore.systemEyebrow} · {sys.name_en}
          </p>
          <h2 className="ph__title">{sys.name_th}</h2>
          <p className="ph__hint">{th.explore.hintShort}</p>
        </div>
      ) : (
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
          {sys ? (
            <>
              {sys[level] && (
                <p className="intro" lang="th">
                  {sys[level]}
                </p>
              )}
              <button type="button" className="btn btn--small" onClick={() => a.onSystem(null)}>
                {th.explore.clearSystem}
              </button>
              <h3 className="section-title">{th.explore.partsInSystem}</h3>
            </>
          ) : (
            <>
              {content.intro[level].map((t, i) => (
                <p key={i} className="intro" lang="th">
                  {t}
                </p>
              ))}
              <h3 className="section-title">{th.explore.partList}</h3>
            </>
          )}
          <LayeredPartList
            content={content}
            parts={content.parts.filter(inSystem)}
            visible={visible}
            level={level}
            onSelect={onSelect}
            modelPartIds={a.modelPartIds}
          />
          {hidden.length > 0 ? (
            <div className="note note--action">
              <span>{th.explore.hiddenMembers(hidden.length)}</span>
              <button type="button" className="btn btn--small" onClick={() => a.onShowLayers(hiddenLayers)}>
                {th.explore.showHidden}
              </button>
            </div>
          ) : (
            hasHiddenLayers && <p className="note">{th.explore.hiddenLayersNote}</p>
          )}
          {!sys && <SourceList sources={content.sources} />}
        </>
      ),
    }
  }

  const layer = content.layers.find((l) => l.id === part.layer)
  const anim = part.animation ? content.animations.find((x) => x.id === part.animation) : null
  const canPlay = !!anim && a.availableAnimations.has(anim.id)
  const i = navParts.findIndex((p) => p.id === part.id)
  const list = i >= 0 ? navParts : [part, ...navParts]
  const j = Math.max(0, i)
  const prev = list[(j - 1 + list.length) % list.length]
  const next = list[(j + 1) % list.length]

  return {
    header: (
      <div className="ph">
        <p className="ph__eyebrow">
          {part.name_en}
          {layer && <span className={`badge badge--layer layer-group--${layer.id}`}>{layer.name_th}</span>}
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
          onShowAnimation={canPlay ? () => a.onShowAnimation(anim!.id) : null}
          systems={a.systems}
          activeSystem={system}
          onSystem={a.onSystem}
        />
        <nav className="detail-nav" aria-label={th.explore.partList}>
          {list.length > 1 && (
            <button type="button" className="btn" onClick={() => onSelect(prev.id)} aria-label={`${th.explore.prev}: ${prev.name_th}`}>
              <IconChevronLeft /> {th.explore.prev}
            </button>
          )}
          <button type="button" className="btn" onClick={() => onSelect(null)}>
            {th.explore.backToList}
          </button>
          {list.length > 1 && (
            <button type="button" className="btn" onClick={() => onSelect(next.id)} aria-label={`${th.explore.next}: ${next.name_th}`}>
              {th.explore.next} <IconChevronRight />
            </button>
          )}
        </nav>
      </>
    ),
  }
}
