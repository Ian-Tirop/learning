// Tag-based covers for posts that don't have a bespoke illustration yet.
const range = (n) => Array.from({ length: n }, (_, i) => i)

export const codeFallback = {
  a: '--accent-2',
  b: '--accent-3',
  fig: 'fig. — the box model',
  Art({ u }) {
    return (
      <>
        <rect className="k ds" x="132" y="52" width="216" height="136" style={{ fill: `url(#${u}ha)` }} />
        <rect className="k sh" x="154" y="68" width="172" height="104" />
        <rect className="ta" x="162" y="76" width="156" height="88" />
        <rect className="fb off" x="194" y="100" width="96" height="44" />
        <rect className="k pf" x="192" y="98" width="96" height="44" />
        <text className="n nk" x="240" y="124" textAnchor="middle">auto × auto</text>
        <rect className="pf" x="136" y="55" width="40" height="11" />
        <text className="n nk" x="138" y="63" fontSize="8">margin</text>
        <text className="n nk" x="166" y="88" fontSize="8">padding</text>
        <g className="d">
          <text className="n" x="30" y="74">.card {'{'}</text>
          <text className="n" x="30" y="88">  padding: 8px;</text>
          <text className="n" x="30" y="102">  margin: 22px;</text>
          <text className="n" x="30" y="116">{'}'}</text>
          <text className="n" x="360" y="74">border 1.5</text>
        </g>
      </>
    )
  },
}

export const designFallback = {
  a: '--accent',
  b: '--accent-2',
  fig: 'fig. — two plates',
  Art() {
    const mark = (x, y) => `M${x - 9} ${y} h18 M${x} ${y - 9} v18`
    return (
      <>
        {range(7).map((i) => (
          <line key={i} className="g ds" x1={132 + i * 36} x2={132 + i * 36} y1="50" y2="190" />
        ))}
        {range(37).map((i) => (
          <line key={i} className="g" x1={132 + i * 6} x2={132 + i * 6} y1="50" y2={i % 6 ? 53 : 57} />
        ))}
        <circle className="fa" cx="214" cy="124" r="50" />
        <rect className="fb" x="236" y="88" width="104" height="84" />
        <circle className="k" cx="214" cy="124" r="50" />
        <path className="k" d="M132 172 H348" />
        <g className="d">
          <circle className="k" cx="112" cy="62" r="5" />
          <path className="k" d={mark(112, 62)} />
          <circle className="k" cx="368" cy="182" r="5" />
          <path className="k" d={mark(368, 182)} />
          <text className="n" x="372" y="100">multiply</text>
          <text className="n" x="30" y="140">col 1–6</text>
        </g>
      </>
    )
  },
}

export const careerFallback = {
  a: '--accent-2',
  b: '--accent-3',
  fig: 'fig. — plan vs. actual',
  Art({ u }) {
    const steps = range(6).map((i) => [130 + i * 36, 176 - i * 18])
    return (
      <>
        <path d="M130 176 h36 v-18 h36 v-18 h36 v-18 h36 v-18 h36 v-18 h36 V176 Z" style={{ fill: `url(#${u}h)` }} opacity="0.5" />
        <path className="g ds" d="M130 176 L346 86" />
        <path className="k" d="M124 176 h42 v-18 h36 v-18 h36 v-18 h36 v-18 h36 v-18 h44" />
        {steps.map(([x, y], i) => (
          <circle key={x} className={i === 5 ? 'k fb' : 'k fa'} cx={x + 36} cy={y} r={i === 5 ? 6 : 4} />
        ))}
        {range(19).map((i) => (
          <line key={i} className="g" x1={130 + i * 12} x2={130 + i * 12} y1="184" y2={i % 3 ? 187 : 190} />
        ))}
        <g className="d">
          <text className="n" x="134" y="168">wk 1</text>
          <text className="n" x="240" y="152">mo 3</text>
          <text className="n nk" x="352" y="90">mo 14</text>
          <text className="n" x="30" y="70">small, finished</text>
          <text className="n" x="30" y="82">beats big, abandoned</text>
        </g>
      </>
    )
  },
}

