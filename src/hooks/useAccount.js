import { createContext, useContext } from 'react'

// Provided by AccountProvider (src/context/AccountContext.jsx) — kept in
// its own module so that file exports only the component, which is what
// React Fast Refresh needs to hot-reload it in place.
export const AccountContext = createContext(null)

export function useAccount() {
  const context = useContext(AccountContext)
  if (!context) throw new Error('useAccount must be used within an AccountProvider')
  return context
}
