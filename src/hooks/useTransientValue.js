import { useEffect, useRef, useState } from 'react'

// A value that resets itself to `null` after `duration` ms — for brief
// confirmations like "Copied!" or "Thanks — got it!". Setting it again
// before the timer runs out restarts the countdown, and the pending timer
// is cleared on unmount so it never fires into an unmounted component.
export function useTransientValue(duration) {
  const [value, setValue] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const show = (next) => {
    clearTimeout(timerRef.current)
    setValue(next)
    timerRef.current = setTimeout(() => setValue(null), duration)
  }

  return [value, show]
}
