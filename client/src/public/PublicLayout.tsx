import { useState } from 'react'
import { Link, Outlet, ScrollRestoration } from 'react-router'
import { site } from '../shared/site'

export function PublicLayout() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const next = theme === 'cream' ? 'green' : 'cream'

  const switchTheme = () => {
    document.documentElement.dataset.theme = next
    localStorage.setItem('theme', next)
    setTheme(next)
  }

  return (
    <div className="site">
      <header className="site-header">
        <Link to="/" className="site-name">
          {site.title}
        </Link>
        <button type="button" className="button" onClick={switchTheme}>
          {next === 'cream' ? 'Light theme' : 'Dark theme'}
        </button>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">
        © {new Date().getFullYear()} {site.title}
      </footer>
      <ScrollRestoration />
    </div>
  )
}
