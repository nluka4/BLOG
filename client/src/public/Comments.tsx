import { useState, type FormEvent } from 'react'
import { api } from '../shared/api'
import { formatDate, plural } from '../shared/format'
import type { PublicPost } from '../shared/types'

export function Comments({ post }: { post: PublicPost }) {
  const [state, setState] = useState<{ status: 'idle' | 'sending' | 'sent'; error?: string }>({ status: 'idle' })

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setState({ status: 'sending' })
    try {
      await api('POST', `/posts/${post.post_id}/comments`, fields)
      setState({ status: 'sent' })
    } catch (err) {
      setState({ status: 'idle', error: (err as Error).message })
    }
  }

  return (
    <section className="comments">
      <h2>{post.comments.length ? plural(post.comments.length, 'comment') : 'Comments'}</h2>
      {post.comments.map((comment) => (
        <article key={comment.comment_id}>
          <p className="meta">
            <strong>{comment.guest_name}</strong>
            <time dateTime={comment.created_at}>{formatDate(comment.created_at)}</time>
          </p>
          <p>{comment.comment_body}</p>
        </article>
      ))}

      {state.status === 'sent' ? (
        <p role="status">Thanks! Your comment will appear once it's approved.</p>
      ) : (
        <form onSubmit={submit}>
          <label>
            <span>Your name</span>
            <input name="name" required minLength={2} maxLength={80} autoComplete="name" />
          </label>
          <label>
            <span>Comment</span>
            <textarea name="text" required minLength={2} maxLength={2000} rows={4} />
          </label>
          <label className="visually-hidden" aria-hidden="true">
            Leave this empty
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
          {state.error && <p role="alert">{state.error}</p>}
          <button type="submit" className="button button-main" disabled={state.status === 'sending'}>
            Send comment
          </button>
        </form>
      )}
    </section>
  )
}
