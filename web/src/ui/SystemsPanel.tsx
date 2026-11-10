import { lazy, Suspense } from 'react'
import type { SystemSimContent } from '../content/systemTypes'
import type { Level, PartContent, SystemInfoEntry } from '../content/types'
import { th } from '../i18n/th'
import type { StepPlayerState } from '../systems/useStepPlayer'
import { SourceList } from './ExplorePanel'
import StepPlayer from './StepPlayer'

const CountercurrentInset = lazy(() => import('./CountercurrentInset'))

/** Every system of the animal; those with a simulation can be opened, the rest say "coming soon". */
function SystemPicker({ systems, sims, active, onChoose }: { systems: SystemInfoEntry[]; sims: SystemSimContent[]; active: string | null; onChoose: (id: string) => void }) {
  const has = new Set(sims.map((s) => s.system.id))
  // Simulated systems first, in lesson order; then the rest.
  const ordered = [...sims.map((s) => systems.find((x) => x.id === s.system.id) ?? { ...s.system, lower: '', upper: '' }), ...systems.filter((s) => !has.has(s.id))]
  return (
    <div className="sys-picker" role="radiogroup" aria-label={th.systems.choose}>
      {ordered.map((s) => {
        const ok = has.has(s.id)
        const on = s.id === active
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={!ok}
            className={on ? 'chip chip--system is-on' : 'chip chip--system'}
            onClick={() => onChoose(s.id)}
          >
            {s.name_th}
            {ok ? <span className="en">{s.name_en}</span> : <span className="badge badge--soon">{th.systems.soon}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function systemsPanel(a: {
  sims: SystemSimContent[]
  systems: SystemInfoEntry[]
  active: SystemSimContent | null
  onChoose: (id: string) => void
  player: StepPlayerState
  speed: number
  onSpeed: (s: number) => void
  mobile: boolean
  level: Level
  partById: Map<string, PartContent>
  modelPartIds: ReadonlySet<string> | null
  selected: string | null
  onSelectPart: (id: string) => void
  onOpenPart: (id: string) => void
}) {
  const { active, player, level } = a
  const step = player.step
  const picker = <SystemPicker systems={a.systems} sims={a.sims} active={active?.system.id ?? null} onChoose={a.onChoose} />

  if (!active || !step) {
    return {
      header: (
        <div className="ph">
          <h2 className="ph__title">{th.systems.choose}</h2>
        </div>
      ),
      body: (
        <>
          {picker}
          <p className="intro">{th.systems.none}</p>
        </>
      ),
    }
  }

  const part = a.selected ? a.partById.get(a.selected) : null
  const flows = step.flows.map((id) => active.flows.find((f) => f.id === id)).filter((f) => !!f)

  return {
    header: (
      <div className="ph ph--systems">
        {!a.mobile && picker}
        <p className="ph__eyebrow">
          {active.system.name_th} · {step.title_en || active.system.name_en}
        </p>
        <h2 className="ph__title">{step.title_th}</h2>
        <StepPlayer player={player} steps={active.steps} speed={a.speed} onSpeed={a.onSpeed} compact={a.mobile} />
      </div>
    ),
    body: (
      <>
        {a.mobile && picker}
        <p className="intro step-text" lang="th">
          {step[level] || step.lower}
        </p>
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
        {part && (
          <section className="mini-card">
            <h3 className="section-title">{th.systems.selectedPart}</h3>
            <p className="mini-card__name">
              {part.name_th} <span className="en">{part.name_en}</span>
            </p>
            <p>{part[level]?.summary}</p>
            <button type="button" className="btn" onClick={() => a.onOpenPart(part.id)}>
              {th.systems.openInExplore}
            </button>
          </section>
        )}
        <details className="sources">
          <summary>{th.systems.overview}</summary>
          <p lang="th">{active.overview[level] || active.overview.lower}</p>
        </details>
        {level === 'upper' && active.comparison?.upper && (
          <section>
            <h3 className="section-title">{th.systems.comparison}</h3>
            <p lang="th">{active.comparison.upper}</p>
          </section>
        )}
        <SourceList sources={active.sources} />
      </>
    ),
  }
}
