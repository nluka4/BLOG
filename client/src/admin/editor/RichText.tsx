import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useState, type FormEvent } from 'react'

// Headings, quotes, code and dividers have blocks of their own, so they're switched off here.
const extensions = [
  StarterKit.configure({
    heading: false,
    blockquote: false,
    codeBlock: false,
    horizontalRule: false,
    trailingNode: false,
    link: { openOnClick: false, autolink: true, protocols: ['mailto'] },
  }),
]

type Props = { html: string; selected: boolean; onChange: (html: string) => void }

export function RichText({ html, selected, onChange }: Props) {
  const editor = useEditor({
    extensions,
    content: html,
    editorProps: { attributes: { class: 'prose', 'aria-label': 'Text', role: 'textbox', 'aria-multiline': 'true' } },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
  })
  const [link, setLink] = useState<string | null>(null)

  // Undo and redo change the text from outside, so the editor has to follow.
  useEffect(() => {
    if (!editor) return
    const current = editor.isEmpty ? '' : editor.getHTML()
    if (html !== current) editor.commands.setContent(html, { emitUpdate: false })
  }, [editor, html])

  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      code: editor.isActive('code'),
      bullets: editor.isActive('bulletList'),
      numbers: editor.isActive('orderedList'),
      link: editor.isActive('link'),
      empty: editor.isEmpty,
    }),
  })

  const buttons = [
    ['B', 'Bold', active.bold, () => editor.chain().focus().toggleBold().run()],
    ['I', 'Italic', active.italic, () => editor.chain().focus().toggleItalic().run()],
    ['U', 'Underline', active.underline, () => editor.chain().focus().toggleUnderline().run()],
    ['S', 'Strikethrough', active.strike, () => editor.chain().focus().toggleStrike().run()],
    ['</>', 'Inline code', active.code, () => editor.chain().focus().toggleCode().run()],
    ['•', 'Bullet list', active.bullets, () => editor.chain().focus().toggleBulletList().run()],
    ['1.', 'Numbered list', active.numbers, () => editor.chain().focus().toggleOrderedList().run()],
    ['Link', 'Link', active.link, () => setLink(link === null ? (editor.getAttributes('link').href ?? '') : null)],
  ] as const

  const applyLink = (event: FormEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const address = (link ?? '').trim()
    const chain = editor.chain().focus().extendMarkRange('link')
    if (!address) chain.unsetLink().run()
    else {
      const href = /^(https?:|mailto:)/i.test(address) ? address : `https://${address}`
      // With nothing selected there is no text to turn into a link, so the address is inserted.
      if (editor.state.selection.empty && !active.link)
        chain.insertContent({ type: 'text', text: address, marks: [{ type: 'link', attrs: { href } }] }).run()
      else chain.setLink({ href }).run()
    }
    setLink(null)
  }

  return (
    <div className="rich-text">
      {selected && (
        // Keeping the mouse press from taking focus preserves the selected text.
        <div className="format-bar" role="toolbar" aria-label="Formatting">
          {buttons.map(([label, name, on, run]) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              title={name}
              aria-pressed={on}
              onMouseDown={(e) => e.preventDefault()}
              onClick={run}
            >
              {label}
            </button>
          ))}
          {link !== null && (
            <form onSubmit={applyLink}>
              <input
                autoFocus
                aria-label="Link address"
                placeholder="https://"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && setLink(null)}
              />
              <button type="submit">{link || !active.link ? 'Apply' : 'Remove'}</button>
            </form>
          )}
        </div>
      )}
      {active.empty && <span className="placeholder">Write something…</span>}
      <EditorContent editor={editor} />
    </div>
  )
}
