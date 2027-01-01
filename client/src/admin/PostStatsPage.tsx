import { Link, useParams } from 'react-router'
import { formatDate } from '../shared/format'
import { useLoad } from '../shared/useLoad'
import { StatsView } from './StatsView'
import type { AdminPost, Analytics } from './types'
import { usePeriod } from './usePeriod'

export function PostStatsPage() {
  const { id } = useParams()
  const { query, days, picker } = usePeriod()
  const { data, error, loading } = useLoad<Analytics & { post: AdminPost }>(`/admin/posts/${id}/analytics?${query}`)

  if (error) return <p role="alert">{error.message}</p>
  if (!data) return <p aria-busy="true">Loading…</p>
  const { post } = data
  return (
    <>
      <header className="page-header">
        <div>
          <h1>{post.title}</h1>
          <p>
            {post.status === 'published' && post.published_at ? `Published ${formatDate(post.published_at)}` : 'Draft'}
            {post.keywords.length > 0 && `. Keywords: ${post.keywords.join(', ')}`}
          </p>
        </div>
        <div className="button-row">
          <Link className="button" to={`/admin/posts/${post.post_id}`}>
            Edit post
          </Link>
          {picker}
        </div>
      </header>
      <div className="stats" aria-busy={loading}>
        <StatsView stats={data} days={days} />
      </div>
    </>
  )
}
