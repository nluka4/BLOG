import { useState } from 'react'
import { api } from '../shared/api'
import type { Media } from './types'

const MAX_BYTES = 4_000_000

// Photos from a phone are often bigger than the server accepts, and than any reader needs.
// Redrawing them at most 2400 pixels wide or high makes them many times smaller.
async function shrink(file: File): Promise<File> {
  if (file.size <= MAX_BYTES || file.type === 'image/gif') return file // a GIF would lose its animation
  const picture = await createImageBitmap(file)
  const scale = Math.min(1, 2400 / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85))
  return blob ? new File([blob], file.name, { type: blob.type }) : file
}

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
      try {
        const form = new FormData()
        form.append('file', await shrink(file))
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
