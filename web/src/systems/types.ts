/**
 * Per-lesson configuration of the system simulation mode ("ระบบร่างกาย").
 * A new body system needs only a content file (content/<animal>/systems/<id>.json),
 * an entry in `systems`, and (until the model has them) stand-in paths.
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

export interface SimulationDef {
  /** Systems that have a simulation, in menu order. Other systems in systems_info show "coming soon". */
  systems: { id: string; contentPath: string }[]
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
  breathe?: { action: string; mouthBones: string[]; operculumBones: string[] }
  /**
   * Water paths, as fractions of their length: where the gill sieve starts and
   * where the opercular cavity starts. In front of the gills water moves with
   * the buccal pump, across them continuously, and it leaves the opercular
   * cavity only while the operculum is open.
   */
  waterZones?: { gills: number; cavity: number }
  /** Meshes (by object name) and bones never used to carry stand-in waypoints (e.g. fins that flap). */
  anchorExclude?: { meshes?: RegExp; bones?: readonly string[] }
  /**
   * TEMPORARY stand-in waypoints (rest-pose world space), used per path id only
   * while the model has no path_<id>_<NN> empties. See src/dev/.
   */
  fallbackPaths?: Record<string, Vec3[]>
}
