import { useState } from 'react'
import { ArrowUpRight, Trash2 } from 'lucide-react'
import { labels } from './analysisEngine'
import { modes } from './modes'
export default function RecentAnalyses({ history, show, clear = null }) {
  const [filter, setFilter] = useState('')
  const [risk, setRisk] = useState('')
  const [confirm, setConfirm] = useState(false)
  const rows = history.filter((r) => (!filter || r.type === filter) && (!risk || risk === r.level))
  if (!history.length)
    return (
      <p className="empty">No saved reports yet. Run a local scan with private mode off to save one.</p>
    )
  return (
    <>
      {clear && (
        <div className="filters">
          <select aria-label="Format" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All formats</option>
            {Object.entries(labels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select aria-label="Risk" value={risk} onChange={(e) => setRisk(e.target.value)}>
            <option value="">All risks</option>
            {['High', 'Medium', 'Low'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <button className="quiet" onClick={() => setConfirm(true)}>
            <Trash2 size={15} />
            Clear history
          </button>
        </div>
      )}
      {confirm && (
        <div className="actions">
          <button onClick={clear}>Delete all reports</button>
          <button onClick={() => setConfirm(false)}>Cancel</button>
        </div>
      )}
      {!rows.length && <p className="empty">No matching reports.</p>}
      <div className="examples">
        {rows.map((item) => {
          const Icon = modes[item.type].Icon
          return (
            <button key={item.time} className="history-item" onClick={() => show(item)}>
              <span className="sample-icon">
                <Icon size={17} />
              </span>
              <span className="sample-name">
                {labels[item.type]} · {item.score}/100
              </span>
              <span className="preview">
                {item.findings[0]?.title || 'No indicators'} · {new Date(item.time).toLocaleString()}
              </span>
              <span className={'risk ' + item.level}>{item.level} risk</span>
              <ArrowUpRight size={17} />
            </button>
          )
        })}
      </div>
    </>
  )
}
