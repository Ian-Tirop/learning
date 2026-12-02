import { useId } from 'react'
import './illustrations.css'

// The wrapper (PostCover) sets --a/--b from art.a/art.b so its own
// background can match the paper when the plate is letterboxed.
// Every illustration is drawn on the same 480×240 plate. The focal subject
// sits inside x 120–360 / y 50–190 so `slice` crops at any card ratio still
// read; thumbs switch to a square `focus` box and drop `.d` detail layers.
// Patterns are declared per instance (they're tiny) with a useId prefix so
// two copies of one cover on a page never share or clobber ids.
export function Plate({ art, size }) {
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const { Art, focus = '120 0 240 240', fig } = art
  const thumb = size === 'thumb'

  return (
    <svg
      className={`illo${thumb ? ' illo-thumb' : ''}`}
      viewBox={thumb ? focus : '0 0 480 240'}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={`${u}h`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="2.5" y1="0" x2="2.5" y2="5" className="illo-hk" />
        </pattern>
        <pattern id={`${u}ha`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <line x1="2.5" y1="0" x2="2.5" y2="5" className="illo-ha" />
        </pattern>
        <pattern id={`${u}dt`} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.1" className="illo-dot" />
        </pattern>
      </defs>
      <rect className="illo-paper" x="-240" y="-240" width="960" height="720" />
      <g className="illo-art">
        <Art u={u} />
      </g>
      {fig && (
        <text className="n illo-fig d" transform="rotate(-90)" x="-190" y="16">
          {fig}
        </text>
      )}
    </svg>
  )
}
