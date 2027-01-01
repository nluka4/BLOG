import { useDraggable } from '@dnd-kit/core'
import type { PointerEvent, ReactNode } from 'react'
import type { Block, Row } from '../../shared/types'
import { Icon } from '../Icon'
import { BlockEditor } from './BlockEditor'
import { blockTypes } from './blocks'
import { COLUMNS, duplicateBlock, MIN_SPAN, newId, removeBlock, resizeBlock, updateBlock, type Target } from './grid'

type ChangeRows = (key: string, change: (rows: Row[]) => Row[]) => void

type Props = {
  rows: Row[]
  selectedId: string | null
  draggingId: string | null
  target: Target | null
  onSelect: (id: string | null) => void
  changeRows: ChangeRows
}

export function Canvas({ rows, selectedId, draggingId, target, onSelect, changeRows }: Props) {
  return (
    <div className="content canvas-rows">
      {rows.map((row, rowIndex) => {
        const line =
          target?.kind !== 'row' ? '' : target.index === rowIndex ? ' drop-above' : target.index === rows.length && rowIndex === rows.length - 1 ? ' drop-below' : ''
        return (
          <div className={`row${line}`} key={row.id} data-row={row.id}>
            {row.blocks.map((block, index) => {
              const beside = target?.kind === 'beside' && target.rowId === row.id
              const side = beside && target.index === index ? ' drop-left' : beside && target.index === index + 1 && index === row.blocks.length - 1 ? ' drop-right' : ''
              return (
                <Cell
                  key={block.id}
                  block={block}
                  side={side}
                  selected={block.id === selectedId}
                  dragging={block.id === draggingId}
                  onSelect={onSelect}
                  changeRows={changeRows}
                >
                  {index < row.blocks.length - 1 && <ResizeHandle row={row} index={index} changeRows={changeRows} />}
                </Cell>
              )
            })}
          </div>
        )
      })}
      {rows.length === 0 && (
        <p className={target ? 'canvas-empty drop-here' : 'canvas-empty'}>Drag a block here, or click one to add it.</p>
      )}
    </div>
  )
}

type CellProps = {
  block: Block
  side: string
  selected: boolean
  dragging: boolean
  onSelect: Props['onSelect']
  changeRows: ChangeRows
  children: ReactNode
}

function Cell({ block, side, selected, dragging, onSelect, changeRows, children }: CellProps) {
  const { label, icon } = blockTypes[block.type]
  const { setNodeRef, listeners, attributes } = useDraggable({ id: `move:${block.id}` })

  return (
    <div
      ref={setNodeRef}
      data-block={block.id}
      className={`cell edit-cell${selected ? ' selected' : ''}${dragging ? ' dragging' : ''}${side}`}
      style={{ '--span': block.span } as React.CSSProperties}
      onPointerDown={() => onSelect(block.id)}
      onFocus={() => onSelect(block.id)}
    >
      <div className="cell-bar">
        <button type="button" className="grip" {...listeners} {...attributes} aria-label={`Move ${label}`} title="Drag to move">
          <Icon d={icon} size={15} />
          {label}
        </button>
        <button
          type="button"
          onClick={() => {
            const copy = newId()
            changeRows('duplicate', (rows) => duplicateBlock(rows, block.id, copy))
            onSelect(copy)
          }}
        >
          Copy
        </button>
        <button
          type="button"
          onClick={() => {
            changeRows('remove', (rows) => removeBlock(rows, block.id))
            onSelect(null)
          }}
        >
          Delete
        </button>
      </div>
      <BlockEditor
        block={block}
        selected={selected}
        onChange={(changes) => changeRows(`edit:${block.id}`, (rows) => updateBlock(rows, block.id, changes))}
      />
      {children}
    </div>
  )
}

function ResizeHandle({ row, index, changeRows }: { row: Row; index: number; changeRows: ChangeRows }) {
  const span = row.blocks[index].span
  const resize = (next: number) => changeRows(`resize:${row.id}`, (rows) => resizeBlock(rows, row.id, index, next))

  const start = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const handle = event.currentTarget
    const column = handle.closest('[data-row]')!.getBoundingClientRect().width / COLUMNS
    const from = event.clientX
    handle.setPointerCapture(event.pointerId)
    const move = (e: globalThis.PointerEvent) => resize(span + (e.clientX - from) / column)
    const stop = () => {
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', stop)
      handle.removeEventListener('pointercancel', stop)
    }
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', stop)
    handle.addEventListener('pointercancel', stop)
  }

  return (
    <div
      className="resize"
      role="separator"
      aria-orientation="vertical"
      aria-label="Block width"
      aria-valuenow={span}
      aria-valuemin={MIN_SPAN}
      aria-valuemax={span + row.blocks[index + 1].span - MIN_SPAN}
      tabIndex={0}
      title="Drag to change the width"
      onPointerDown={start}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') resize(span - 1)
        if (e.key === 'ArrowRight') resize(span + 1)
      }}
    />
  )
}
