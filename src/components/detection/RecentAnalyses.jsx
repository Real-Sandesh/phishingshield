import { tr } from '../../i18n'
import { ArrowUpRight } from 'lucide-react'
import { labels } from './riskSummary'
import { modes } from './modes'
export default function RecentAnalyses({ history, show }) {
  if (!history.length)
    return (
      <p className="empty">
        {tr('No saved reports yet. Run a local scan with private mode off to save one.')}
      </p>
    )
  return (
    <>
      <div className="examples">
        {history.map((item) => {
          const Icon = modes[item.type].Icon
          return (
            <button key={item.time} className="history-item" onClick={() => show(item)}>
              <span className="sample-icon">
                <Icon size={17} />
              </span>
              <span className="sample-name">
                {tr(labels[item.type])} · {item.score}/100
              </span>
              <span className="preview">
                {tr(item.findings[0]?.title || 'No indicators')} ·{' '}
                {tr(new Date(item.time).toLocaleString())}
              </span>
              <span className={'risk ' + item.level}>
                {tr(item.level)} {tr('risk')}
              </span>
              <ArrowUpRight size={17} />
            </button>
          )
        })}
      </div>
    </>
  )
}
