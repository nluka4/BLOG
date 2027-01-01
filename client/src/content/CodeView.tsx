import { useEffect, useState } from 'react'

// The highlighter is large, so it's only downloaded by posts that contain code.
export function CodeView({ code, language }: { code: string; language: string }) {
  const [result, setResult] = useState({ key: '', html: '' })
  const key = `${language}\n${code}`

  useEffect(() => {
    let current = true
    import('highlight.js/lib/common').then(({ default: hljs }) => {
      if (!current) return
      const known = hljs.getLanguage(language) ? language : 'plaintext'
      // hljs escapes the code itself, so the HTML it returns is safe to show.
      setResult({ key, html: hljs.highlight(code, { language: known }).value })
    })
    return () => {
      current = false
    }
  }, [key, code, language])

  return (
    <pre className="code" tabIndex={0}>
      {result.key === key ? <code dangerouslySetInnerHTML={{ __html: result.html }} /> : <code>{code}</code>}
    </pre>
  )
}
