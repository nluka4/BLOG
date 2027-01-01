import { useState } from 'react'
import { api } from '../shared/api'
import { plural } from '../shared/format'
import type { PublicPost } from '../shared/types'

const networks = {
  x: { label: 'X', link: (url: string, title: string) => `https://x.com/intent/post?url=${url}&text=${title}` },
  linkedin: { label: 'LinkedIn', link: (url: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
  reddit: { label: 'Reddit', link: (url: string, title: string) => `https://www.reddit.com/submit?url=${url}&title=${title}` },
  facebook: { label: 'Facebook', link: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${url}` },
  whatsapp: { label: 'WhatsApp', link: (url: string, title: string) => `https://wa.me/?text=${title}%20${url}` },
  email: { label: 'Email', link: (url: string, title: string) => `mailto:?subject=${title}&body=${url}` },
}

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

  const count = (network: string) => void api('POST', `/posts/${post.post_id}/share`, { network }).catch(() => {})

  const url = `${location.origin}/posts/${post.slug}`
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copied')
      count('link')
    } catch {
      setMessage(`Copy this link: ${url}`)
    }
  }

  return (
    <section className="reactions" aria-label="Like and share">
      <button type="button" className="like" aria-pressed={state.liked} disabled={busy} onClick={toggleLike}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.5 2.5c0 6.2-8.5 11.1-8.5 11.1Z" />
        </svg>
        {state.liked ? 'Liked' : 'Like'}
      </button>
      <span className="like-count">{plural(state.likes, 'like')}</span>
      <ul className="share">
        {Object.entries(networks).map(([id, { label, link }]) => (
          <li key={id}>
            <a
              href={link(encodeURIComponent(url), encodeURIComponent(post.title))}
              target="_blank"
              rel="noopener"
              aria-label={`Share by ${label}`}
              onClick={() => count(id)}
            >
              {label}
            </a>
          </li>
        ))}
        <li>
          <button type="button" onClick={copyLink}>
            Copy link
          </button>
        </li>
      </ul>
      <p role="status">{message}</p>
    </section>
  )
}
