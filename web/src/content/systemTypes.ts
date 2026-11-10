/**
 * Types for content/<animal>/systems/<system>.json, the system simulation
 * files (specs/tilapia-systems-circ-resp.md section 4). One file per body
 * system; any system that follows this schema plugs into the simulation mode.
 */
import type { Level, PartContent, Source } from './types'

/** food and bile: specs/tilapia-systems-digestive.md section 4. */
export type FlowKind = 'blood' | 'water' | 'food' | 'bile'
export const FLOW_KINDS: readonly FlowKind[] = ['blood', 'water', 'food', 'bile']
/** Camera presets a step can ask for (spec section 4). */
export const CAMERA_PRESETS = ['side', 'ventral', 'head', 'gills', 'top', 'gut'] as const
/** Close-ups a step can show beside the model. */
export const INSETS = ['countercurrent', 'gut_length'] as const
export type InsetId = (typeof INSETS)[number]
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
  /**
   * Food flows: digestion stage along the path, [t, stage] (0 food, 0.5 digested
   * chyme, 1 faeces), linear in between. Without it a food flow runs 0 -> 1.
   */
  stage_profile?: [number, number][]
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
  inset: InsetId | null
  /** Optional key numbers shown as chips, e.g. stomach pH. */
  facts?: { label_th: string; value: string }[]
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
  /** Data for the gut length inset (digestive system). */
  gut_length_inset?: GutLengthInset | null
}

/** Gut length as a multiple of body length: tilapia (plant eater) against a carnivore. */
export interface GutLengthInset {
  tilapia_ratio: number
  carnivore_example: { name_th: string; name_en: string; ratio: number } | null
  note_th: string
  note_en: string
}
