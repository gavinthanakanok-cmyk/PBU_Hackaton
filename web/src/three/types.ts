import type { Object3D } from 'three'

/** Shared props for any model component (real glTF or a dev placeholder). */
export interface ModelComponentProps {
  /** glTF action name to play, or null for the rest pose. */
  activeAnimation: string | null
  speed: number
  paused: boolean
  /** Part the learner has selected (a model may reveal it, e.g. open the operculum for gill). */
  focusPart: string | null
  /** Expose parts that are normally covered (quiz: so every part can be tapped). */
  showHiddenParts: boolean
  /** Called once the scene graph exists, with the names of playable actions. */
  onReady: (root: Object3D, animationNames: string[]) => void
}

export type ModelKind = 'glb' | 'placeholder'

export type HighlightKind = 'selected' | 'hover' | 'related' | 'correct' | 'wrong'
