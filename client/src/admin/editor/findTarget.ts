import type { Row } from '../../shared/types'
import { MAX_BLOCKS, type Target } from './grid'

// Finds where a block would land for a pointer position, by looking at what is on screen.
// The outer quarter of a block means "beside it"; the rest means "above" or "below" its row.
export function findTarget(canvas: HTMLElement, x: number, y: number, rows: Row[], movingId: string | null): Target | null {
  const area = canvas.getBoundingClientRect()
  if (x < area.left || x > area.right || y < area.top || y > area.bottom) return null

  const elements = [...canvas.querySelectorAll<HTMLElement>('[data-row]')]
  for (const [rowIndex, element] of elements.entries()) {
    const box = element.getBoundingClientRect()
    if (y > box.bottom) continue
    if (y < box.top) return { kind: 'row', index: rowIndex }

    const row = rows[rowIndex]
    const hasRoom = row.blocks.length < MAX_BLOCKS || row.blocks.some((b) => b.id === movingId)
    const isAlone = row.blocks.length === 1 && row.blocks[0].id === movingId
    if (hasRoom && !isAlone) {
      const cells = [...element.querySelectorAll<HTMLElement>('[data-block]')]
      for (const [index, cell] of cells.entries()) {
        const { left, right, width } = cell.getBoundingClientRect()
        const edge = Math.min(120, width / 4)
        if (x < left + edge) return { kind: 'beside', rowId: row.id, index }
        if (x <= right && x > right - edge) return { kind: 'beside', rowId: row.id, index: index + 1 }
        if (x <= right) break
        if (index === cells.length - 1) return { kind: 'beside', rowId: row.id, index: index + 1 }
      }
    }
    return { kind: 'row', index: y < box.top + box.height / 2 ? rowIndex : rowIndex + 1 }
  }
  return { kind: 'row', index: rows.length }
}
