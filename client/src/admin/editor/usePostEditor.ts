import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { api } from '../../shared/api'
import type { Row } from '../../shared/types'
import type { AdminPost } from '../types'

// The parts of a post the author can edit.
export type PostFields = Pick<
  AdminPost,
  'title' | 'slug' | 'auto_slug' | 'excerpt' | 'cover_image' | 'cover_alt' | 'keywords' | 'categories' | 'content'
>

type State = {
  post: PostFields
  saved: PostFields // the version on the server; if it's the same object as post, nothing is unsaved
  past: Row[][]
  future: Row[][]
  lastEdit: { key: string; time: number }
}

type Action =
  | { type: 'fields'; changes: Partial<PostFields> }
  | { type: 'rows'; change: (rows: Row[]) => Row[]; key: string; time: number }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'saved'; sent: PostFields; slug: string }
  | { type: 'published'; slug: string }

const withRows = (post: PostFields, rows: Row[]) => ({ ...post, content: { rows } })

function reducer(state: State, action: Action): State {
  const rows = state.post.content.rows
  switch (action.type) {
    case 'fields':
      return { ...state, post: { ...state.post, ...action.changes } }
    case 'rows': {
      const next = action.change(rows)
      if (next === rows) return state
      // Quick edits to the same thing (typing a sentence) count as one undo step.
      const sameEdit = action.key === state.lastEdit.key && action.time - state.lastEdit.time < 1000
      return {
        ...state,
        post: withRows(state.post, next),
        past: sameEdit ? state.past : [...state.past.slice(-99), rows],
        future: [],
        lastEdit: { key: action.key, time: action.time },
      }
    }
    case 'undo':
      if (!state.past.length) return state
      return {
        ...state,
        post: withRows(state.post, state.past.at(-1)!),
        past: state.past.slice(0, -1),
        future: [rows, ...state.future],
        lastEdit: { key: '', time: 0 },
      }
    case 'redo':
      if (!state.future.length) return state
      return {
        ...state,
        post: withRows(state.post, state.future[0]),
        past: [...state.past, rows],
        future: state.future.slice(1),
        lastEdit: { key: '', time: 0 },
      }
    case 'saved': {
      // The author may have kept typing while the save was on its way.
      const unchanged = state.post === action.sent
      const post = state.post.auto_slug || unchanged ? { ...state.post, slug: action.slug } : state.post
      return { ...state, post, saved: unchanged ? post : action.sent }
    }
    case 'published': {
      // From now on the address is fixed: changing it would break links people already have.
      const post = { ...state.post, slug: action.slug, auto_slug: false }
      return { ...state, post, saved: state.post === state.saved ? post : state.saved }
    }
  }
}

const pickFields = (p: AdminPost): PostFields => ({
  title: p.title,
  slug: p.slug,
  auto_slug: p.auto_slug,
  excerpt: p.excerpt,
  cover_image: p.cover_image,
  cover_alt: p.cover_alt,
  keywords: p.keywords,
  categories: p.categories,
  content: p.content,
})

export function usePostEditor(initial: AdminPost) {
  const [state, dispatch] = useReducer(reducer, initial, (p) => {
    const post = pickFields(p)
    return { post, saved: post, past: [], future: [], lastEdit: { key: '', time: 0 } }
  })
  const [status, setStatus] = useState(initial.status)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const id = initial.post_id
  const dirty = state.post !== state.saved

  // Saving happens later (timers, button clicks), so it reads the newest state from here.
  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
  }, [state])
  const running = useRef<Promise<boolean> | null>(null)

  const save = useCallback(async (): Promise<boolean> => {
    await running.current // one save at a time, so an older one can't finish last
    const { post, saved } = latest.current
    if (post === saved) return true
    const { auto_slug, ...fields } = post
    const work = async () => {
      setSaving(true)
      setError('')
      try {
        const result = await api<AdminPost>('PUT', `/admin/posts/${id}`, {
          ...fields,
          title: post.title.trim() || 'Untitled post',
          slug: auto_slug ? '' : post.slug,
        })
        dispatch({ type: 'saved', sent: post, slug: result.slug })
        return true
      } catch (err) {
        setError((err as Error).message)
        return false
      } finally {
        setSaving(false)
      }
    }
    running.current = work()
    return running.current
  }, [id])

  // Drafts save themselves shortly after you stop typing. A published post waits
  // for the Update button, so readers never see half-finished edits.
  useEffect(() => {
    if (!dirty || status !== 'draft') return
    const timer = setTimeout(save, 1500)
    return () => clearTimeout(timer)
  }, [state.post, dirty, status, save])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const changeStatus = async (next: 'draft' | 'published') => {
    if (next === 'published' && !(await save())) return false
    try {
      const result = await api<AdminPost>('PUT', `/admin/posts/${id}/status`, { status: next })
      setStatus(result.status)
      setError('')
      if (next === 'published') dispatch({ type: 'published', slug: result.slug })
      return true
    } catch (err) {
      setError((err as Error).message)
      return false
    }
  }

  const changeRows = useCallback(
    (key: string, change: (rows: Row[]) => Row[]) => dispatch({ type: 'rows', change, key, time: Date.now() }),
    [],
  )
  const setFields = useCallback((changes: Partial<PostFields>) => dispatch({ type: 'fields', changes }), [])

  return {
    post: state.post,
    status,
    dirty,
    saving,
    error,
    save,
    changeStatus,
    changeRows,
    setFields,
    undo: state.past.length ? () => dispatch({ type: 'undo' }) : undefined,
    redo: state.future.length ? () => dispatch({ type: 'redo' }) : undefined,
  }
}
