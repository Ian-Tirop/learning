// The inline error line every form in the app shows under its fields —
// renders nothing while `children` is empty, so callers can pass their
// error state straight through.
export function FormError({ children }) {
  if (!children) return null
  return (
    <p className="comment-error" role="alert">
      {children}
    </p>
  )
}
