import { th } from '../i18n/th'
import { BLOOD_DEOXY, BLOOD_OXY, WATER, WATER_DEPLETED } from '../systems/colors'

/** Colour key for the flow particles: blood low to high oxygen, and water. */
export default function O2Legend({ water }: { water: boolean }) {
  return (
    <div className="o2-legend" role="note" aria-label={th.systems.legend.title}>
      <span className="o2-legend__title">{th.systems.legend.title}</span>
      <span className="o2-legend__bar" style={{ background: `linear-gradient(90deg, ${BLOOD_DEOXY}, ${BLOOD_OXY})` }} aria-hidden="true" />
      <span className="o2-legend__ends">
        <span>{th.systems.legend.low}</span>
        <span>{th.systems.legend.high}</span>
      </span>
      {water && (
        <span className="o2-legend__water">
          <span className="o2-legend__key">
            <span className="o2-legend__dot" style={{ background: WATER }} aria-hidden="true" />
            {th.systems.legend.water}
          </span>
          <span className="o2-legend__key">
            <span className="o2-legend__dot" style={{ background: WATER_DEPLETED }} aria-hidden="true" />
            {th.systems.legend.waterUsed}
          </span>
        </span>
      )}
    </div>
  )
}
