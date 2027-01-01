import type { Content } from '../shared/types'
import { BlockView } from './BlockView'

// A post's grid: each row has 12 columns, and each block takes up "span" of them.
// On narrow screens content.css stacks the blocks.
export function PostContent({ content }: { content: Content }) {
  return (
    <div className="content">
      {content.rows.map((row) => (
        <div className="row" key={row.id}>
          {row.blocks.map((block) => (
            <div className="cell" key={block.id} style={{ '--span': block.span } as React.CSSProperties}>
              <BlockView block={block} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
