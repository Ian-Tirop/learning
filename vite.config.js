import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import apiDevServer from './scripts/vite-api-dev.js'

// index.html's site-wide og:image/twitter:image point at /og-cover.png, but
// crawlers only accept absolute image URLs — so at build time prefix them
// with SITE_URL (the same canonical origin scripts/generate-feeds.js uses).
// Post pages get their own per-post tags from api/share-page.js instead.
function absoluteSocialImages(siteUrl) {
  return {
    name: 'absolute-social-images',
    apply: 'build',
    transformIndexHtml(html) {
      if (!siteUrl) return html
      return html.replace(
        /(<meta\b[^>]*\b(?:property="og:image"|name="twitter:image")[^>]*\bcontent=")\/(?!\/)/g,
        `$1${siteUrl}/`,
      )
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = (process.env.SITE_URL || env.SITE_URL || '').replace(/\/$/, '')
  return {
    plugins: [react(), apiDevServer(), absoluteSocialImages(siteUrl)],
  }
})
