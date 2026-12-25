import { useState, useMemo } from 'react'
import {
  ArrowUpRight,
  Globe2,
  Unlink2,
  Route,
  Mail,
  Gift,
  AtSign,
  Wallet,
  Package,
  BriefcaseBusiness,
  History,
  FlaskConical,
} from 'lucide-react'
import { modes } from './modes'
import { analyze } from './analysisEngine'
import RecentAnalyses from './RecentAnalyses'

const icons = {
  url: [Globe2, Unlink2, Route],
  email: [Mail, Gift, AtSign],
  sms: [Wallet, Package, BriefcaseBusiness],
}
export default function Examples({ type, choose, history, show, isPrivate }) {
  const [recent, setRecent] = useState(false)
  const samples = useMemo(
    () =>
      Object.entries(modes[type].samples)
        .slice(0, 3)
        .map(([name, text]) => ({ name, text, result: analyze(type, text) })),
    [type],
  )
  const saved = recent && !isPrivate
  return (
    <section className="samples">
      <div className="library">
        <button type="button" aria-pressed={!saved} onClick={() => setRecent(false)}>
          <FlaskConical size={17} />
          Try an example
        </button>
        {!isPrivate && (
          <button type="button" aria-pressed={saved} onClick={() => setRecent(true)}>
            <History size={17} />
            Recent scans
          </button>
        )}
      </div>
      {saved ? (
        <RecentAnalyses history={history.slice(0, 3)} show={show} />
      ) : (
        <div className="examples">
          {samples.map(({ name, text, result }, i) => {
            const Icon = icons[type][i]

            return (
              <button key={name} onClick={() => choose(text)}>
                <span className="sample-icon">
                  <Icon size={17} />
                </span>
                <span className="sample-name">{name}</span>
                <span className="preview">{text.replace(/^https?:\/\//, '')}</span>
                <span className={'risk ' + result.level}>{result.level} risk</span>
                <ArrowUpRight size={17} />
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
