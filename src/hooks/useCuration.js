import { useEffect, useState } from 'react'
import { getCuration } from '../data/curationStore'

const EMPTY = { startHere: [], communityPick: null, prompts: [] }

// The saved editorial picks, or empty lists if none are set (callers fall
// back to sensible defaults). `setCuration` lets the admin editor update
// the page in place after saving.
export function useCuration() {
  const [curation, setCuration] = useState(EMPTY)

  useEffect(() => {
    let cancelled = false
    getCuration()
      .then((data) => {
        if (!cancelled && data) setCuration({ ...EMPTY, ...data })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return [curation, setCuration]
}
