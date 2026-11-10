import { lazy, Suspense, type ReactNode } from 'react'
import type { StepDef, SystemSimContent } from '../content/systemTypes'
import type { LayerId, LessonContent, Level, PartContent, SystemInfoEntry } from '../content/types'
import { th } from '../i18n/th'
import type { StepPlayerState } from '../systems/useStepPlayer'
import { LayeredPartList, SourceList } from './ExplorePanel'
import StepPlayer from './StepPlayer'

const CountercurrentInset = lazy(() => import('./CountercurrentInset'))
const GutLengthInset = lazy(() => import('./GutLengthInset'))

/** What the info panel needs to show the checked systems (spec section 5). */
export interface SystemsArgs {
  content: LessonContent
  level: Level
  mobile: boolean
  /** Checked systems, in content order. */
  checked: SystemInfoEntry[]
  /** Checked systems that have a simulation, in content order. */
  sims: SystemSimContent[]
  /** The system whose steps are read (one of `sims`), or null. */
  read: SystemSimContent | null
  onRead: (id: string) => void
  player: StepPlayerState
  speed: number
  onSpeed: (s: number) => void
  partById: Map<string, PartContent>
  modelPartIds: ReadonlySet<string> | null
  selected: string | null
  onSelectPart: (id: string) => void
  /** Union of the checked systems' parts. */
  members: ReadonlySet<string>
  visible: Record<LayerId, boolean>
  onShowLayers: (layers: LayerId[]) => void
  onClear: () => void
}

