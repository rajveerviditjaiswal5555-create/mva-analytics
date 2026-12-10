import type { NamedStat, YearPoint } from '../types'

/** Zero-dependency horizontal bars for the public landing page. */
export function MiniBars({ data, max = 8, color = 'var(--accent)' }: { data: NamedStat[]; max?: number; color?: string }) {
  const items = data.slice(0, max)
  const peak = Math.max(1, ...items.map(i => i.students))
  return (
    <div className="mini-bars">
      {items.map((item, i) => (
        <div className="mini-row" key={item.name} style={{ animationDelay: `${i * 40}ms` }}>
          <span className="mini-name" title={item.name}>{item.name}</span>
          <span className="mini-track"><i style={{ width: `${(item.students / peak) * 100}%`, background: color }} /></span>
          <b className="mini-value">{item.students.toLocaleString('en-IN')}</b>
        </div>
      ))}
    </div>
  )
}

/** Lightweight SVG trend with gradient fill — no chart library. */
export function MiniTrend({ data }: { data: YearPoint[] }) {
  if (!data.length) return <div className="mini-empty">No yearly data available</div>
  const peak = Math.max(1, ...data.map(d => d.students))
  const min = Math.min(...data.map(d => d.students))
  const span = Math.max(1, peak - min)
  const points = data.map((d, i) => ({
    x: (i / Math.max(1, data.length - 1)) * 100,
    y: 96 - ((d.students - min) / span) * 78,
  }))
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const area = `${line} L100,100 L0,100 Z`
  return (
    <div className="mini-trend">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="miniTrendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E39A63" stopOpacity=".35" />
            <stop offset="100%" stopColor="#E39A63" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#miniTrendFill)" />
        <path className="mini-trend-line" d={line} fill="none" stroke="#B87333" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mini-trend-years">
        {data.map(d => <span key={d.year}>{d.year}</span>)}
      </div>
    </div>
  )
}
