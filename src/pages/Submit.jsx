import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { createPost, updatePost } from '../data/postStore'
import { coverPresets, findMatchingPreset } from '../data/coverPresets'
import { parsePostBody, parseTagsInput, serializePostBody } from '../lib/postBody'
import { getMySubmissions, addMySubmission, removeMySubmission } from '../lib/mySubmissions'
import { useAccount } from '../hooks/useAccount'
import { useAdmin } from '../hooks/useAdmin'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaRobots } from '../hooks/useMetaRobots'
import { useExistingPost } from '../hooks/useExistingPost'
import { useReadingTimeInput } from '../hooks/useReadingTimeInput'
import { BODY_PLACEHOLDER, CoverPicker, InsertImageButton, ReadingTimeField } from './write/EditorFields'
import { FormatToolbar, SubmissionChecklist, SubmissionPreview } from './write/SubmitAssist'
import { clearDraft, readDraft, saveDraft } from '../lib/submitDraft'
import './write/Write.css'
import './Submit.css'

function randomCover() {
  return coverPresets[Math.floor(Math.random() * coverPresets.length)]
}

export function Submit() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const isEdit = Boolean(slug)
  const { account, loading: accountLoading } = useAccount()
  const { effectiveIsAdmin } = useAdmin()

  useDocumentTitle(isEdit ? 'Edit your submission — Ian Tirop' : 'Write for the blog — Ian Tirop')
  useMetaRobots()

  const { post: existing, loading: loadingExisting, failed: loadFailed } = useExistingPost(slug, token)

  // A signed-in account can edit any of its own posts, any time — an
  // anonymous edit token only works while the post is still pending.
  const editableByToken = Boolean(token) && existing?.status === 'pending'
  const editableByAccount = Boolean(account) && Boolean(existing?.authorAccountId) && account.id === existing.authorAccountId
  const canEditExisting = editableByToken || editableByAccount

  // A new submission picks up where the writer left off in this browser;
  // editing an existing post always starts from the server copy instead.
  const [restoredDraft, setRestoredDraft] = useState(() => (isEdit ? null : readDraft()))
  const draft = restoredDraft || {}
  const [name, setName] = useState(draft.name || '')
  const [email, setEmail] = useState(draft.email || '')
  const [title, setTitle] = useState(draft.title || '')
  const [excerpt, setExcerpt] = useState(draft.excerpt || '')
  // Arriving from a Community "Write this" prompt pre-fills its topic.
  const promptTitle = isEdit ? '' : (searchParams.get('prompt') || '').slice(0, 120)
  const promptTopic = isEdit ? '' : (searchParams.get('topic') || '').slice(0, 40)
  const [tagsInput, setTagsInput] = useState(draft.tagsInput || promptTopic)
  const [bodyText, setBodyText] = useState(draft.bodyText || '')
  const [linkHref, setLinkHref] = useState(draft.linkHref || '')
  const [bodyView, setBodyView] = useState('write')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)
  const [cover, setCover] = useState(() => draft.cover || randomCover())
  const readingTime = useReadingTimeInput()
  const bodyTextareaRef = useRef(null)

  useEffect(() => {
    if (!existing) return
    setTitle(existing.title)
    setExcerpt(existing.excerpt)
    setTagsInput(existing.tags.join(', '))
    setBodyText(serializePostBody(existing.content))
    setLinkHref(existing.link?.href || '')
    setCover(existing.cover?.type === 'image' ? existing.cover : findMatchingPreset(existing.cover))
    readingTime.change(String(existing.readingTime))
    // Runs once per loaded post, only to seed the form — readingTime is a
    // fresh object every render, so depending on it would re-seed (and
    // clobber the writer's edits) on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing])

  // Autosave (new submissions only), debounced so typing doesn't hammer
  // localStorage on every keystroke.
  useEffect(() => {
    if (isEdit || result) return undefined
    const timer = setTimeout(
      () => saveDraft({ name, email, title, excerpt, tagsInput, bodyText, linkHref, cover }),
      600,
    )
    return () => clearTimeout(timer)
  }, [isEdit, result, name, email, title, excerpt, tagsInput, bodyText, linkHref, cover])

  const discardDraft = () => {
    clearDraft()
    setRestoredDraft(null)
    setName('')
    setEmail('')
    setTitle('')
    setExcerpt('')
    setTagsInput('')
    setBodyText('')
    setLinkHref('')
    setCover(randomCover())
  }

  const [submissions, setSubmissions] = useState(getMySubmissions)

  const handleCloseSubmission = (submissionSlug) => {
    removeMySubmission(submissionSlug)
    setSubmissions(getMySubmissions())
  }

  const parsedContent = parsePostBody(bodyText)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!isEdit && !account && !name.trim()) {
      setError('Your name is required so Ian knows who to credit.')
      return
    }
    if (!title.trim() || !excerpt.trim() || parsedContent.length === 0) {
      setError('A title, excerpt, and body are all required.')
      return
    }

    setSaving(true)
    setError('')

    const payload = {
      title: title.trim(),
      excerpt: excerpt.trim(),
      content: parsedContent,
      tags: parseTagsInput(tagsInput),
      cover,
      date: new Date().toISOString().slice(0, 10),
      readingTime: readingTime.resolve(parsedContent),
      link: linkHref.trim() ? { href: linkHref.trim(), label: 'Read more' } : null,
    }

    try {
      if (isEdit) {
        await updatePost(slug, { ...payload, token })
        setResult({ slug, token })
      } else {
        const data = await createPost({
          ...payload,
          submittedByName: name.trim(),
          submittedByEmail: email.trim(),
        })
        // Only anonymous submissions need this browser-local fallback —
        // an account-linked one is already tracked server-side and shows
        // up in /profile, so storing it here too would leak "your
        // submission from this browser" to whoever uses this browser next,
        // even after the account that actually made it has logged out.
        if (!account) {
          addMySubmission(data.post.slug, data.editToken, payload.title)
        }
        clearDraft()
        setResult({ slug: data.post.slug, token: data.editToken })
      }
    } catch (err) {
      setError(err.message || 'Could not submit that post right now.')
    } finally {
      setSaving(false)
    }
  }

  // Ian doesn't submit-for-review — he writes and publishes directly. Only
  // redirect the fresh-submission entry point (not /submit/edit/:slug,
  // which he'd never be linked to anyway); reader-preview mode leaves
  // effectiveIsAdmin false, so it still shows the real reader page there.
  if (!isEdit && effectiveIsAdmin) {
    return <Navigate to="/write/new" replace />
  }

  if (isEdit && (loadingExisting || (existing && accountLoading))) {
    return (
      <section className="container write-page">
        <p className="loading-note">Loading your submission…</p>
      </section>
    )
  }

  if (isEdit && loadFailed) {
    return (
      <section className="container write-page">
        <p className="comment-error write-error">Couldn&apos;t find that submission — check the link you used.</p>
        <Link to="/submit" className="btn btn-ghost">
          Write a new post instead
        </Link>
      </section>
    )
  }

  if (isEdit && existing && !canEditExisting) {
    return (
      <section className="container write-page">
        <p className="comment-error write-error">
          This submission has already been reviewed and can no longer be edited this way. Sign in to
          the account that submitted it to edit it any time.
        </p>
        <Link to="/account/login" className="btn btn-ghost">
          Sign in
        </Link>
      </section>
    )
  }

  if (result) {
    return (
      <section className="container write-page submit-page">
        <div className="write-header">
          <div>
            <p className="eyebrow">Write</p>
            <h1>{isEdit ? 'Updated!' : 'Thanks — sent for review'}</h1>
          </div>
        </div>
        <p className="submit-confirmation">
          {isEdit
            ? "Your changes were saved. It's pending Ian's review before it goes live."
            : "Ian reviews every submission before it goes live. If it's approved, it'll appear on the blog under your name."}
        </p>
        {account ? (
          <p className="submit-confirmation">
            Track its status any time from <Link to="/profile">your profile</Link>.
          </p>
        ) : (
          <>
            <p className="submit-confirmation">
              Keep this link to check on or edit your submission before it&apos;s reviewed:
            </p>
            <p className="submit-edit-link">
              <Link to={`/submit/edit/${result.slug}?token=${result.token}`}>
                /submit/edit/{result.slug}
              </Link>
            </p>
            <p className="submit-confirmation">
              Or <Link to="/account/signup">create an account</Link> to track and edit your
              submissions from any device.
            </p>
          </>
        )}
      </section>
    )
  }

  return (
    <section className="container write-page submit-page">
      <div className="write-header">
        <div>
          <p className="eyebrow">Write</p>
          <h1>{isEdit ? 'Edit your submission' : 'Write for the blog'}</h1>
          <p className="write-intro">
            {isEdit
              ? existing?.status === 'published'
                ? "Saving will send this back for review before your changes go live."
                : 'Still pending review — you can update it any time before then.'
              : "Send Ian a post you'd like to see published. He reviews every submission — nothing goes live without his approval."}
          </p>
        </div>
      </div>

      {error && <p className="comment-error write-error">{error}</p>}

      {promptTitle && (
        <p className="prompt-banner">
          <span>Writing prompt</span>
          {promptTitle}
        </p>
      )}

      {restoredDraft && (
        <p className="draft-banner" role="status">
          Draft restored from{' '}
          {new Date(restoredDraft.savedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}.
          Your work saves automatically in this browser.
          <button type="button" onClick={discardDraft}>
            Discard draft
          </button>
        </p>
      )}

      <form className="write-form" onSubmit={handleSubmit}>
        {!isEdit && account && (
          <p className="write-intro">
            Submitting as <strong>{account.displayName}</strong> ({account.email}) —{' '}
            <Link to="/profile">view your profile</Link>.
          </p>
        )}

        {!isEdit && !account && (
          <div className="field-row">
            <label className="field">
              <span>Your name</span>
              <input type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="Jane Doe" />
            </label>
            <label className="field">
              <span>Your email (optional)</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </label>
          </div>
        )}

        <label className="field">
          <span>Title</span>
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="A title worth clicking"
          />
        </label>

        <label className="field">
          <span>Tags (comma separated)</span>
          <input
            type="text"
            value={tagsInput}
            onChange={(event) => setTagsInput(event.target.value)}
            placeholder="css, debugging"
          />
        </label>

        <label className="field">
          <span>Excerpt</span>
          <textarea
            value={excerpt}
            onChange={(event) => setExcerpt(event.target.value)}
            rows={2}
            placeholder="One or two sentences that sum up the post."
          />
        </label>

        <label className="field">
          <span>External link (optional)</span>
          <input
            type="url"
            value={linkHref}
            onChange={(event) => setLinkHref(event.target.value)}
            placeholder="https://example.com"
          />
        </label>

        <CoverPicker cover={cover} onChange={setCover} onError={setError} />

        {/* A div, not a <label>: it already contains the Insert image
            <label>, and labels can't nest. */}
        <div className="field">
          <span>Body</span>
          <div className="body-tabs submit-body-tabs">
            <div className="view-toggle" role="tablist" aria-label="Editor view">
              <button
                type="button"
                role="tab"
                aria-selected={bodyView === 'write'}
                onClick={() => setBodyView('write')}
              >
                Write
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={bodyView === 'preview'}
                onClick={() => setBodyView('preview')}
              >
                Preview
              </button>
            </div>
            {bodyView === 'write' && (
              <>
                <FormatToolbar textareaRef={bodyTextareaRef} value={bodyText} onChange={setBodyText} />
                <InsertImageButton
                  bodyText={bodyText}
                  textareaRef={bodyTextareaRef}
                  onChange={setBodyText}
                  onError={setError}
                />
              </>
            )}
          </div>
          {bodyView === 'write' ? (
            <textarea
              ref={bodyTextareaRef}
              className="body-editor"
              aria-label="Body"
              value={bodyText}
              onChange={(event) => setBodyText(event.target.value)}
              rows={14}
              placeholder={BODY_PLACEHOLDER}
            />
          ) : (
            <SubmissionPreview
              title={title}
              excerpt={excerpt}
              tags={parseTagsInput(tagsInput)}
              cover={cover}
              content={parsedContent}
              author={account?.displayName || name}
            />
          )}
          <p className="body-hint">
            Blank line = new paragraph · <code>### heading</code> · <code>&gt; quote</code> ·{' '}
            <code>```code```</code>
          </p>
        </div>

        <ReadingTimeField readingTime={readingTime} content={parsedContent} />

        <SubmissionChecklist
          title={title}
          excerpt={excerpt}
          tags={parseTagsInput(tagsInput)}
          content={parsedContent}
        />

        <div className="write-form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Sending…' : isEdit ? 'Save changes' : 'Submit for review'}
          </button>
        </div>
      </form>

      {!isEdit && !account && (
        <p className="write-intro">
          <Link to="/account/signup">Create an account</Link> to track and edit your submissions
          from any device, even after Ian&apos;s reviewed one.
        </p>
      )}

      {!isEdit && !account && submissions.length > 0 && (
        <div className="my-submissions">
          <h2>Your submissions from this browser</h2>
          <ul>
            {submissions.map((item) => (
              <li key={item.slug}>
                <span>{item.title}</span>
                <div className="my-submissions-actions">
                  <Link to={`/submit/edit/${item.slug}?token=${item.token}`}>Check / edit</Link>
                  <button
                    type="button"
                    className="my-submissions-close"
                    onClick={() => handleCloseSubmission(item.slug)}
                    aria-label={`Remove "${item.title}" from this list`}
                    title="Remove from this list"
                  >
                    <svg className="icon" role="presentation" aria-hidden="true">
                      <use href="/icons.svg#close-icon"></use>
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
