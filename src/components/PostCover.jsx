import { illustrationFor } from './illustrations'
import { Plate } from './illustrations/Plate'
import './PostCover.css'

// Reader-facing pages pass `fallbackSeed` (the post's slug): an uploaded
// photo still wins, otherwise the post gets its bespoke illustration, or a
// tag-family one. Editor previews omit the slug, so they keep showing the
// chosen gradient preset (and an unset cover stays visibly unset).
export function PostCover({ cover, size = 'banner', fallbackSeed, tags }) {
  if (cover?.type === 'image') {
    return (
      <div className={`post-cover post-cover-${size} post-cover-photo`}>
        <img src={cover.url} alt="" />
      </div>
    )
  }

  if (fallbackSeed) {
    const art = illustrationFor(fallbackSeed, tags)
    return (
      <div
        className={`post-cover post-cover-${size} post-cover-illo`}
        style={{ '--a': `var(${art.a})`, '--b': `var(${art.b})` }}
        aria-hidden="true"
      >
        <Plate art={art} size={size} />
      </div>
    )
  }

  if (!cover) return null

  const { icon, from, to, angle = 135, pattern = 'dots' } = cover

  return (
    <div
      className={`post-cover post-cover-${size} post-cover-pattern-${pattern}`}
      style={{
        background: `linear-gradient(${angle}deg, var(${from}), var(${to}))`,
      }}
      aria-hidden="true"
    >
      <svg className="post-cover-icon" role="presentation" aria-hidden="true">
        <use href={`/icons.svg#${icon}`}></use>
      </svg>
    </div>
  )
}
