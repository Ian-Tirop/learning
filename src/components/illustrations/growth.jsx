// Career / learning / collaboration covers.
const range = (n) => Array.from({ length: n }, (_, i) => i)
const hourY = (h) => 56 + (h - 8) * 8

export const codeAt32 = {
  a: '--accent',
  b: '--accent-2',
  fig: 'fig. 13 — 2 h a night',
  Art({ u }) {
    return (
      <>
        <rect className="k sh" x="140" y="56" width="210" height="128" />
        {range(6).map((i) => (
          <line key={i} className="g" x1={170 + i * 30} x2={170 + i * 30} y1="56" y2="184" />
        ))}
        {[10, 12, 14, 16, 18, 20, 22].map((h) => (
          <line key={h} className="g dt" x1="140" x2="350" y1={hourY(h)} y2={hourY(h)} />
        ))}
        {'MTWTFSS'.split('').map((d, i) => (
          <text key={i} className="n nk" x={155 + i * 30} y="50" textAnchor="middle">{d}</text>
        ))}
        {range(6).map((i) => (
          <rect key={i} x={143 + i * 30} y={hourY(9)} width="24" height={hourY(18) - hourY(9)} style={{ fill: `url(#${u}h)` }} opacity="0.7" />
        ))}
        {range(5).map((i) => (
          <g key={i}>
            <rect className="fb off" x={146 + i * 30} y={hourY(20) + 2} width="24" height="16" />
            <rect className="fa" x={143 + i * 30} y={hourY(20)} width="24" height="16" />
          </g>
        ))}
        <rect className="fb off" x="326" y={hourY(10) + 2} width="24" height="48" />
        <rect className="fa" x="323" y={hourY(10)} width="24" height="48" />

        <g className="d">
          {[9, 18, 20, 22].map((h) => (
            <text key={h} className="n" x="134" y={hourY(h) + 3} textAnchor="end">{String(h).padStart(2, '0')}</text>
          ))}
          <text className="n" x="96" y="104" textAnchor="end">the store</text>
          <g transform="rotate(3 410 110)">
            <rect className="k sh" x="368" y="66" width="92" height="86" />
            <text className="n nk" x="376" y="82">errors.txt</text>
            <text className="n" x="376" y="98" fontSize="7.4">TypeError:</text>
            <text className="n" x="376" y="109" fontSize="7.4">→ forgot return</text>
            <text className="n" x="376" y="124" fontSize="7.4">CORS:</text>
            <text className="n" x="376" y="135" fontSize="7.4">→ wrong port</text>
          </g>
        </g>
      </>
    )
  },
}

const TREE = ['learning/', '├─ vite-starter-v9/', '├─ theme-toggle/', '├─ router-again/', '└─ this-blog/']

export const learningInPublic = {
  a: '--accent-2',
  b: '--accent',
  fig: 'fig. 14 — the junk drawer',
  Art({ u }) {
    return (
      <>
        <path className="k" d="M150 70 h70 l10 14 h100 v104 h-180 z" style={{ fill: `url(#${u}h)` }} />
        <path className="k ta" d="M150 70 h70 l10 14 h-80 z" />
        <text className="n nk" x="158" y="81">learning/</text>
        {[
          [212, 62, -6],
          [238, 54, 5],
          [264, 66, 10],
        ].map(([x, y, r]) => (
          <g key={x} transform={`rotate(${r} ${x + 34} ${y + 40})`}>
            <rect className="k sh" x={x} y={y} width="66" height="80" />
            <path className="g" d={`M${x + 8} ${y + 12} h44 M${x + 8} ${y + 22} h56 M${x + 8} ${y + 32} h30`} />
          </g>
        ))}
        <path className="fb off" d="M149 113 h190 l-7 78 h-176 z" />
        <path className="k ta" d="M146 110 h190 l-7 78 h-176 z" />
        <g transform="rotate(-6 214 150)">
          <rect className="sb" x="178" y="138" width="80" height="22" rx="2" />
          <text className="n nb" x="186" y="153" fontSize="9.5">NO DEADLINE</text>
        </g>
        <g className="d">
          {TREE.map((line, i) => (
            <text key={line} className={`n${i ? '' : ' nk'}`} x="352" y={76 + i * 13} fontSize="8">{line}</text>
          ))}
          <path className="g" d="M96 62 V178" />
          {range(6).map((i) => (
            <circle key={i} className="k pf" cx="96" cy={62 + i * 23} r="3.5" />
          ))}
          <text className="n" x="30" y="66">wip</text>
          <text className="n" x="30" y="112">try again</text>
          <text className="n" x="30" y="181">rebuild</text>
        </g>
      </>
    )
  },
}

