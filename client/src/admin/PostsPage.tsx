import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../shared/api'
import { formatDate, formatNumber } from '../shared/format'
import { useLoad } from '../shared/useLoad'
import { Confirm } from './Modal'
import type { AdminPost, AdminPostSummary } from './types'

export function PostsPage() {
  const navigate = useNavigate()
  const { data: posts, error, reload } = useLoad<AdminPostSummary[]>('/admin/posts')
  const [problem, setProblem] = useState('')
  const [deleting, setDeleting] = useState<AdminPostSummary | null>(null)
  const [search, setSearch] = useState('')

  const create = async () => {
    try {
      const post = await api<AdminPost>('POST', '/admin/posts')
      navigate(`/admin/posts/${post.post_id}`)
    } catch (err) {
      setProblem((err as Error).message)
    }
  }
  const remove = async (post: AdminPostSummary) => {
    setDeleting(null)
    try {
      await api('DELETE', `/admin/posts/${post.post_id}`)
      reload()
    } catch (err) {
      setProblem((err as Error).message)
    }
  }

  const words = search.trim().toLowerCase()
  const shown = posts?.filter((p) => [p.title, ...p.categories, ...p.keywords].join(' ').toLowerCase().includes(words))

  return (
    <>
      <header className="page-header">
        <h1>Posts</h1>
        <button type="button" className="button button-main" onClick={create}>
          New post
        </button>
      </header>
      {(error || problem) && <p role="alert">{problem || error?.message}</p>}
      {posts?.length === 0 && <p className="nothing">No posts yet. "New post" opens an empty page you can design by dragging blocks onto it.</p>}
      {shown && posts && posts.length > 0 && (
        <section className="card">
          <input
            type="search"
            className="table-search"
            aria-label="Find a post"
            placeholder="Find by title, category or keyword"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Last edited</th>
                  <th className="number">Views</th>
                  <th className="number">Likes</th>
                  <th className="number">Comments</th>
                  <th>
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.post_id}>
                    <td>
                      <Link to={`/admin/posts/${p.post_id}`}>{p.title}</Link>
                    </td>
                    <td>
                      <span className={`status status-${p.status}`}>{p.status === 'published' ? 'Published' : 'Draft'}</span>
                    </td>
                    <td>{formatDate(p.updated_at)}</td>
                    <td className="number">{formatNumber(p.views)}</td>
                    <td className="number">{formatNumber(p.likes)}</td>
                    <td className="number">{formatNumber(p.comments)}</td>
                    <td className="row-actions">
                      <Link to={`/admin/posts/${p.post_id}/stats`}>Statistics</Link>
                      <button type="button" onClick={() => setDeleting(p)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {shown.length === 0 && <p className="nothing">No posts match "{search}".</p>}
        </section>
      )}
      {deleting && (
        <Confirm
          title="Delete this post?"
          text={`"${deleting.title}" is deleted for good, together with its statistics, likes and comments. To only hide it, unpublish it instead.`}
          action="Delete post"
          onConfirm={() => void remove(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}
