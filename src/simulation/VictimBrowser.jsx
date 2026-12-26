import AddressComparison from './AddressComparison'
import { useState } from 'react'
import {
  Monitor,
  Globe,
  Mail,
  ShieldQuestion,
  Search,
  Flag,
  Check,
  Aperture,
  Users,
  Music2,
  Ghost,
  PanelsTopLeft,
} from 'lucide-react'
import { tr } from '../i18n'
import { platforms, scenarios, addresses } from './scenarios'
import Report from './Report'
const icons = {
  instagram: Aperture,
  facebook: Users,
  tiktok: Music2,
  snapchat: Ghost,
  microsoft: PanelsTopLeft,
}

export default function VictimBrowser({ platform, run, finish, inspect, screen, start, reset }) {
  const [open, setOpen] = useState(false)
  const { phase, scenario } = run
  const Icon = icons[platform]
  const address = scenario && addresses(platform, scenario)
  const status = {
    idle: 'Ready',
    running: 'In progress',
    ended: run.decision === 'stopped' ? 'Stopped' : 'Complete',
  }
  return (
    <section ref={screen} className="sim-box sim-window" tabIndex={-1} aria-labelledby="sim-title">
      <div className="sim-bar">
        <h2 id="sim-title">
          <Monitor size={18} />
          {tr(phase === 'ended' ? 'Round report' : 'Training browser')}
        </h2>
        <span className={'sim-state ' + phase}>{tr(status[phase])}</span>
      </div>
      {phase === 'idle' ? (
        <div className="sim-wait">
          <div className="sim-art" aria-hidden="true">
            <div>
              <Mail size={60} />
              <ShieldQuestion size={37} />
            </div>
          </div>
          <h3>{tr('Can you spot the warning signs?')}</h3>
          <p>
            {tr('Start a round to inspect a sample message. Compare the address before you decide.')}
          </p>
        </div>
      ) : phase === 'ended' ? (
        <Report {...{ run, address, start, reset }} />
      ) : (
        <div className="sim-round">
          <div className="sim-address">
            <Globe size={16} />
            <bdi>{address.shown}</bdi>
          </div>
          <div className="sim-message">
            <div className={'sim-icon ' + platform}>
              <Icon size={22} />
            </div>
            <div>
              <h3>{platforms[platform].service}</h3>
              <p>{tr(scenarios[scenario].text)}</p>
            </div>
          </div>
          <button
            className="inline"
            aria-expanded={open}
            onClick={() => {
              inspect()
              setOpen(!open)
            }}
          >
            <Search size={16} />
            {tr(open ? 'Hide comparison' : 'Compare address')}
          </button>
          {open && <AddressComparison address={address} />}
          <div className="sim-choices">
            <button className="secondary" onClick={() => finish('reported')}>
              <Flag size={16} />
              {tr('Report phishing')}
            </button>
            <button className="secondary" onClick={() => finish('routine')}>
              <Check size={17} />
              {tr('Looks routine')}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
