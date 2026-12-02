// Engineering / infrastructure covers.
const range = (n) => Array.from({ length: n }, (_, i) => i)

export const backend = {
  a: '--accent-3',
  b: '--accent-2',
  fig: 'fig. 9 — array → database',
  Art() {
    return (
      <>
        {range(8).map((i) => (
          <rect key={i} className="k sh" x={128 + i * 2} y={84 - i * 3} width="44" height="58" rx="2" />
        ))}
        <path className="g" d="M150 70 h26 M150 78 h20 M150 86 h24 M150 94 h14" />
        <text className="n nk" x="128" y="160">posts[8]</text>
        <path className="k dt" d="M182 110 H194" />
        <path className="k" d="M190 106 l5 4 l-5 4" />

        <path className="fb off" d="M201 79 V161 A42 11 0 0 0 285 161 V79 Z" />
        <path className="k ta" d="M198 76 V158 A42 11 0 0 0 282 158 V76" />
        <ellipse className="k ta" cx="240" cy="76" rx="42" ry="11" />
        <path className="k" d="M198 103 A42 11 0 0 0 282 103 M198 130 A42 11 0 0 0 282 130" />
        <text className="n nk" x="240" y="152" textAnchor="middle">postgres</text>

        <path className="k dt" d="M286 112 H296" />
        <path className="k" d="M292 108 l5 4 l-5 4" />
        {range(12).map((i) => (
          <rect
            key={i}
            className={i === 11 ? 'k fb' : 'k pf'}
            x={302 + (i % 4) * 14}
            y={92 + Math.floor(i / 4) * 14}
            width="10"
            height="10"
            rx="1.5"
          />
        ))}
        <text className="n nk" x="302" y="148">12/12 fn</text>

        <g className="d">
          <text className="n" x="30" y="80">localStorage</text>
          <path className="sb" d="M28 77 h66" />
          <rect className="k" x="392" y="84" width="40" height="28" rx="2" />
          <path className="k" d="M392 86 l20 14 l20 -14" />
          <text className="n" x="392" y="128">email</text>
          <text className="n" x="30" y="96">→ real rows</text>
        </g>
      </>
    )
  },
}

const LOG = [
  ['02:14:01', 'INFO ', 'job.start'],
  ['02:14:03', 'INFO ', 'fetch order'],
  ['02:14:07', 'WARN ', 'retry 1/3'],
  ['02:14:09', 'ERROR', '—'],
  ['02:14:09', 'INFO ', '200 OK'],
  ['02:14:12', 'INFO ', 'job.done'],
]

export const devops = {
  a: '--accent-2',
  b: '--accent',
  fig: 'fig. 10 — paged at 2am',
  Art() {
    const hand = (deg, len) => {
      const r = (deg * Math.PI) / 180
      return `M172 166 L${172 + Math.sin(r) * len} ${166 - Math.cos(r) * len}`
    }
    return (
      <>
        <rect className="k sh" x="150" y="20" width="180" height="200" />
        {range(14).map((i) => (
          <g key={i}>
            <circle className="k pf" cx="160" cy={30 + i * 14} r="2.6" />
            <circle className="k pf" cx="320" cy={30 + i * 14} r="2.6" />
          </g>
        ))}
        <path className="g ds" d="M170 20 V220 M310 20 V220" />
        <rect className="ta" x="176" y="95" width="128" height="11" />
        {LOG.map(([t, lvl, msg], i) => (
          <text key={i} className={`n${i === 3 ? ' nk' : ''}`} x="178" y={66 + i * 13} fontSize="7.4">
            {t} {lvl} {msg}
          </text>
        ))}
        <path className="sb off" d="M262 113 C 284 108, 306 112, 304 118 C 302 125, 270 126, 256 121 C 248 117, 252 112, 266 111" />
        <path className="sb" d="M260 111 C 282 106, 304 110, 302 116 C 300 123, 268 124, 254 119 C 246 115, 250 110, 264 109" />
        <path className="g" d="M206 148 h80 M206 160 h60 M206 172 h74" />

        <circle className="k pf" cx="172" cy="166" r="24" />
        {range(12).map((i) => (
          <path key={i} className="k" d={`M172 ${145} v${i % 3 ? 2 : 4}`} transform={`rotate(${i * 30} 172 166)`} />
        ))}
        <path className="k" d={hand(67, 11)} />
        <path className="sb" d={hand(84, 17)} />
        <circle className="kf" cx="172" cy="166" r="2" />

        <g className="d">
          <path className="k" d="M306 116 C 330 116, 344 104, 360 100" />
          <text className="n" x="364" y="96">it said ok.</text>
          <text className="n" x="364" y="108">it wasn’t.</text>
          <text className="n" x="30" y="70">log the input,</text>
          <text className="n" x="30" y="82">not just “failed”</text>
        </g>
      </>
    )
  },
}

const PRICES = [
  ['sukuma', '20'],
  ['nyanya', '80'],
  ['vitunguu', '120'],
  ['mahindi', '55'],
]

