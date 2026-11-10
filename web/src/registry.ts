/**
 * Lesson registry. Adding an animal or a body system means:
 *   1. a model at web/public/models/<animal>.glb (owned by model-3d)
 *   2. content at content/<animal>/<system>.json (owned by biology-content)
 *   3. one entry in LESSONS below.
 * No new components are needed.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { TILAPIA_FALLBACK, type ContentFallback } from './content/fallback'
import tilapiaExternalFixture from './dev/tilapia-external.fixture.json'
import tilapiaInternalFixture from './dev/tilapia-internal.fixture.json'
import { TILAPIA_FALLBACK_PATHS } from './dev/tilapia-paths.fallback'
import tilapiaCirculatoryFixture from './dev/tilapia-circulatory.fixture.json'
import tilapiaRespiratoryFixture from './dev/tilapia-respiratory.fixture.json'
import type { SimulationDef } from './systems/types'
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
  /**
   * Paths under content/ without extension (content/<path>.json). All files are
   * merged into one view of the animal (specs/tilapia-internal.md section 5).
   */
  contentPaths: readonly string[]
  /** TEMPORARY: layer/systems data for content files that do not carry it yet. */
  contentFallback?: ContentFallback
  /** Model URL (file in web/public). */
  modelUrl: string
  /** Part ids from the spec contract; used only for console warnings. */
  expectedPartIds: readonly string[]
  /** Camera: direction to look from, and half-size of the box to keep in view. */
  view: { from: [number, number, number]; halfWidth: number; halfHeight: number }
  /**
   * Cutaway: the model's left-right axis in three.js world space (unit
   * vector) and the midline's offset along it. Cut planes are perpendicular
   * to this axis; the camera's sign along it picks the near side.
   */
  lateral: { axis: [number, number, number]; midline: number }
  /**
   * Parts that are normally covered: when one is selected in explore mode the
   * model holds this action frozen at this time so the part can be seen.
   */
  revealPoses?: Record<string, ModelPose>
  /**
   * DEV ONLY, per content path. Used when content/<path>.json does not exist
   * or is invalid. Dev server only (dropped from production builds).
   */
  devFixtures?: Record<string, unknown>
  /** System simulations (the "แสดงระบบ" checkboxes): simulated systems, camera presets, heart and breathing setup. */
  simulation?: SimulationDef
  /**
   * DEV ONLY. Rendered when the model file is not there yet, or with
   * ?model=placeholder in the URL. Not part of production builds.
   */
  DevPlaceholder?: ComponentType<ModelComponentProps> | LazyExoticComponent<ComponentType<ModelComponentProps>>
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
    key: 'tilapia/anatomy',
    groupId: 'fish',
    animalId: 'tilapia',
    systemId: 'anatomy',
    contentPaths: ['tilapia/external', 'tilapia/internal'],
    contentFallback: TILAPIA_FALLBACK,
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
      // specs/tilapia-internal.md section 2
      'skull',
      'vertebral_column',
      'ribs',
      'fin_rays',
      'fin_supports',
      'pectoral_girdle',
      'pelvic_girdle',
      'myomeres',
      'red_muscle',
      'brain',
      'spinal_cord',
      'sinus_venosus',
      'atrium',
      'ventricle',
      'bulbus_arteriosus',
      'esophagus',
      'stomach',
      'intestine',
      'liver',
      'gallbladder',
      'spleen',
      'swim_bladder',
      'kidney',
      'urinary_bladder',
      'gonad',
    ],
    // Head points +X; look at the fish's left side (-Z) so the head is on screen left.
    view: { from: [0.32, 0.22, -1], halfWidth: 0.64, halfHeight: 0.38 },
    // glTF Z = Blender -Y: *_l objects sit at -Z, *_r at +Z (checked in tilapia.glb).
    lateral: { axis: [0, 0, 1], midline: 0 },
    revealPoses: { gill: { action: 'breathe', time: TILAPIA_BREATHE_OPERCULUM_OPEN_TIME } },
    simulation: {
      systems: [
        // Spec section 5: blood particles and the heartbeat / water particles and breathing.
        { id: 'circulatory', contentPath: 'tilapia/systems/circulatory', actions: ['heartbeat'] },
        { id: 'respiratory', contentPath: 'tilapia/systems/respiratory', actions: ['breathe'] },
        // specs/tilapia-systems-digestive.md: food particles and peristalsis; feed plays when a step asks for it.
        { id: 'digestive', contentPath: 'tilapia/systems/digestive' },
      ],
      devFixtures: import.meta.env.DEV
        ? { 'tilapia/systems/circulatory': tilapiaCirculatoryFixture, 'tilapia/systems/respiratory': tilapiaRespiratoryFixture }
        : undefined,
      // specs/tilapia-systems-circ-resp.md section 1
      expectedPartIds: [
        'ventral_aorta',
        'afferent_branchial',
        'efferent_branchial',
        'dorsal_aorta',
        'cardinal_veins',
        'hepatic_portal_vein',
        'hepatic_vein',
        'buccal_cavity',
        'opercular_cavity',
        'gill_arches',
        // specs/tilapia-systems-digestive.md section 1
        'pharyngeal_jaws',
        'gill_rakers',
        'bile_duct',
      ],
      // World space of tilapia.glb: head +X (snout at 0.5), up +Y, left side -Z. Heart near (0.28, -0.09, 0), gills near (0.27, 0, +-0.045).
      cameraPresets: {
        side: { from: [0.32, 0.22, -1], target: [0, 0, 0], zoom: 1 },
        ventral: { from: [0.25, -1, -0.45], target: [0.25, -0.07, 0], zoom: 0.5 },
        head: { from: [0.55, 0.18, -1], target: [0.3, -0.01, 0], zoom: 0.55 },
        gills: { from: [0.15, 0.08, -1], target: [0.27, -0.02, -0.02], zoom: 0.42 },
        top: { from: [0.06, 1, -0.22], target: [0.02, 0, 0], zoom: 0.95 },
        // Body cavity from the left, closer in: oesophagus to vent (gut about x 0 .. 0.26, y -0.12 .. 0.04).
        gut: { from: [0.1, 0.12, -1], target: [0.11, -0.05, 0], zoom: 0.55 },
      },
      overlayAnimations: ['heartbeat'],
      // Order from specs/tilapia-anatomy-reference.md I-5 and C-4: 1.0 s loop (60 beats per minute).
      heart: {
        action: 'heartbeat',
        period: 1,
        // Timing and size from specs/tilapia-anatomy-reference.md C-4 (sinus venosus a little exaggerated).
        chambers: [
          { id: 'sinus_venosus', start: 0.0, peak: 0.08, end: 0.2, scale: 0.9 },
          { id: 'atrium', start: 0.06, peak: 0.2, end: 0.4, scale: 0.74 },
          { id: 'ventricle', start: 0.28, peak: 0.47, end: 0.7, scale: 0.82 },
          { id: 'bulbus_arteriosus', start: 0.3, peak: 0.48, end: 1.0, scale: 1.16 },
        ],
      },
      breathe: {
        action: 'breathe',
        mouthBones: ['b_jaw'],
        operculumBones: ['b_operc_l', 'b_operc_r'],
        // swim and hover also key these, so breathe is layered on them while the fish swims (QA S-11).
        layerBones: ['b_jaw', 'b_operc_l', 'b_operc_r', 'b_operc_half_l', 'b_operc_half_r'],
      },
      // water_l in reference C-3: the gill slit (NN 12) is at 0.69 of the length, the opercular cavity (NN 14) at 0.77.
      waterZones: { gills: 0.69, cavity: 0.77 },
      gut: { system: 'digestive', parts: ['esophagus', 'stomach', 'intestine'] },
      feed: { action: 'feed' },
      anchorExclude: { meshes: /^fin_/, bones: ['b_pect_l', 'b_pect_r', 'b_pelv_l', 'b_pelv_r'] },
      // tilapia.glb has every path_<id>_<NN>; the stand-ins are a dev-only fallback (dropped from production builds).
      fallbackPaths: import.meta.env.DEV ? TILAPIA_FALLBACK_PATHS : undefined,
    },
    devFixtures: import.meta.env.DEV ? { 'tilapia/external': tilapiaExternalFixture, 'tilapia/internal': tilapiaInternalFixture } : undefined,
    DevPlaceholder: import.meta.env.DEV ? lazy(() => import('./dev/PlaceholderFish')) : undefined,
  },
]

export const DEFAULT_LESSON = LESSONS[0]

/** Old URLs (before external and internal were merged into one view). */
const ALIASES: Record<string, string> = { 'tilapia/external': 'tilapia/anatomy', 'tilapia/internal': 'tilapia/anatomy' }

export function findLesson(key: string | null | undefined): LessonDef {
  const k = key ? (ALIASES[key] ?? key) : key
  return LESSONS.find((l) => l.key === k) ?? DEFAULT_LESSON
}

export function lessonsInGroup(groupId: string) {
  return LESSONS.filter((l) => l.groupId === groupId)
}
