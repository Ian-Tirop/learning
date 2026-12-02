import { useState } from 'react'
import { formatRelativeDate } from '../lib/formatRelativeDate'
import { FormError } from './FormError'

function ReplyForm({ account, onSubmit, onCancel }) {
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmedName = account ? account.displayName : name.trim()
    const trimmedText = text.trim()

    if (!trimmedName || !trimmedText) {
      setError('Add your name and a reply before posting.')
      return
    }

    onSubmit(trimmedName, trimmedText)
    setName('')
    setText('')
    setError('')
  }

  return (
    <form className="reply-form" onSubmit={handleSubmit}>
      {account ? (
        <p className="commenting-as">
          Replying as <strong>{account.displayName}</strong>
        </p>
      ) : (
        <input
          type="text"
          placeholder="Your name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-label="Your name"
        />
      )}
      <textarea
        placeholder="Write a reply..."
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-label="Your reply"
        rows={2}
      />
      <FormError>{error}</FormError>
      <div className="reply-form-actions">
        <button type="submit" className="btn btn-primary">
          Post reply
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function EditForm({ initialText, onSave, onCancel }) {
  const [text, setText] = useState(initialText)
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) {
      setError('A comment cannot be empty.')
      return
    }
    onSave(trimmed)
  }

  return (
    <form className="edit-form" onSubmit={handleSubmit}>
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-label="Edit your comment"
        rows={3}
        autoFocus
      />
      <FormError>{error}</FormError>
      <div className="reply-form-actions">
        <button type="submit" className="btn btn-primary">
          Save
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

const EMOJI_OPTIONS = ['👍', '❤️', '😂', '🎉', '😮', '👎']

function CommentReactions({ entry, onToggle }) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const summary = entry.reactionSummary || []

  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setPickerOpen(false)
  }

  return (
    <div className="comment-reactions" onBlur={handleBlur}>
      {summary.map(({ emoji, count, mine }) => (
        <button
          key={emoji}
          type="button"
          className={`emoji-reaction-btn${mine ? ' active' : ''}`}
          onClick={() => onToggle(emoji)}
          aria-pressed={mine}
          aria-label={`React with ${emoji} (${count})`}
        >
          <span aria-hidden="true">{emoji}</span>
          {count}
        </button>
      ))}

      <div className="emoji-picker-wrap">
        <button
          type="button"
          className="emoji-add-btn"
          onClick={() => setPickerOpen((open) => !open)}
          aria-label="Add a reaction"
          aria-expanded={pickerOpen}
        >
          <span aria-hidden="true">+</span>
        </button>
        {pickerOpen && (
          <div className="emoji-picker" role="menu">
            {EMOJI_OPTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggle(emoji)
                  setPickerOpen(false)
                }}
                aria-label={`React with ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// One comment or reply, with its inline edit/reply forms and reaction
// picker. All state that has to be coordinated across the whole thread
// (which entry is being edited/replied to/confirmed for delete) lives in
// CommentSection and arrives here as props.
export function CommentEntry({
  account,
  entry,
  isReply,
  isEditing,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  isConfirmingDelete,
  onDeleteClick,
  onCancelDelete,
  onConfirmDelete,
  onToggleReaction,
  onReport,
  isReplyOpen,
  onToggleReply,
  onCancelReply,
  onSubmitReply,
}) {
  return (
    <div className="comment">
      <div className={`comment-avatar${isReply ? ' small' : ''}`} aria-hidden="true">
        {entry.name.trim().charAt(0).toUpperCase()}
      </div>
      <div className="comment-body">
        <div className="comment-meta">
          <span className="comment-name">{entry.name}</span>
          {!entry.accountId && (
            <span className="guest-badge" title="Posted without a reader account — this name isn't verified">
              Guest
            </span>
          )}
          <span className="comment-date">
            {formatRelativeDate(entry.date)}
            {entry.editedAt ? ' · edited' : ''}
          </span>
        </div>

        {entry.mentionOf && <span className="comment-mention">@{entry.mentionOf}</span>}

        {isEditing ? (
          <EditForm initialText={entry.text} onSave={onSaveEdit} onCancel={onCancelEdit} />
        ) : (
          <>
            <p className="comment-text">{entry.text}</p>

            <div className="comment-actions">
              <CommentReactions entry={entry} onToggle={onToggleReaction} />
              <button type="button" className="comment-action-btn" onClick={onToggleReply}>
                Reply
              </button>
              {!entry.isOwn && (
                <button
                  type="button"
                  className="comment-action-btn"
                  onClick={onReport}
                  aria-pressed={entry.reported}
                >
                  {entry.reported ? 'Reported' : 'Report'}
                </button>
              )}
              {entry.isOwn && (
                <>
                  <button type="button" className="comment-action-btn" onClick={onStartEdit}>
                    Edit
                  </button>
                  {isConfirmingDelete ? (
                    <span className="delete-confirm">
                      <button
                        type="button"
                        className="comment-action-btn danger"
                        onClick={onConfirmDelete}
                      >
                        Confirm delete
                      </button>
                      <button type="button" className="comment-action-btn" onClick={onCancelDelete}>
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="comment-action-btn danger"
                      onClick={onDeleteClick}
                    >
                      Delete
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}

        {isReplyOpen && <ReplyForm account={account} onSubmit={onSubmitReply} onCancel={onCancelReply} />}
      </div>
    </div>
  )
}
