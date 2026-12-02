import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams, useParams } from 'react-router-dom'
import { getAllPosts, getPostBySlug } from '../data/postStore'
import { getPostExtras } from '../data/postExtras'
import { getRelatedPosts } from '../lib/postRanking'
import { getHeadings } from '../lib/headings'
import { getPostPath } from '../lib/postUrl'
import { countWords } from '../lib/estimateReadingTime'
import { usePostEngagement } from '../hooks/usePostEngagement'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaDescription } from '../hooks/useMetaDescription'
import { useCanonicalUrl } from '../hooks/useCanonicalUrl'
import { useMetaRobots } from '../hooks/useMetaRobots'
import { useAdmin } from '../hooks/useAdmin'
import { useAccount } from '../hooks/useAccount'
import { useFollow, followStateFrom } from '../hooks/useFollow'
import { initials } from '../lib/initials'
import { PostCover } from '../components/PostCover'
import { Reveal } from '../components/Reveal'
import { TableOfContents } from '../components/TableOfContents'
import { PostEngagement } from '../components/PostEngagement'
import { CommentSection } from '../components/CommentSection'
import { ContentBlocks } from '../components/ContentBlocks'
import { ReadingProgress } from '../components/ReadingProgress'
import { Poll } from '../components/Poll'
import { Quiz } from '../components/Quiz'
import { SuggestEdit } from '../components/SuggestEdit'
import { ListenButton } from '../components/ListenButton'
import { UpNext } from '../components/UpNext'
import { MarkAsRead } from '../components/MarkAsRead'
import { ReadingMeter } from '../components/ReadingMeter'
import { ReaderSettings } from '../components/ReaderSettings'
import { SelectionShare } from '../components/SelectionShare'
import { formatDate } from '../lib/formatDate'
import './BlogPost.css'
import portrait from '../assets/ian-tirop.jpg'

export function BlogPost() {
  const { slug } = useParams()
  return <BlogPostView key={slug} slug={slug} />
}

