import { useLayoutEffect, useRef, useState, type DragEvent, type TextareaHTMLAttributes } from 'react'
import { BlockView } from '../../content/BlockView'
import type { Block } from '../../shared/types'
import { ImagePicker } from '../ImagePicker'
import { useUpload } from '../useUpload'
import { youtubeId } from './blocks'
import { RichText } from './RichText'

type Props = { block: Block; selected: boolean; onChange: (changes: object) => void }

// The block while you edit it: same markup and styles as BlockView, but you can type in it.
export function BlockEditor({ block, selected, onChange }: Props) {
  switch (block.type) {
    case 'heading': {
      const Tag = `h${block.data.level}` as const
      return (
        <Tag>
          <GrowingInput
            label="Heading"
            placeholder="Heading"
            value={block.data.text}
            maxLength={300}
            singleLine
            style={{ textAlign: block.data.align }}
            onText={(text) => onChange({ text })}
          />
        </Tag>
      )
    }
    case 'text':
      return <RichText html={block.data.html} selected={selected} onChange={(html) => onChange({ html })} />
    case 'image':
      return <ImageBlock block={block} onChange={onChange} />
    case 'gallery':
      return <GalleryBlock block={block} onChange={onChange} />
    case 'youtube':
      return block.data.videoId ? <BlockView block={block} /> : <YoutubeInput onVideo={(videoId) => onChange({ videoId })} />
    case 'code':
      return (
        <div className="code">
          <GrowingInput
            label="Code"
            placeholder="Paste or write code"
            value={block.data.code}
            maxLength={50_000}
            spellCheck={false}
            wrap="off"
            onText={(code) => onChange({ code })}
            onKeyDown={(e) => {
              // Tab indents. Escape first, then Tab, leaves the field with the keyboard.
              if (e.key === 'Escape') e.currentTarget.blur()
              if (e.key !== 'Tab' || e.shiftKey) return
              e.preventDefault()
              e.currentTarget.setRangeText('  ', e.currentTarget.selectionStart, e.currentTarget.selectionEnd, 'end')
              onChange({ code: e.currentTarget.value })
            }}
          />
        </div>
      )
    case 'quote':
      return (
        <figure className="quote">
          <blockquote>
            <GrowingInput label="Quote" placeholder="Quote" value={block.data.text} maxLength={2000} onText={(text) => onChange({ text })} />
          </blockquote>
          {block.data.source && <figcaption>{block.data.source}</figcaption>}
        </figure>
      )
    case 'callout':
      return (
        <aside className={`callout callout-${block.data.tone}`}>
          <strong>{{ note: 'Note', tip: 'Tip', warning: 'Warning' }[block.data.tone]}</strong>
          <GrowingInput label="Callout" placeholder="Something worth pointing out" value={block.data.text} maxLength={2000} onText={(text) => onChange({ text })} />
        </aside>
      )
    case 'divider':
      return <BlockView block={block} />
  }
}

type GrowingInputProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> & {
  label: string
  onText: (text: string) => void
  singleLine?: boolean
}

// A text field that looks like plain text and is always as tall as what's in it.
export function GrowingInput({ label, onText, singleLine, ...props }: GrowingInputProps) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const field = ref.current
    if (!field) return
    const fit = () => {
      field.style.height = '0'
      field.style.height = `${field.scrollHeight}px`
    }
    fit()
    // Narrower blocks wrap more, so the height depends on the width too.
    let width = field.clientWidth
    const observer = new ResizeObserver(() => {
      if (field.clientWidth !== width) {
        width = field.clientWidth
        fit()
      }
    })
    observer.observe(field)
    return () => observer.disconnect()
  }, [props.value])

  return (
    <textarea
      ref={ref}
      rows={1}
      className="growing"
      aria-label={label}
      {...props}
      onChange={(e) => onText(singleLine ? e.target.value.replace(/\n/g, ' ') : e.target.value)}
    />
  )
}

// Lets you drop image files from your computer onto a block.
const useFileDrop = (upload: (files: FileList) => void) => {
  const [over, setOver] = useState(false)
  return {
    over,
    events: {
      onDragOver: (e: DragEvent) => {
        if (!e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        setOver(true)
      },
      onDragLeave: () => setOver(false),
      onDrop: (e: DragEvent) => {
        e.preventDefault()
        setOver(false)
        upload(e.dataTransfer.files)
      },
    },
  }
}

type BlockOf<T extends Block['type']> = Extract<Block, { type: T }>

function ImageBlock({ block, onChange }: { block: BlockOf<'image'>; onChange: Props['onChange'] }) {
  const [picking, setPicking] = useState(false)
  const { upload, uploading, error } = useUpload(([image]) => onChange({ url: image.url }))
  const { over, events } = useFileDrop((files) => void upload([files[0]]))

  return (
    <div {...events} className={over ? 'file-over' : undefined}>
      {block.data.url ? (
        <BlockView block={block} />
      ) : (
        <button type="button" className="drop-zone" disabled={uploading} onClick={() => setPicking(true)}>
          {uploading ? 'Uploading…' : 'Choose an image, or drop a file here'}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {picking && (
        <ImagePicker
          onClose={() => setPicking(false)}
          onPick={([image]) => {
            onChange({ url: image.url })
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}

function GalleryBlock({ block, onChange }: { block: BlockOf<'gallery'>; onChange: Props['onChange'] }) {
  const [picking, setPicking] = useState(false)
  const { images } = block.data
  const add = (more: { url: string }[]) =>
    onChange({ images: [...images, ...more.map(({ url }) => ({ url, alt: '' }))].slice(0, 30) })
  const { upload, uploading, error } = useUpload(add)
  const { over, events } = useFileDrop((files) => void upload(files))

  return (
    <div {...events} className={over ? 'file-over' : undefined}>
      <BlockView block={block} />
      <button type="button" className={images.length ? 'add-more' : 'drop-zone'} disabled={uploading} onClick={() => setPicking(true)}>
        {uploading ? 'Uploading…' : images.length ? 'Add images' : 'Choose images, or drop files here'}
      </button>
      {error && <p role="alert">{error}</p>}
      {picking && (
        <ImagePicker
          multiple
          onClose={() => setPicking(false)}
          onPick={(more) => {
            add(more)
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}

export function YoutubeInput({ onVideo }: { onVideo: (id: string) => void }) {
  const [text, setText] = useState('')
  return (
    <div className="drop-zone">
      <label>
        Paste a YouTube link
        <input
          value={text}
          placeholder="https://www.youtube.com/watch?v=…"
          onChange={(e) => {
            setText(e.target.value)
            const id = youtubeId(e.target.value)
            // A bare 11-letter word could be half-typed, so only full links apply at once.
            if (id && e.target.value.includes('/')) onVideo(id)
          }}
        />
      </label>
      {text.length > 12 && !youtubeId(text) && <span role="alert">That doesn't look like a YouTube video link</span>}
    </div>
  )
}
