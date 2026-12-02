import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAllPosts } from '../data/postStore'
import { api } from '../lib/apiClient'
import { PostCover } from '../components/PostCover'
import { SkeletonPostCard } from '../components/Skeleton'
import { Newsletter } from '../components/Newsletter'
import { Reveal } from '../components/Reveal'
import { TestimonialCarousel } from '../components/TestimonialCarousel'
import { StatValue } from '../components/StatValue'
import portrait from '../assets/ian-tirop.jpg'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaDescription } from '../hooks/useMetaDescription'
import { useCanonicalUrl } from '../hooks/useCanonicalUrl'
import { formatDate } from '../lib/formatDate'
import { formatRelativeDate } from '../lib/formatRelativeDate'
import { getMostLiked } from '../lib/postRanking'
import { getTagCounts } from '../lib/tagCounts'
import { isRecent } from '../lib/isRecent'
import { getPostPath } from '../lib/postUrl'
import './Home.css'

// Small uppercase topic label above a headline, as on news front pages.
function Kicker({ post, badge }) {
  return (
    <span className="kicker">
      {badge && <span className="new-badge">{badge}</span>}
      {post.tags[0] || (post.submittedByName ? 'community' : 'notes')}
      {post.submittedByName && <span className="kicker-community"> · Community</span>}
    </span>
  )
}

function Byline({ post, relative = false }) {
  return (
    <span className="byline">
      <span className="byline-author">{post.submittedByName || 'Ian Tirop'}</span>
      <span aria-hidden="true"> · </span>
      <time dateTime={new Date(post.date).toISOString().slice(0, 10)}>
        {relative ? formatRelativeDate(post.date) : formatDate(post.date)}
      </time>
      <span aria-hidden="true"> · </span>
      {post.readingTime} min read
    </span>
  )
}

