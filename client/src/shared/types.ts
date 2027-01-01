// The shape of a post's page. lib/content.js on the server checks the same rules.

export type ImageData = { url: string; alt: string }

export type BlockData = {
  heading: { text: string; level: 2 | 3 | 4; align: 'left' | 'center' }
  text: { html: string }
  image: ImageData & { caption: string; size: 'small' | 'medium' | 'full' }
  gallery: { images: ImageData[]; columns: 2 | 3 | 4 }
  youtube: { videoId: string; caption: string }
  code: { code: string; language: string }
  quote: { text: string; source: string }
  callout: { text: string; tone: 'note' | 'tip' | 'warning' }
  divider: Record<string, never>
}

export type BlockType = keyof BlockData

// One member per block type, so checking block.type also tells TypeScript what data holds.
export type Block = {
  [T in BlockType]: { id: string; type: T; span: number; data: BlockData[T] }
}[BlockType]

export type Row = { id: string; blocks: Block[] }
export type Content = { rows: Row[] }

export type PostSummary = {
  post_id: number
  title: string
  slug: string
  excerpt: string
  cover_image: string | null
  cover_alt: string
  keywords: string[]
  categories: string[]
  status: 'draft' | 'published'
  created_at: string
  published_at: string | null
  updated_at: string
  reading_minutes: number
  likes: number
}

export type Comment = { comment_id: number; guest_name: string; comment_body: string; created_at: string }

export type PublicPost = PostSummary & {
  content: Content
  author: string | null
  comments: Comment[]
  liked: boolean
}
