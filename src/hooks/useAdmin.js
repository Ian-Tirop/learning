import { createContext, useContext } from 'react'

// Provided by AdminProvider (src/context/AdminContext.jsx) — kept in its
// own module so that file exports only the component, which is what React
// Fast Refresh needs to hot-reload it in place.
export const AdminContext = createContext(null)

export function useAdmin() {
  const context = useContext(AdminContext)
  if (!context) throw new Error('useAdmin must be used within an AdminProvider')
  return context
}
