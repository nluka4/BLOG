import { formatDuration, formatNumber } from '../shared/format'
import { Bars, DailyChart } from './charts'
import type { Analytics, Change } from './types'

// The numbers shared by the dashboard and the page of a single post.
export function StatsView({ stats, days }: { stats: Analytics; days: number }) {
  const { totals } = stats
  const views = totals.views.now
  return (
    <>
      <dl className="figures">
        <Figure label="Views" change={totals.views} days={days} main />
        <Figure label="Visitors" change={totals.visitors} days={days} />
        <Figure label="Reading time" change={totals.readSeconds} days={days} format={formatDuration} />
        <Figure label="Likes" change={totals.likes} days={days} />
        <Figure label="Comments" change={totals.comments} days={days} />
        <Figure label="Shares" change={totals.shares} days={days} />
      </dl>

      <section className="card">
        <h2>Views per day</h2>
        <DailyChart daily={stats.daily} />
      </section>

      <div className="card-grid">
        <section className="card">
          <h2>Where readers come from</h2>
          <Bars items={stats.sources} total={views} empty="No views in this period." />
        </section>
        <section className="card">
          <h2>How far they read</h2>
          <Bars
            items={stats.depth}
            total={views}
            empty="No views in this period."
            names={{ '25%': 'A quarter', '50%': 'Half', '75%': 'Three quarters', '100%': 'To the end' }}
          />
        </section>
        <section className="card">
          <h2>Devices</h2>
          <Bars items={stats.devices} total={views} empty="No views in this period." />
        </section>
        <section className="card">
          <h2>Where it was shared</h2>
          <Bars
            items={stats.shareNetworks}
            total={totals.shares.now}
            empty="No shares in this period."
            names={{ x: 'X', linkedin: 'LinkedIn', reddit: 'Reddit', facebook: 'Facebook', whatsapp: 'WhatsApp', email: 'Email', link: 'Copied link' }}
          />
        </section>
      </div>
    </>
  )
}

type FigureProps = { label: string; change: Change; days: number; main?: boolean; format?: (n: number) => string }

function Figure({ label, change, days, main, format = formatNumber }: FigureProps) {
  const { now, before } = change
  const percent = before ? Math.round(((now - before) / before) * 100) : null
  return (
    <div className={main ? 'figure figure-main' : 'figure'}>
      <dt>{label}</dt>
      <dd>{format(now)}</dd>
      <dd className="figure-change">
        {percent === null
          ? `None in the ${days} days before`
          : percent === 0
            ? `Same as the ${days} days before`
            : `${percent > 0 ? '▲' : '▼'} ${Math.abs(percent)}% from ${format(before)}`}
      </dd>
    </div>
  )
}
