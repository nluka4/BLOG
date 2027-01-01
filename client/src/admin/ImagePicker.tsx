import { useState, type FormEvent } from 'react'
import type { ImageData } from '../shared/types'
import { useLoad } from '../shared/useLoad'
import { Modal } from './Modal'
import type { Media } from './types'
import { useUpload } from './useUpload'

type Props = { multiple?: boolean; onPick: (images: ImageData[]) => void; onClose: () => void }

// Choose images you already uploaded, upload new ones, or use an address from the web.
export function ImagePicker({ multiple = false, onPick, onClose }: Props) {
  const { data: media, error, reload } = useLoad<Media[]>('/admin/media')
  const [chosen, setChosen] = useState<string[]>([])
  const [address, setAddress] = useState('')

  const pick = (urls: string[]) => onPick(urls.map((url) => ({ url, alt: '' })))
  const { upload, uploading, error: uploadError } = useUpload((images) => {
    const urls = images.map((i) => i.url)
    if (!multiple) return pick(urls.slice(0, 1))
    setChosen((old) => [...old, ...urls])
    reload()
  })

  const choose = (url: string) => {
    if (!multiple) return pick([url])
    setChosen((old) => (old.includes(url) ? old.filter((u) => u !== url) : [...old, url]))
  }
  const addAddress = (event: FormEvent) => {
    event.preventDefault()
    pick([address.trim()])
  }

  return (
    <Modal title={multiple ? 'Choose images' : 'Choose an image'} onClose={onClose} wide>
      <div className="picker-sources">
        <label className="button button-main upload-button">
          {uploading ? 'Uploading…' : 'Upload from computer'}
          <input
            type="file"
            className="visually-hidden"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            multiple={multiple}
            disabled={uploading}
            onChange={(e) => {
              void upload(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
        <form onSubmit={addAddress}>
          <input
            type="url"
            required
            pattern="https://.+"
            title="An address that starts with https://"
            aria-label="Image address"
            placeholder="or paste https:// image address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <button type="submit" className="button">
            Use
          </button>
        </form>
      </div>
      {(error || uploadError) && <p role="alert">{uploadError || error?.message}</p>}
      <div className="picker-grid">
        {media?.map((m) => (
          <button
            key={m.media_id}
            type="button"
            title={m.original_name}
            aria-label={m.original_name}
            aria-pressed={chosen.includes(m.url)}
            onClick={() => choose(m.url)}
          >
            <img src={m.url} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {media?.length === 0 && <p>Images you upload are kept here, so you can use them again.</p>}
      {multiple && (
        <div className="modal-actions">
          <button type="button" className="button button-main" disabled={!chosen.length} onClick={() => pick(chosen)}>
            Add {chosen.length || ''} {chosen.length === 1 ? 'image' : 'images'}
          </button>
        </div>
      )}
    </Modal>
  )
}
