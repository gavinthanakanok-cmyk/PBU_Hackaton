/**
 * Types for content/<animal>/systems/<system>.json, the system simulation
 * files (specs/tilapia-systems-circ-resp.md section 4). One file per body
 * system; any system that follows this schema plugs into the simulation mode.
 */
import type { Level, PartContent, Source } from './types'

export type FlowKind = 'blood' | 'water'
/** Camera presets a step can ask for (spec section 4). */
export const CAMERA_PRESETS = ['side', 'ventral', 'head', 'gills', 'top'] as const
export type CameraPresetId = (typeof CAMERA_PRESETS)[number]

export interface FlowDef {
  id: string
  kind: FlowKind
  /** Path ids (glb empties path_<id>_<NN>, or the dev stand-in waypoints). */
  paths: string[]
  /** Oxygen 0..1 at the start / end of each path (blood colour). */
  o2_start: number
  o2_end: number
  /**
   * Optional oxygen along the path: [t, o2] points, t 0..1 of the path's length,
   * ascending, linear in between. Overrides o2_start / o2_end when present, so the
   * colour can change only at the capillaries (spec section 4, QA S-3).
   */
  o2_profile?: [number, number][]
  /** Relative speed, 1 = normal. */
  speed: number
  label_th: string
  label_en: string
}

export interface StepDef {
  id: string
  title_th: string
  title_en: string
  lower: string
  upper: string
  /** Part ids to bring forward. */
  highlight: string[]
  /** Flow ids to show. */
  flows: string[]
  /** glTF action names played together, e.g. ["breathe", "heartbeat"]. */
  animations: string[]
  camera: CameraPresetId | null
  inset: 'countercurrent' | null
  /** Optional seconds for "play all" (not in the spec; derived from text length when missing). */
  duration?: number
}

export interface SystemSimContent {
  system: { id: string; name_th: string; name_en: string }
  overview: Record<Level, string>
  /** Parts added by this system, already resolved (layer and systems set). */
  parts: PartContent[]
  flows: FlowDef[]
  steps: StepDef[]
  comparison: { upper: string } | null
  sources: Source[]
}
