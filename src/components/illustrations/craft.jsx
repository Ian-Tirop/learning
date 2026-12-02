// CSS / motion / theming / process covers. Each `Art` receives `u`, the
// plate's id prefix, for any clipPath it needs.
const range = (n) => Array.from({ length: n }, (_, i) => i)

export const lineHeight = {
  a: '--accent',
  b: '--accent-2',
  fig: 'fig. 1 — line-height 145%',
  Art({ u }) {
    const glyph = { x: 240, y: 168, textAnchor: 'middle', fontSize: 150, fontWeight: 600 }
    return (
      <>
        <clipPath id={`${u}lb`}>
          <rect x="0" y="106" width="480" height="64" />
        </clipPath>
        {range(11).map((i) => (
          <line key={i} className="g dt" x1="0" x2="480" y1={56 + i * 14} y2={56 + i * 14} />
        ))}
        <text {...glyph} className="sf k ds">Ag</text>
        <g clipPath={`url(#${u}lb)`}>
          <text {...glyph} x="244" y="171" className="sf fb off">Ag</text>
          <text {...glyph} className="sf fa">Ag</text>
        </g>
        <line className="k" x1="132" x2="348" y1="168" y2="168" />
        <rect className="k" x="146" y="106" width="188" height="64" />
        {[[146, 106], [334, 106], [146, 170], [334, 170]].map(([x, y]) => (
          <rect key={x + y} className="k pf" x={x - 3} y={y - 3} width="6" height="6" />
        ))}
        <path className="k" d="M352 106 v64 M348 106 h8 M348 170 h8" />
        <text className="n nk" x="362" y="141">26.1px</text>
        <path className="k d" d="M124 64 v104 M120 64 h8 M120 168 h8" />
        <text className="n d" x="116" y="120" textAnchor="end">56px</text>
        <text className="n d" x="372" y="166">baseline</text>
        <text className="n d" x="30" y="70">font: 18px/<tspan className="na">145%</tspan></text>
        <path className="sa d" d="M92 74 q12 4 22 0" />
      </>
    )
  },
}

// cubic-bezier(.16, 1, .3, 1) sampled at equal 20ms steps.
const EASE = [0, 0.494, 0.752, 0.877, 0.94, 0.972, 0.988, 0.996, 0.999, 1, 1]

export const motion200 = {
  a: '--accent',
  b: '--accent-3',
  fig: 'fig. 2 — ease-out, 200ms',
  Art() {
    const px = (i) => 150 + i * 18
    const py = (i) => 175 - EASE[i] * 110
    return (
      <>
        {range(11).map((i) => (
          <line key={`v${i}`} className="g" x1={px(i)} x2={px(i)} y1="65" y2="175" strokeOpacity="0.35" />
        ))}
        {range(6).map((i) => (
          <line key={`h${i}`} className="g" x1="150" x2="330" y1={65 + i * 22} y2={65 + i * 22} strokeOpacity="0.35" />
        ))}
        <line className="k ds" x1="150" y1="175" x2="330" y2="65" opacity="0.45" />
        <path className="sb off" d="M152 178 C180.8 68 206 68 332 68" />
        <path className="sa" d="M150 175 C178.8 65 204 65 330 65" />
        <path className="k" d="M150 56 V175 H340" />
        {range(11).map((i) => (
          <g key={i}>
            <line className="k" x1={px(i)} x2={px(i)} y1="175" y2="180" />
            <circle className="kf" cx={px(i)} cy={py(i)} r="2.2" />
            <rect className={`k ${i === 10 ? 'fb' : 'pf'}`} x="352" y={py(i) - 3} width="10" height="6" />
          </g>
        ))}
        <line className="k" x1="357" x2="357" y1="62" y2="178" />
        <g className="mv" style={{ '--mx': '18px', '--my': '-12px' }}>
          <circle className="k fa" cx={px(2)} cy={py(2)} r="6" />
        </g>
        <text className="n" x="150" y="192" textAnchor="middle">0</text>
        <text className="n nk" x="330" y="192" textAnchor="middle">200ms</text>
        <text className="n d" x="30" y="70">cubic-bezier(.16, 1, .3, 1)</text>
        <text className="n d" x="372" y="70">arrive</text>
        <text className="n d" x="210" y="146" transform="rotate(-31 210 146)">linear</text>
      </>
    )
  },
}