const HABITS = ['read the whole error', 'reproduce, then fix', 'delete before adding', 'rename, don’t comment', 'keep a junk drawer']

export const fiveHabits = {
  a: '--accent-3',
  b: '--accent',
  fig: 'fig. 15 — they compound',
  Art() {
    return (
      <>
        <g transform="rotate(-2 240 120)">
          <rect className="k sh" x="138" y="44" width="206" height="152" />
          <line className="sb" x1="138" x2="344" y1="66" y2="66" />
          {range(5).map((i) => (
            <line key={i} className="sa" x1="138" x2="344" y1={90 + i * 22} y2={90 + i * 22} opacity="0.5" />
          ))}
          <text className="n nk" x="150" y="59">habits.md</text>
          {HABITS.map((h, i) => {
            const y = 84 + i * 22
            return (
              <g key={h}>
                <rect className="k pf" x="150" y={y - 10} width="11" height="11" rx="1" />
                <text className="n nk" x="172" y={y} fontSize="9.5">{h}</text>
                {i < 4 && <path className="sa off" d={`M153 ${y - 3} l4 5 l10 -14`} transform="translate(2 1.5)" />}
                {i < 4 && <path className="sb" d={`M152 ${y - 4} l4 5 l10 -14`} />}
              </g>
            )
          })}
          <path className="sb" d="M152 168 l3 4" />
        </g>
        <g className="d">
          <path className="g" d="M364 80 V150 H452" />
          <path className="sa" d="M364 148 C 404 147, 432 136, 450 84" />
          <text className="n" x="364" y="166">1.01³⁶⁵ ≈ 37.8</text>
        </g>
      </>
    )
  },
}

const DIFF = [
  [96, ''],
  [72, ''],
  [110, ''],
  [84, '−'],
  [62, '−'],
  [100, '+'],
  [76, '+'],
  [88, ''],
  [54, ''],
]
const TAGS = [
  [0, 'nit:', 40],
  [3, 'question:', 66],
  [5, 'suggestion:', 78],
  [7, 'blocking:', 66],
]

export const codeReview = {
  a: '--accent',
  b: '--accent-3',
  fig: 'fig. 16 — label the intent',
  Art() {
    const ly = (i) => 80 + i * 12
    return (
      <>
        <rect className="k sh" x="124" y="50" width="160" height="140" rx="4" />
        <text className="n nk" x="132" y="63">Cart.jsx</text>
        <path className="k" d="M124 68 H284" />
        <path className="g" d="M146 68 V190" />
        {DIFF.map(([w, mark], i) => (
          <g key={i}>
            {mark && <rect className={mark === '+' ? 'tb' : 'ta'} x="125" y={ly(i) - 6} width="158" height="11" />}
            {mark && <text className="n nk" x="131" y={ly(i) + 3}>{mark}</text>}
            <rect className="kf" x="152" y={ly(i) - 2} width={w} height="4" rx="2" opacity="0.35" />
          </g>
        ))}
        {TAGS.map(([row, label, w], i) => {
          const y = ly(row) - 8
          const x = 290 - (i % 2) * 14
          const block = label === 'blocking:'
          return (
            <g key={label}>
              <path className="g dt" d={`M${152 + DIFF[row][0] + 4} ${ly(row)} H${x}`} />
              <rect className={block ? 'fa' : 'k pf'} x={x} y={y} width={w} height="16" rx="8" />
              {block && <rect className="k" x={x} y={y} width={w} height="16" rx="8" />}
              <text className="n nk" x={x + 8} y={y + 11}>{label}</text>
            </g>
          )
        })}
        <g className="d" transform="rotate(-12 72 116)">
          <circle className="sb" cx="72" cy="116" r="30" />
          <circle className="sb" cx="72" cy="116" r="25" />
          <text className="n nb" x="72" y="113" textAnchor="middle">PR</text>
          <text className="n nb" x="72" y="125" textAnchor="middle">#200</text>
        </g>
      </>
    )
  },
}
