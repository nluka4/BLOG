import '../styles/admin.css'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { api } from '../shared/api'
import { site } from '../shared/site'
import { useLoad } from '../shared/useLoad'
import { usePageTitle } from '../shared/usePageTitle'

type User = { user_id: number; username: string; email: string }

export function AdminLayout() {
  usePageTitle('Admin')
  const { data: user, error, loading, setData: setUser } = useLoad<User | null>('/auth/me')
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    const onSignedOut = () => setExpired(true)
    window.addEventListener('signed-out', onSignedOut)
    return () => window.removeEventListener('signed-out', onSignedOut)
  }, [])

  const signOut = async () => {
    await api('POST', '/auth/logout').catch(() => {})
    // A full reload clears everything the admin pages kept in memory.
    window.location.assign('/admin')
  }

  if (loading) return <div className="admin" aria-busy="true" />
  if (error) {
    return (
      <div className="admin sign-in">
        <p role="alert">{error.message}</p>
      </div>
    )
  }
  if (!user) {
    return (
      <div className="admin sign-in">
        <SignIn onDone={setUser} />
      </div>
    )
  }

  return (
    <div className="admin">
      <nav className="admin-nav" aria-label="Admin">
        <Link to="/admin" className="admin-name">
          {site.title}
        </Link>
        <NavLink to="/admin" end>
          Dashboard
        </NavLink>
        <NavLink to="/admin/posts">Posts</NavLink>
        <NavLink to="/admin/comments">Comments</NavLink>
        <NavLink to="/admin/images">Images</NavLink>
        <div className="admin-nav-end">
          <a href="/" target="_blank" rel="noopener">
            Open blog
          </a>
          <button type="button" onClick={signOut}>
            Sign out
          </button>
        </div>
      </nav>
      <main className="admin-main">
        <Outlet />
      </main>
      {/* On top of the page instead of in its place, so unsaved work isn't lost. */}
      {expired && (
        <div className="sign-in-cover">
          <SignIn
            note="You were signed out. Sign in to continue where you left off."
            onDone={(u) => {
              setUser(u)
              setExpired(false)
            }}
          />
        </div>
      )}
    </div>
  )
}

function SignIn({ note, onDone }: { note?: string; onDone: (user: User) => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      onDone(await api<User>('POST', '/auth/login', fields))
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <form className="sign-in-form" onSubmit={submit}>
      <h1>Sign in</h1>
      {note && <p>{note}</p>}
      <label className="field">
        <span>Email</span>
        <input name="email" type="email" required autoComplete="username" autoFocus />
      </label>
      <label className="field">
        <span>Password</span>
        <input name="password" type="password" required autoComplete="current-password" />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="button button-main" disabled={busy}>
        Sign in
      </button>
    </form>
  )
}
