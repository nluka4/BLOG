import type { Block, Row } from '../../shared/types'

// Pure functions: each takes the rows and returns new ones, never changing the originals.
// That is what makes undo possible, and it keeps them easy to test (tests/grid.test.js).

export const COLUMNS = 12
export const MIN_SPAN = 3
export const MAX_BLOCKS = COLUMNS / MIN_SPAN

// Where a dragged block will land: as a new row, or beside the blocks of an existing one.
export type Target = { kind: 'row'; index: number } | { kind: 'beside'; rowId: string; index: number }

export const newId = () => crypto.randomUUID().slice(0, 8)

const shareEqually = (blocks: Block[]): Block[] =>
  blocks.map((block) => ({ ...block, span: COLUMNS / blocks.length }))

const insertAt = <T>(list: T[], index: number, item: T) => [...list.slice(0, index), item, ...list.slice(index)]

export const findBlock = (rows: Row[], id: string | null) =>
  rows.flatMap((row) => row.blocks).find((block) => block.id === id)

export function insertBlock(rows: Row[], block: Block, target: Target): Row[] {
  if (target.kind === 'row') {
    return insertAt(rows, target.index, { id: newId(), blocks: [{ ...block, span: COLUMNS }] })
  }
  return rows.map((row) =>
    row.id === target.rowId && row.blocks.length < MAX_BLOCKS
      ? { ...row, blocks: shareEqually(insertAt(row.blocks, target.index, block)) }
      : row,
  )
}

export function removeBlock(rows: Row[], id: string): Row[] {
  return rows
    .map((row) => {
      const blocks = row.blocks.filter((block) => block.id !== id)
      return blocks.length === row.blocks.length ? row : { ...row, blocks: shareEqually(blocks) }
    })
    .filter((row) => row.blocks.length > 0)
}

export function moveBlock(rows: Row[], id: string, target: Target): Row[] {
  const block = findBlock(rows, id)
  const from = rows.find((row) => row.blocks.some((b) => b.id === id))
  if (!block || !from) return rows

  // Reordering within one row keeps every block's width.
  if (target.kind === 'beside' && target.rowId === from.id) {
    const old = from.blocks.indexOf(block)
    const others = from.blocks.filter((b) => b !== block)
    const blocks = insertAt(others, target.index > old ? target.index - 1 : target.index, block)
    return rows.map((row) => (row === from ? { ...row, blocks } : row))
  }
  if (target.kind === 'beside') {
    const to = rows.find((row) => row.id === target.rowId)
    if (!to || to.blocks.length >= MAX_BLOCKS) return rows
  }

  // Insert the copy under a temporary id first, so the target's index still means
  // the same place, then remove the original.
  const moved = removeBlock(insertBlock(rows, { ...block, id: 'moving' }, target), id)
  return moved.map((row) => ({
    ...row,
    blocks: row.blocks.map((b) => (b.id === 'moving' ? { ...b, id } : b)),
  }))
}

// Moves the line between block "index" and the one after it.
export function resizeBlock(rows: Row[], rowId: string, index: number, span: number): Row[] {
  return rows.map((row) => {
    if (row.id !== rowId || !row.blocks[index + 1]) return row
    const total = row.blocks[index].span + row.blocks[index + 1].span
    const left = Math.min(total - MIN_SPAN, Math.max(MIN_SPAN, Math.round(span)))
    return {
      ...row,
      blocks: row.blocks.map((block, i) =>
        i === index ? { ...block, span: left } : i === index + 1 ? { ...block, span: total - left } : block,
      ),
    }
  })
}

export function duplicateBlock(rows: Row[], id: string, copyId: string): Row[] {
  const block = findBlock(rows, id)
  const index = rows.findIndex((row) => row.blocks.some((b) => b.id === id))
  return block ? insertBlock(rows, { ...structuredClone(block), id: copyId }, { kind: 'row', index: index + 1 }) : rows
}

export function updateBlock(rows: Row[], id: string, changes: object): Row[] {
  return rows.map((row) =>
    row.blocks.some((b) => b.id === id)
      ? { ...row, blocks: row.blocks.map((b) => (b.id === id ? ({ ...b, data: { ...b.data, ...changes } } as Block) : b)) }
      : row,
  )
}
