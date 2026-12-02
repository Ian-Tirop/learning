import { useEffect } from 'react'

// The admin dashboard's dialog shell: a click-outside-to-close overlay, the
// card itself, a close button, and Escape-to-close.
export function Modal({ label, onClose, children }) {
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card reader-detail-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#close-icon"></use>
          </svg>
        </button>
        {children}
      </div>
    </div>
  )
}
