// Renders the 1200×630 social share card (Open Graph / Twitter) for a post,
// or the generic site card when there's no published post to show. Used by
// api/_lib/shareOg.js. satori turns an element tree into SVG; @resvg/resvg-wasm
// rasterises it to PNG. The WASM build of resvg rather than @resvg/resvg-js
// because resvg-js ships per-platform native binaries (easy to get wrong
// between a Mac and Vercel's Linux runtime), and not @vercel/og because its
// Node build bundles harfbuzz in a way that crashes on import outside
// Next.js ("Dynamic require of fs" / missing ./hb.wasm) — an async throw that
// took down the whole Vite dev server, not just the request.
//
// Satori takes a React-element-shaped tree; this file builds it from plain
// { type, props } objects so the API code doesn't need a JSX transform.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import satori from 'satori'
import { Resvg, initWasm } from '@resvg/resvg-wasm'

export const OG_WIDTH = 1200
export const OG_HEIGHT = 630

// Dark-theme values from src/index.css, so the card matches the site a
// visitor lands on (theme-color in index.html is the same #101019).
const COLORS = {
  bg: '#101019',
  heading: '#f3f4f6',
  text: '#9ca3af',
  faint: '#5f6170',
  rule: 'rgba(255, 255, 255, 0.09)',
  '--accent': '#ff5fb3',
  '--accent-2': '#ffab5e',
  '--accent-3': '#4ee6ff',
}

// Fonts are bundled (all SIL OFL — licenses sit next to them) and read off
// disk once per warm function instance. The `new URL(..., import.meta.url)`
// form is what Vercel's file tracer follows to include them in the bundle;
// vercel.json also lists the folder under `includeFiles` as a belt-and-braces
// guarantee. Static (non-variable) instances, because satori renders a
// variable font at its default axes instead of the weight asked for.
let cachedFonts = null
function loadFonts() {
  if (cachedFonts) return cachedFonts
  const read = (file) => readFileSync(new URL(`./og-fonts/${file}`, import.meta.url))
  cachedFonts = [
    { name: 'Fraunces', data: read('Fraunces-SemiBold.ttf'), weight: 600, style: 'normal' },
    { name: 'Fraunces', data: read('Fraunces-MediumItalic.ttf'), weight: 500, style: 'italic' },
    { name: 'Inter', data: read('Inter-Regular.ttf'), weight: 400, style: 'normal' },
    { name: 'Inter', data: read('Inter-Medium.ttf'), weight: 500, style: 'normal' },
    { name: 'Mono', data: read('JetBrainsMono-Medium.ttf'), weight: 500, style: 'normal' },
  ]
  return cachedFonts
}

function h(type, style, ...children) {
  const flat = children.flat().filter((child) => child !== null && child !== undefined && child !== false)
  return {
    type,
    props: { style, children: flat.length === 1 ? flat[0] : flat },
  }
}

// A post's cover stores its gradient as CSS custom-property names
// ({ from: '--accent', to: '--accent-2' }) — map those to the dark-theme
// hex values so each card picks up the same pairing as the post's cover.
// Anything unexpected falls back to the site's pink → orange default.
function coverColors(cover) {
  const from = COLORS[cover?.from] || COLORS['--accent']
  let to = COLORS[cover?.to] || COLORS['--accent-2']
  if (to === from) to = from === COLORS['--accent'] ? COLORS['--accent-2'] : COLORS['--accent']
  return { from, to }
}

// Longer titles step down in size so they still fit in ~3 lines, which
// keeps the card from reading as a wall of text in a feed thumbnail.
function titleSize(title) {
  const length = title.length
  if (length <= 28) return 88
  if (length <= 48) return 76
  if (length <= 72) return 64
  return 54
}

// Hard cap as a last resort — a title this long would overflow the card at
// any readable size. Cuts at a word boundary and adds an ellipsis.
function clampTitle(title, max = 120) {
  if (title.length <= max) return title
  const cut = title.slice(0, max)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 60 ? cut.lastIndexOf(' ') : max).trimEnd()}…`
}

function hostLabel(siteUrl) {
  try {
    return new URL(siteUrl).host
  } catch {
    return ''
  }
}

function postCard(post, siteUrl) {
  const { from, to } = coverColors(post.cover)
  const title = clampTitle(post.title)
  const author = post.submittedByName || 'Ian Tirop'
  const tags = (post.tags || []).slice(0, 3)
  const meta = [author, post.readingTime ? `${post.readingTime} min read` : null].filter(Boolean)

  return layout({
    from,
    to,
    siteUrl,
    sectionLabel: post.submittedByName ? 'Community' : 'Blog',
    kicker: tags.map((tag) => `#${tag}`),
    title,
    titleStyle: { fontSize: titleSize(title) },
    footerLeft: h(
      'div',
      { display: 'flex', alignItems: 'center', fontSize: 26 },
      h('div', { color: COLORS.heading, fontWeight: 500 }, meta[0]),
      meta[1] ? h('div', { color: COLORS.faint, margin: '0 14px' }, '·') : null,
      meta[1] ? h('div', { color: COLORS.text }, meta[1]) : null,
    ),
  })
}

