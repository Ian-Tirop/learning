// Per-browser autosave for an in-progress /submit post, so a closed tab
// or a dropped connection doesn't cost the writer their draft.
const DRAFT_KEY = 'submit-draft'

export function readDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY))
    const hasContent = draft && (draft.title || draft.excerpt || draft.bodyText)
    return hasContent ? draft : null
  } catch {
    return null
  }
}

export function saveDraft(draft) {
  try {
    const hasContent = draft.title || draft.excerpt || draft.bodyText
    if (hasContent) localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, savedAt: Date.now() }))
    else localStorage.removeItem(DRAFT_KEY)
  } catch {
    // Storage full or blocked — autosave is a convenience, not a guarantee.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {
    // Nothing to clear.
  }
}
