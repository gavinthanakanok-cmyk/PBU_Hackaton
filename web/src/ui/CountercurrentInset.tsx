/**
 * Countercurrent close-up, drawn in SVG: one gill lamella with water flowing
 * one way over it and blood the other way inside it, plus oxygen curves along
 * its length. Upper level can switch to concurrent flow to compare. The curves
 * are a simple exchanger model for teaching, not measured values.
 */
import { useId, useMemo, useState } from 'react'
import { th } from '../i18n/th'
import { BLOOD_DEOXY, BLOOD_OXY, o2Css, WATER } from '../systems/colors'

const W = 260
const N = 24
/** Graph area. */
const GX = 34
const GW = 214
const GY = 112
const GH = 64

/** O2 (0..1) of water and blood at points 0..1 along the lamella, water entering at x = 0. */
function profile(counter: boolean) {
  const water: number[] = []
  const blood: number[] = []
  for (let i = 0; i <= N; i++) {
    const x = i / N
    if (counter) {
      // A gap all along the lamella: water gives up about 85 % of its oxygen and blood
      // leaves (at x = 0) at about 85 %, close to the incoming water (content: more than 80 %).
      water.push(1 - 0.85 * x)
      blood.push(0.85 - 0.75 * x)
    } else {
      // Same direction: the two meet at about 50 % and exchange stops (content: about 50 % at most).
      const k = 1 - Math.exp(-5 * x)
      water.push(1 - 0.5 * k)
      blood.push(0.1 + 0.4 * k)
    }
  }
  return { water, blood }
}

const line = (vals: number[]) => vals.map((v, i) => `${(GX + (i / N) * GW).toFixed(1)},${(GY + GH - v * GH).toFixed(1)}`).join(' ')

export default function CountercurrentInset({ allowCompare, className = '' }: { allowCompare: boolean; className?: string }) {
  const [counter, setCounter] = useState(true)
  const isCounter = counter || !allowCompare
  const p = useMemo(() => profile(isCounter), [isCounter])
  const gid = useId().replace(/:/g, '')
  const bloodOut = isCounter ? p.blood[0] : p.blood[N]
  const dots = Array.from({ length: 6 }, (_, i) => i)

  return (
    <figure className={`cc-inset ${className}`} aria-labelledby={`${gid}-cap`}>
      <figcaption id={`${gid}-cap`} className="cc-inset__title">
        {th.systems.inset.title} <span className="en">{th.systems.inset.titleEn}</span>
      </figcaption>
      {allowCompare && (
        <div className="cc-inset__toggle" role="radiogroup" aria-label={th.systems.inset.compare}>
          {[true, false].map((v) => (
            <button key={String(v)} type="button" role="radio" aria-checked={counter === v} className={counter === v ? 'chip is-on' : 'chip'} onClick={() => setCounter(v)}>
              {v ? th.systems.inset.countercurrent : th.systems.inset.concurrent}
            </button>
          ))}
        </div>
      )}
      <svg viewBox={`0 -10 ${W} 212`} className={isCounter ? 'cc-svg is-counter' : 'cc-svg is-concurrent'} role="img" aria-label={isCounter ? th.systems.inset.countercurrent : th.systems.inset.concurrent}>
        <defs>
          <linearGradient id={`${gid}-blood`} x1={isCounter ? '1' : '0'} x2={isCounter ? '0' : '1'} y1="0" y2="0">
            <stop offset="0" stopColor={BLOOD_DEOXY} />
            <stop offset="1" stopColor={o2Css(bloodOut)} />
          </linearGradient>
        </defs>
        {/* water channel */}
        <rect x="10" y="10" width="240" height="26" rx="6" fill={WATER} opacity="0.35" />
        <text x="250" y="7" textAnchor="end" className="cc-txt cc-txt--small cc-txt--water">
          {th.systems.inset.water} →
        </text>
        {dots.map((i) => (
          <circle key={`w${i}`} className="cc-dot cc-dot--water" r="3.2" cy="23" fill={WATER} style={{ animationDelay: `${-i * 0.5}s` }} />
        ))}
        {/* lamella with blood inside */}
        <rect x="10" y="44" width="240" height="30" rx="10" fill={`url(#${gid}-blood)`} />
        <text x="14" y="88" className="cc-txt">
          {th.systems.inset.lamella}
        </text>
        <text x="250" y="88" textAnchor="end" className="cc-txt cc-txt--small cc-txt--blood">
          {isCounter ? `← ${th.systems.inset.blood}` : `${th.systems.inset.blood} →`}
        </text>
        {dots.map((i) => (
          <circle
            key={`b${i}`}
            className={isCounter ? 'cc-dot cc-dot--blood-rev' : 'cc-dot cc-dot--blood'}
            r="3.4"
            cy="59"
            style={{ animationDelay: `${-i * 0.5}s` }}
          />
        ))}
        {/* graph */}
        <line x1={GX} y1={GY} x2={GX} y2={GY + GH} className="cc-axis" />
        <line x1={GX} y1={GY + GH} x2={GX + GW} y2={GY + GH} className="cc-axis" />
        <text x={GX - 10} y={GY + GH / 2} textAnchor="middle" className="cc-txt cc-txt--small" transform={`rotate(-90 ${GX - 10} ${GY + GH / 2})`}>
          {th.systems.inset.o2}
        </text>
        <text x={GX + GW} y={GY + GH + 16} textAnchor="end" className="cc-txt cc-txt--small">
          {th.systems.inset.along}
        </text>
        <polyline points={line(p.water)} className="cc-line" stroke="#3aa6d0" />
        <polyline points={line(p.blood)} className="cc-line" stroke={BLOOD_OXY} />
        <text x={GX + GW * 0.62} y={GY + GH - p.water[Math.round(N * 0.62)] * GH - 4} className="cc-txt cc-txt--small cc-txt--water">
          {th.systems.inset.water}
        </text>
        <text x={GX + GW * 0.3} y={GY + GH - p.blood[Math.round(N * 0.3)] * GH + 12} className="cc-txt cc-txt--small cc-txt--blood">
          {th.systems.inset.blood}
        </text>
        <circle cx={isCounter ? GX : GX + GW} cy={GY + GH - bloodOut * GH} r="4" fill={o2Css(bloodOut)} stroke="#fff" />
        <text x={GX + GW / 2} y={GY - 8} textAnchor="middle" className="cc-txt cc-txt--small">
          {th.systems.inset.bloodLeaves}: {Math.round(bloodOut * 100)}%
        </text>
      </svg>
      <p className="cc-inset__note">{th.systems.inset.schematic}</p>
    </figure>
  )
}