function BlogPostView({ slug }) {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || undefined
  const { effectiveIsAdmin } = useAdmin()
  const { account } = useAccount()
  const { followState, setFollowState, followBusy, toggleFollowing } = useFollow()

  const [post, setPost] = useState(null)
  const [notFound, setNotFound] = useState(false)
  // Every published post — the source for prev/next, related posts, and
  // the series list.
  const [allPosts, setAllPosts] = useState([])
  const [activeHeadingId, setActiveHeadingId] = useState(null)

  useEffect(() => {
    let cancelled = false
    window.scrollTo(0, 0)
    setNotFound(false)

    // The /blog <-> /community redirect below hands off the post it already
    // fetched via location.state, so the destination renders instantly
    // instead of flashing "Loading post…" for data we just had a moment
    // ago — this only skips the *initial* render, getPostBySlug still runs
    // to keep the rest of the page (engagement, follow state) current.
    const preloaded = location.state?.preloadedPost
    const alreadyHavePost = preloaded?.slug === slug
    if (alreadyHavePost) {
      setPost(preloaded)
      if (preloaded.author) setFollowState(followStateFrom(preloaded.author))
    } else {
      setPost(null)
      setFollowState(null)
    }

    getPostBySlug(slug, { token })
      .then((fetched) => {
        if (cancelled) return
        setPost(fetched)
        if (fetched.author) setFollowState(followStateFrom(fetched.author))
      })
      .catch(() => {
        if (!cancelled) setNotFound(true)
      })

    getAllPosts()
      .then((all) => {
        if (!cancelled) setAllPosts(all)
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
    // location.state is only read for the one-time hand-off above, not
    // treated as a reactive dependency of this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, token])

  const engagement = usePostEngagement(post)
  useDocumentTitle(post ? `${post.title} — Ian Tirop` : 'Ian Tirop — Blog')
  useMetaDescription(post?.excerpt || "Ian Tirop's blog — notes on code, design, and building things on the web.")
  useCanonicalUrl()
  useMetaRobots(post && post.status !== 'published' ? 'noindex, nofollow' : 'index, follow')

  const headingIds = post ? getHeadings(post.content).map((h) => h.id) : []
  useEffect(() => {
    if (headingIds.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting)
        if (visible.length > 0) setActiveHeadingId(visible[0].target.id)
      },
      { rootMargin: '-84px 0px -70% 0px' },
    )
    headingIds.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post?.slug, headingIds.length])

  if (notFound) {
    return <Navigate to="/blog" replace />
  }

  if (!post) {
    return (
      <article className="container post-page">
        <p className="loading-note">Loading post…</p>
      </article>
    )
  }

  // A published post's canonical URL depends on who wrote it (/blog for
  // Ian's own, /community for a reader's) — bounce anyone who reached it
  // under the other prefix (an old link, a stale bookmark, a search
  // result) to the correct one. Only applies once published: a pending
  // post's owner uses /blog/:slug?token=... to check on it regardless of
  // who eventually gets credited, and that link is generated before the
  // post's fate is known.
  if (post.status === 'published') {
    const canonicalPath = getPostPath(post)
    if (location.pathname !== canonicalPath) {
      return <Navigate to={canonicalPath} replace state={{ preloadedPost: post }} />
    }
  }

  const publishedOrder = allPosts.filter((candidate) => candidate.status === 'published')
  const currentIndex = publishedOrder.findIndex((candidate) => candidate.slug === post.slug)
  const prev = currentIndex >= 0 ? publishedOrder[currentIndex + 1] : undefined
  const next = currentIndex > 0 ? publishedOrder[currentIndex - 1] : undefined
  const isPublished = post.status === 'published'
  const relatedCandidates = getRelatedPosts(allPosts, post, 4)
  const upNextAfter = isPublished ? getUpNextPosition(post.content) : -1
  const upNextPost = upNextAfter >= 0 ? relatedCandidates[0] : undefined
  // Don't suggest the mid-article pick a second time in the grid below.
  const relatedPosts = relatedCandidates.filter((candidate) => candidate !== upNextPost).slice(0, 3)
  const headings = getHeadings(post.content)
  const isLongPost = countWords(post.content) >= 1500
  const canEditAsOwner = Boolean(token && post.status === 'pending')
  const extras = getPostExtras(post.slug)

  const seriesPosts = post.seriesName
    ? publishedOrder
        .filter((candidate) => candidate.seriesName === post.seriesName)
        .sort((a, b) => (a.seriesOrder ?? 0) - (b.seriesOrder ?? 0))
    : []

  return (
    <article className="container post-page">
      <ReadingProgress />

      {location.state?.adminTab ? (
        <Link to="/write" state={{ tab: location.state.adminTab }} className="back-link">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#arrow-icon"></use>
          </svg>
          Back
        </Link>
      ) : (
        <Link to={post.submittedByName ? '/community' : '/blog'} className="back-link">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#arrow-icon"></use>
          </svg>
          Back to all posts
        </Link>
      )}

      <PostCover cover={post.cover} size="banner" fallbackSeed={post.slug} tags={post.tags} />

      <header className="post-header fade-in-up">
        <div className="post-row-tags">
          {post.status !== 'published' && (
            <span className="tag draft-tag">
              {post.status === 'pending' ? 'Pending review' : post.status.charAt(0).toUpperCase() + post.status.slice(1)}
            </span>
          )}
          {post.tags.map((tag) => (
            <Link key={tag} to={`/blog?tag=${encodeURIComponent(tag)}`} className="tag">
              {tag}
            </Link>
          ))}
        </div>
        <h1>{post.title}</h1>
        <p className="post-meta">
          {formatDate(post.date, 'long')}
          {' · '}
          {post.readingTime} min read
          {post.submittedByName && ` · submitted by ${post.submittedByName}`}
        </p>
        <div className="post-header-tools">
          <ListenButton post={post} />
          <ReaderSettings />
        </div>
        {(effectiveIsAdmin || canEditAsOwner) && post.status !== 'published' && (
          <Link
            to={canEditAsOwner ? `/submit/edit/${post.slug}?token=${token}` : `/write/${post.slug}`}
            className="btn btn-ghost post-edit-link"
          >
            Edit this post
          </Link>
        )}
      </header>

      {seriesPosts.length > 1 && (
        <nav className="series-nav" aria-label={`${post.seriesName} series`}>
          <p className="toc-label">{post.seriesName}</p>
          <ul>
            {seriesPosts.map((seriesPost) => (
              <li key={seriesPost.slug}>
                {seriesPost.slug === post.slug ? (
                  <span className="series-current">
                    Part {seriesPost.seriesOrder}: {seriesPost.title}
                  </span>
                ) : (
                  <Link to={getPostPath(seriesPost)}>
                    Part {seriesPost.seriesOrder}: {seriesPost.title}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}

      {headings.length > 1 && isLongPost && (
        <TableOfContents headings={headings} activeHeadingId={activeHeadingId} />
      )}

      <div className="prose">
        <ContentBlocks
          content={post.content}
          interlude={upNextPost && { afterIndex: upNextAfter, node: <UpNext post={upNextPost} /> }}
        />
      </div>
      {isPublished && <MarkAsRead slug={post.slug} />}
      {isPublished && (
        <SelectionShare title={post.title} url={`${window.location.origin}${getPostPath(post)}`} />
      )}

      {post.link && (
        <a
          href={post.link.href}
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary post-link-cta"
        >
          {post.link.label}
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#arrow-icon"></use>
          </svg>
        </a>
      )}

      {post.status === 'published' && <SuggestEdit postSlug={post.slug} postTitle={post.title} />}

      {post.status === 'published' && (
        <>
          {extras && (
            <>
              <Poll slug={post.slug} poll={extras.poll} />
              <Quiz slug={post.slug} quiz={extras.quiz} />
            </>
          )}

          <PostEngagement post={post} {...engagement} />

          <CommentSection
            account={account}
            comments={engagement.comments}
            addComment={engagement.addComment}
            editComment={engagement.editComment}
            deleteComment={engagement.deleteComment}
            addReply={engagement.addReply}
            editReply={engagement.editReply}
            deleteReply={engagement.deleteReply}
            toggleReaction={engagement.toggleReaction}
            reportComment={engagement.reportComment}
          />
        </>
      )}

      <Reveal>
        <AuthorCard
          post={post}
          account={account}
          followState={followState}
          followBusy={followBusy}
          onToggleFollow={() => toggleFollowing(post.author)}
        />
      </Reveal>

      {post.status === 'published' && relatedPosts.length > 0 && (
        <Reveal as="section" className="related-posts">
          <div className="related-posts-heading">
            <h2>Keep reading</h2>
            <ReadingMeter posts={allPosts} className="related-reading-meter" />
          </div>
          <div className="related-grid">
            {relatedPosts.map((relatedPost, index) => (
              <Reveal as="div" key={relatedPost.slug} delay={index * 90}>
                <Link to={getPostPath(relatedPost)} className="card related-card">
                  <PostCover cover={relatedPost.cover} size="card" fallbackSeed={relatedPost.slug} tags={relatedPost.tags} />
                  <div className="related-card-body">
                    <h3>{relatedPost.title}</h3>
                    <p>{relatedPost.excerpt}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </Reveal>
      )}

      {post.status === 'published' && (prev || next) && (
        <Reveal as="nav" className="post-nav">
          {prev ? (
            <Link to={getPostPath(prev)} className="card post-nav-link">
              <span className="post-nav-label">← Older</span>
              <span className="post-nav-title">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={getPostPath(next)} className="card post-nav-link next">
              <span className="post-nav-label">Newer →</span>
              <span className="post-nav-title">{next.title}</span>
            </Link>
          )}
        </Reveal>
      )}
    </article>
  )
}

// Where the mid-article "Up next" card goes: just before the section
// heading nearest the middle, so it sits between two sections instead of
// interrupting a paragraph run. Short posts (and ones with no break past
// the intro) get no card — -1 means "don't show one".
function getUpNextPosition(content) {
  if (content.length < 6) return -1
  const middle = content.length / 2
  let best = -1
  content.forEach((block, index) => {
    if (block.type !== 'h3' || index < 3 || index > content.length - 2) return
    if (best === -1 || Math.abs(index - middle) < Math.abs(best + 1 - middle)) best = index - 1
  })
  return best
}

// The "Written by" card at the end of a post: a reader author's linked
// byline with a follow button, a credited-but-anonymous submitter, or Ian.
function AuthorCard({ post, account, followState, followBusy, onToggleFollow }) {
  const { author } = post

  if (!author && post.submittedByName) {
    return (
      <div className="author-card">
        <div className="author-avatar" aria-hidden="true">
          {initials(post.submittedByName)}
        </div>
        <div>
          <p className="author-name">Written by {post.submittedByName}</p>
        </div>
      </div>
    )
  }

  if (!author) {
    return (
      <div className="author-card">
        <img className="author-avatar author-avatar-photo" src={portrait} alt="" loading="lazy" />
        <div>
          <p className="author-name">Written by Ian Tirop</p>
          <Link to="/about" className="author-link">
            More about me
          </Link>
        </div>
      </div>
    )
  }

  const followerCount = followState?.followerCount ?? author.followerCount

  return (
    <div className="author-card">
      <Link to={`/reader/${author.id}`} aria-label={`${author.displayName}'s profile`}>
        {author.avatarUrl ? (
          <img src={author.avatarUrl} alt="" className="author-avatar author-avatar-photo" />
        ) : (
          <div className="author-avatar" aria-hidden="true">
            {initials(author.displayName)}
          </div>
        )}
      </Link>
      <div className="author-card-info">
        <p className="author-name">
          Written by <Link to={`/reader/${author.id}`}>{author.displayName}</Link>
        </p>
        <p className="author-followers">
          {followerCount} {followerCount === 1 ? 'follower' : 'followers'}
        </p>
      </div>
      {account && account.id !== author.id && (
        <button
          type="button"
          className={`btn ${followState?.following ? 'btn-ghost' : 'btn-primary'} follow-btn`}
          onClick={onToggleFollow}
          disabled={followBusy}
        >
          {followState?.following ? 'Following' : 'Follow'}
        </button>
      )}
      {!account && (
        <Link to="/account/login" className="btn btn-ghost follow-btn">
          Log in to follow
        </Link>
      )}
    </div>
  )
}
