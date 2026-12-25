import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react'
import { disclaimer } from './detection/analysisEngine'
export default function RiskResultsDisplay({ riskLevel, score }) {
  const Icon = { low: CheckCircle2, medium: AlertCircle, high: XCircle }[riskLevel]
  if (
    !['low', 'medium', 'high'].includes(riskLevel) ||
    !Number.isFinite(score) ||
    score < 0 ||
    score > 100
  )
    return <p>No report available.</p>
  return (
    <section className="sheet p-5">
      <h2 className={'flex items-center gap-2 pg-' + riskLevel}>
        <Icon />
        {riskLevel} risk · {score}/100
      </h2>
      <p>{disclaimer}</p>
    </section>
  )
}
