import { Link } from 'react-router'
import { usePageTitle } from '../shared/usePageTitle'

export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <div className="empty">
      <h1>This page doesn't exist</h1>
      <p>The address may be mistyped, or the post was taken down.</p>
      <Link to="/">See all posts</Link>
    </div>
  )
}
