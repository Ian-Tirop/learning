import { createContext, useContext } from 'react'

// Provided by ToastProvider (src/context/ToastContext.jsx) — kept in its
// own module so that file exports only the component, which is what React
// Fast Refresh needs to hot-reload it in place.
export const ToastContext = createContext(null)

/** Returns `showToast(message, { type, duration })`. */
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within a ToastProvider')
  return context.showToast
}
