import { useState } from 'react'
import { api } from '../shared/api'
import { plural } from '../shared/format'
import type { PublicPost } from '../shared/types'
import { ProfileLinks } from './ProfileLinks'

export function Reactions({ post }: { post: PublicPost }) {
  const [state, setState] = useState({ liked: post.liked, likes: post.likes })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const toggleLike = async () => {
    setBusy(true)
    setMessage('')
    try {
      setState(await api<typeof state>(state.liked ? 'DELETE' : 'POST', `/posts/${post.post_id}/like`))
    } catch (err) {
      setMessage((err as Error).message)
    }
    setBusy(false)
  }

  return (
    <section className="reactions" aria-label="Like and contact">
      <button type="button" className="like" aria-pressed={state.liked} disabled={busy} onClick={toggleLike}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.5 2.5c0 6.2-8.5 11.1-8.5 11.1Z" />
        </svg>
        {state.liked ? 'Liked' : 'Like'}
      </button>
      <span className="like-count">{plural(state.likes, 'like')}</span>
      <ProfileLinks />
      <p role="status">{message}</p>
    </section>
  )
}
