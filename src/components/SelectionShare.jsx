import { useEffect, useState } from 'react'
import { useTransientValue } from '../hooks/useTransientValue'
import './SelectionShare.css'

const MIN_CHARS = 12
const MAX_QUOTE = 240

// Select a passage in the article body and a small toolbar appears above
// it: share the quote on X, or copy it with attribution and a link. Only
// reacts to selections inside `.prose` so it never pops up over comments,
// forms or the nav.
export function SelectionShare({ title, url }) {
  const [selection, setSelection] = useState(null)
  const [copied, showCopied] = useTransientValue(1600)

  useEffect(() => {
    const update = () => {
      const current = window.getSelection()
      const text = current?.toString().trim().replace(/\s+/g, ' ') || ''
      if (!current || current.rangeCount === 0 || text.length < MIN_CHARS) {
        setSelection(null)
        return
      }
      const range = current.getRangeAt(0)
      const container = range.commonAncestorContainer
      const element = container.nodeType === 1 ? container : container.parentElement
      if (!element?.closest('.post-page .prose')) {
        setSelection(null)
        return
      }
      const rect = range.getBoundingClientRect()
      setSelection({ text, top: rect.top, left: rect.left + rect.width / 2 })
    }
    // Selection events fire constantly while dragging, so settle on one
    // update per frame. The toolbar is fixed-position, so scrolling just
    // re-measures it to stay pinned above the text.
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    document.addEventListener('selectionchange', schedule)
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('selectionchange', schedule)
      window.removeEventListener('scroll', schedule)
    }
  }, [])

  if (!selection) return null

  const quote = selection.text.length > MAX_QUOTE ? `${selection.text.slice(0, MAX_QUOTE - 1)}…` : selection.text
  const shareUrl = `https://x.com/intent/post?text=${encodeURIComponent(`“${quote}” — ${title}`)}&url=${encodeURIComponent(url)}`

  const copyQuote = async () => {
    try {
      await navigator.clipboard.writeText(`“${selection.text}”\n— ${title}, ${url}`)
      showCopied(true)
    } catch {
      // Clipboard can be unavailable (insecure context / denied) — the
      // reader can still copy the selection the normal way.
    }
  }

  return (
    <div
      className="selection-share"
      role="toolbar"
      aria-label="Share selected text"
      style={{ top: Math.max(selection.top - 52, 8), left: selection.left }}
      // Keep the text selected when the toolbar is pressed.
      onMouseDown={(event) => event.preventDefault()}
    >
      <a href={shareUrl} target="_blank" rel="noreferrer">
        <svg className="icon invertable" role="presentation" aria-hidden="true">
          <use href="/icons.svg#x-icon"></use>
        </svg>
        Share
      </a>
      <button type="button" onClick={copyQuote}>
        <svg className="icon" role="presentation" aria-hidden="true">
          <use href="/icons.svg#link-icon"></use>
        </svg>
        {copied ? 'Copied!' : 'Copy quote'}
      </button>
    </div>
  )
}
