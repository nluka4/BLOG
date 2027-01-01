import type { Block } from '../shared/types'
import { CodeView } from './CodeView'

// Draws one block the way readers see it.
export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'heading': {
      const { text, level, align } = block.data
      const Tag = `h${level}` as const
      return text ? <Tag style={{ textAlign: align }}>{text}</Tag> : null
    }
    case 'text':
      // The server removes everything dangerous before a post is saved.
      return <div className="prose" dangerouslySetInnerHTML={{ __html: block.data.html }} />
    case 'image': {
      const { url, alt, caption, size } = block.data
      return url ? (
        <figure className={`image image-${size}`}>
          <img src={url} alt={alt} loading="lazy" />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      ) : null
    }
    case 'gallery': {
      const { images, columns } = block.data
      return images.length ? (
        <div className="gallery" style={{ '--columns': columns } as React.CSSProperties}>
          {images.map((image, i) => (
            <img key={i} src={image.url} alt={image.alt} loading="lazy" />
          ))}
        </div>
      ) : null
    }
    case 'youtube': {
      const { videoId, caption } = block.data
      return videoId ? (
        <figure className="video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}`}
            title={caption || 'YouTube video'}
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      ) : null
    }
    case 'code':
      return block.data.code ? <CodeView code={block.data.code} language={block.data.language} /> : null
    case 'quote': {
      const { text, source } = block.data
      return text ? (
        <figure className="quote">
          <blockquote>{text}</blockquote>
          {source && <figcaption>{source}</figcaption>}
        </figure>
      ) : null
    }
    case 'callout':
      return block.data.text ? (
        <aside className={`callout callout-${block.data.tone}`}>
          <strong>{{ note: 'Note', tip: 'Tip', warning: 'Warning' }[block.data.tone]}</strong>
          <p>{block.data.text}</p>
        </aside>
      ) : null
    case 'divider':
      return <hr />
  }
}
