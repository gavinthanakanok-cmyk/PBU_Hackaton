/**
 * Flow colours, defined once: particles, the oxygen legend and the
 * countercurrent inset all read these (sRGB hex).
 */
import { Color } from 'three'

/** Blood low in oxygen: dark purplish red. */
export const BLOOD_DEOXY = '#5b2a6e'
/** Blood rich in oxygen: bright red. */
export const BLOOD_OXY = '#ff2a2a'
/** Water particles: pale blue, drawn translucent (fresh water, oxygen 1.0). */
export const WATER = '#9fe3ff'
/** Water that has given its oxygen to the gills (oxygen about 0.15): a greyer blue, a subtle shift. */
export const WATER_DEPLETED = '#8aa3b4'
/** Oxygen of water that has passed the gills (spec section 4: 1.0 fresh, 0.15 depleted). */
const WATER_O2_LOW = 0.15
export const WATER_OPACITY = 0.6

const deoxy = new Color(BLOOD_DEOXY)
const oxy = new Color(BLOOD_OXY)
const waterFresh = new Color(WATER)
const waterDepleted = new Color(WATER_DEPLETED)

/** Blood colour for an oxygen level 0..1, written into `target` (no allocation). */
export function o2Color(o2: number, target: Color): Color {
  return target.lerpColors(deoxy, oxy, Math.min(1, Math.max(0, o2)))
}

/** Water colour for an oxygen level (1 fresh .. 0.15 depleted), written into `target` (no allocation). */
export function waterColor(o2: number, target: Color): Color {
  const k = (o2 - WATER_O2_LOW) / (1 - WATER_O2_LOW)
  return target.lerpColors(waterDepleted, waterFresh, Math.min(1, Math.max(0, k)))
}

/** CSS colour for an oxygen level (UI only). */
export function o2Css(o2: number): string {
  return `#${o2Color(o2, new Color()).getHexString()}`
}

/** Food along the gut (digestive spec section 4): algae green, light brown chyme, dark brown faeces. */
export const FOOD_FRESH = '#4caf3a'
export const FOOD_CHYME = '#c9a36b'
export const FOOD_WASTE = '#5a3a1e'
/** Bile: bright yellowish green, set apart from the leaf green of fresh food and the darker green gallbladder (QA D-6). */
export const BILE = '#e4f21e'

const foodFresh = new Color(FOOD_FRESH)
const foodChyme = new Color(FOOD_CHYME)
const foodWaste = new Color(FOOD_WASTE)

/** Food colour for a digestion stage 0..1 (0 food, 0.5 chyme, 1 faeces), written into `target` (no allocation). */
export function foodColor(stage: number, target: Color): Color {
  const s = Math.min(1, Math.max(0, stage))
  return s < 0.5 ? target.lerpColors(foodFresh, foodChyme, s * 2) : target.lerpColors(foodChyme, foodWaste, (s - 0.5) * 2)
}
