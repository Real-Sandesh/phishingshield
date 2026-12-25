// A static contour drawing. It carries no scan or traffic data.
const lines = Array.from({ length: 32 }, (_, i) => {
  const t = i / 31
  return (
    'M0 ' +
    (48 + t * 61) +
    ' C96 ' +
    (170 - t * 126) +
    ' 137 ' +
    (-32 + t * 94) +
    ' 240 ' +
    (55 + t * 40) +
    ' S365 ' +
    (161 - 175 * t) +
    ' 476 ' +
    (42 + t * 68) +
    ' S592 ' +
    (45 + t * 66) +
    ' 655 53'
  )
})
export default function Illustration() {
  return (
    <svg viewBox="0 -26 650 202" className="contours" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <linearGradient id="trace">
          <stop stopColor="#3B82F6" stopOpacity="0" />
          <stop offset=".4" stopColor="#3B82F6" />
          <stop offset=".7" stopColor="#22D3EE" />
          <stop offset="1" stopColor="#3B82F6" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g stroke="url(#trace)" strokeWidth=".85" fill="none">
        {lines.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  )
}
