import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from './api'

type State<T> = { path: string; data?: T; error?: ApiError }

// Loads something from the API and keeps it in state.
// While a new path loads, the previous data stays visible instead of flickering away.
export function useLoad<T>(path: string) {
  const [state, setState] = useState<State<T>>({ path: '' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let current = true
    api<T>('GET', path)
      .then((data) => current && setState({ path, data }))
      .catch((error: ApiError) => current && setState({ path, error }))
    return () => {
      current = false // a slower, older answer must not overwrite a newer one
    }
  }, [path, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const setData = useCallback((data: T) => setState((s) => ({ ...s, data })), [])
  return { data: state.data, error: state.error, loading: state.path !== path, reload, setData }
}
