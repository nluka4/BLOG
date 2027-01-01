import { useState } from 'react'
import { api } from '../shared/api'
import { plural } from '../shared/format'
import { useLoad } from '../shared/useLoad'
import { Confirm } from './Modal'
import type { Media } from './types'
import { useUpload } from './useUpload'

const size = (bytes: number) => (bytes < 1_000_000 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`)

export function ImagesPage() {
  const { data: media, error, reload } = useLoad<Media[]>('/admin/media')
  const { upload, uploading, error: uploadError } = useUpload(reload)
  const [deleting, setDeleting] = useState<Media | null>(null)
  const [problem, setProblem] = useState('')

  const remove = async (item: Media) => {
    setDeleting(null)
    setProblem('')
    try {
      await api('DELETE', `/admin/media/${item.media_id}`)
      reload()
    } catch (err) {
      setProblem((err as Error).message)
    }
  }

  const message = problem || uploadError || error?.message
  return (
    <>
      <header className="page-header">
        <h1>Images</h1>
        <label className="button button-main upload-button">
          {uploading ? 'Uploading…' : 'Upload images'}
          <input
            type="file"
            className="visually-hidden"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            disabled={uploading}
            onChange={(e) => {
              void upload(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
      </header>
      {message && <p role="alert">{message}</p>}
      {media?.length === 0 && <p className="nothing">Images you upload here or in the editor are kept in one place, so you can use them in any post.</p>}
      <div className="image-grid">
        {media?.map((m) => (
          <figure key={m.media_id}>
            <img src={m.url} alt="" loading="lazy" />
            <figcaption>
              <strong title={m.original_name}>{m.original_name}</strong>
              <span>
                {size(m.size_bytes)}, {m.used_in ? `used in ${plural(m.used_in, 'post')}` : 'not used'}
              </span>
              {!m.used_in && (
                <button type="button" aria-label={`Delete ${m.original_name}`} onClick={() => setDeleting(m)}>
                  Delete
                </button>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      {deleting && (
        <Confirm
          title="Delete this image?"
          text={`"${deleting.original_name}" is deleted for good.`}
          action="Delete image"
          onConfirm={() => void remove(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}
