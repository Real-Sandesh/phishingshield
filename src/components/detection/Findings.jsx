export default function Findings({ findings }) {
  if (!findings.length) return <p>No matching signals.</p>
  return (
    <dl>
      {findings.map((f) => (
        <div key={f.id}>
          <dt>
            {f.title} (+{f.weight})
          </dt>
          <dd>{f.detail}</dd>
        </div>
      ))}
    </dl>
  )
}
