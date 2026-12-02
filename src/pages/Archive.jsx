import { Link } from 'react-router-dom'
import { usePublishedPosts } from '../hooks/usePublishedPosts'
import { useReadingHistory } from '../hooks/useReadingHistory'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaDescription } from '../hooks/useMetaDescription'
import { useCanonicalUrl } from '../hooks/useCanonicalUrl'
import { getPostPath } from '../lib/postUrl'
import { Reveal } from '../components/Reveal'
import { SkeletonRow } from '../components/Skeleton'
import './Archive.css'

// Groups posts (already newest-first) into [year, [[month, posts]...]].
function groupByYearAndMonth(posts) {
  const years = new Map()
  for (const post of posts) {
    const date = new Date(post.date)
    const year = date.getFullYear()
    const month = date.toLocaleDateString(undefined, { month: 'long' })
    if (!years.has(year)) years.set(year, new Map())
    const months = years.get(year)
    if (!months.has(month)) months.set(month, [])
    months.get(month).push(post)
  }
  return [...years].map(([year, months]) => [year, [...months]])
}

// Every published post — Ian's and the community's — on one page, by date.
// The quickest way to scan everything without paging or filtering.
export function Archive() {
  useDocumentTitle('Archive — Ian Tirop')
  useMetaDescription('Every post on Ian Tirop’s blog, by year and month — code, design, and community writing.')
  useCanonicalUrl()
  const { posts, loading } = usePublishedPosts()
  const { isRead } = useReadingHistory(posts)
  const groups = groupByYearAndMonth(posts)
  const totalMinutes = posts.reduce((sum, post) => sum + (post.readingTime || 0), 0)

  return (
    <section className="container archive-page">
      <div className="section-heading">
        <p className="eyebrow">Archive</p>
        <h1>Everything, by date</h1>
        {!loading && (
          <p className="archive-summary">
            {posts.length} posts · {totalMinutes} minutes of reading
          </p>
        )}
      </div>

      {loading && (
        <div className="archive-loading">
          {[0, 1, 2].map((i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      )}

      {groups.map(([year, months]) => (
        <Reveal as="section" key={year} className="archive-year" aria-labelledby={`archive-${year}`}>
          <h2 id={`archive-${year}`} className="archive-year-label">
            {year}
          </h2>
          <div className="archive-months">
            {months.map(([month, monthPosts]) => (
              <div key={month} className="archive-month">
                <h3>{month}</h3>
                <ol className="archive-list">
                  {monthPosts.map((post) => (
                    <li key={post.slug}>
                      <Link to={getPostPath(post)} className="archive-row">
                        <time dateTime={new Date(post.date).toISOString().slice(0, 10)}>
                          {new Date(post.date).getDate().toString().padStart(2, '0')}
                        </time>
                        <span className="archive-title">
                          {post.title}
                          {post.submittedByName && (
                            <span className="archive-byline"> · by {post.submittedByName}</span>
                          )}
                        </span>
                        <span className="archive-meta">
                          {isRead(post.slug) && <span className="archive-read">Read</span>}
                          {post.readingTime} min
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </Reveal>
      ))}
    </section>
  )
}
