import { useState } from 'react'
import { useToast } from '../hooks/useToast'
import { FormError } from './FormError'
import { CommentEntry } from './CommentEntry'
import './CommentSection.css'

const SORT_OPTIONS = [
  { key: 'newest', label: 'Newest' },
  { key: 'oldest', label: 'Oldest' },
  { key: 'liked', label: 'Most liked' },
]

function sortComments(comments, sortKey) {
  const sorted = [...comments]
  if (sortKey === 'oldest') return sorted.sort((a, b) => new Date(a.date) - new Date(b.date))
  if (sortKey === 'liked') {
    return sorted.sort(
      (a, b) =>
        (b.reactionSummary || []).reduce((sum, r) => sum + r.count, 0) -
        (a.reactionSummary || []).reduce((sum, r) => sum + r.count, 0),
    )
  }
  return sorted.sort((a, b) => new Date(b.date) - new Date(a.date))
}

export function CommentSection({
  account,
  comments,
  addComment,
  editComment,
  deleteComment,
  addReply,
  editReply,
  deleteReply,
  toggleReaction,
  reportComment,
}) {
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [replyingTo, setReplyingTo] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null)
  const [sortKey, setSortKey] = useState('newest')
  const showToast = useToast()

  const totalCount = comments.reduce((sum, comment) => sum + 1 + comment.replies.length, 0)
  const sortedComments = sortComments(comments, sortKey)

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmedName = account ? account.displayName : name.trim()
    const trimmedText = text.trim()

    if (!trimmedName || !trimmedText) {
      setError('Add your name and a comment before posting.')
      return
    }

    addComment(trimmedName, trimmedText)
    setName('')
    setText('')
    setError('')
    showToast('Comment posted!', { type: 'success' })
  }

  // Wires one CommentEntry to the thread-wide state above. `thread` is the
  // top-level comment the entry belongs to (itself, for a top-level one) —
  // replies always attach to the thread, and a reply-to-a-reply @mentions
  // whoever it's answering.
  const entryProps = (entry, thread) => {
    const isReply = entry.id !== thread.id
    return {
      account,
      entry,
      isReply,
      isEditing: editingId === entry.id,
      onStartEdit: () => setEditingId(entry.id),
      onSaveEdit: (newText) => {
        if (isReply) editReply(thread.id, entry.id, newText)
        else editComment(entry.id, newText)
        setEditingId(null)
      },
      onCancelEdit: () => setEditingId(null),
      isConfirmingDelete: confirmingDeleteId === entry.id,
      onDeleteClick: () => setConfirmingDeleteId(entry.id),
      onCancelDelete: () => setConfirmingDeleteId(null),
      onConfirmDelete: () => {
        if (isReply) deleteReply(thread.id, entry.id)
        else deleteComment(entry.id)
        setConfirmingDeleteId(null)
      },
      onToggleReaction: (type) => toggleReaction(entry.id, type),
      onReport: () => reportComment(entry.id),
      isReplyOpen: replyingTo === entry.id,
      onToggleReply: () => setReplyingTo((current) => (current === entry.id ? null : entry.id)),
      onCancelReply: () => setReplyingTo(null),
      onSubmitReply: (replyName, replyText) => {
        if (isReply) addReply(thread.id, replyName, replyText, entry.name)
        else addReply(thread.id, replyName, replyText)
        setReplyingTo(null)
      },
    }
  }

  return (
    <section className="comments">
      <div className="comments-header">
        <h2>
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#comment-icon"></use>
          </svg>
          {totalCount} {totalCount === 1 ? 'Comment' : 'Comments'}
        </h2>

        {comments.length > 1 && (
          <div className="comment-sort" role="group" aria-label="Sort comments">
            {SORT_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                className={`comment-sort-btn${sortKey === option.key ? ' active' : ''}`}
                onClick={() => setSortKey(option.key)}
                aria-pressed={sortKey === option.key}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <form className="comment-form" onSubmit={handleSubmit}>
        {account ? (
          <p className="commenting-as">
            Commenting as <strong>{account.displayName}</strong>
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
          placeholder="Add to the discussion..."
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label="Your comment"
          rows={3}
        />
        <FormError>{error}</FormError>
        <button type="submit" className="btn btn-primary">
          Post comment
        </button>
      </form>

      <ul className="comment-list">
        {sortedComments.map((comment) => (
          <li key={comment.id} className="comment-thread">
            <CommentEntry {...entryProps(comment, comment)} />

            {comment.replies.length > 0 && (
              <ul className="reply-list">
                {comment.replies.map((reply) => (
                  <li key={reply.id}>
                    <CommentEntry {...entryProps(reply, comment)} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
