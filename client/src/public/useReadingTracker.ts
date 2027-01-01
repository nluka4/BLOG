import { useEffect, type RefObject } from 'react'
import { api } from '../shared/api'

// The page the reader arrived from. Only the first page of a visit knows it.
const referrer = document.referrer

// Counts a view, then measures how long the tab was actually visible
// and how far down the article the reader got.
export function useReadingTracker(postId: number | undefined, article: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!postId) return
    let viewId: string | null = null
    let seconds = 0
    let scroll = 0

    // The short wait ignores pages that are left at once. It also avoids counting twice
    // in development, where React runs every effect two times.
    const start = setTimeout(() => {
      api<{ view_id: string | null }>('POST', `/posts/${postId}/view`, { referrer })
        .then((view) => (viewId = view.view_id))
        .catch(() => {}) // statistics must never get in the reader's way
    }, 500)

    const measure = () => {
      const box = article.current?.getBoundingClientRect()
      if (!box || !box.height) return
      const seen = Math.round(((window.innerHeight - box.top) / box.height) * 100)
      scroll = Math.max(scroll, Math.min(100, Math.max(0, seen)))
    }
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      seconds = Math.min(3600, seconds + 1)
      measure()
      if (seconds % 15 === 0) report()
    }, 1000)

    // sendBeacon still gets through while the page is closing, when fetch would be cancelled.
    const report = () => {
      if (!viewId || seconds === 0) return
      const body = JSON.stringify({ view_id: viewId, seconds, scroll })
      navigator.sendBeacon('/api/views/progress', new Blob([body], { type: 'application/json' }))
    }
    const onHide = () => document.visibilityState === 'hidden' && report()

    window.addEventListener('scroll', measure, { passive: true })
    document.addEventListener('visibilitychange', onHide)
    return () => {
      clearTimeout(start)
      clearInterval(timer)
      window.removeEventListener('scroll', measure)
      document.removeEventListener('visibilitychange', onHide)
      report()
    }
  }, [postId, article])
}
