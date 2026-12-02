// UX / product-design covers.
export const boringStates = {
  a: '--accent-3',
  b: '--accent',
  fig: 'fig. 5 — boring states',
  Art({ u }) {
    const frame = (x) => <rect className="k sh" x={x} y="62" width="68" height="110" rx="8" />
    return (
      <>
        <g className="d">
          <rect className="k ds" x="374" y="62" width="68" height="110" rx="8" opacity="0.5" />
          <path className="g" d="M384 76 h48 v36 h-48 z M384 76 l48 36 M384 124 h40 M384 134 h30" />
          <text className="n" x="374" y="186">happy path</text>
          <text className="n" x="30" y="92">did my click</text>
          <text className="n" x="30" y="104">register?</text>
        </g>

        {frame(128)}
        <circle className="k" cx="144" cy="82" r="7" style={{ fill: `url(#${u}h)` }} />
        <rect className="ta" x="156" y="77" width="30" height="5" rx="2" />
        <rect className="ta" x="156" y="86" width="20" height="4" rx="2" />
        <rect className="ta" x="138" y="100" width="48" height="30" rx="3" />
        {[138, 148, 158].map((y, i) => (
          <rect key={y} className="ta" x="138" y={y} width={48 - i * 9} height="5" rx="2" />
        ))}

        {frame(206)}
        <rect className="k ds" x="218" y="82" width="44" height="44" rx="6" />
        <path className="k" d="M240 96 v16 M232 104 h16" />
        <rect className="ta" x="220" y="138" width="40" height="5" rx="2" />
        <rect className="k" x="227" y="150" width="26" height="11" rx="5.5" />

        {frame(284)}
        <path className="fb off" d="M321 82 L339 114 L303 114 Z" />
        <path className="k tb" d="M318 79 L336 111 L300 111 Z" />
        <path className="k" d="M318 89 v11" />
        <circle className="kf" cx="318" cy="105" r="1.6" />
        <rect className="ta" x="296" y="124" width="44" height="5" rx="2" />
        <rect className="ta" x="296" y="134" width="32" height="5" rx="2" />
        <rect className="fb" x="296" y="150" width="44" height="12" rx="6" />

        <text className="n nk" x="128" y="186">loading</text>
        <text className="n nk" x="206" y="186">empty</text>
        <text className="n nk" x="284" y="186">error</text>
      </>
    )
  },
}

export const designSystems = {
  a: '--accent',
  b: '--accent-3',
  fig: 'fig. 6 — drift',
  focus: '120 20 240 240',
  Art({ u }) {
    return (
      <>
        <rect className="k ds" x="150" y="56" width="180" height="96" opacity="0.6" />
        <text className="n" x="158" y="70">Button/primary · v3.2</text>
        <rect className="fa" x="186" y="88" width="108" height="34" rx="8" />
        <rect className="pf" x="214" y="103" width="52" height="4" rx="2" />
        <path className="sb" d="M186 128 v8 M214 128 v8 M186 132 h28 M300 88 h8 M300 122 h8 M304 88 v34" />
        <text className="n nk d" x="194" y="146">24</text>
        <text className="n nk d" x="312" y="108">36</text>

        <path className="g dt" d="M220 122 L170 168 M240 122 L250 172 M262 122 L338 166" />
        <g transform="rotate(-6 168 176)">
          <rect className="k ta" x="128" y="164" width="82" height="22" rx="2" />
          <rect className="kf" x="152" y="174" width="34" height="3" rx="1.5" />
        </g>
        <g transform="rotate(4 250 180)">
          <rect className="k" x="214" y="166" width="72" height="30" rx="15" style={{ fill: `url(#${u}h)` }} />
        </g>
        <g transform="rotate(-3 340 172)">
          <rect className="fb off" x="300" y="158" width="88" height="28" rx="6" />
          <rect className="k" x="298" y="156" width="88" height="28" rx="6" />
          <rect className="pf" x="324" y="169" width="38" height="3" rx="1.5" />
        </g>
        <text className="n d" x="96" y="204">team a</text>
        <text className="n d" x="226" y="214">team b</text>
        <text className="n d" x="392" y="152">team c</text>
      </>
    )
  },
}

