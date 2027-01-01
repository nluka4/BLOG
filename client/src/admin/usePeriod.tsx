import { useState } from 'react'

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
const periods = { 7: 'Week', 30: 'Month', 90: '3 months', 365: 'Year' }

export function usePeriod() {
  const [days, setDays] = useState(30)
  const picker = (
    <div className="segmented" role="group" aria-label="Period">
      {Object.entries(periods).map(([value, label]) => (
        <button key={value} type="button" aria-pressed={days === Number(value)} onClick={() => setDays(Number(value))}>
          {label}
        </button>
      ))}
    </div>
  )
  return { query: `days=${days}&tz=${encodeURIComponent(timeZone)}`, days, picker }
}
