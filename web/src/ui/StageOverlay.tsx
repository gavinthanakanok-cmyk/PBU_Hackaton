import { th } from '../i18n/th'
import { IconPause, IconPlay, IconReset, IconTag } from './icons'

const SPEEDS = [0.25, 0.5, 1, 1.5]

export default function StageOverlay({
  showLabelsToggle,
  labelsOn,
  onLabels,
  onReset,
  playback,
  devModel,
  devContent,
}: {
  showLabelsToggle: boolean
  labelsOn: boolean
  onLabels: (on: boolean) => void
  onReset: () => void
  playback: null | { paused: boolean; speed: number; onPaused: (p: boolean) => void; onSpeed: (s: number) => void; disabled: boolean }
  devModel: boolean
  devContent: boolean
}) {
  return (
    <>
      {(devModel || devContent) && (
        <div className="dev-badges" role="note">
          {devModel && <span className="badge badge--dev">{th.stage.placeholderModel}</span>}
          {devContent && <span className="badge badge--dev">{th.stage.placeholderContent}</span>}
        </div>
      )}
      <div className="stage-tools">
        {showLabelsToggle && (
          <button type="button" className={labelsOn ? 'tool-btn is-on' : 'tool-btn'} aria-pressed={labelsOn} onClick={() => onLabels(!labelsOn)}>
            <IconTag />
            <span className="tool-btn__text">{labelsOn ? th.stage.labelsOn : th.stage.labelsOff}</span>
          </button>
        )}
        <button type="button" className="tool-btn" onClick={onReset} aria-label={th.stage.resetView} title={th.stage.resetView}>
          <IconReset />
        </button>
      </div>
      {playback && (
        <div className="playback" role="group" aria-label={th.animate.speed}>
          <button
            type="button"
            className="play-btn"
            disabled={playback.disabled}
            onClick={() => playback.onPaused(!playback.paused)}
            aria-label={playback.paused ? th.animate.play : th.animate.pause}
          >
            {playback.paused ? <IconPlay /> : <IconPause />}
          </button>
          <div className="speed" role="radiogroup" aria-label={th.animate.speed}>
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={playback.speed === s}
                disabled={playback.disabled}
                className={playback.speed === s ? 'speed__btn is-on' : 'speed__btn'}
                onClick={() => playback.onSpeed(s)}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="gesture-hint" aria-hidden="true">
        {th.stage.gestureHint}
      </p>
    </>
  )
}
