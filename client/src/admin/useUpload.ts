import { useState } from 'react'
import { api } from '../shared/api'
import type { Media } from './types'

// Uploads images one after another and reports the ones that worked.
export function useUpload(onUploaded: (images: Media[]) => void) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const upload = async (files: FileList | File[] | null) => {
    if (!files?.length) return
    setUploading(true)
    setError('')
    const done: Media[] = []
    for (const file of Array.from(files)) {
      const form = new FormData()
      form.append('file', file)
      try {
        done.push(await api<Media>('POST', '/admin/media', form))
      } catch (err) {
        setError(`${file.name}: ${(err as Error).message}`)
      }
    }
    setUploading(false)
    if (done.length) onUploaded(done)
  }

  return { upload, uploading, error }
}
