import type { Object3D } from 'three'

/** Shared props for any model component (real glTF or a dev placeholder). */
export interface ModelComponentProps {
  /** glTF action name to play, or null for the rest pose. */
  activeAnimation: string | null
  speed: number
  paused: boolean
  /** When no animation is playing: hold this action frozen at this time (e.g. opercula open to show the gills). */
  pose: ModelPose | null
  /** Called once the scene graph exists, with the names of playable actions. */
  onReady: (root: Object3D, animationNames: string[]) => void
}

/** An action frozen at one moment, in seconds from the start of the clip. */
export interface ModelPose {
  action: string
  time: number
}

export type ModelKind = 'glb' | 'placeholder'

export type HighlightKind = 'selected' | 'hover' | 'related' | 'system'
