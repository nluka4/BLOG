import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { formatNumber } from '../shared/format'
import type { Daily, NamedValue } from './types'

const HEIGHT = 240
const PAD = { top: 16, right: 14, bottom: 28, left: 44 }

const shortDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

// Rounds the top of the axis up to a clean number, so the ticks are whole and readable.
const niceMax = (max: number) => {
  if (max <= 4) return 4
  const power = 10 ** Math.floor(Math.log10(max))
  const step = [1, 2, 4, 5, 10].find((n) => n * power >= max)! * power
  return step % 4 === 0 || step >= 20 ? step : Math.ceil(step / 4) * 4
}

// Views per day. Move over it, or focus it and use the arrow keys, to read single days.
export function DailyChart({ daily }: { daily: Daily[] }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(700)
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    if (box.current) observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  const max = niceMax(Math.max(...daily.map((d) => d.views)))
  const x = (i: number) => PAD.left + (i / (daily.length - 1)) * (width - PAD.left - PAD.right)
  const y = (v: number) => PAD.top + (1 - v / max) * (HEIGHT - PAD.top - PAD.bottom)
  const line = daily.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.views).toFixed(1)}`).join('')
  const area = `${line}L${x(daily.length - 1)},${y(0)}L${x(0)},${y(0)}Z`

  const labels = Math.max(2, Math.min(daily.length, Math.floor(width / 110)))
  const labelAt = Array.from({ length: labels }, (_, i) => Math.round((i * (daily.length - 1)) / (labels - 1)))

  const onPointerMove = (e: PointerEvent) => {
    const offset = e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left
    const i = Math.round((offset / (width - PAD.left - PAD.right)) * (daily.length - 1))
    setActive(Math.min(daily.length - 1, Math.max(0, i)))
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!step) return
    e.preventDefault()
    setActive((a) => Math.min(daily.length - 1, Math.max(0, (a ?? daily.length - 1) + (a === null ? 0 : step))))
  }

  const day = active === null ? null : daily[active]
  return (
    <>
      <div
        ref={box}
        className="daily-chart"
        tabIndex={0}
        role="group"
        aria-label="Views per day. Use the left and right arrow keys to read each day."
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      >
        <svg width={width} height={HEIGHT} aria-hidden="true">
          {[0, 0.25, 0.5, 0.75, 1].map((part) => (
            <g key={part}>
              <line className="grid-line" x1={PAD.left} x2={width - PAD.right} y1={y(max * part)} y2={y(max * part)} />
              <text x={PAD.left - 8} y={y(max * part) + 4} textAnchor="end">
                {formatNumber(max * part)}
              </text>
            </g>
          ))}
          {labelAt.map((i, n) => (
            <text key={i} x={x(i)} y={HEIGHT - 6} textAnchor={n === 0 ? 'start' : n === labels - 1 ? 'end' : 'middle'}>
              {shortDate(daily[i].date)}
            </text>
          ))}
          <path className="area" d={area} />
          <path className="line" d={line} />
          {day && active !== null && (
            <>
              <line className="cross" x1={x(active)} x2={x(active)} y1={PAD.top} y2={y(0)} />
              <circle className="dot" cx={x(active)} cy={y(day.views)} r={5} />
            </>
          )}
        </svg>
        {day && active !== null && (
          <div className="tooltip" role="status" style={{ left: Math.min(Math.max(x(active), 80), width - 80) }}>
            <strong>{formatNumber(day.views)} views</strong>
            <span>{formatNumber(day.visitors)} visitors</span>
            <span>{shortDate(day.date)}</span>
          </div>
        )}
      </div>
      <details className="as-table">
        <summary>Show as a table</summary>
        <div>
          <table>
            <thead>
              <tr>
                <th>Day</th>
                <th className="number">Views</th>
                <th className="number">Visitors</th>
              </tr>
            </thead>
            <tbody>
              {daily.toReversed().map((d) => (
                <tr key={d.date}>
                  <td>{shortDate(d.date)}</td>
                  <td className="number">{d.views}</td>
                  <td className="number">{d.visitors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}

type BarsProps = { items: NamedValue[]; total: number; empty: string; names?: Record<string, string> }

// A list where the length of each bar is its part of the total.
export function Bars({ items, total, empty, names = {} }: BarsProps) {
  if (!items.some((item) => item.value)) return <p className="nothing">{empty}</p>
  return (
    <ul className="bars">
      {items.map(({ name, value }) => {
        const share = total ? Math.round((value / total) * 100) : 0
        return (
          <li key={name} title={`${names[name] ?? name}: ${value} (${share}%)`}>
            <span className="bar-name">{names[name] ?? name}</span>
            <span className="bar-value">{formatNumber(value)}</span>
            <span className="bar">
              <span style={{ width: `${share}%` }} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}