export const errorMessages = {
  a: '--accent',
  b: '--accent-2',
  fig: 'fig. 7 — say what to do',
  Art({ u }) {
    return (
      <>
        <rect className="k sh" x="150" y="46" width="180" height="150" rx="8" />
        <rect className="k" x="164" y="56" width="152" height="20" rx="4" style={{ fill: `url(#${u}h)` }} opacity="0.55" />
        <rect className="pf" x="170" y="61" width="80" height="11" />
        <text className="n nk" x="172" y="70">Invalid input</text>
        <path className="sb off" d="M160 69 C 200 63, 260 70, 322 64" />
        <path className="sb" d="M158 67 C 198 61, 258 68, 320 62" />

        <text className="n nk" x="166" y="96">Phone number</text>
        <rect className="sa" x="163" y="101" width="154" height="32" rx="7" />
        <rect className="k pf" x="166" y="104" width="148" height="26" rx="5" />
        <text className="n nk" x="175" y="121" fontSize="11">0712 34</text>
        <line className="k" x1="223" x2="223" y1="110" y2="124" />
        <circle className="fa" cx="171" cy="146" r="5" />
        <path className="pf" d="M170.2 142.5 h1.6 v4 h-1.6 z M170.2 148 h1.6 v1.6 h-1.6 z" />
        <text className="n nk" x="181" y="149" fontSize="8.4">Use 10 digits: 0712 345 678</text>
        <rect className="k" x="166" y="166" width="64" height="18" rx="9" />
        <rect className="ta" x="182" y="173" width="32" height="4" rx="2" />

        <g className="d">
          <path className="k" d="M330 146 C 350 146, 356 132, 372 128" />
          <text className="n" x="376" y="122">next to the field,</text>
          <text className="n" x="376" y="134">in plain words</text>
          <path className="k" d="M150 66 C 130 66, 118 76, 104 82" />
          <text className="n" x="30" y="92">too far, too vague</text>
        </g>
      </>
    )
  },
}

export const tenMinuteCheck = {
  a: '--accent-2',
  b: '--accent',
  fig: 'fig. 8 — break it first',
  Art({ u }) {
    return (
      <>
        <rect className="k sh" x="150" y="50" width="180" height="138" rx="8" />
        <path className="k" d="M150 68 H330" />
        {[161, 169, 177].map((x) => (
          <circle key={x} className="k" cx={x} cy="59" r="2.2" />
        ))}
        <rect className="g" x="190" y="55" width="90" height="8" rx="4" />
        <rect className="kf" x="296" y="61" width="3" height="3" />
        {[303, 310, 317].map((x, i) => (
          <rect key={x} className="k" x={x} y={58 - i * 2} width="3" height={6 + i * 2} />
        ))}

        <rect className="k" x="164" y="80" width="118" height="18" rx="3" />
        <text className="n nk" x="170" y="92">Nyambura Wanjiku-Kamau Achieng-Oduya</text>
        <path className="sa" d="M284 97 q3 3 6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0" />
        <rect className="ta" x="164" y="108" width="86" height="5" rx="2" />
        <rect className="ta" x="164" y="118" width="64" height="5" rx="2" />

        <rect className="fa" x="166" y="152" width="60" height="18" rx="9" />
        <rect className="sb ds" x="161" y="147" width="70" height="28" rx="14" />

        <line className="k" x1="300" y1="158" x2="322" y2="180" />
        <line className="k" x1="304" y1="154" x2="326" y2="176" />
        <circle className="k pf" cx="284" cy="138" r="24" />
        <circle cx="284" cy="138" r="20" style={{ fill: `url(#${u}dt)` }} opacity="0.35" />
        <text className="n nk" x="284" y="142" textAnchor="middle" fontSize="11">200%</text>

        <g className="d">
          <rect className="k" x="96" y="150" width="42" height="22" rx="4" />
          <text className="n nk" x="104" y="165">tab ⇥</text>
          <text className="n nk" x="30" y="96" fontSize="22">10:00</text>
          <text className="n" x="30" y="112">before ship</text>
          <text className="n" x="376" y="92">long data</text>
          <text className="n" x="376" y="64">slow 3G</text>
        </g>
      </>
    )
  },
}
