import { useReadingHistory } from '../hooks/useReadingHistory'
import './ReadingMeter.css'

// "You've read 4 of 12 posts · 3-day streak" with a slim progress bar.
// Stays hidden until the reader has finished at least one post, so a
// first-time visitor never sees an empty "0 of 12" scoreboard.
export function ReadingMeter({ posts, label = 'posts', className = '' }) {
  const { readCount, total, streak } = useReadingHistory(posts)
  if (readCount === 0 || total === 0) return null

  const percent = Math.round((readCount / total) * 100)
  const finished = readCount === total

  return (
    <div className={`reading-meter ${className}`.trim()}>
      <p className="reading-meter-text">
        {finished ? (
          <span>
            You&apos;ve read <strong>every one</strong> of the {total} {label}
          </span>
        ) : (
          <span>
            You&apos;ve read <strong>{readCount}</strong> of {total} {label}
          </span>
        )}
        {streak > 1 && (
          <span className="reading-meter-streak">
            <svg className="icon" role="presentation" aria-hidden="true">
              <use href="/icons.svg#check-icon"></use>
            </svg>
            {streak}-day streak
          </span>
        )}
      </p>
      <div
        className="reading-meter-bar"
        role="progressbar"
        aria-label="Posts read"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={readCount}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
