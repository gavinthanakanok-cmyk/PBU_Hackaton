import { th } from '../i18n/th'
import { BILE, FOOD_CHYME, FOOD_FRESH, FOOD_WASTE } from '../systems/colors'

/** Colour key for food particles along the gut (food -> digested -> faeces), and bile. */
export default function FoodLegend({ bile }: { bile: boolean }) {
  const t = th.systems.foodLegend
  return (
    <div className="o2-legend food-legend" role="note" aria-label={t.title}>
      <span className="o2-legend__title">{t.title}</span>
      <span className="o2-legend__bar" style={{ background: `linear-gradient(90deg, ${FOOD_FRESH}, ${FOOD_CHYME}, ${FOOD_WASTE})` }} aria-hidden="true" />
      <span className="o2-legend__ends food-legend__ends">
        <span>{t.food}</span>
        <span>{t.chyme}</span>
        <span>{t.waste}</span>
      </span>
      {bile && (
        <span className="o2-legend__water">
          <span className="o2-legend__key">
            <span className="o2-legend__dot" style={{ background: BILE, borderColor: '#6f7a08' }} aria-hidden="true" />
            {t.bile}
          </span>
        </span>
      )}
    </div>
  )
}
