/**
 * Per-lesson configuration of the system simulations, switched on with the
 * "แสดงระบบ" checkboxes (specs/tilapia-systems-circ-resp.md section 5).
 * A new body system needs only a content file (content/<animal>/systems/<id>.json),
 * an entry in `systems`, and its flow paths in the model (path_<id>_<NN> empties).
 */
import type { CameraPresetId } from '../content/systemTypes'

export type Vec3 = [number, number, number]

/** A named camera view: look from `from` (direction) at `target`, at `zoom` x the whole-model fit distance. */
export interface CameraPreset {
  from: Vec3
  target: Vec3
  zoom: number
}

/** One heart chamber of the code-driven pulse used while the model has no `heartbeat` action. */
export interface HeartChamber {
  /** Part id (model object). */
  id: string
  /** Window in the beat, 0..1 of the period: starts changing at `start`, fullest at `peak`, back to rest at `end`. */
  start: number
  peak: number
  end: number
  /** Size at the peak: < 1 contracts, > 1 swells (e.g. the elastic bulbus). */
  scale: number
}

export interface SimSystemDef {
  /** System id (systems_info). */
  id: string
  /** content/<contentPath>.json in the systems schema. */
  contentPath: string
  /**
   * Actions that run whenever the system is checked, besides what the current
   * step asks for: overlays (e.g. heartbeat) or the base action it needs (e.g. breathe).
   */
  actions?: readonly string[]
}

export interface SimulationDef {
  /** Systems that have a simulation. Other systems in systems_info only highlight their parts when checked. */
  systems: SimSystemDef[]
  /** DEV ONLY: per content path, used when the real file is missing or invalid (dev server only). */
  devFixtures?: Record<string, unknown>
  /** Part ids from the systems spec (console warnings only). */
  expectedPartIds?: readonly string[]
  /** Named views steps can ask for. */
  cameraPresets: Record<CameraPresetId, CameraPreset>
  /**
   * Actions that key only their own bones (spec section 3) and are played on top of
   * the base action (swim / breathe / hover) at full weight.
   */
  overlayAnimations: readonly string[]
  /** Heartbeat: the action name, its period, and the chamber order for the code fallback. */
  heart?: { action: string; period: number; chambers: HeartChamber[] }
  /**
   * Breathing pump: water flows in while the mouth bones open and out while the
   * operculum bones open. Their opening curves are sampled from the action at load.
   */
  breathe?: {
    action: string
    mouthBones: string[]
    operculumBones: string[]
    /**
     * Every bone the breathing moves (mouth, opercula and their helpers). While a
     * full-body action such as swim plays, breathe is layered on just these bones.
     */
    layerBones?: string[]
  }
  /**
   * Water paths, as fractions of their length: where the gill sieve starts and
   * where the opercular cavity starts. In front of the gills water moves with
   * the buccal pump, across them continuously, and it leaves the opercular
   * cavity only while the operculum is open.
   */
  waterZones?: { gills: number; cavity: number }
  /**
   * Digestive system: while `system` is checked, these gut parts show peristalsis
   * (a wave along the model's `_GUT_T` vertex attribute, else a gentle swell).
   */
  gut?: { system: string; parts: readonly string[] }
  /**
   * Feeding: while this action is the base and the breathing is layered on top,
   * the action keeps the bones it keys (mouth, jaws) and the breathing keeps only
   * the rest (opercula).
   */
  feed?: { action: string }
  /** Meshes (by object name) and bones never used to carry stand-in waypoints (e.g. fins that flap). */
  anchorExclude?: { meshes?: RegExp; bones?: readonly string[] }
  /**
   * Fallback stand-in waypoints (rest-pose world space), used per path id only
   * when the model has no path_<id>_<NN> empties (the current tilapia.glb has
   * them all, so these stay unused). See src/dev/.
   */
  fallbackPaths?: Record<string, Vec3[]>
}
