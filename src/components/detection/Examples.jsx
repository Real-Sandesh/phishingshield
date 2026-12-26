import { tr } from '../../i18n'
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
  email: [Mail, Gift, AtSign],
  sms: [Wallet, Package, BriefcaseBusiness],
}
export default function Examples({ type, choose, history, show, isPrivate }) {
  const [view, setView] = useState('')
  const samples = useMemo(
    () => {
      if (view !== 'examples') return []
      return Object.entries(modes[type].samples)
        .slice(0, icons[type]?.length)
        .map(([name, text]) => ({ name, text, result: analyze(type, text) }))
    },
    [type, view],
  )
  const saved = view === 'recent' && !isPrivate
  const examples = view === 'examples'
  return (
    <section className="samples">
      <div className="library">
        <button
          type="button"
          aria-expanded={examples}
          onClick={() => setView(examples ? '' : 'examples')}
        >
          <FlaskConical size={16} />
          {tr('Try an example')}
        </button>
        {!isPrivate && history.length > 0 && (
          <button type="button" aria-expanded={saved} onClick={() => setView(saved ? '' : 'recent')}>
            <History size={16} />
            {tr('Recent scans')}
          </button>
        )}
      </div>
      {(examples || saved) && (
        <>
          {saved ? (
            <RecentAnalyses history={history.slice(0, 3)} show={show} />
          ) : (
            <div className="examples">
              {type === 'url' && (
                <p className="sampleHint">
                  {tr('Choose a link to fill the scanner. Nothing opens. Addresses ending in .test are fictional.')}
                </p>
              )}
              {samples.map(({ name, text, result }, i) => {
                const Icon = icons[type]?.[i] ?? (
                  name === 'Redirect parameter' ? Route : name === 'URL shortener' ? Unlink2 : Globe2
                )

                return (
                  <button
                    key={name}
                    onClick={() => {
                      choose(text)
                      setView('')
                    }}
                  >
                    <span className="sample-icon">
                      <Icon size={17} />
                    </span>
                    <span className="sample-name">{tr(name)}</span>
                    <span className="preview">{text.replace(/^https?:\/\//, '')}</span>
                    <span className={'risk ' + result.level}>
                      {tr(result.level)} {tr('risk')}
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}
    </section>
  )
}
