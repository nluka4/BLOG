import '@fontsource-variable/schibsted-grotesk'
import '@fontsource-variable/jetbrains-mono'
import './styles/base.css'
import './styles/content.css'
import './styles/public.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { HomePage } from './public/HomePage'
import { NotFoundPage } from './public/NotFoundPage'
import { PostPage } from './public/PostPage'
import { PublicLayout } from './public/PublicLayout'

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/posts/:slug', element: <PostPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    // Loaded only when you open /admin, so readers never download the editor.
    path: '/admin',
    HydrateFallback: () => null,
    lazy: async () => ({ Component: (await import('./admin/AdminLayout')).AdminLayout }),
    children: [
      { index: true, lazy: async () => ({ Component: (await import('./admin/DashboardPage')).DashboardPage }) },
      { path: 'posts', lazy: async () => ({ Component: (await import('./admin/PostsPage')).PostsPage }) },
      { path: 'posts/:id', lazy: async () => ({ Component: (await import('./admin/editor/EditorPage')).EditorPage }) },
      { path: 'posts/:id/stats', lazy: async () => ({ Component: (await import('./admin/PostStatsPage')).PostStatsPage }) },
      { path: 'comments', lazy: async () => ({ Component: (await import('./admin/CommentsPage')).CommentsPage }) },
      { path: 'images', lazy: async () => ({ Component: (await import('./admin/ImagesPage')).ImagesPage }) },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
