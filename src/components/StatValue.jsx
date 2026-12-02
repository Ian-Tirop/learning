import { useCountUp } from '../hooks/useCountUp'

/** A stat card's number, counted up from 0 on mount. */
export function StatValue({ value }) {
  const animated = useCountUp(value)
  return <span className="stat-value">{animated}</span>
}
