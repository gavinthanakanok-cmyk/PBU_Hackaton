/**
 * Gut length close-up (digestive spec section 4): for the animal and a
 * carnivore example, a bar for the body length and one for the gut length,
 * both drawn to the same scale. Ratios and names come from the content file.
 */
import { useId } from 'react'
import type { GutLengthInset as GutData } from '../content/systemTypes'
import { th } from '../i18n/th'
import { FOOD_CHYME, FOOD_WASTE } from '../systems/colors'

const W = 260
const LX = 8
const BX = 8
const BW = 244
const ROW = 88
const BAR = 10

interface Row {
  name_th: string
  name_en: string
  ratio: number
  color: string
}

const fmt = (r: number) => (Math.round(r * 10) / 10).toLocaleString('th-TH')

export default function GutLengthInset({ data, animal, className = '' }: { data: GutData | null | undefined; animal: { name_th: string; name_en: string }; className?: string }) {
  const gid = useId().replace(/:/g, '')
  const t = th.systems.gutInset
  if (!data) return null
  const rows: Row[] = [{ ...animal, ratio: data.tilapia_ratio, color: FOOD_CHYME }]
  if (data.carnivore_example) rows.push({ ...data.carnivore_example, color: FOOD_WASTE })
  const max = Math.max(1, ...rows.map((r) => r.ratio))
  const k = BW / max
  const H = 22 + rows.length * ROW + 16
  return (
    <figure className={`cc-inset gut-inset ${className}`} aria-labelledby={`${gid}-cap`}>
      <figcaption id={`${gid}-cap`} className="cc-inset__title">
        {t.title} <span className="en">{t.titleEn}</span>
      </figcaption>
      <svg className="cc-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={rows.map((r) => `${r.name_th}: ${t.times(fmt(r.ratio))}`).join(', ')}>
        <g className="cc-txt">
          <rect x={LX} y={4} width={12} height={8} rx={2} fill="#9aa4ad" />
          <text x={LX + 16} y={12} className="gut-txt--small">
            {t.body}
          </text>
          <rect x={LX + 110} y={4} width={12} height={8} rx={2} fill={FOOD_CHYME} />
          <text x={LX + 126} y={12} className="gut-txt--small">
            {t.gut}
          </text>
        </g>
        {rows.map((r, i) => {
          const y = 22 + i * ROW
          return (
            <g key={i}>
              <text x={LX} y={y + 13} className="cc-txt gut-txt--name">
                {r.name_th}
              </text>
              <text x={LX} y={y + 27} className="gut-txt--en">
                {r.name_en}
              </text>
              <rect x={BX} y={y + 33} width={k} height={BAR} rx={3} fill="#9aa4ad" />
              <rect x={BX} y={y + 47} width={Math.max(2, r.ratio * k)} height={BAR} rx={3} fill={r.color} />
              <text x={BX} y={y + 72} className="cc-txt">
                {t.times(fmt(r.ratio))}
              </text>
            </g>
          )
        })}
      </svg>
      {(data.note_th || data.note_en) && (
        <p className="cc-inset__note" lang="th">
          {data.note_th} {data.note_en && <span className="en">{data.note_en}</span>}
        </p>
      )}
    </figure>
  )
}
