import AddressComparison from './AddressComparison'
import { Link } from 'react-router-dom'
import { CircleCheck, CircleAlert, ArrowRight, BookOpen } from 'lucide-react'
import { tr } from '../i18n'
import { scenarios, assess } from './scenarios'

export default function Report({ run, address, start, reset }) {
  const { scenario, decision } = run
  const item = scenarios[scenario]
  const correct = assess(scenario, decision)
  if (correct === null)
    return (
      <div className="sim-wait">
        <h3>{tr('Simulation stopped')}</h3>
        <p>{tr('This round did not affect your score.')}</p>
        <button className="secondary" onClick={reset}>
          {tr('Back to setup')}
        </button>
      </div>
    )
  const Icon = correct ? CircleCheck : CircleAlert
  const lesson = item.routine
    ? 'safe-browsing'
    : scenario === 'verify'
      ? 'fake-websites'
      : 'social-engineering'
  return (
    <div className="sim-round" role="status">
      <h3 className={correct ? 'success' : 'warn'}>
        <Icon size={20} />
        {tr(correct ? 'Correct decision' : 'Review your decision')}
      </h3>
      <p>
        {tr(item.routine ? 'This was a routine notice.' : 'This was a phishing attempt.')}{' '}
        {tr(item.label)}
      </p>
      <AddressComparison address={address} />
      <ul>
        {item.flags.map((flag) => (
          <li key={flag}>{tr(flag)}</li>
        ))}
      </ul>
      <div className="sim-choices">
        <Link className="inline" to={'/academy/lessons/' + lesson}>
          <BookOpen size={16} />
          {tr('Review lesson')}
        </Link>
        <button className="primary" onClick={start}>
          {tr('Next round')}
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  )
}
