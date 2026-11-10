import { useEffect, useRef, useState } from 'react'
import type { LayerId, LayerInfo, SystemInfoEntry } from '../content/types'
import { th } from '../i18n/th'
import type { CutMode } from '../three/layers'
import { IconClose } from './icons'

export interface LayerAvailability {
  available: boolean
  /** Why a layer cannot be switched on. */
  reason: 'noContent' | 'notInModel' | null
}

/** One row of the "แสดงระบบ" list. */
export interface SystemOption {
  info: SystemInfoEntry
  /** Has a simulation (flows, actions, steps). */
  simulated: boolean
  /** At least one of its parts can be shown. */
  available: boolean
}

export interface ViewPanelProps {
  layers: LayerInfo[]
  availability: Record<LayerId, LayerAvailability>
  visible: Record<LayerId, boolean>
  onToggleLayer: (id: LayerId) => void
  skinOpacity: number
  onSkinOpacity: (v: number) => void
  zoomFade: boolean
  onZoomFade: (on: boolean) => void
  /** At least one internal layer is on (zoom fade only works then). */
  internalOn: boolean
  cut: CutMode
  onCut: (c: CutMode) => void
  /** Every system of the animal, in content order. */
  systems: SystemOption[]
  checked: ReadonlySet<string>
  onToggleSystem: (id: string) => void
  onClearSystems: () => void
  mobile: boolean
  onClose: () => void
  /** Reports the panel's height (px) so the 3D view can frame the model above it. */
  onHeight?: (h: number) => void
}

type Tab = 'layers' | 'cut' | 'system'
const CUTS: CutMode[] = ['none', 'window', 'half']
export const SKIN_MIN = 0.06

/**
 * "ชั้นและมุมมอง" panel over the 3D stage: layer toggles, skin opacity,
 * zoom fade, cutaway and the "แสดงระบบ" checkboxes. On phones the three groups are
 * tabs so the panel stays short; on wide screens they are stacked.
 */
