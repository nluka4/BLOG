import { useState, type KeyboardEvent } from 'react'
import type { Block, Row } from '../../shared/types'
import { useLoad } from '../../shared/useLoad'
import { ImagePicker } from '../ImagePicker'
import { blockTypes, languages } from './blocks'
import { moveBlock, type Target, updateBlock } from './grid'
import type { PostFields } from './usePostEditor'

type ChangeRows = (key: string, change: (rows: Row[]) => Row[]) => void

// ---- Small form pieces ----

type FieldProps = { label: string; value: string; onText: (v: string) => void; hint?: string; max?: number; rows?: number }

function Field({ label, value, onText, hint, max, rows }: FieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      {rows ? (
        <textarea rows={rows} value={value} maxLength={max} onChange={(e) => onText(e.target.value)} />
      ) : (
        <input value={value} maxLength={max} onChange={(e) => onText(e.target.value)} />
      )}
      {hint && <small>{hint}</small>}
    </label>
  )
}

type ChoiceProps<T> = { label: string; value: T; options: [T, string][]; onPick: (value: T) => void }

function Choice<T extends string | number>({ label, value, options, onPick }: ChoiceProps<T>) {
  return (
    <fieldset className="field choice">
      <legend>{label}</legend>
      <div>
        {options.map(([option, name]) => (
          <button key={option} type="button" aria-pressed={option === value} onClick={() => onPick(option)}>
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

type TagsProps = { label: string; hint: string; values: string[]; suggestions?: string[]; max: number; onChange: (v: string[]) => void }

// Type a word and press Enter or comma to add it.
function Tags({ label, hint, values, suggestions = [], max, onChange }: TagsProps) {
  const [text, setText] = useState('')
  const add = (raw: string) => {
    const known = (word: string) => values.some((v) => v.toLowerCase() === word.toLowerCase())
    const words = raw.split(',').map((w) => w.trim()).filter((w) => w && !known(w))
    if (words.length) onChange([...values, ...new Set(words)].slice(0, max))
    setText('')
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      add(text)
    }
    if (e.key === 'Backspace' && !text) onChange(values.slice(0, -1))
  }
  const unused = suggestions.filter((s) => !values.includes(s)).slice(0, 8)
  const id = `tags-${label.toLowerCase()}`

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="tags">
        {values.map((value) => (
          <button key={value} type="button" aria-label={`Remove ${value}`} onClick={() => onChange(values.filter((v) => v !== value))}>
            {value} ×
          </button>
        ))}
        <input
          id={id}
          value={text}
          maxLength={60}
          onChange={(e) => (e.target.value.includes(',') ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={onKeyDown}
          onBlur={() => add(text)}
        />
      </div>
      {unused.length > 0 && (
        <div className="suggestions">
          {unused.map((s) => (
            <button key={s} type="button" onClick={() => add(s)}>
              + {s}
            </button>
          ))}
        </div>
      )}
      <small>{hint}</small>
    </div>
  )
}

// ---- Post settings ----

type PostSettingsProps = { post: PostFields; published: boolean; setFields: (changes: Partial<PostFields>) => void }

export function PostSettings({ post, published, setFields }: PostSettingsProps) {
  const [picking, setPicking] = useState(false)
  const { data: categories } = useLoad<string[]>('/admin/categories')

  return (
    <div className="settings">
      <div className="field">
        <span>Cover image</span>
        {post.cover_image && <img src={post.cover_image} alt="" />}
        <div className="button-row">
          <button type="button" className="button" onClick={() => setPicking(true)}>
            {post.cover_image ? 'Replace' : 'Choose image'}
          </button>
          {post.cover_image && (
            <button type="button" className="button" onClick={() => setFields({ cover_image: null, cover_alt: '' })}>
              Remove
            </button>
          )}
        </div>
      </div>
      {post.cover_image && (
        <Field
          label="Cover description"
          value={post.cover_alt}
          max={300}
          hint="Read aloud to people who can't see the image."
          onText={(cover_alt) => setFields({ cover_alt })}
        />
      )}
      <Field
        label="Summary"
        rows={4}
        max={400}
        value={post.excerpt}
        hint="Shown in the post list, in Google and when the link is shared."
        onText={(excerpt) => setFields({ excerpt })}
      />
      <Tags
        label="Categories"
        hint="Readers filter by these. Press Enter to add."
        values={post.categories}
        suggestions={categories}
        max={10}
        onChange={(categories) => setFields({ categories })}
      />
      <Tags
        label="Keywords"
        hint="Help readers find the post in search. The dashboard shows views per keyword."
        values={post.keywords}
        max={20}
        onChange={(keywords) => setFields({ keywords: keywords.map((k) => k.toLowerCase()) })}
      />
      <Field
        label="Address"
        value={post.slug}
        max={200}
        hint={
          published
            ? 'This post is public. Changing the address breaks links people already have.'
            : post.auto_slug
              ? 'Follows the title until you edit it.'
              : `/posts/${post.slug}`
        }
        onText={(slug) => setFields({ slug, auto_slug: false })}
      />
      {picking && (
        <ImagePicker
          onClose={() => setPicking(false)}
          onPick={([image]) => {
            setFields({ cover_image: image.url })
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}

// ---- Block settings ----

type BlockSettingsProps = { block: Block; rows: Row[]; changeRows: ChangeRows }

export function BlockSettings({ block, rows, changeRows }: BlockSettingsProps) {
  const set = (changes: object) => changeRows(`edit:${block.id}`, (rows) => updateBlock(rows, block.id, changes))
  return (
    <div className="settings">
      <h2>{blockTypes[block.type].label}</h2>
      <BlockOptions block={block} set={set} />
      <MoveButtons block={block} rows={rows} changeRows={changeRows} />
    </div>
  )
}

function BlockOptions({ block, set }: { block: Block; set: (changes: object) => void }) {
  const [picking, setPicking] = useState(false)

  switch (block.type) {
    case 'heading':
      return (
        <>
          <Choice label="Size" value={block.data.level} options={[[2, 'Large'], [3, 'Medium'], [4, 'Small']]} onPick={(level) => set({ level })} />
          <Choice label="Position" value={block.data.align} options={[['left', 'Left'], ['center', 'Centre']]} onPick={(align) => set({ align })} />
        </>
      )
    case 'image':
      return (
        <>
          {block.data.url && (
            <button type="button" className="button" onClick={() => setPicking(true)}>
              Replace image
            </button>
          )}
          <Field label="Description" value={block.data.alt} max={300} hint="Read aloud to people who can't see the image." onText={(alt) => set({ alt })} />
          <Field label="Caption" value={block.data.caption} max={500} hint="Shown below the image." onText={(caption) => set({ caption })} />
          <Choice label="Size" value={block.data.size} options={[['small', 'Small'], ['medium', 'Medium'], ['full', 'Full']]} onPick={(size) => set({ size })} />
          {picking && (
            <ImagePicker
              onClose={() => setPicking(false)}
              onPick={([image]) => {
                set({ url: image.url })
                setPicking(false)
              }}
            />
          )}
        </>
      )
    case 'gallery': {
      const { images, columns } = block.data
      const swap = (i: number) => set({ images: images.with(i, images[i + 1]).with(i + 1, images[i]) })
      return (
        <>
          <Choice label="Columns" value={columns} options={[[2, '2'], [3, '3'], [4, '4']]} onPick={(columns) => set({ columns })} />
          {images.map((image, i) => (
            <div className="gallery-item" key={`${image.url}-${i}`}>
              <img src={image.url} alt="" />
              <input
                aria-label={`Description of image ${i + 1}`}
                placeholder="Description"
                value={image.alt}
                maxLength={300}
                onChange={(e) => set({ images: images.with(i, { ...image, alt: e.target.value }) })}
              />
              <button type="button" aria-label={`Move image ${i + 1} earlier`} disabled={i === 0} onClick={() => swap(i - 1)}>
                ↑
              </button>
              <button type="button" aria-label={`Move image ${i + 1} later`} disabled={i === images.length - 1} onClick={() => swap(i)}>
                ↓
              </button>
              <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => set({ images: images.filter((_, n) => n !== i) })}>
                ×
              </button>
            </div>
          ))}
        </>
      )
    }
    case 'youtube':
      return (
        <>
          <Field label="Caption" value={block.data.caption} max={500} hint="Shown below the video." onText={(caption) => set({ caption })} />
          {block.data.videoId && (
            <button type="button" className="button" onClick={() => set({ videoId: '' })}>
              Use another video
            </button>
          )}
        </>
      )
    case 'code':
      return (
        <label className="field">
          <span>Language</span>
          <select value={block.data.language} onChange={(e) => set({ language: e.target.value })}>
            {languages.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <small>Colours appear in the preview and on the blog.</small>
        </label>
      )
    case 'quote':
      return <Field label="Who said it" value={block.data.source} max={200} onText={(source) => set({ source })} />
    case 'callout':
      return <Choice label="Kind" value={block.data.tone} options={[['note', 'Note'], ['tip', 'Tip'], ['warning', 'Warning']]} onPick={(tone) => set({ tone })} />
    case 'text':
      return <p>Select words to format them with the bar above the text.</p>
    case 'divider':
      return <p>A thin line between two parts of the post.</p>
  }
}

// The same moves as dragging, for the keyboard or for small screens.
function MoveButtons({ block, rows, changeRows }: BlockSettingsProps) {
  const rowIndex = rows.findIndex((row) => row.blocks.some((b) => b.id === block.id))
  const row = rows[rowIndex]
  if (!row) return null
  const index = row.blocks.findIndex((b) => b.id === block.id)
  const alone = row.blocks.length === 1

  const move = (target: Target) => changeRows('move', (rows) => moveBlock(rows, block.id, target))
  return (
    <fieldset className="field choice">
      <legend>Move</legend>
      <div>
        <button type="button" disabled={alone && rowIndex === 0} onClick={() => move({ kind: 'row', index: alone ? rowIndex - 1 : rowIndex })}>
          Up
        </button>
        <button type="button" disabled={alone && rowIndex === rows.length - 1} onClick={() => move({ kind: 'row', index: alone ? rowIndex + 2 : rowIndex + 1 })}>
          Down
        </button>
        <button type="button" disabled={index === 0} onClick={() => move({ kind: 'beside', rowId: row.id, index: index - 1 })}>
          Left
        </button>
        <button type="button" disabled={index === row.blocks.length - 1} onClick={() => move({ kind: 'beside', rowId: row.id, index: index + 2 })}>
          Right
        </button>
      </div>
    </fieldset>
  )
}
