import { Play, Square, RotateCcw, SlidersHorizontal, Shuffle } from 'lucide-react'
import { tr } from '../i18n'
import { platforms, scenarios } from './scenarios'

export default function ControlPanel({ config, setConfig, phase, start, stop, reset, startButton }) {
  const active = phase === 'running'
  function select(key, label, options) {
    return (
      <label>
        {tr(label)}
        <select
          value={config[key]}
          disabled={active}
          onChange={(e) => {
            setConfig({ ...config, [key]: e.target.value })
            if (phase === 'ended') reset()
          }}
        >
          {Object.entries(options).map(([id, o]) => (
            <option key={id} value={id}>
              {o.service ? o.service + ' · ' : ''}
              {tr(o.label)}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <section className="sim-box sim-setup">
      <h2>
        <SlidersHorizontal size={18} />
        {tr('Control panel')}
      </h2>
      {select('platform', 'Platform', platforms)}
      {select('scenario', 'Scenario', { mixed: { label: 'Surprise me' }, ...scenarios })}
      <p>
        {config.scenario === 'mixed' ? (
          <>
            <Shuffle size={15} />
            {tr('Includes both phishing and routine messages.')}
          </>
        ) : (
          tr('Review this scenario at your own pace.')
        )}
      </p>
      <div className="sim-controls">
        {active ? (
          <button className="secondary" onClick={stop}>
            <Square size={15} />
            {tr('Stop')}
          </button>
        ) : (
          <button ref={startButton} className="primary" onClick={start}>
            <Play size={15} />
            {tr(phase === 'ended' ? 'Play again' : 'Start simulation')}
          </button>
        )}
        <button
          className="secondary"
          disabled={phase === 'idle' && config.platform === 'instagram' && config.scenario === 'mixed'}
          onClick={() => {
            setConfig({ platform: 'instagram', scenario: 'mixed' })
            reset()
          }}
          aria-label={tr('Reset simulation')}
          title={tr('Reset simulation')}
        >
          <RotateCcw size={17} />
        </button>
      </div>
    </section>
  )
}
