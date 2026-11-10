/**
 * Several simulated systems can be shown at once (spec section 5). These
 * helpers merge what each checked system needs into one set of flows and
 * actions for SystemSim and the Stage. No React here.
 */
import type { FlowDef, StepDef, SystemSimContent } from '../content/systemTypes'
import type { SimulationDef } from './types'

/** A flow to draw and which of its paths to draw (a path is drawn once even when several flows name it). */
export interface FlowDraw {
  flow: FlowDef
  /** Subset of flow.paths, in the same order. The colour profile still runs over all of flow.paths. */
  paths: string[]
}

/**
 * Flows shown for the checked systems: the step being read shows its own
 * flows, every other checked system shows all of its flows. A path is drawn
 * once (the first flow that names it wins), so systems that share vessels,
 * e.g. the gill arteries, do not stack two streams or spend the particle
 * budget twice.
 */
export function combineFlows(checked: readonly SystemSimContent[], read: SystemSimContent | null, step: StepDef | null): FlowDraw[] {
  const lists: FlowDef[][] = []
  if (read) lists.push(step ? step.flows.map((id) => read.flows.find((f) => f.id === id)).filter((f): f is FlowDef => !!f) : read.flows)
  for (const s of checked) if (s !== read) lists.push(s.flows)
  const used = new Set<string>()
  const out: FlowDraw[] = []
  for (const list of lists)
    for (const flow of list) {
      const paths = flow.paths.filter((p) => !used.has(p))
      if (!paths.length) continue
      for (const p of paths) used.add(p)
      out.push({ flow, paths })
    }
  return out
}

/** Every action the checked systems ask for: each system's own actions plus the current step's. */
export function combineActions(def: SimulationDef | undefined, checked: readonly SystemSimContent[], step: StepDef | null): string[] {
  const out = new Set<string>()
  for (const s of checked) for (const a of def?.systems.find((x) => x.id === s.system.id)?.actions ?? []) out.add(a)
  for (const a of step?.animations ?? []) out.add(a)
  return [...out]
}

/**
 * The base (full-body) action while no animation is chosen: what the step
 * asks for, else the breathing pump when water is shown, else a system's own
 * base action. Overlays (heartbeat) are never a base.
 */
export function pickBaseAction(
  def: SimulationDef | undefined,
  step: StepDef | null,
  actions: readonly string[],
  hasWater: boolean,
  modelActions: readonly string[] | undefined,
): string | null {
  const overlay = def?.overlayAnimations ?? []
  const ok = (a: string) => !overlay.includes(a) && (!modelActions || modelActions.includes(a))
  const fromStep = step?.animations.find(ok)
  if (fromStep) return fromStep
  if (hasWater) return def?.breathe?.action ?? 'breathe'
  return actions.find(ok) ?? null
}
