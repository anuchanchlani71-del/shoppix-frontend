import { useEffect, useRef } from 'react'
import { animateChartBars, gsap } from '../utils/adminGsap'
import { formatCompactINR, formatINR } from '../utils/adminFormatters'

export function CategoryValuationChart({ categories = [] }) {
  const containerRef = useRef(null)
  const topCategories = categories.slice(0, 6)
  const maxVal = Math.max(
    1,
    ...topCategories.map((c) => c.inventoryValue || c.productCount || 0)
  )

  useEffect(() => {
    if (!containerRef.current || topCategories.length === 0) return undefined
    const ctx = gsap.context(() => {
      animateChartBars('.adm-bar-fill', containerRef.current)
    }, containerRef)
    return () => ctx.revert()
  }, [topCategories.length])

  if (topCategories.length === 0) {
    return (
      <div className="adm-empty-state" style={{ padding: '28px 16px' }}>
        <p>No category catalog metrics available yet.</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="adm-bar-chart">
      <div className="adm-bar-columns">
        {topCategories.map((cat) => {
          const metric = cat.inventoryValue > 0 ? cat.inventoryValue : cat.productCount
          const heightPct = Math.max(8, Math.round((metric / maxVal) * 100))
          return (
            <div
              key={cat.id}
              className="adm-bar-col"
              title={`${cat.name}: ${cat.productCount} products • ${cat.stockUnits} units • ${formatINR(cat.inventoryValue)}`}
            >
              <span className="adm-bar-value">
                {cat.inventoryValue > 0 ? formatCompactINR(cat.inventoryValue) : `${cat.productCount} items`}
              </span>
              <div className="adm-bar-track">
                <div
                  className="adm-bar-fill"
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span className="adm-bar-name">{cat.name}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function StockHealthDonut({ inStock = 0, lowStock = 0, outOfStock = 0 }) {
  const total = inStock + lowStock + outOfStock
  const radius = 62
  const circumference = 2 * Math.PI * radius

  const segments = [
    { label: 'Healthy Stock (>10)', value: inStock, color: '#2563eb' },
    { label: 'Low Stock (1–10)', value: lowStock, color: '#d97706' },
    { label: 'Out of Stock (0)', value: outOfStock, color: '#dc2626' },
  ]

  let cumulativeOffset = 0

  return (
    <div className="adm-donut-wrap">
      <div className="adm-donut-svg-box">
        <svg viewBox="0 0 160 160" width="168" height="168">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#eff6ff"
            strokeWidth="18"
          />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.value <= 0) return null
              const segLen = (seg.value / total) * circumference
              const dashArray = `${segLen} ${circumference - segLen}`
              const dashOffset = -cumulativeOffset
              cumulativeOffset += segLen
              return (
                <circle
                  key={seg.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeLinecap="butt"
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 80 80)"
                />
              )
            })}
        </svg>
        <div className="adm-donut-center">
          <strong>{total}</strong>
          <span>Products</span>
        </div>
      </div>

      <div className="adm-donut-legend">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0
          return (
            <div className="adm-legend-row" key={seg.label}>
              <span className="adm-legend-left">
                <span className="adm-legend-dot" style={{ background: seg.color }} />
                {seg.label}
              </span>
              <strong style={{ fontSize: 13 }}>
                {seg.value} <small style={{ color: '#64748b', fontWeight: 600 }}>({pct}%)</small>
              </strong>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function PriceDistributionChart({ buckets = [], totalProducts = 0 }) {
  return (
    <div className="adm-tier-list">
      {buckets.map((bucket) => {
        const pct = totalProducts > 0 ? Math.round((bucket.count / totalProducts) * 100) : 0
        return (
          <div key={bucket.label}>
            <div className="adm-tier-head">
              <span>{bucket.label}</span>
              <span>
                {bucket.count} products ({pct}%)
              </span>
            </div>
            <div className="adm-tier-track">
              <div className="adm-tier-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function SampleRevenueTrendChart({ series = [] }) {
  if (series.length === 0) return null
  const width = 560
  const height = 180
  const padX = 28
  const padY = 20
  const maxRev = Math.max(...series.map((s) => s.revenue), 1)

  const points = series.map((item, idx) => {
    const x = padX + (idx / Math.max(1, series.length - 1)) * (width - padX * 2)
    const y = height - padY - (item.revenue / maxRev) * (height - padY * 2)
    return { ...item, x, y }
  })

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`

  return (
    <div className="adm-trend-chart">
      <svg viewBox={`0 0 ${width} ${height}`} className="adm-trend-svg" role="img" aria-label="Sample monthly revenue chart">
        <defs>
          <linearGradient id="admRevArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((step) => {
          const y = height - padY - step * (height - padY * 2)
          return (
            <line
              key={step}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#e2e8f0"
              strokeDasharray="4 4"
            />
          )
        })}

        <path d={areaPath} fill="url(#admRevArea)" />
        <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((p) => (
          <g key={p.label}>
            <circle cx={p.x} cy={p.y} r="5.5" fill="#ffffff" stroke="#2563eb" strokeWidth="3" />
            <title>{`${p.label}: ${formatINR(p.revenue)} (${p.orders} orders)`}</title>
          </g>
        ))}
      </svg>

      <div className="adm-trend-axis">
        {points.map((p) => (
          <div key={p.label}>
            <div>{p.label}</div>
            <small style={{ color: '#2563eb', fontWeight: 700 }}>{formatCompactINR(p.revenue)}</small>
          </div>
        ))}
      </div>
    </div>
  )
}