export const twoG = {
  a: '--accent-3',
  b: '--accent',
  fig: 'fig. 11 — 900 KB → 60 KB',
  Art({ u }) {
    return (
      <>
        <rect className="k" x="132" y="66" width="22" height="110" style={{ fill: `url(#${u}h)` }} strokeDasharray="4 3" />
        <rect className="fa" x="164" y="168" width="22" height="8" />
        <rect className="k" x="162" y="166" width="22" height="8" />
        <path className="k" d="M124 176 H192" />
        <text className="n" x="143" y="60" textAnchor="middle">900</text>
        <text className="n nk" x="173" y="160" textAnchor="middle">60</text>
        <text className="n" x="158" y="190" textAnchor="middle">KB</text>

        <rect className="k sh" x="198" y="34" width="86" height="176" rx="12" />
        <path className="k" d="M230 43 h22" />
        <rect className="k pf" x="205" y="52" width="72" height="136" rx="3" />
        {range(4).map((i) => (
          <rect key={i} className={i ? 'k' : 'kf'} x={210 + i * 4} y={63 - i * 2} width="2" height={3 + i * 2} />
        ))}
        <text className="n nk" x="228" y="65" fontSize="7">2G</text>
        <text className="n nk" x="210" y="82" fontSize="8">Bei za soko</text>
        <path className="sa" d="M210 87 h62" />
        {PRICES.map(([name, price], i) => (
          <g key={name}>
            <text className="n nk" x="210" y={101 + i * 14} fontSize="7.2">{name}</text>
            <text className="n nk" x="272" y={101 + i * 14} fontSize="7.2" textAnchor="end">{price}</text>
          </g>
        ))}
        <rect className="tb" x="209" y="160" width="64" height="14" rx="3" />
        <text className="n nk" x="213" y="170" fontSize="6.8">06:42 cached</text>

        <g className="mv" style={{ '--mx': '0px', '--my': '-3px' }}>
          <rect className="k" x="300" y="170" width="58" height="20" style={{ fill: `url(#${u}h)` }} />
          <circle className="fb off" cx="318" cy="161" r="10" />
          <circle className="fb off" cx="340" cy="162" r="10" />
          <circle className="fb off" cx="329" cy="146" r="10" />
          <circle className="k" cx="316" cy="159" r="10" />
          <circle className="k" cx="338" cy="160" r="10" />
          <circle className="k" cx="327" cy="144" r="10" />
          <path className="k" d="M327 134 l-3 -4 M327 134 l4 -3" />
        </g>

        <g className="d">
          <text className="n" x="372" y="66">one bar.</text>
          <text className="n" x="372" y="78">still works.</text>
          <text className="n" x="30" y="70">farm → market</text>
        </g>
      </>
    )
  },
}

const hex = (x, y, r = 6) =>
  `M${range(6)
    .map((i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6
      return `${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`
    })
    .join(' L')} Z`

const NODES = [
  [176, 82],
  [306, 154],
  [318, 92],
  [166, 158],
  [266, 70],
]

export const chainQuest = {
  a: '--accent-2',
  b: '--accent-3',
  fig: 'fig. 12 — −1.286, 36.817',
  Art({ u }) {
    return (
      <>
        <clipPath id={`${u}map`}>
          <rect x="130" y="50" width="220" height="140" />
        </clipPath>
        <rect className="k sh" x="130" y="50" width="220" height="140" />
        <g clipPath={`url(#${u}map)`}>
          {[0.45, 0.85, 1.3, 1.8, 2.35, 2.9].map((s, i) => (
            <path
              key={s}
              className="g"
              d="M206 120 C 206 98, 236 88, 262 96 C 286 104, 290 128, 270 140 C 250 152, 206 146, 206 120 Z"
              transform={`translate(240 120) rotate(${i * 9}) scale(${s}) translate(-240 -120)`}
            />
          ))}
          <path className="k ds" d="M126 170 C 180 152, 200 160, 236 132 S 300 94, 356 86" />
        </g>
        {range(12).map((i) => (
          <path key={i} className="k" d={`M${140 + i * 18} 50 v4 M${140 + i * 18} 190 v-4`} />
        ))}
        {range(7).map((i) => (
          <path key={i} className="k" d={`M130 ${60 + i * 20} h4 M350 ${60 + i * 20} h-4`} />
        ))}
        {NODES.map(([x, y]) => (
          <line key={x} className="sb" x1={x} y1={y} x2="240" y2="118" />
        ))}
        <path className="sb" d="M176 82 L266 70 L318 92 M166 158 L306 154" />
        {NODES.map(([x, y]) => (
          <path key={x} className="k fb" d={hex(x, y)} />
        ))}
        <g className="mv" style={{ '--mx': '0px', '--my': '-4px' }}>
          <path className="k fa" d="M240 118 C 228 103, 230 87, 240 87 C 250 87, 252 103, 240 118 Z" />
          <circle className="k pf" cx="240" cy="99" r="3.5" />
        </g>
        <g className="d">
          <text className="n nk" x="250" y="130">Nairobi</text>
          <text className="n" x="364" y="64">built for</text>
          <text className="n" x="364" y="76">local needs</text>
          <text className="n" x="30" y="70">PostGIS · React</text>
          <text className="n" x="30" y="82">+ a free WhatsApp</text>
          <text className="n" x="30" y="94">  community</text>
        </g>
      </>
    )
  },
}
