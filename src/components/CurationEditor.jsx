import { useState } from 'react'
import { Modal } from './Modal'
import { FormError } from './FormError'
import { saveCuration } from '../data/curationStore'
import { DEFAULT_PROMPTS } from '../data/curationDefaults'
import { useToast } from '../hooks/useToast'

const MAX_START_HERE = 4

// Admin-only "Edit picks" dialog, opened from the Blog and Community
// pages: choose the Start here posts (with a one-line note each), the
// community pick (with a "why I picked it" note), and the writing prompts.
export function CurationEditor({ curation, posts, onSaved, onClose }) {
  const showToast = useToast()
  const ownPosts = posts.filter((post) => !post.submittedByName)
  const communityPosts = posts.filter((post) => post.submittedByName)

  const [startHere, setStartHere] = useState(curation.startHere)
  const [pickSlug, setPickSlug] = useState(curation.communityPick?.slug || '')
  const [pickNote, setPickNote] = useState(curation.communityPick?.note || '')
  const [prompts, setPrompts] = useState(curation.prompts.length > 0 ? curation.prompts : DEFAULT_PROMPTS)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const isPicked = (slug) => startHere.some((item) => item.slug === slug)
  const togglePicked = (slug) =>
    setStartHere((items) =>
      items.some((item) => item.slug === slug)
        ? items.filter((item) => item.slug !== slug)
        : items.length < MAX_START_HERE
          ? [...items, { slug, note: '' }]
          : items,
    )
  const setNote = (slug, note) =>
    setStartHere((items) => items.map((item) => (item.slug === slug ? { ...item, note } : item)))
  const updatePrompt = (index, field, value) =>
    setPrompts((items) => items.map((item, i) => (i === index ? { ...item, [field]: value } : item)))

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      const saved = await saveCuration({
        startHere,
        communityPick: pickSlug ? { slug: pickSlug, note: pickNote } : null,
        prompts: prompts.filter((prompt) => prompt.title.trim()),
      })
      onSaved(saved)
      showToast('Picks saved', { type: 'success' })
      onClose()
    } catch (err) {
      setError(err.message || 'Could not save your picks.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal label="Edit picks" onClose={onClose}>
      <div className="curation-editor">
        <h2>Edit picks</h2>

        <section>
          <h3>Start here (Blog page)</h3>
          <p className="curation-editor-hint">
            Choose up to {MAX_START_HERE}. Left empty, your three most-liked posts show instead.
          </p>
          <ul className="curation-editor-posts">
            {ownPosts.map((post) => (
              <li key={post.slug}>
                <label className="curation-editor-check">
                  <input
                    type="checkbox"
                    checked={isPicked(post.slug)}
                    disabled={!isPicked(post.slug) && startHere.length >= MAX_START_HERE}
                    onChange={() => togglePicked(post.slug)}
                  />
                  {post.title}
                </label>
                {isPicked(post.slug) && (
                  <input
                    type="text"
                    className="curation-editor-note"
                    maxLength={160}
                    placeholder="Why start here? (optional — the excerpt shows otherwise)"
                    value={startHere.find((item) => item.slug === post.slug)?.note || ''}
                    onChange={(event) => setNote(post.slug, event.target.value)}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>Community pick</h3>
          <label className="field">
            <span>Post</span>
            <select value={pickSlug} onChange={(event) => setPickSlug(event.target.value)}>
              <option value="">Automatic — most-liked community post</option>
              {communityPosts.map((post) => (
                <option key={post.slug} value={post.slug}>
                  {post.title} — {post.submittedByName}
                </option>
              ))}
            </select>
          </label>
          {pickSlug && (
            <label className="field">
              <span>Why you picked it</span>
              <textarea
                rows={3}
                maxLength={400}
                value={pickNote}
                onChange={(event) => setPickNote(event.target.value)}
                placeholder="A line or two in your own words"
              />
            </label>
          )}
        </section>

        <section>
          <h3>Writing prompts (Community page)</h3>
          <ul className="curation-editor-prompts">
            {prompts.map((prompt, index) => (
              <li key={index}>
                <input
                  type="text"
                  aria-label={`Prompt ${index + 1}`}
                  maxLength={120}
                  value={prompt.title}
                  onChange={(event) => updatePrompt(index, 'title', event.target.value)}
                />
                <input
                  type="text"
                  aria-label={`Prompt ${index + 1} topic`}
                  className="curation-editor-tag"
                  maxLength={40}
                  placeholder="tag"
                  value={prompt.tag}
                  onChange={(event) => updatePrompt(index, 'tag', event.target.value)}
                />
                <button
                  type="button"
                  className="comment-action-btn danger"
                  onClick={() => setPrompts((items) => items.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          {prompts.length < 8 && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setPrompts((items) => [...items, { title: '', tag: '' }])}
            >
              Add prompt
            </button>
          )}
        </section>

        <FormError>{error}</FormError>
        <div className="curation-editor-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>
            {saving ? 'Saving…' : 'Save picks'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
