import { useEffect, useRef } from 'react'

// Parametric chain links. Sort the mesh by depth so the two bands weave through each other.
function draw(canvas, light) {
  const ctx = canvas.getContext('2d')
  const tau = Math.PI * 2
  const cells = []
  const compact = canvas.clientWidth < 200
  const rings = compact ? 52 : 140,
    sides = compact ? 14 : 36
  function point(link, i, j) {
    const u = (tau * i) / rings,
      v = (tau * j) / sides
    const r = 21
    const x = (link ? 57 : -57) + (82 + r * Math.cos(v)) * Math.cos(u)
    const b = (52 + r * Math.cos(v)) * Math.sin(u)
    const c = r * Math.sin(v)
    const angle = link ? 0.79 : -0.79
    const y = b * Math.cos(angle) - c * Math.sin(angle)
    const z = b * Math.sin(angle) + c * Math.cos(angle)
    return [220 + x * 0.976 + y * 0.218, 99 - x * 0.218 + y * 0.976, z]
  }
  for (let l = 0; l < 2; l++) {
    const lattice = Array.from({ length: rings }, (_, i) =>
      Array.from({ length: sides }, (_, j) => point(l, i, j)),
    )
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < sides; j++) {
        const a = lattice[i],
          b = lattice[(i + 1) % rings],
          k = (j + 1) % sides
        const points = [a[j], a[k], b[k], b[j]]
        cells.push({ points, z: points.reduce((n, p) => n + p[2], 0) / 4 })
      }
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.lineWidth = compact ? 1.65 : 0.62
  for (const { points, z } of cells.sort((a, b) => a.z - b.z)) {
    const depth = (z + 62) / 124
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fillStyle = light ? '#f6f7f4' : '#0e1011'
    ctx.fill()
    ctx.strokeStyle = light
      ? 'rgba(55,102,6,' + (0.13 + 0.67 * depth) + ')'
      : 'rgba(190,246,106,' + (0.13 + 0.8 * depth) + ')'
    ctx.stroke()
  }
}
export default function LinkArt({ light }) {
  const canvas = useRef(null)
  useEffect(() => {
    draw(canvas.current, light)
  }, [light])
  return (
    <div className="art" aria-hidden="true">
      <canvas ref={canvas} width={880} height={396} />
    </div>
  )
}
