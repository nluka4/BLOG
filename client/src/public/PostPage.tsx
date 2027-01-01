import { useRef } from 'react'
import { Link, useParams } from 'react-router'
import { PostContent } from '../content/PostContent'
import type { PublicPost } from '../shared/types'
import { useLoad } from '../shared/useLoad'
import { usePageTitle } from '../shared/usePageTitle'
import { Comments } from './Comments'
import { PostMeta } from './HomePage'
import { NotFoundPage } from './NotFoundPage'
import { Reactions } from './Reactions'
import { useReadingTracker } from './useReadingTracker'

export function PostPage() {
  const { slug = '' } = useParams()
  const { data: post, error, loading, reload } = useLoad<PublicPost>(`/posts/${encodeURIComponent(slug)}`)
  const article = useRef<HTMLElement>(null)
  usePageTitle(post?.title)
  useReadingTracker(loading ? undefined : post?.post_id, article)

  if (error?.status === 404) return <NotFoundPage />
  if (error) {
    return (
      <div className="empty" role="alert">
        <p>{error.message}</p>
        <button type="button" className="button" onClick={reload}>
          Try again
        </button>
      </div>
    )
  }
  if (!post || loading) return <div className="empty" aria-busy="true" />

  return (
    <div className="post">
      <article ref={article}>
        <header className="post-header">
          <h1>{post.title}</h1>
          <PostMeta post={post} />
          {post.cover_image && <img className="cover" src={post.cover_image} alt={post.cover_alt} />}
        </header>
        <PostContent content={post.content} />
      </article>
      <Reactions key={`reactions-${post.post_id}`} post={post} />
      <Comments key={`comments-${post.post_id}`} post={post} />
      <p className="back">
        <Link to="/">See all posts</Link>
      </p>
    </div>
  )
}