export const communityFallback = {
  a: '--accent',
  b: '--accent-3',
  fig: 'fig. — a thread',
  Art() {
    return (
      <>
        <path className="g dt" d="M126 96 V150 Q126 168 146 168 M356 132 V168" />
        <circle className="k fa" cx="126" cy="86" r="10" />
        <path className="k ta" d="M156 58 H260 Q272 58 272 70 V100 Q272 112 260 112 H166 L146 124 L152 110 Q144 108 144 100 V70 Q144 58 156 58 Z" />
        <path className="g" d="M158 76 h96 M158 88 h70" />
        <rect className="fb off" x="218" y="106" width="124" height="46" rx="12" />
        <rect className="k tb" x="214" y="102" width="124" height="46" rx="12" />
        <path className="g" d="M228 120 h90 M228 132 h52" />
        <circle className="k fb" cx="356" cy="124" r="10" />
        <rect className="k pf" x="156" y="156" width="62" height="26" rx="13" />
        {[172, 187, 202].map((x) => (
          <circle key={x} className="kf" cx={x} cy="169" r="2.4" />
        ))}
        <g className="d">
          <text className="n" x="372" y="74">3 replies</text>
          <text className="n" x="30" y="140">learn weekly,</text>
          <text className="n" x="30" y="152">grow together</text>
        </g>
      </>
    )
  },
}

export const a11yFallback = {
  a: '--accent-3',
  b: '--accent',
  fig: 'fig. — 4.5:1 or better',
  Art() {
    return (
      <>
        <rect className="sb ds" x="132" y="54" width="108" height="112" rx="10" />
        <rect className="k sh" x="138" y="60" width="96" height="100" rx="6" />
        <text className="sf kf" x="186" y="124" fontSize="46" textAnchor="middle">Aa</text>
        <rect className="k ta" x="250" y="60" width="96" height="100" rx="6" />
        <text className="sf" x="298" y="124" fontSize="46" textAnchor="middle" style={{ fill: 'color-mix(in srgb, var(--a) 55%, var(--paper))' }}>Aa</text>
        <text className="n nk" x="140" y="180">7.4:1 ✓</text>
        <text className="n" x="252" y="180">2.1:1</text>
        <path className="sb" d="M248 176 h40" />
        <g className="d">
          <text className="n" x="30" y="80">focus visible</text>
          <path className="k" d="M90 84 C 110 92, 118 92, 128 90" />
          <text className="n" x="360" y="80">fails AA</text>
        </g>
      </>
    )
  },
}

export const defaultFallback = {
  a: '--accent',
  b: '--accent-2',
  fig: 'fig. — margin notes',
  Art() {
    return (
      <>
        <rect className="k sh" x="150" y="38" width="180" height="164" />
        <text className="sf fb off" x="168" y="107" fontSize="58">A</text>
        <text className="sf fa" x="166" y="105" fontSize="58">A</text>
        {range(4).map((i) => (
          <rect key={i} className="kf" x="210" y={64 + i * 11} width={i === 3 ? 70 : 104} height="4" rx="2" opacity="0.35" />
        ))}
        {range(6).map((i) => (
          <rect key={i} className="kf" x="166" y={118 + i * 11} width={[148, 140, 148, 120, 146, 90][i]} height="4" rx="2" opacity="0.35" />
        ))}
        <ellipse className="sb" cx="262" cy="131" rx="30" ry="9" />
        <path className="sb" d="M226 148 l5 -8 l5 8" />
        <g className="d">
          <path className="k" d="M292 131 C 320 131, 340 118, 352 112" />
          <text className="n" x="356" y="110">say more</text>
          <text className="n" x="30" y="70">draft 3</text>
        </g>
      </>
    )
  },
}
