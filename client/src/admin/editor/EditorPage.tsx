import { DndContext, DragOverlay, PointerSensor, useDraggable, useSensor, useSensors, type DragStartEvent } from '@dnd-kit/core'
import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router'
import { PostContent } from '../../content/PostContent'
import type { BlockType } from '../../shared/types'
import { useLoad } from '../../shared/useLoad'
import { usePageTitle } from '../../shared/usePageTitle'
import { Icon } from '../Icon'
import { Confirm } from '../Modal'
import type { AdminPost } from '../types'
import { GrowingInput } from './BlockEditor'
import { blockTypes, createBlock } from './blocks'
import { Canvas } from './Canvas'
import { findTarget } from './findTarget'
import { findBlock, insertBlock, moveBlock, type Target } from './grid'
import { BlockSettings, PostSettings } from './SettingsPanel'
import { usePostEditor } from './usePostEditor'

export function EditorPage() {
  const { id } = useParams()
  const { data, error, loading } = useLoad<AdminPost>(`/admin/posts/${id}`)
  if (error) return <p role="alert">{error.message}</p>
  if (!data || loading) return <p aria-busy="true">Loading…</p>
  return <Editor key={data.post_id} initial={data} />
}

type View = 'edit' | 'desktop' | 'phone'

function Editor({ initial }: { initial: AdminPost }) {
  const editor = usePostEditor(initial)
  const { post, status, dirty, saving, changeRows, setFields, save } = editor
  const rows = post.content.rows
  usePageTitle(post.title)

  const [view, setView] = useState<View>('edit')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [panel, setPanel] = useState<'post' | 'block'>('post')
  const selected = findBlock(rows, selectedId)
  const published = status === 'published'

  const select = (blockId: string | null) => {
    setSelectedId(blockId)
    setPanel(blockId ? 'block' : 'post')
  }

  // ---- Dragging ----
  const canvas = useRef<HTMLDivElement>(null)
  const pointer = useRef({ x: 0, y: 0 })
  const [drag, setDrag] = useState<{ type: BlockType; movingId: string | null } | null>(null)
  const [target, setTarget] = useState<Target | null>(null)
  // A press only becomes a drag after 6 pixels, so clicks still work.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  useEffect(() => {
    if (!drag) return
    const update = (event: Event) => {
      if (event instanceof PointerEvent) pointer.current = { x: event.clientX, y: event.clientY }
      if (canvas.current) setTarget(findTarget(canvas.current, pointer.current.x, pointer.current.y, rows, drag.movingId))
    }
    window.addEventListener('pointermove', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('pointermove', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [drag, rows])

  const onDragStart = ({ active }: DragStartEvent) => {
    const [kind, value] = String(active.id).split(':')
    const moving = kind === 'move' ? findBlock(rows, value) : undefined
    setView('edit')
    setDrag({ type: moving?.type ?? (value as BlockType), movingId: moving?.id ?? null })
  }
  const endDrag = () => {
    setDrag(null)
    setTarget(null)
  }
  const onDragEnd = () => {
    if (drag && target) {
      if (drag.movingId) changeRows('move', (rows) => moveBlock(rows, drag.movingId!, target))
      else add(drag.type, target)
    }
    endDrag()
  }

  const add = (type: BlockType, where?: Target) => {
    setView('edit')
    const block = createBlock(type)
    // A click adds below the selected block, or at the end.
    const row = rows.findIndex((r) => r.blocks.some((b) => b.id === selectedId))
    changeRows('add', (rows) => insertBlock(rows, block, where ?? { kind: 'row', index: row < 0 ? rows.length : row + 1 }))
    select(block.id)
    requestAnimationFrame(() => {
      const cell = canvas.current?.querySelector<HTMLElement>(`[data-block="${block.id}"]`)
      cell?.scrollIntoView({ block: 'nearest' })
      cell?.querySelector<HTMLElement>('textarea, [contenteditable="true"], input')?.focus()
    })
  }

  // ---- Keyboard ----
  const { undo, redo } = editor
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return
      const key = event.key.toLowerCase()
      if (key === 's') {
        event.preventDefault()
        void save()
      }
      // Inside a text field, Ctrl+Z belongs to that field.
      const typing = (event.target as HTMLElement).closest('input, textarea, [contenteditable="true"]')
      if (typing || (key !== 'z' && key !== 'y')) return
      event.preventDefault()
      if (key === 'y' || event.shiftKey) redo?.()
      else undo?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [save, undo, redo])

  // ---- Leaving with unsaved changes ----
  const blocker = useBlocker(dirty)
  useEffect(() => {
    if (blocker.state !== 'blocked' || published) return
    void save().then((ok) => (ok ? blocker.proceed() : blocker.reset()))
  }, [blocker, published, save])

  const saveState = editor.error ? `Not saved: ${editor.error}` : saving ? 'Saving…' : dirty ? 'Unsaved changes' : published ? 'Published' : 'Draft saved'

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={endDrag}>
      <div className="editor">
        <header className="editor-bar">
          <Link to="/admin/posts">All posts</Link>
          <span className={editor.error ? 'save-state failed' : 'save-state'} role="status">
            {saveState}
          </span>
          <div className="button-row">
            <button type="button" className="button" disabled={!undo} onClick={undo}>
              Undo
            </button>
            <button type="button" className="button" disabled={!redo} onClick={redo}>
              Redo
            </button>
          </div>
          <div className="segmented" role="group" aria-label="View">
            {(['edit', 'desktop', 'phone'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
                {{ edit: 'Edit', desktop: 'Preview', phone: 'Phone' }[v]}
              </button>
            ))}
          </div>
          <div className="button-row">
            {published && (
              <>
                <a className="button" href={`/posts/${post.slug}`} target="_blank" rel="noopener">
                  View post
                </a>
                <button type="button" className="button" disabled={saving} onClick={() => void editor.changeStatus('draft')}>
                  Unpublish
                </button>
                <button type="button" className="button button-main" disabled={!dirty || saving} onClick={() => void save()}>
                  Update
                </button>
              </>
            )}
            {!published && (
              <button type="button" className="button button-main" disabled={saving || !rows.length} onClick={() => void editor.changeStatus('published')}>
                Publish
              </button>
            )}
          </div>
        </header>

        <nav className="palette" aria-label="Blocks">
          <h2>Blocks</h2>
          {(Object.keys(blockTypes) as BlockType[]).map((type) => (
            <PaletteItem key={type} type={type} onAdd={() => add(type)} />
          ))}
        </nav>

        <div className="stage" data-theme="green" ref={canvas} onPointerDown={(e) => e.target === e.currentTarget && select(null)}>
          <div className={view === 'phone' ? 'page phone' : 'page'}>
            {view === 'edit' ? (
              <>
                <div className="post-header">
                  <h1>
                    <GrowingInput
                      label="Title"
                      placeholder="Title"
                      value={post.title === 'Untitled post' ? '' : post.title}
                      maxLength={250}
                      singleLine
                      onFocus={() => select(null)}
                      onText={(title) => setFields({ title })}
                    />
                  </h1>
                  {post.cover_image && <img className="cover" src={post.cover_image} alt="" />}
                </div>
                <Canvas
                  rows={rows}
                  selectedId={selectedId}
                  draggingId={drag?.movingId ?? null}
                  target={target}
                  onSelect={select}
                  changeRows={changeRows}
                />
              </>
            ) : (
              <>
                <div className="post-header">
                  <h1>{post.title}</h1>
                  {post.cover_image && <img className="cover" src={post.cover_image} alt={post.cover_alt} />}
                </div>
                <PostContent content={post.content} />
              </>
            )}
          </div>
        </div>

        <aside className="side-panel" aria-label="Settings">
          <div className="segmented" role="group" aria-label="Settings for">
            <button type="button" aria-pressed={panel === 'post' || !selected} onClick={() => setPanel('post')}>
              Post
            </button>
            <button type="button" aria-pressed={panel === 'block' && !!selected} disabled={!selected} onClick={() => setPanel('block')}>
              Block
            </button>
          </div>
          {panel === 'block' && selected ? (
            <BlockSettings key={selected.id} block={selected} rows={rows} changeRows={changeRows} />
          ) : (
            <PostSettings post={post} published={published} setFields={setFields} />
          )}
        </aside>
      </div>

      <DragOverlay dropAnimation={null}>{drag && <PaletteLabel type={drag.type} />}</DragOverlay>

      {blocker.state === 'blocked' && published && (
        <Confirm
          title="Leave without updating?"
          text="Your latest changes aren't on the blog yet. If you leave now, they are lost."
          action="Leave"
          cancel="Keep editing"
          onConfirm={() => blocker.proceed()}
          onClose={() => blocker.reset()}
        />
      )}
    </DndContext>
  )
}

function PaletteLabel({ type }: { type: BlockType }) {
  return (
    <span className="palette-item">
      <Icon d={blockTypes[type].icon} />
      {blockTypes[type].label}
    </span>
  )
}

function PaletteItem({ type, onAdd }: { type: BlockType; onAdd: () => void }) {
  const { setNodeRef, listeners, attributes } = useDraggable({ id: `new:${type}` })
  return (
    <button ref={setNodeRef} type="button" {...listeners} {...attributes} onClick={onAdd}>
      <PaletteLabel type={type} />
    </button>
  )
}
