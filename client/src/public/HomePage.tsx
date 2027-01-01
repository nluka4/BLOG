import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../shared/api'
import { formatDate, plural } from '../shared/format'
import { site } from '../shared/site'
import type { PostSummary } from '../shared/types'
import { useLoad } from '../shared/useLoad'
import { usePageTitle } from '../shared/usePageTitle'

type PostList = { posts: PostSummary[]; total: number; page: number; pages: number }

export function HomePage() {
  usePageTitle()
  // Search, category and page live in the address bar, so they can be shared and "back" works.
  const [params, setParams] = useSearchParams()
  const category = params.get('category') ?? ''
  const search = params.get('search') ?? ''
  const [typed, setTyped] = useState(search)
  // If the address changes some other way (the blog's name, "back"), the box follows it.
  const [lastSearch, setLastSearch] = useState(search)
  if (search !== lastSearch) {
    setLastSearch(search)
    if (typed.trim() !== search) setTyped(search)
  }

  const { data: categories } = useLoad<{ name: string; posts: number }[]>('/categories')
  const { data, error, loading, reload } = useLoad<PostList>(`/posts?${params}`)

  const change = (changes: Record<string, string>, replace = false) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace, preventScrollReset: true })
  }

  // Wait for a short pause in typing before searching.
  useEffect(() => {
    if (typed.trim() === search) return
    const timer = setTimeout(() => change({ search: typed.trim() }, true), 300)
    return () => clearTimeout(timer)
  })

  // Only record a term once the reader has settled on it, not every letter.
  useEffect(() => {
    if (search.length < 2) return
    const timer = setTimeout(() => void api('POST', '/searches', { term: search }).catch(() => {}), 1500)
    return () => clearTimeout(timer)
  }, [search])

  return (
    <>
      <div className="intro">
        <h1>{site.tagline}</h1>
        <label className="search">
          <span>Search</span>
          <input type="search" value={typed} maxLength={100} onChange={(e) => setTyped(e.target.value)} />
        </label>
        {categories && categories.length > 0 && (
          <ul className="categories" aria-label="Categories">
            {categories.map((c) => (
              <li key={c.name}>
                <button
                  type="button"
                  className="category"
                  aria-pressed={c.name === category}
                  onClick={() => change({ category: c.name === category ? '' : c.name })}
                >
                  {c.name} <span>{c.posts}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <div className="empty" role="alert">
          <p>{error.message}</p>
          <button type="button" className="button" onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {data && (
        <div className="post-list" aria-busy={loading}>
          {data.posts.map((post) => (
            <article key={post.post_id} className={post.cover_image ? 'post-item with-cover' : 'post-item'}>
              <div>
                <h2>
                  <Link to={`/posts/${post.slug}`}>{post.title}</Link>
                </h2>
                <PostMeta post={post} />
                {post.excerpt && <p>{post.excerpt}</p>}
              </div>
              {post.cover_image && <img src={post.cover_image} alt="" loading="lazy" />}
            </article>
          ))}
          {data.posts.length === 0 && (
            <div className="empty">
              {search || category ? (
                <>
                  <p>No posts match your search.</p>
                  <button
                    type="button"
                    className="button"
                    onClick={() => {
                      setTyped('')
                      setParams({})
                    }}
                  >
                    Show all posts
                  </button>
                </>
              ) : (
                <p>No posts yet. The first one is on its way.</p>
              )}
            </div>
          )}
        </div>
      )}

      {data && data.pages > 1 && (
        <nav className="pages" aria-label="Pages">
          {data.page > 1 && <Link to={pageLink(params, data.page - 1)}>Newer posts</Link>}
          <span>
            Page {data.page} of {data.pages}
          </span>
          {data.page < data.pages && <Link to={pageLink(params, data.page + 1)}>Older posts</Link>}
        </nav>
      )}
    </>
  )
}

const pageLink = (params: URLSearchParams, page: number) => {
  const next = new URLSearchParams(params)
  next.set('page', String(page))
  return `/?${next}`
}

export function PostMeta({ post }: { post: PostSummary }) {
  return (
    <p className="meta">
      <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at ?? post.created_at)}</time>
      <span>{plural(post.reading_minutes, 'minute')} to read</span>
      {post.categories.map((name) => (
        <Link key={name} to={`/?category=${encodeURIComponent(name)}`} className="tag">
          {name}
        </Link>
      ))}
    </p>
  )
}
