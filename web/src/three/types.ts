import type { AnimationClip, Object3D } from 'three'

/** Read-only view of the model's actions, for code that must follow them (e.g. water timing). */
export interface AnimationClock {
  /** Current time in the clip (seconds) when the action is playing with weight, else null. */
  time(name: string): number | null
  clip(name: string): AnimationClip | null
}

/** Shared props for any model component (real glTF or a dev placeholder). */
export interface ModelComponentProps {
  /** glTF action name to play, or null for the rest pose. */
  activeAnimation: string | null
  speed: number
  paused: boolean
  /** When no animation is playing: hold this action frozen at this time (e.g. opercula open to show the gills). */
  pose: ModelPose | null
  /**
   * Actions played on top of activeAnimation at full weight (they key their own
   * bones only, e.g. heartbeat). Names the model does not have are ignored.
   */
  extraAnimations?: readonly string[]
  /**
   * Play one action only on some bones, layered over activeAnimation (e.g. breathe on
   * the jaw and opercula while swimming). While activeAnimation is another action, it
   * plays with those bones' tracks removed and this action plays with only them.
   */
  layered?: LayeredAction | null
  /** Receives a clock for reading action times (real glTF only). */
  onClock?: (clock: AnimationClock | null) => void
  /** Called once the scene graph exists, with the names of playable actions. */
  onReady: (root: Object3D, animationNames: string[]) => void
}

export interface LayeredAction {
  action: string
  bones: readonly string[]
  /**
   * Base actions that win on the bones they key themselves: while one of them is
   * activeAnimation it plays whole, and the layer keeps only its other bones
   * (e.g. feed keeps the jaw, breathe keeps the opercula).
   */
  yieldTo?: readonly string[]
}

/** An action frozen at one moment, in seconds from the start of the clip. */
export interface ModelPose {
  action: string
  time: number
}

export type ModelKind = 'glb' | 'placeholder'

export type HighlightKind = 'selected' | 'hover' | 'related' | 'system'