export default function ViewPanel(p: ViewPanelProps) {
  const [tab, setTab] = useState<Tab>('layers')
  const ref = useRef<HTMLDivElement>(null)
  const { onClose } = p

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && ref.current?.contains(document.activeElement)) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const { onHeight } = p
  useEffect(() => {
    const el = ref.current
    if (!el || !onHeight) return
    // Rounded to 24 px steps so small changes do not refit the camera.
    const ro = new ResizeObserver(() => onHeight(Math.round(el.offsetHeight / 24) * 24))
    ro.observe(el)
    return () => {
      ro.disconnect()
      onHeight(0)
    }
  }, [onHeight])

  const show = (t: Tab) => !p.mobile || tab === t

  const layersSection = (
    <section className="vp__section" aria-labelledby="vp-layers">
      <h3 className="vp__title" id="vp-layers">
        {th.view.layers} <span className="vp__en">{th.view.layersEn}</span>
      </h3>
      <div className="vp__layers">
        {p.layers.map((l) => {
          const a = p.availability[l.id]
          const on = a.available && p.visible[l.id]
          return (
            <button
              key={l.id}
              type="button"
              className={on ? `layer-btn layer-btn--${l.id} is-on` : `layer-btn layer-btn--${l.id}`}
              aria-pressed={on}
              disabled={!a.available}
              onClick={() => p.onToggleLayer(l.id)}
            >
              <span className="layer-btn__dot" aria-hidden="true" />
              <span className="layer-btn__th">{l.name_th}</span>
              <span className="layer-btn__en">
                {a.reason === 'notInModel' ? th.view.layerNotInModel : a.reason === 'noContent' ? th.view.layerNoContent : l.name_en}
              </span>
            </button>
          )
        })}
      </div>
      <label className={p.visible.skin ? 'vp__range' : 'vp__range is-disabled'}>
        <span className="vp__label">
          {th.view.skinOpacity}
          <output className="vp__value">{Math.round(p.skinOpacity * 100)}%</output>
        </span>
        <input
          type="range"
          min={SKIN_MIN}
          max={1}
          step={0.01}
          value={p.skinOpacity}
          disabled={!p.visible.skin}
          onChange={(e) => p.onSkinOpacity(Number(e.target.value))}
        />
      </label>
      <label className={p.internalOn && p.visible.skin ? 'vp__switch' : 'vp__switch is-disabled'}>
        <input type="checkbox" role="switch" checked={p.zoomFade} onChange={(e) => p.onZoomFade(e.target.checked)} />
        <span className="vp__switch-track" aria-hidden="true" />
        <span className="vp__switch-text">
          {th.view.zoomFade}
          {!p.internalOn && <span className="vp__hint">{th.view.zoomFadeHint}</span>}
        </span>
      </label>
    </section>
  )

  const cutSection = (
    <section className="vp__section" aria-labelledby="vp-cut">
      <h3 className="vp__title" id="vp-cut">
        {th.view.cutaway}
      </h3>
      <div className="vp__cuts" role="radiogroup" aria-labelledby="vp-cut">
        {CUTS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={p.cut === c}
            className={p.cut === c ? 'cut-btn is-on' : 'cut-btn'}
            onClick={() => p.onCut(c)}
          >
            <span className={`cut-btn__icon cut-btn__icon--${c}`} aria-hidden="true" />
            <span className="cut-btn__th">{th.view.cut[c].th}</span>
            <span className="cut-btn__en">{th.view.cut[c].en}</span>
          </button>
        ))}
      </div>
      {p.cut !== 'none' && <p className="vp__hint">{th.view.cutHint}</p>}
    </section>
  )

  const systemSection = (
    <section className="vp__section" aria-labelledby="vp-systems">
      <div className="vp__title-row">
        <h3 className="vp__title" id="vp-systems">
          {th.view.systems} <span className="vp__en">{th.view.systemsEn}</span>
        </h3>
        {p.checked.size > 0 && (
          <button type="button" className="vp__clear" onClick={p.onClearSystems}>
            {th.view.clearSystems}
          </button>
        )}
      </div>
      <ul className="vp__systems" aria-labelledby="vp-systems">
        {p.systems.map(({ info, simulated, available }) => {
          const on = p.checked.has(info.id)
          return (
            <li key={info.id}>
              <label className={`sys-check${on ? ' is-on' : ''}${available ? '' : ' is-disabled'}`}>
                <input type="checkbox" checked={on} disabled={!available} onChange={() => p.onToggleSystem(info.id)} />
                <span className="sys-check__box" aria-hidden="true" />
                <span className="sys-check__text">
                  <span className="sys-check__th">
                    {info.name_th}
                    {simulated && (
                      <span className="sys-check__sim" title={th.view.simBadgeLabel}>
                        <span aria-hidden="true">{th.view.simBadge}</span>
                        <span className="visually-hidden">{th.view.simBadgeLabel}</span>
                      </span>
                    )}
                  </span>
                  <span className="sys-check__en">{available ? info.name_en : th.view.systemNotInModel}</span>
                </span>
              </label>
            </li>
          )
        })}
      </ul>
      {p.systems.some((x) => x.simulated) && <p className="vp__hint">{th.view.simHint}</p>}
    </section>
  )

  return (
    <div className="view-panel" ref={ref} role="dialog" aria-label={th.view.open}>
      <div className="vp__head">
        {p.mobile ? (
          <div className="vp__tabs" role="tablist" aria-label={th.view.open}>
            {(['layers', 'system', 'cut'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                className={tab === t ? 'vp__tab is-on' : 'vp__tab'}
                onClick={() => setTab(t)}
              >
                {t === 'layers' ? th.view.tabLayers : t === 'cut' ? th.view.tabCut : th.view.tabSystem}
                {t === 'system' && p.checked.size > 0 && <span className="vp__count">{p.checked.size}</span>}
                {t === 'cut' && p.cut !== 'none' && <span className="vp__dot" aria-hidden="true" />}
              </button>
            ))}
          </div>
        ) : (
          <h2 className="vp__heading">
            {th.view.open} <span className="vp__en">{th.view.openEn}</span>
          </h2>
        )}
        <button type="button" className="icon-btn vp__close" onClick={onClose} aria-label={th.view.close}>
          <IconClose />
        </button>
      </div>
      <div className="vp__body">
        {show('layers') && layersSection}
        {show('system') && systemSection}
        {show('cut') && cutSection}
      </div>
    </div>
  )
}