export function Home() {
  useDocumentTitle('Ian Tirop — Blog')
  useMetaDescription(
    "Ian Tirop's blog on code, design, and the small, specific problems that show up building real interfaces — CSS bugs, UX details, dev habits, and side projects.",
  )
  useCanonicalUrl()

  const [posts, setPosts] = useState([])
  const [testimonials, setTestimonials] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.all([getAllPosts(), api.get('/api/comments/top?limit=8').catch(() => ({ comments: [] }))])
      .then(([fetchedPosts, topComments]) => {
        if (cancelled) return
        setPosts(fetchedPosts)
        setTestimonials(topComments.comments)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Verge-style front page: a lead story, three secondary stories, then a
  // chronological river of everything after them.
  const [lead, ...rest] = posts
  const secondary = rest.slice(0, 3)
  const river = rest.slice(3, 9)
  const popular = getMostLiked(posts, 5)
  const tagCounts = getTagCounts(posts)
  const topTags = tagCounts.slice(0, 6)
  const stats = [
    { label: 'Posts published', value: posts.length },
    { label: 'Topics covered', value: tagCounts.length },
    { label: 'Minutes of reading', value: posts.reduce((sum, post) => sum + (post.readingTime || 0), 0) },
    {
      label: 'Community writers',
      value: new Set(posts.map((post) => post.submittedByName).filter(Boolean)).size,
    },
  ]

  return (
    <>
      <section className="hero container">
        <div className="hero-bg" aria-hidden="true">
          <span className="hero-blob hero-blob-1" />
          <span className="hero-blob hero-blob-2" />
          <span className="hero-blob hero-blob-3" />
          <span className="hero-dots" />
        </div>

        <div className="hero-grid">
          <div className="hero-content">
            <p className="tagline fade-in-up">
              <span className="wave">👋</span> Hi, I&apos;m Ian Tirop
            </p>
            <h1 className="gradient-text fade-in-up" style={{ animationDelay: '90ms' }}>
              Notes on code, design, and things I learn by building.
            </h1>
            <p className="hero-sub fade-in-up" style={{ animationDelay: '180ms' }}>
              I&apos;m a developer and UI/UX designer, and I write about the small,
              specific problems that show up on both sides of that line — the
              CSS bug that ate an afternoon, the interaction that felt wrong
              until the easing curve changed.
            </p>
            <div className="hero-actions fade-in-up" style={{ animationDelay: '270ms' }}>
              <Link to="/blog" className="btn btn-primary">
                Read the blog
              </Link>
              <Link to="/about" className="btn btn-ghost">
                About me
              </Link>
            </div>
          </div>

          <div className="hero-visual fade-in-up" style={{ animationDelay: '220ms' }} aria-hidden="true">
            <div className="code-window">
              <span className="tag hero-chip hero-chip-1">CSS &amp; layout</span>
              <span className="tag hero-chip hero-chip-2">React</span>
              <span className="tag hero-chip hero-chip-3">UI/UX design</span>

              <div className="code-window-bar">
                <span className="code-dot code-dot-1" />
                <span className="code-dot code-dot-2" />
                <span className="code-dot code-dot-3" />
                <span className="code-window-title">notes.js</span>
              </div>
              <pre className="code-window-body">
                <code>{`const focus = [
  'code',
  'design',
  'things I learn by building',
]

export default function IanTirop() {
  return write(focus)
}`}</code>
              </pre>
            </div>
          </div>
        </div>

        <a href="#topics" className="hero-scroll fade-in-up" style={{ animationDelay: '380ms' }}>
          Scroll
          <span className="hero-scroll-icon">
            <svg className="icon" role="presentation" aria-hidden="true">
              <use href="/icons.svg#arrow-icon"></use>
            </svg>
          </span>
        </a>
      </section>

      <Reveal as="section" id="topics" className="container topics-row" aria-label="Topics I write about">
        {topTags.map(({ tag, count }) => (
          <Link key={tag} to={`/blog?tag=${encodeURIComponent(tag)}`} className="tag">
            {tag} <span className="tag-count">{count}</span>
          </Link>
        ))}
        <Link to="/topics" className="tag topics-see-all">
          All topics →
        </Link>
      </Reveal>

      {!loading && posts.length > 0 && (
        <Reveal as="section" className="container home-stats" aria-label="The blog in numbers">
          <dl className="home-stats-grid">
            {stats.map((stat) => (
              <div key={stat.label} className="home-stat">
                <dt>{stat.label}</dt>
                <dd>
                  <StatValue value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      )}

      <Reveal as="section" className="container top-stories" aria-labelledby="top-stories-heading">
        <div className="section-bar">
          <h2 id="top-stories-heading">Top stories</h2>
          <Link to="/blog" className="section-bar-link">
            All posts <span aria-hidden="true">→</span>
          </Link>
        </div>

        {loading && (
          <div className="post-grid">
            {[0, 1, 2].map((i) => (
              <SkeletonPostCard key={i} />
            ))}
          </div>
        )}

        {!loading && lead && (
          <div className="top-stories-grid">
            <Link to={getPostPath(lead)} className="lead-story">
              <PostCover cover={lead.cover} size="card" fallbackSeed={lead.slug} tags={lead.tags} />
              <div className="lead-story-body">
                <Kicker post={lead} badge={isRecent(lead.date) ? 'New' : null} />
                <h3>{lead.title}</h3>
                <p className="post-excerpt">{lead.excerpt}</p>
                <Byline post={lead} />
              </div>
            </Link>

            <aside className="popular-rail" aria-labelledby="popular-heading">
              <h3 id="popular-heading" className="rail-title">
                Most popular
              </h3>
              <ol>
                {popular.map((post, index) => (
                  <li key={post.slug}>
                    <Link to={getPostPath(post)} className="popular-item">
                      <span className="popular-rank" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span className="popular-main">
                        <Kicker post={post} />
                        <span className="popular-title">{post.title}</span>
                        <span className="popular-meta">
                          {post.seed.likes} likes · {post.readingTime} min read
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        )}

        {!loading && secondary.length > 0 && (
          <div className="post-grid">
            {secondary.map((post, index) => (
              <Reveal as="div" key={post.slug} delay={index * 90}>
                <Link to={getPostPath(post)} className="card post-card">
                  <PostCover cover={post.cover} size="card" fallbackSeed={post.slug} tags={post.tags} />
                  <div className="post-card-body">
                    <Kicker post={post} />
                    <h3>{post.title}</h3>
                    <p className="post-excerpt">{post.excerpt}</p>
                    <Byline post={post} />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </Reveal>

      {!loading && river.length > 0 && (
        <Reveal as="section" className="container latest-river" aria-labelledby="latest-heading">
          <div className="section-bar">
            <h2 id="latest-heading">The latest</h2>
            <Link to="/archive" className="section-bar-link">
              Archive <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ol className="river">
            {river.map((post) => (
              <li key={post.slug}>
                <Link to={getPostPath(post)} className="river-item">
                  <div className="river-main">
                    <Kicker post={post} />
                    <h3>{post.title}</h3>
                    <p className="river-excerpt">{post.excerpt}</p>
                    <Byline post={post} relative />
                  </div>
                  <PostCover cover={post.cover} size="thumb" fallbackSeed={post.slug} tags={post.tags} />
                </Link>
              </li>
            ))}
          </ol>
          <Link to="/blog" className="view-all">
            View all posts
            <svg className="icon" role="presentation" aria-hidden="true">
              <use href="/icons.svg#arrow-icon"></use>
            </svg>
          </Link>
        </Reveal>
      )}

      {testimonials.length > 0 && (
        <Reveal as="section" className="container testimonials-section">
          <div className="section-heading">
            <p className="eyebrow">What readers say</p>
            <h2>From the comments</h2>
          </div>

          <TestimonialCarousel testimonials={testimonials} />
        </Reveal>
      )}

      <Reveal as="section" className="container author-section">
        <div className="author-spotlight">
          <img
            className="author-spotlight-photo"
            src={portrait}
            alt=""
            width="718"
            height="879"
            loading="lazy"
          />
          <div>
            <p className="eyebrow">Who&apos;s writing</p>
            <h2>Meet Ian Tirop</h2>
            <p>
              Developer and UI/UX designer. I build the things I design, and
              write about what breaks along the way — on both sides of that
              line.
            </p>
            <Link to="/about" className="btn btn-ghost">
              More about me
            </Link>
          </div>
        </div>
      </Reveal>

      <Reveal>
        <Newsletter />
      </Reveal>
    </>
  )
}
