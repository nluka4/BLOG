import { Link } from 'react-router'
import { formatNumber } from '../shared/format'
import { useLoad } from '../shared/useLoad'
import { StatsView } from './StatsView'
import type { Analytics } from './types'
import { usePeriod } from './usePeriod'

export function DashboardPage() {
  const { query, days, picker } = usePeriod()
  const { data, error, loading } = useLoad<Analytics>(`/admin/analytics?${query}`)

  return (
    <>
      <header className="page-header">
        <h1>Dashboard</h1>
        {picker}
      </header>
      {error && <p role="alert">{error.message}</p>}
      {data && (
        <div className="stats" aria-busy={loading}>
          <StatsView stats={data} days={days} />

          <section className="card">
            <h2>Most read posts</h2>
            {data.topPosts.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Post</th>
                      <th className="number">Views</th>
                      <th className="number">Likes</th>
                      <th className="number">Comments</th>
                      <th className="number">Shares</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topPosts.map((p) => (
                      <tr key={p.post_id}>
                        <td>
                          <Link to={`/admin/posts/${p.post_id}/stats`}>{p.title}</Link>
                        </td>
                        <td className="number">{formatNumber(p.views)}</td>
                        <td className="number">{formatNumber(p.likes)}</td>
                        <td className="number">{formatNumber(p.comments)}</td>
                        <td className="number">{formatNumber(p.shares)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="nothing">
                Nothing is published yet. <Link to="/admin/posts">Write your first post</Link>
              </p>
            )}
          </section>

          <div className="card-grid">
            <section className="card">
              <h2>Your keywords</h2>
              <KeywordTable keywords={data.keywords} />
            </section>
            <section className="card">
              <h2>What readers searched for</h2>
              {data.searches.length ? (
                <table>
                  <thead>
                    <tr>
                      <th>Search</th>
                      <th className="number">Times</th>
                      <th className="number">Posts found</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.searches.map((s) => (
                      <tr key={s.name}>
                        <td>{s.name}</td>
                        <td className="number">{formatNumber(s.times)}</td>
                        <td className="number">{s.results || 'None'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="nothing">Words typed into the blog's search box appear here. Searches that find nothing are good ideas for new posts.</p>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  )
}

export function KeywordTable({ keywords }: { keywords: Analytics['keywords'] }) {
  if (!keywords.length) return <p className="nothing">Add keywords in a post's settings to see which topics are read most.</p>
  return (
    <table>
      <thead>
        <tr>
          <th>Keyword</th>
          <th className="number">Posts</th>
          <th className="number">Views</th>
        </tr>
      </thead>
      <tbody>
        {keywords.map((k) => (
          <tr key={k.name}>
            <td>{k.name}</td>
            <td className="number">{k.posts}</td>
            <td className="number">{formatNumber(k.views)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
