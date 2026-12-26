import { tr } from '../../i18n'
export default function Findings({ findings }) {
  if (!findings.length) return <p>{tr('No matching signals.')}</p>
  return (
    <dl>
      {findings.map((f) => (
        <div key={f.id}>
          <dt>
            {tr(f.title)} (+{tr(f.weight)})
          </dt>
          <dd>{tr(f.detail)}</dd>
        </div>
      ))}
    </dl>
  )
}
