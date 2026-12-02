import { Link } from 'react-router-dom'
import { useFollowedTopics } from '../hooks/useFollowedTopics'
import { getTagCounts } from '../lib/tagCounts'
import { usePublishedPosts } from '../hooks/usePublishedPosts'
import { Reveal } from '../components/Reveal'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaDescription } from '../hooks/useMetaDescription'
import { useCanonicalUrl } from '../hooks/useCanonicalUrl'
import './Topics.css'

export function Topics() {
  useDocumentTitle('Topics — Ian Tirop')
  useMetaDescription('Every topic covered on the blog, with how many posts touch on each.')
  useCanonicalUrl()

  const { posts, loading } = usePublishedPosts()
  const { topics: followed, isFollowing, toggle } = useFollowedTopics()

  const tags = getTagCounts(posts)
  const maxCount = tags[0]?.count || 1

  return (
    <section className="container topics-page">
      <div className="section-heading">
        <p className="eyebrow">Browse</p>
        <h1>All topics</h1>
        <p className="topics-intro">Every tag used across the blog, sized by how much I&apos;ve written on it.</p>
        <p className="topics-intro topics-follow-hint">
          Tap <strong>+</strong> to follow a topic — followed topics get their own{' '}
          {followed.length > 0 ? (
            <Link to="/blog?feed=following">For you</Link>
          ) : (
            '“For you”'
          )}{' '}
          view on the blog.
        </p>
      </div>

      {loading && <p className="loading-note">Loading topics…</p>}

      {!loading && tags.length === 0 && <p className="loading-note">No published posts yet.</p>}

      <div className="topics-cloud">
        {tags.map(({ tag, count }, index) => {
          const scale = 0.85 + (count / maxCount) * 0.65
          return (
            <Reveal as="span" key={tag} delay={Math.min(index, 12) * 30} className="topic-item">
              <Link
                to={`/blog?tag=${encodeURIComponent(tag)}`}
                className="topic-chip"
                style={{ fontSize: `${scale * 15}px` }}
              >
                {tag}
                <span className="topic-chip-count">{count}</span>
              </Link>
              <button
                type="button"
                className="topic-follow"
                aria-pressed={isFollowing(tag)}
                aria-label={isFollowing(tag) ? `Unfollow ${tag}` : `Follow ${tag}`}
                onClick={() => toggle(tag)}
              >
                {isFollowing(tag) ? '✓' : '+'}
              </button>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}
