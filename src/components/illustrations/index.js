import { boringStates, designSystems, errorMessages, tenMinuteCheck } from './product'
import { backend, chainQuest, devops, twoG } from './builds'
import { codeAt32, codeReview, fiveHabits, learningInPublic } from './growth'
import { darkMode, lineHeight, motion200, sketch } from './craft'
import {
  a11yFallback,
  careerFallback,
  codeFallback,
  communityFallback,
  defaultFallback,
  designFallback,
} from './fallbacks'

const bySlug = {
  'the-line-height-bug-that-humbled-me': lineHeight,
  'the-200ms-that-make-an-interface-feel-alive': motion200,
  'dark-mode-is-not-a-color-swap': darkMode,
  'why-i-still-sketch-on-paper-before-figma': sketch,
  'designing-the-boring-states-loading-empty-and-error': boringStates,
  'design-systems-are-a-product-not-a-deliverable': designSystems,
  'writing-error-messages-people-actually-read': errorMessages,
  'the-ten-minute-check-i-run-before-shipping-any-interface': tenMinuteCheck,
  'everything-i-learned-rebuilding-this-blogs-backend': backend,
  'what-three-years-in-devops-taught-me-about-writing-better-code': devops,
  'designing-for-2g-what-a-market-price-app-taught-me-about-speed': twoG,
  'why-i-cant-stop-recommending-chainquest-ke': chainQuest,
  'how-i-taught-myself-to-code-at-32-nights-and-weekends': codeAt32,
  'learning-in-public-notes-from-a-side-project': learningInPublic,
  'five-small-habits': fiveHabits,
  'what-reviewing-200-pull-requests-taught-me-about-kind-code-review': codeReview,
}

// First tag that maps to a family wins, so a post tagged
// ['accessibility', 'css'] gets the accessibility cover.
const byTag = {
  css: codeFallback,
  code: codeFallback,
  javascript: codeFallback,
  react: codeFallback,
  frontend: codeFallback,
  debugging: codeFallback,
  architecture: codeFallback,
  devops: codeFallback,
  tools: codeFallback,
  performance: codeFallback,
  design: designFallback,
  ux: designFallback,
  'design-systems': designFallback,
  motion: designFallback,
  typography: designFallback,
  career: careerFallback,
  process: careerFallback,
  habits: careerFallback,
  learning: careerFallback,
  notes: careerFallback,
  community: communityFallback,
  'open-source': communityFallback,
  web3: communityFallback,
  accessibility: a11yFallback,
  a11y: a11yFallback,
}

export function illustrationFor(slug, tags = []) {
  if (bySlug[slug]) return bySlug[slug]
  for (const tag of tags || []) {
    const match = byTag[String(tag).toLowerCase()]
    if (match) return match
  }
  return defaultFallback
}
