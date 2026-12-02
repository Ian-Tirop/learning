// The searchable, tag-filterable post grid shared by the Blog page (Ian's
// own posts) and the Community page (reader-authored, admin-approved
// posts) — each page fetches and filters its own subset, then hands the
// result here so the search/tag/empty-state logic never has to be written
// twice or drift between the two.
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PostCover } from './PostCover'
import { SkeletonRow } from './Skeleton'
import { Reveal } from './Reveal'
import { formatDate } from '../lib/formatDate'
import { searchPosts } from '../lib/searchPosts'
import { isRecent } from '../lib/isRecent'
import { getPostPath } from '../lib/postUrl'
import { useReadingHistory } from '../hooks/useReadingHistory'
import { ReadingMeter } from './ReadingMeter'
import { useFollowedTopics } from '../hooks/useFollowedTopics'

export function PostList({ posts, loading, emptyMessage }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTag = searchParams.get('tag')
  const { topics: followed, isFollowing, toggle: toggleFollow } = useFollowedTopics()
  // "For you" = posts in any followed topic. Ignored if nothing's followed
  // (e.g. a shared ?feed=following link opened in a fresh browser).
  const forYou = searchParams.get('feed') === 'following' && followed.length > 0
  const [query, setQuery] = useState(() => searchParams.get('q') || '')
  const { isRead } = useReadingHistory(posts)

  const setActiveTag = (tag) => {
    const next = new URLSearchParams(searchParams)
    if (tag) next.set('tag', tag)
    else next.delete('tag')
    next.delete('feed')
    setSearchParams(next, { replace: true })
  }

  const showForYou = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('tag')
    next.set('feed', 'following')
    setSearchParams(next, { replace: true })
  }

  const handleQueryChange = (value) => {
    setQuery(value)
    const next = new URLSearchParams(searchParams)
    if (value) next.set('q', value)
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }

  const tags = [...new Set(posts.flatMap((post) => post.tags))].sort()
  const taggedPosts = forYou
    ? posts.filter((post) => post.tags.some((tag) => followed.includes(tag)))
    : activeTag
      ? posts.filter((post) => post.tags.includes(activeTag))
      : posts
  const normalizedQuery = query.trim().toLowerCase()
  const visiblePosts = normalizedQuery ? searchPosts(taggedPosts, query) : taggedPosts
  // Only the unfiltered list leads with a big featured row — once a reader
  // is searching or filtering, every result should look equally weighted.
  const featureFirst = !activeTag && !forYou && !normalizedQuery

  return (
    <>
      {!loading && <ReadingMeter posts={posts} className="post-list-meter" />}

      <div className="search-box">
        <svg className="icon" role="presentation" aria-hidden="true">
          <use href="/icons.svg#search-icon"></use>
        </svg>
        <input
          type="search"
          placeholder="Search posts..."
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          aria-label="Search posts"
        />
      </div>

      {tags.length > 0 && (
        <div className="tag-filter">
          {followed.length > 0 && (
            <button
              type="button"
              className={`tag-btn tag-btn-for-you${forYou ? ' active' : ''}`}
              onClick={showForYou}
            >
              For you
            </button>
          )}
          <button
            type="button"
            className={`tag-btn${activeTag === null && !forYou ? ' active' : ''}`}
            onClick={() => setActiveTag(null)}
          >
            All
          </button>
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`tag-btn${activeTag === tag ? ' active' : ''}`}
              onClick={() => setActiveTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {(activeTag || forYou) && (
        <div className="topic-follow-bar">
          {forYou ? (
            <p>
              Posts in the {followed.length} topic{followed.length === 1 ? '' : 's'} you follow ·{' '}
              <Link to="/topics">Manage topics</Link>
            </p>
          ) : (
            <button
              type="button"
              className={`btn btn-ghost topic-follow-btn${isFollowing(activeTag) ? ' following' : ''}`}
              aria-pressed={isFollowing(activeTag)}
              onClick={() => toggleFollow(activeTag)}
            >
              {isFollowing(activeTag) ? `Following #${activeTag}` : `Follow #${activeTag}`}
            </button>
          )}
        </div>
      )}

      <ul className="post-list">
        {loading &&
          [0, 1, 2, 3].map((i) => (
            <li key={i}>
              <SkeletonRow />
            </li>
          ))}
        {!loading &&
          visiblePosts.map((post, index) => (
            <Reveal as="li" key={post.slug} delay={Math.min(index, 8) * 60}>
              <Link
                to={getPostPath(post)}
                className={`post-row${featureFirst && index === 0 ? ' post-row-featured' : ''}`}
              >
                <PostCover
                  cover={post.cover}
                  size={featureFirst && index === 0 ? 'card' : 'thumb'}
                  fallbackSeed={post.slug}
                  tags={post.tags}
                />
                <div className="post-row-main">
                  <h2>
                    {post.slug === posts[0]?.slug && isRecent(post.date) && (
                      <span className="new-badge">New</span>
                    )}
                    {post.title}
                  </h2>
                  <p>{post.excerpt}</p>
                  <div className="post-row-tags">
                    {post.tags.map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="post-row-meta">
                  <span>{formatDate(post.date)}</span>
                  <span>{post.readingTime} min read</span>
                  {post.submittedByName && <span>by {post.submittedByName}</span>}
                  {isRead(post.slug) && (
                    <span className="post-read-mark">
                      <svg className="icon" role="presentation" aria-hidden="true">
                        <use href="/icons.svg#check-icon"></use>
                      </svg>
                      Read
                    </span>
                  )}
                </div>
              </Link>
            </Reveal>
          ))}
      </ul>

      {!loading && visiblePosts.length === 0 && (
        <div className="empty-state">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#search-icon"></use>
          </svg>
          <p>
            {normalizedQuery
              ? `No posts match "${query}".`
              : activeTag
                ? `No posts tagged "${activeTag}" yet.`
                : emptyMessage}
          </p>
        </div>
      )}
    </>
  )
}
