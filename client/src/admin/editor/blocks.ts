import type { Block, BlockData, BlockType } from '../../shared/types'
import { COLUMNS, newId } from './grid'

// Everything the left panel offers. icon is the "d" of a 24x24 SVG path.
// To add a block type: add it here, in shared/types.ts, in BlockView, in BlockEditor
// and in lib/content.js on the server.
type Definition<T extends BlockType> = { label: string; icon: string; empty: () => BlockData[T] }

export const blockTypes: { [T in BlockType]: Definition<T> } = {
  heading: { label: 'Heading', icon: 'M6 5v14M18 5v14M6 12h12', empty: () => ({ text: '', level: 2, align: 'left' }) },
  text: { label: 'Text', icon: 'M4 6h16M4 10h16M4 14h16M4 18h10', empty: () => ({ html: '' }) },
  image: {
    label: 'Image',
    icon: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
    empty: () => ({ url: '', alt: '', caption: '', size: 'full' }),
  },
  gallery: {
    label: 'Gallery',
    icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    empty: () => ({ images: [], columns: 3 }),
  },
  youtube: { label: 'YouTube', icon: 'M3 6h18v12H3zM10 9.5v5l4.5-2.5z', empty: () => ({ videoId: '', caption: '' }) },
  code: { label: 'Code', icon: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14', empty: () => ({ code: '', language: 'javascript' }) },
  quote: { label: 'Quote', icon: 'M5 17c3-1 4-3 4-6H5V6h5v5M14 17c3-1 4-3 4-6h-4V6h5v5', empty: () => ({ text: '', source: '' }) },
  callout: { label: 'Callout', icon: 'M4 5h16v11H11l-4 4v-4H4zM12 8v2.5M12 13h.01', empty: () => ({ text: '', tone: 'note' }) },
  divider: { label: 'Divider', icon: 'M4 12h16', empty: () => ({}) },
}

export const createBlock = (type: BlockType): Block =>
  ({ id: newId(), type, span: COLUMNS, data: blockTypes[type].empty() }) as Block

export const languages = [
  'javascript', 'typescript', 'html', 'css', 'json', 'bash', 'sql', 'python', 'java', 'csharp', 'cpp', 'go', 'php', 'yaml', 'plaintext',
]

// Accepts every usual form: watch?v=, youtu.be/, /shorts/, /embed/, /live/ or the bare id.
export function youtubeId(input: string): string | null {
  const text = input.trim()
  if (/^[\w-]{11}$/.test(text)) return text
  try {
    const url = new URL(/^https?:/.test(text) ? text : `https://${text}`)
    const host = url.hostname.replace(/^(www|m|music)\./, '')
    let id: string | null = null
    if (host === 'youtu.be') id = url.pathname.slice(1)
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com')
      id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ?? null
    return id && /^[\w-]{11}$/.test(id) ? id : null
  } catch {
    return null
  }
}