function siteCard(siteUrl) {
  const { from, to } = coverColors(null)
  return layout({
    from,
    to,
    siteUrl,
    sectionLabel: 'Blog',
    kicker: ['#code', '#design', '#ux'],
    title: 'Notes on code, design, and things I learn by building.',
    titleStyle: { fontSize: 72 },
    footerLeft: h('div', { fontSize: 26, color: COLORS.text }, 'CSS bugs, UX details, dev habits, side projects'),
  })
}

function layout({ from, to, siteUrl, sectionLabel, kicker, title, titleStyle, footerLeft }) {
  const host = hostLabel(siteUrl)
  return h(
    'div',
    {
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: COLORS.bg,
      // One faint glow in the post's lead colour, top right — enough to
      // keep the dark field from looking flat without turning into "a
      // gradient card".
      backgroundImage: `radial-gradient(circle at 100% 0%, ${from}2e 0%, ${COLORS.bg}00 50%)`,
      padding: '60px 80px 56px',
      // satori defaults to content-box, which would push the padded
      // masthead/footer off the right and bottom edges.
      boxSizing: 'border-box',
      fontFamily: 'Inter',
      color: COLORS.text,
    },
    // Masthead: the site's name set like a publication's, with the
    // section on the right in spaced mono.
    h(
      'div',
      { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
      h(
        'div',
        { display: 'flex', alignItems: 'center' },
        h('div', {
          width: 14,
          height: 14,
          borderRadius: 7,
          backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
          marginRight: 16,
        }),
        h(
          'div',
          { fontFamily: 'Fraunces', fontStyle: 'italic', fontWeight: 500, fontSize: 32, color: COLORS.heading },
          'Ian Tirop',
        ),
      ),
      h('div', { fontFamily: 'Mono', fontSize: 18, letterSpacing: 4, color: COLORS.text }, sectionLabel.toUpperCase()),
    ),
    // Body: short gradient rule, tag kicker, then the title as the hero.
    h(
      'div',
      { display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'center' },
      h('div', {
        width: 72,
        height: 5,
        borderRadius: 3,
        backgroundImage: `linear-gradient(90deg, ${from}, ${to})`,
        marginBottom: 26,
      }),
      kicker.length
        ? h(
            'div',
            { display: 'flex', fontFamily: 'Mono', fontSize: 22, letterSpacing: 1, color: from, marginBottom: 22 },
            // Separate elements rather than a joined string — satori
            // collapses runs of spaces like a browser would.
            kicker.map((item, index) => h('div', { marginLeft: index ? 28 : 0 }, item)),
          )
        : null,
      h(
        'div',
        {
          fontFamily: 'Fraunces',
          fontWeight: 600,
          color: COLORS.heading,
          lineHeight: 1.08,
          letterSpacing: -1.5,
          maxWidth: 1000,
          textWrap: 'balance',
          ...titleStyle,
        },
        title,
      ),
    ),
    // Footer: byline on the left, the host on the right, so a cropped
    // thumbnail still says where the link goes.
    h(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderTop: `1px solid ${COLORS.rule}`,
        paddingTop: 26,
      },
      footerLeft,
      host ? h('div', { fontFamily: 'Mono', fontSize: 20, color: COLORS.faint }, host) : null,
    ),
  )
}

// initWasm() may only ever run once per process, but this module can be
// re-evaluated (Vite's dev server reloads api/ files on save, while the
// externalised resvg package stays loaded) — so the promise lives on
// globalThis rather than in a module-level variable. The .wasm is read via
// require.resolve, which Vercel's file tracer follows; vercel.json's
// includeFiles lists it too.
function ensureResvg() {
  if (!globalThis.__ogResvgReady) {
    const wasmPath = createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm')
    globalThis.__ogResvgReady = initWasm(readFileSync(wasmPath)).catch((error) => {
      // A previous evaluation of this module already initialised it.
      if (/Already initialized/.test(error?.message)) return
      globalThis.__ogResvgReady = null
      throw error
    })
  }
  return globalThis.__ogResvgReady
}

// Resolves to the PNG bytes. `post` must already be known-published (or
// null for the generic card) — this file never looks at status itself.
export async function renderOgImage(post, siteUrl) {
  const element = post ? postCard(post, siteUrl) : siteCard(siteUrl)
  const [svg] = await Promise.all([
    satori(element, { width: OG_WIDTH, height: OG_HEIGHT, fonts: loadFonts() }),
    ensureResvg(),
  ])
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } }).render().asPng()
  return Buffer.from(png)
}
