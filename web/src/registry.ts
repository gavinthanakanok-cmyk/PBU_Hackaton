/**
 * Lesson registry. Adding an animal or a body system means:
 *   1. a model at web/public/models/<animal>.glb (owned by model-3d)
 *   2. content at content/<animal>/<system>.json (owned by biology-content)
 *   3. one entry in LESSONS below.
 * No new components are needed.
 */
import type { ComponentType } from 'react'
import PlaceholderFish from './dev/PlaceholderFish'
import tilapiaExternalFixture from './dev/tilapia-external.fixture.json'
import type { ModelComponentProps, ModelPose } from './three/types'

/** The five animal groups shown in the menu, in display order. */
export const GROUP_IDS = ['fish', 'amphibian', 'reptile', 'bird', 'mammal'] as const
export type GroupId = (typeof GROUP_IDS)[number]

export interface LessonDef {
  /** Unique key, also used in the URL hash: `<animal>/<system>`. */
  key: string
  groupId: GroupId
  animalId: string
  systemId: string
  /** Path under content/ without extension: content/<contentPath>.json */
  contentPath: string
  /** Model URL (file in web/public). */
  modelUrl: string
  /** Part ids from the spec contract; used only for console warnings. */
  expectedPartIds: readonly string[]
  /** Camera: direction to look from, and half-size of the box to keep in view. */
  view: { from: [number, number, number]; halfWidth: number; halfHeight: number }
  /**
   * Parts that are normally covered: when one is selected in explore mode the
   * model holds this action frozen at this time so the part can be seen.
   */
  revealPoses?: Record<string, ModelPose>
  /**
   * DEV ONLY. Used when content/<contentPath>.json does not exist or is
   * invalid. Dev server only (dropped from production builds).
   */
  devFixture?: unknown
  /** DEV ONLY. Rendered when the .glb file is not there yet. */
  DevPlaceholder?: ComponentType<ModelComponentProps>
}

const base = import.meta.env.BASE_URL

/**
 * Model file extension. Defaults to 'glb'. Hosts that cannot serve .glb (e.g. claude.ai
 * artifacts) build with VITE_MODEL_EXT=gltf.json and an embedded-buffer .gltf renamed to match.
 */
const MODEL_EXT: string = import.meta.env.VITE_MODEL_EXT || 'glb'

/**
 * Seconds into the tilapia 'breathe' action (2 s loop) where the opercula are
 * open widest, exposing the gills. 1.0 s is read from the current
 * tilapia.glb keyframes (b_operc_l/r peak ~14 deg from rest); replace with the
 * frame model-3d reports (time = frame / fps, e.g. frame 24 at 24 fps = 1.0).
 */
const TILAPIA_BREATHE_OPERCULUM_OPEN_TIME = 1.0

export const LESSONS: LessonDef[] = [
  {
    key: 'tilapia/external',
    groupId: 'fish',
    animalId: 'tilapia',
    systemId: 'external',
    contentPath: 'tilapia/external',
    modelUrl: `${base}models/tilapia.${MODEL_EXT}`,
    expectedPartIds: [
      'body',
      'mouth',
      'eye',
      'nostril',
      'operculum',
      'lateral_line',
      'fin_dorsal',
      'fin_pectoral',
      'fin_pelvic',
      'fin_anal',
      'fin_caudal',
      'vent',
      'gill',
    ],
    // Head points +X; look at the fish's left side (-Z) so the head is on screen left.
    view: { from: [0.32, 0.22, -1], halfWidth: 0.64, halfHeight: 0.38 },
    revealPoses: { gill: { action: 'breathe', time: TILAPIA_BREATHE_OPERCULUM_OPEN_TIME } },
    devFixture: import.meta.env.DEV ? tilapiaExternalFixture : undefined,
    DevPlaceholder: PlaceholderFish,
  },
]

export const DEFAULT_LESSON = LESSONS[0]

export function findLesson(key: string | null | undefined): LessonDef {
  return LESSONS.find((l) => l.key === key) ?? DEFAULT_LESSON
}

export function lessonsInGroup(groupId: string) {
  return LESSONS.filter((l) => l.groupId === groupId)
}
