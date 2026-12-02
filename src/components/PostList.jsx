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
import { searchPosts, getMatchSnippet } from '../lib/searchPosts'
import { isRecent } from '../lib/isRecent'
import { getPostPath } from '../lib/postUrl'
import { useReadingHistory } from '../hooks/useReadingHistory'
import { ReadingMeter } from './ReadingMeter'
import { useFollowedTopics } from '../hooks/useFollowedTopics'

const PAGE_SIZE = 8

const SORTS = {
  newest: { label: 'Newest', compare: (a, b) => new Date(b.date) - new Date(a.date) },
  oldest: { label: 'Oldest', compare: (a, b) => new Date(a.date) - new Date(b.date) },
  popular: { label: 'Most liked', compare: (a, b) => (b.seed?.likes || 0) - (a.seed?.likes || 0) },
  quick: { label: 'Quickest read', compare: (a, b) => a.readingTime - b.readingTime },
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Wraps every case-insensitive occurrence of `query` in <mark>, so search
// results show *why* they matched.
function Highlight({ text, query }) {
  const needle = query.trim()
  if (!needle) return text
  const parts = text.split(new RegExp(`(${escapeRegExp(needle)})`, 'gi'))
  return parts.map((part, index) =>
    index % 2 === 1 ? <mark key={index}>{part}</mark> : part,
  )
}

export function PostList({ posts, loading, emptyMessage }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTag = searchParams.get('tag')
  const activeAuthor = searchParams.get('author')
  const sortKey = SORTS[searchParams.get('sort')] ? searchParams.get('sort') : 'newest'
  const { topics: followed, isFollowing, toggle: toggleFollow } = useFollowedTopics()
  // "For you" = posts in any followed topic. Ignored if nothing's followed
  // (e.g. a shared ?feed=following link opened in a fresh browser).
  const forYou = searchParams.get('feed') === 'following' && followed.length > 0
  const [query, setQuery] = useState(() => searchParams.get('q') || '')
  const { isRead } = useReadingHistory(posts)

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  const clearFilters = () => {
    setQuery('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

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
  const byAuthor = activeAuthor ? posts.filter((post) => post.submittedByName === activeAuthor) : posts
  const taggedPosts = forYou
    ? byAuthor.filter((post) => post.tags.some((tag) => followed.includes(tag)))
    : activeTag
      ? byAuthor.filter((post) => post.tags.includes(activeTag))
      : byAuthor
  const normalizedQuery = query.trim().toLowerCase()
  const matchingPosts = (normalizedQuery ? searchPosts(taggedPosts, query) : taggedPosts)
    .slice()
    .sort(SORTS[sortKey].compare)
  const isFiltered = Boolean(activeTag || activeAuthor || forYou || normalizedQuery || sortKey !== 'newest')
  // Only the default, unfiltered list leads with a big featured row — once
  // a reader is searching, filtering or re-sorting, every result should
  // look equally weighted.
  const featureFirst = !isFiltered

  // "Load more" paging. The limit resets whenever the filters change: it's
  // stored alongside the filter signature it was set for, and ignored once
  // that signature no longer matches.
  const filterKey = [activeTag, activeAuthor, forYou, normalizedQuery, sortKey].join('|')
  const [paging, setPaging] = useState({ key: filterKey, limit: PAGE_SIZE })
  const limit = paging.key === filterKey ? paging.limit : PAGE_SIZE
  const visiblePosts = matchingPosts.slice(0, limit)
  const remaining = matchingPosts.length - visiblePosts.length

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

      {!loading && (
        <div className="list-toolbar">
          <p className="list-count" aria-live="polite">
            {matchingPosts.length === posts.length
              ? `${posts.length} post${posts.length === 1 ? '' : 's'}`
              : `${matchingPosts.length} of ${posts.length} posts`}
            {activeAuthor && (
              <>
                {' '}
                by <strong>{activeAuthor}</strong>
              </>
            )}
            {isFiltered && (
              <button type="button" className="list-clear" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </p>
          <label className="list-sort">
            <span>Sort</span>
            <select value={sortKey} onChange={(event) => setParam('sort', event.target.value === 'newest' ? null : event.target.value)}>
              {Object.entries(SORTS).map(([key, { label }]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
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
                    <Highlight text={post.title} query={query} />
                  </h2>
                  <p>
                    <Highlight text={post.excerpt} query={query} />
                  </p>
                  {normalizedQuery && getMatchSnippet(post, query) && (
                    <p className="post-row-snippet">
                      <Highlight text={getMatchSnippet(post, query)} query={query} />
                    </p>
                  )}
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

      {!loading && remaining > 0 && (
        <div className="list-more">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setPaging({ key: filterKey, limit: limit + PAGE_SIZE })}
          >
            Load {Math.min(remaining, PAGE_SIZE)} more
          </button>
        </div>
      )}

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
                : activeAuthor
                  ? `No published posts by ${activeAuthor} yet.`
                  : emptyMessage}
          </p>
        </div>
      )}
    </>
  )
}