function uiCard(shadow) {
  return (
    <>
      {shadow}
      <rect className="dm-bg" x="150" y="54" width="180" height="132" rx="10" />
      <circle className="dm-av" cx="178" cy="84" r="12" />
      <rect className="dm-fg" x="198" y="76" width="92" height="8" rx="2" />
      <rect className="dm-mu" x="198" y="90" width="56" height="6" rx="2" />
      {[118, 130, 142].map((y, i) => (
        <rect key={y} className="dm-mu" x="168" y={y} width={140 - i * 22} height="5" rx="2" />
      ))}
      <rect className="dm-btn" x="168" y="156" width="74" height="20" rx="10" />
      <rect className="dm-lbl" x="184" y="164" width="42" height="4" rx="2" />
      <rect className="dm-mu" x="284" y="159" width="28" height="14" rx="7" />
      <circle className="dm-lbl" cx="305" cy="166" r="5" />
    </>
  )
}

export const darkMode = {
  a: '--accent',
  b: '--accent-3',
  fig: 'fig. 3 — not invert(1)',
  Art({ u }) {
    return (
      <>
        <clipPath id={`${u}lt`}>
          <polygon points="0,0 330,0 150,240 0,240" />
        </clipPath>
        <clipPath id={`${u}dk`}>
          <polygon points="330,0 480,0 480,240 150,240" />
        </clipPath>
        <g className="dm-light" clipPath={`url(#${u}lt)`}>
          {uiCard(<rect x="158" y="62" width="180" height="132" rx="10" style={{ fill: `url(#${u}h)` }} />)}
        </g>
        <g className="dm-dark" clipPath={`url(#${u}dk)`}>
          {uiCard()}
          <rect className="dm-edge" x="154" y="58" width="172" height="124" rx="7" />
        </g>
        <line className="k ds" x1="352" y1="-30" x2="128" y2="270" />
        <rect className="k" x="150" y="54" width="180" height="132" rx="10" />
        <path className="k d" d="M246 168 C 290 200, 350 196, 372 178" />
        <text className="n nk d" x="376" y="176">L +14%</text>
        <text className="n d" x="376" y="188">S −20%</text>
        <circle className="d" cx="392" cy="142" r="9" fill="var(--a)" />
        <circle className="d" cx="414" cy="142" r="9" fill="color-mix(in srgb, var(--a) 62%, #fff)" />
        <text className="n d" x="44" y="66">shadow</text>
        <text className="n d" x="372" y="66">border</text>
        <path className="k d" d="M86 62 h40 M360 62 h-24" />
      </>
    )
  },
}

export const sketch = {
  a: '--accent-3',
  b: '--accent',
  fig: 'fig. 4 — before figma',
  Art() {
    return (
      <>
        <g transform="rotate(-4 240 120)">
          <rect className="sh" x="122" y="22" width="236" height="200" />
          {range(13).map((i) => (
            <line key={i} className="sa" x1="122" x2="358" y1={44 + i * 14} y2={44 + i * 14} opacity="0.45" />
          ))}
          <line className="sb" x1="146" x2="146" y1="22" y2="222" opacity="0.8" />
          <path className="k" d="M160 56 L251 55 L252 180 L161 181 Z" />
          <path className="k" d="M168 64 h40 M240 63 l3 3 l3 -3" />
          <path className="k" d="M168 78 L244 77 L244 116 L168 117 Z M168 78 L244 116 M244 77 L168 117" />
          <path className="k" d="M168 128 q6 -4 12 0 t12 0 t12 0 t12 0 t12 0 t8 0 M168 140 q6 -4 12 0 t12 0 t12 0 t12 0 M168 152 q6 -4 12 0 t12 0 t12 0 t12 0 t10 0" />
          <path className="k" d="M170 164 h34 v11 h-34 z" />
          <g opacity="0.85">
            <path className="k" d="M270 70 L340 69 L341 150 L271 151 Z M278 80 h54 M278 92 h30 v30 h-30 z M314 94 h20 M314 102 h16 M314 110 h18" />
            <path className="sb off" d="M266 66 C 300 100, 320 130, 346 156 M344 64 C 316 96, 296 126, 268 154" />
            <path className="sb" d="M264 64 C 298 98, 318 128, 344 154 M342 62 C 314 94, 294 124, 266 152" />
          </g>
          <text className="n d" x="272" y="168">v1 — too busy</text>
        </g>
        <g className="mv" style={{ '--mx': '-6px', '--my': '4px' }}>
          <path className="k ta" d="M300 214 L404 136 L414 149 L310 227 Z" />
          <path className="k" d="M300 214 L310 227 L288 236 Z" fill={`var(--sheet)`} />
          <path className="kf" d="M293 230 L288 236 L296 233 Z" />
          <path className="k" d="M404 136 L414 149 L422 143 L412 130 Z" />
        </g>
      </>
    )
  },
}
