import { useState } from 'react'
import { api } from '../shared/api'
import { formatDate } from '../shared/format'
import { useLoad } from '../shared/useLoad'

type Status = 'pending' | 'approved' | 'spam'
type AdminComment = {
  comment_id: number
  guest_name: string | null
  comment_body: string
  status: Status
  created_at: string
  post_id: number
  title: string
  slug: string
}

const names: Record<Status, string> = { pending: 'Waiting', approved: 'Approved', spam: 'Spam' }
const emptyText: Record<Status, string> = {
  pending: 'No comments are waiting for you.',
  approved: 'No approved comments yet.',
  spam: 'No spam.',
}

export function CommentsPage() {
  const { data, error, reload } = useLoad<AdminComment[]>('/admin/comments')
  const [filter, setFilter] = useState<Status>('pending')
  const [problem, setProblem] = useState('')

  const run = async (work: Promise<unknown>) => {
    setProblem('')
    try {
      await work
      reload()
    } catch (err) {
      setProblem((err as Error).message)
    }
  }
  const setStatus = (id: number, status: Status) => run(api('PUT', `/admin/comments/${id}/status`, { status }))

  const shown = data?.filter((c) => c.status === filter)
  return (
    <>
      <header className="page-header">
        <h1>Comments</h1>
        <div className="segmented" role="group" aria-label="Show">
          {(Object.keys(names) as Status[]).map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {names[s]} {data?.filter((c) => c.status === s).length ?? ''}
            </button>
          ))}
        </div>
      </header>
      {(error || problem) && <p role="alert">{problem || error?.message}</p>}
      {shown?.map((c) => (
        <article className="card comment" key={c.comment_id}>
          <p>
            <strong>{c.guest_name}</strong> on{' '}
            <a href={`/posts/${c.slug}`} target="_blank" rel="noopener">
              {c.title}
            </a>
            , {formatDate(c.created_at)}
          </p>
          <p className="comment-text">{c.comment_body}</p>
          <div className="button-row">
            {c.status !== 'approved' && (
              <button type="button" className="button button-main" onClick={() => void setStatus(c.comment_id, 'approved')}>
                Approve
              </button>
            )}
            {c.status === 'approved' && (
              <button type="button" className="button" onClick={() => void setStatus(c.comment_id, 'pending')}>
                Hide
              </button>
            )}
            {c.status !== 'spam' && (
              <button type="button" className="button" onClick={() => void setStatus(c.comment_id, 'spam')}>
                Spam
              </button>
            )}
            {c.status === 'spam' && (
              <button type="button" className="button" onClick={() => void run(api('DELETE', `/admin/comments/${c.comment_id}`))}>
                Delete for good
              </button>
            )}
          </div>
        </article>
      ))}
      {shown?.length === 0 && <p className="nothing">{emptyText[filter]}</p>}
    </>
  )
}
