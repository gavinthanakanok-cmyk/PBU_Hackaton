/**
 * Flow colours, defined once: particles, the oxygen legend and the
 * countercurrent inset all read these (sRGB hex).
 */
import { Color } from 'three'

/** Blood low in oxygen: dark purplish red. */
export const BLOOD_DEOXY = '#5b2a6e'
/** Blood rich in oxygen: bright red. */
export const BLOOD_OXY = '#ff2a2a'
/** Water particles: pale blue, drawn translucent. */
export const WATER = '#9fe3ff'
export const WATER_OPACITY = 0.6

const deoxy = new Color(BLOOD_DEOXY)
const oxy = new Color(BLOOD_OXY)

/** Blood colour for an oxygen level 0..1, written into `target` (no allocation). */
export function o2Color(o2: number, target: Color): Color {
  return target.lerpColors(deoxy, oxy, Math.min(1, Math.max(0, o2)))
}

/** CSS colour for an oxygen level (UI only). */
export function o2Css(o2: number): string {
  return `#${o2Color(o2, new Color()).getHexString()}`
}
