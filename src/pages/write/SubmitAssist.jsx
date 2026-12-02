// Writing aids for the reader submission page (/submit): a formatting
// toolbar for the plain-text body, a live preview and a pre-submit
// checklist. The autosaved draft lives in src/lib/submitDraft.js.
import { PostCover } from '../../components/PostCover'
import { ContentBlocks } from '../../components/ContentBlocks'
import { countWords } from '../../lib/estimateReadingTime'

// Inserts markup at the cursor (or around the selection) in the body
// textarea, matching the syntax parsePostBody understands: "### " headings,
// "> " quotes, ``` fenced code. Each insertion lands as its own paragraph.
const FORMATS = [
  { id: 'heading', label: 'Heading', hint: '### ', wrap: (text) => `### ${text || 'Section heading'}` },
  { id: 'quote', label: 'Quote', hint: '> ', wrap: (text) => `> ${text || 'A line worth pulling out'}` },
  { id: 'code', label: 'Code', hint: '```', wrap: (text) => `\`\`\`\n${text || 'code goes here'}\n\`\`\`` },
]

export function FormatToolbar({ textareaRef, value, onChange }) {
  const apply = (format) => {
    const textarea = textareaRef.current
    const start = textarea?.selectionStart ?? value.length
    const end = textarea?.selectionEnd ?? value.length
    const before = value.slice(0, start).replace(/\s+$/, '')
    const after = value.slice(end).replace(/^\s+/, '')
    const block = format.wrap(value.slice(start, end).trim())
    const next = [before, block, after].filter(Boolean).join('\n\n')
    onChange(next)
    const cursor = (before ? before.length + 2 : 0) + block.length
    requestAnimationFrame(() => {
      textarea?.focus()
      textarea?.setSelectionRange(cursor, cursor)
    })
  }

  return (
    <div className="format-toolbar" role="toolbar" aria-label="Formatting">
      {FORMATS.map((format) => (
        <button key={format.id} type="button" onClick={() => apply(format)} title={`Insert ${format.label.toLowerCase()} (${format.hint})`}>
          <code aria-hidden="true">{format.hint}</code>
          {format.label}
        </button>
      ))}
    </div>
  )
}

export function SubmissionPreview({ title, excerpt, tags, cover, content, author }) {
  return (
    <article className="submission-preview" aria-label="Preview">
      {/* Shows what readers will see: an uploaded photo, otherwise the
          topic illustration picked from the tags (a placeholder seed never
          matches a bespoke one, so the tag fallback applies). */}
      <PostCover cover={cover} size="banner" fallbackSeed="submission-preview" tags={tags} />
      <div className="post-row-tags">
        {tags.map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>
      <h1>{title || 'Your title'}</h1>
      <p className="submission-preview-meta">
        {author ? `By ${author}` : 'Your name'} · {excerpt || 'Your excerpt will appear in post listings.'}
      </p>
      {content.length > 0 ? (
        <div className="prose">
          <ContentBlocks content={content} />
        </div>
      ) : (
        <p className="submission-preview-empty">Start writing and your post will appear here.</p>
      )}
    </article>
  )
}

// Live checks against what makes a submission easy to approve. Advisory
// only — the hard requirements are still enforced on submit.
export function SubmissionChecklist({ title, excerpt, tags, content }) {
  const words = countWords(content)
  const hasHeading = content.some((block) => block.type === 'h3')
  const checks = [
    { ok: title.trim().length >= 10, label: 'A specific title (10+ characters)' },
    { ok: excerpt.trim().length > 0 && excerpt.trim().length <= 280, label: 'A one- or two-sentence excerpt (under 280 characters)' },
    { ok: tags.length > 0, label: 'At least one tag' },
    { ok: words >= 150, label: `150+ words (${words} so far)` },
    { ok: words > 0 && (words < 500 || hasHeading), label: 'Subheadings for anything over ~500 words' },
  ]
  const done = checks.filter((check) => check.ok).length

  return (
    <div className="submission-checklist">
      <p className="submission-checklist-title">
        Before you submit <span>{done}/{checks.length}</span>
      </p>
      <ul>
        {checks.map((check) => (
          <li key={check.label} className={check.ok ? 'ok' : ''}>
            <span aria-hidden="true">{check.ok ? '✓' : '○'}</span>
            <span className="visually-hidden">{check.ok ? 'Done: ' : 'To do: '}</span>
            {check.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
