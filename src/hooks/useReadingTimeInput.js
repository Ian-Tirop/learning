import { useState } from 'react'
import { estimateReadingTime } from '../lib/estimateReadingTime'

// The reading-time input shared by both post editors: auto-estimated from
// the body until the writer types their own number, after which their
// value sticks until they explicitly go back to the estimate.
export function useReadingTimeInput() {
  const [value, setValue] = useState('1')
  const [touched, setTouched] = useState(false)

  return {
    value,
    touched,
    change(next) {
      setTouched(true)
      setValue(next)
    },
    resetToEstimate(content) {
      setTouched(false)
      setValue(String(estimateReadingTime(content)))
    },
    // The minutes that actually get saved for `content`.
    resolve(content) {
      return touched ? Math.max(1, Number(value) || 1) : estimateReadingTime(content)
    },
  }
}