/** Which checked system's steps to read; shown only when more than one simulated system is checked. */
function ReadPicker({ sims, read, onRead }: { sims: SystemSimContent[]; read: string | null; onRead: (id: string) => void }) {
  if (sims.length < 2) return null
  return (
    <div className="sys-picker" role="radiogroup" aria-label={th.systems.readSteps}>
      <span className="sys-picker__label" aria-hidden="true">
        {th.systems.readSteps}
      </span>
      {sims.map((s) => {
        const on = s.system.id === read
        return (
          <button
            key={s.system.id}
            type="button"
            role="radio"
            aria-checked={on}
            className={on ? 'chip chip--system is-on' : 'chip chip--system'}
            onClick={() => onRead(s.system.id)}
          >
            {s.system.name_th}
            <span className="en">{s.system.name_en}</span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * Step title and player for the system being read, for the sheet header.
 * Desktop also puts the system picker here; phones keep it in the body so the
 * peek stays short.
 */
export function SystemStepHeader(a: SystemsArgs & { eyebrow?: ReactNode; sub?: boolean; noSpeed?: boolean }) {
  const { read, player } = a
  const step = player.step
  if (!read || !step) return null
  return (
    <div className="ph--systems">
      {!a.mobile && <ReadPicker sims={a.sims} read={read.system.id} onRead={a.onRead} />}
      <p className="ph__eyebrow">{a.eyebrow ?? `${read.system.name_th} · ${step.title_en || read.system.name_en}`}</p>
      {a.sub ? <h3 className="ph__subtitle">{step.title_th}</h3> : <h2 className="ph__title">{step.title_th}</h2>}
      <StepPlayer player={player} steps={read.steps} speed={a.speed} onSpeed={a.onSpeed} compact={a.mobile} noSpeed={a.noSpeed} />
    </div>
  )
}

/** The current step: text, its parts, its flows, and (phones) the countercurrent close-up. */
export function SystemStepBody(a: SystemsArgs) {
  const { read, level } = a
  const step: StepDef | null = a.player.step
  if (!read || !step) return null
  const flows = step.flows.map((id) => read.flows.find((f) => f.id === id)).filter((f) => !!f)
  return (
    <>
      {a.mobile && <ReadPicker sims={a.sims} read={read.system.id} onRead={a.onRead} />}
      <p className="intro step-text" lang="th">
        {step[level] || step.lower}
      </p>
      {step.facts && step.facts.length > 0 && (
        <>
          <h3 className="section-title">{th.systems.facts}</h3>
          <div className="chip-row fact-row">
            {step.facts.map((f, i) => (
              <span key={i} className="chip chip--fact">
                {f.label_th}
                <strong className="chip--fact__value">{f.value}</strong>
              </span>
            ))}
          </div>
        </>
      )}
      {step.highlight.length > 0 && (
        <>
          <h3 className="section-title">{th.systems.highlighted}</h3>
          <div className="chip-row">
            {step.highlight.map((id) => {
              const p = a.partById.get(id)
              if (!p) return null
              const missing = a.modelPartIds !== null && !a.modelPartIds.has(id)
              return (
                <button
                  key={id}
                  type="button"
                  className={id === a.selected ? 'chip chip--related is-on' : 'chip chip--related'}
                  onClick={() => a.onSelectPart(id)}
                  title={missing ? th.systems.notInModel : undefined}
                >
                  {p.name_th}
                  <span className="en">{missing ? th.systems.notInModel : p.name_en}</span>
                </button>
              )
            })}
          </div>
        </>
      )}
      {flows.length > 0 && (
        <>
          <h3 className="section-title">{th.systems.flows}</h3>
          <ul className="flow-list">
            {flows.map((f) => (
              <li key={f.id} className={`flow-item flow-item--${f.kind}`}>
                {f.label_th} <span className="en">{f.label_en}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {a.mobile && step.inset === 'countercurrent' && (
        <Suspense fallback={null}>
          <CountercurrentInset allowCompare={level === 'upper'} className="cc-inset--sheet" />
        </Suspense>
      )}
      {a.mobile && step.inset === 'gut_length' && (
        <Suspense fallback={null}>
          <GutLengthInset data={read.gut_length_inset} animal={a.content.animal} className="cc-inset--sheet" />
        </Suspense>
      )}
    </>
  )
}

/** Overview, comparison and sources of the system being read. */
export function SystemOverview({ read, level, open }: { read: SystemSimContent | null; level: Level; open?: boolean }) {
  if (!read) return null
  return (
    <>
      <details className="sources" open={open}>
        <summary>
          {th.systems.overview}: {read.system.name_th}
        </summary>
        <p lang="th">{read.overview[level] || read.overview.lower}</p>
      </details>
      {level === 'upper' && read.comparison?.upper && (
        <section>
          <h3 className="section-title">{th.systems.comparison}</h3>
          <p lang="th">{read.comparison.upper}</p>
        </section>
      )}
      <SourceList sources={read.sources} />
    </>
  )
}

/** Explore mode, no part selected, at least one system checked. */
export function systemsPanel(a: SystemsArgs) {
  const { content, level, read, checked } = a
  const step = a.player.step
  const plain = checked.filter((s) => !a.sims.some((x) => x.system.id === s.id))
  const inModel = (p: PartContent) => !a.modelPartIds || a.modelPartIds.has(p.id)
  const memberParts = content.parts.filter((p) => a.members.has(p.id))
  const hidden = memberParts.filter((p) => inModel(p) && !a.visible[p.layer])
  const names = th.joinNames(checked.map((s) => s.name_th))

  const header =
    read && step ? (
      <div className="ph">
        <SystemStepHeader {...a} />
      </div>
    ) : (
      <div className="ph">
        <p className="ph__eyebrow">
          {th.systems.showing} · {th.systems.showingEn}
        </p>
        <h2 className="ph__title">{names}</h2>
        <p className="ph__hint">{th.explore.hintShort}</p>
      </div>
    )

  return {
    header,
    body: (
      <>
        <SystemStepBody {...a} />
        <SystemOverview read={read} level={level} open={!step} />
        {/* Systems without a simulation: their description (simulated ones have the overview above). */}
        {(plain.length > 0 || a.sims.length > 1) && (
          <section className="shown-systems">
            <h3 className="section-title">{th.systems.shown}</h3>
            {checked.map((s) => {
              const sim = a.sims.find((x) => x.system.id === s.id)
              const text = sim ? null : s[level] || s.lower
              return (
                <div key={s.id} className="shown-systems__item">
                  <p className="shown-systems__name">
                    {s.name_th} <span className="en">{s.name_en}</span>
                    {sim && <span className="badge badge--sim">{th.view.simBadge}</span>}
                  </p>
                  {text && <p lang="th">{text}</p>}
                </div>
              )
            })}
          </section>
        )}
        <h3 className="section-title">{th.explore.partsInSystem}</h3>
        <LayeredPartList content={content} parts={memberParts} visible={a.visible} level={level} onSelect={a.onSelectPart} modelPartIds={a.modelPartIds} />
        {hidden.length > 0 && (
          <div className="note note--action">
            <span>{th.explore.hiddenMembers(hidden.length)}</span>
            <button type="button" className="btn btn--small" onClick={() => a.onShowLayers([...new Set(hidden.map((p) => p.layer))])}>
              {th.explore.showHidden}
            </button>
          </div>
        )}
        <button type="button" className="btn btn--small" onClick={a.onClear}>
          {th.systems.clearAll}
        </button>
      </>
    ),
  }
}
