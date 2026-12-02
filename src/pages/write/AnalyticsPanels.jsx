// The admin dashboard's Overview and Analytics tabs — everything built on
// the /api/admin/analytics payload (see getSiteAnalytics in api/_lib/db.js).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteCommentAsAdmin } from '../../data/adminStore'
import { StatValue } from '../../components/StatValue'
import { formatDate } from '../../lib/formatDate'
import { getPostPath } from '../../lib/postUrl'
import { STATUS_LABEL } from '../../lib/postStatus'

function statPosts(data, statusFilter) {
  return data.posts
    .filter((post) => !statusFilter || post.status === statusFilter)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
}

const STAT_DEFS = [
  { key: 'total', label: 'Total posts', value: (t) => t.posts },
  { key: 'published', label: 'Published', value: (t) => t.byStatus.published || 0 },
  { key: 'pending', label: 'Pending review', value: (t) => t.byStatus.pending || 0 },
  { key: 'rejected', label: 'Rejected', value: (t) => t.byStatus.rejected || 0 },
  { key: 'draft', label: 'Drafts', value: (t) => t.byStatus.draft || 0 },
  { key: 'comments', label: 'Comments', value: (t) => t.comments },
  { key: 'accounts', label: 'Reader accounts', value: (t) => t.accounts },
  { key: 'subscribers', label: 'Newsletter subscribers', value: (t) => t.subscribers },
  { key: 'feedback', label: 'Feedback notes', value: (t) => t.feedback },
  { key: 'reportedComments', label: 'Reported comments', value: (t) => t.reportedComments },
  { key: 'likes', label: 'Likes', value: (t) => t.likes },
  { key: 'dislikes', label: 'Dislikes', value: (t) => t.dislikes },
  {
    key: 'rating',
    label: (t) => `Avg. rating (${t.ratingCount})`,
    value: (t) => (t.ratingCount > 0 ? t.averageRating.toFixed(1) : '—'),
  },
]

function PostDetailList({ posts, emptyMessage, onViewPost }) {
  if (posts.length === 0) return <p className="write-intro">{emptyMessage}</p>
  return (
    <ul className="analytics-list analytics-detail-list">
      {posts.map((post) => (
        <li key={post.slug}>
          <div>
            {post.status === 'rejected' || post.status === 'pending' ? (
              <button
                type="button"
                className="analytics-list-link-btn"
                onClick={() => onViewPost(post.slug)}
              >
                {post.title}
              </button>
            ) : (
              <Link to={`/write/${post.slug}`}>{post.title}</Link>
            )}
            <span className={`status-badge ${post.status}`}>{STATUS_LABEL[post.status]}</span>
          </div>
          <span>
            {formatDate(post.date)} · {post.likes} 👍 {post.dislikes} 👎 {post.comments} 💬
            {post.ratingCount > 0 && ` · ${post.ratingAverage.toFixed(1)} ★ (${post.ratingCount})`}
          </span>
        </li>
      ))}
    </ul>
  )
}

function AnalyticsDetail({ activeKey, data, reportedComments, onDeleteComment, onViewAccount, onViewPost }) {
  if (!activeKey) return null

  const { posts, accounts, subscribers, feedback, recentComments } = data

  let title = ''
  let body = null

  if (['total', 'published', 'pending', 'rejected', 'draft'].includes(activeKey)) {
    const statusFilter = activeKey === 'total' ? null : activeKey
    title = STAT_DEFS.find((s) => s.key === activeKey).label
    body = (
      <PostDetailList
        posts={statPosts(data, statusFilter)}
        emptyMessage="No posts here yet."
        onViewPost={onViewPost}
      />
    )
  } else if (activeKey === 'likes' || activeKey === 'dislikes') {
    title = activeKey === 'likes' ? 'Posts by likes' : 'Posts by dislikes'
    const sorted = [...posts].sort((a, b) => b[activeKey] - a[activeKey])
    body = <PostDetailList posts={sorted} emptyMessage="Nothing published yet." />
  } else if (activeKey === 'rating') {
    title = 'Posts by rating'
    const rated = posts.filter((post) => post.ratingCount > 0).sort((a, b) => b.ratingAverage - a.ratingAverage)
    body = <PostDetailList posts={rated} emptyMessage="No ratings yet." />
  } else if (activeKey === 'comments') {
    title = `Comments (${recentComments.length}${recentComments.length === 50 ? '+' : ''})`
    body =
      recentComments.length === 0 ? (
        <p className="write-intro">No comments yet.</p>
      ) : (
        <ul className="analytics-list recent-comments-list">
          {recentComments.map((comment) => (
            <li key={comment.id}>
              <div>
                <strong>{comment.name}</strong>
                {!comment.accountId && <span className="guest-badge">Guest</span>} on{' '}
                <Link to={`/blog/${comment.postSlug}`}>{comment.postTitle}</Link>
                <p>{comment.text}</p>
              </div>
              <span>{formatDate(comment.createdAt)}</span>
            </li>
          ))}
        </ul>
      )
  } else if (activeKey === 'accounts') {
    title = 'Reader accounts'
    body =
      accounts.length === 0 ? (
        <p className="write-intro">No reader accounts yet.</p>
      ) : (
        <ul className="analytics-list analytics-detail-list">
          {accounts.map((account) => (
            <li key={account.id}>
              <div>
                <strong>{account.displayName}</strong>
                <span className="analytics-detail-sub">{account.email}</span>
              </div>
              <span className="reader-account-row-end">
                {account.postCount} {account.postCount === 1 ? 'post' : 'posts'} · joined{' '}
                {formatDate(account.createdAt)}
                <button type="button" className="comment-action-btn" onClick={() => onViewAccount(account.id)}>
                  View
                </button>
              </span>
            </li>
          ))}
        </ul>
      )
  } else if (activeKey === 'subscribers') {
    title = 'Newsletter subscribers'
    body =
      subscribers.length === 0 ? (
        <p className="write-intro">No subscribers yet.</p>
      ) : (
        <ul className="analytics-list analytics-detail-list">
          {subscribers.map((sub) => (
            <li key={sub.email}>
              <span>{sub.email}</span>
              <span>Subscribed {formatDate(sub.subscribedAt)}</span>
            </li>
          ))}
        </ul>
      )
  } else if (activeKey === 'feedback') {
    title = 'Reader feedback'
    body =
      feedback.length === 0 ? (
        <p className="write-intro">No feedback yet.</p>
      ) : (
        <ul className="analytics-list recent-comments-list">
          {feedback.map((note) => (
            <li key={note.id}>
              <div>
                <strong>{note.name || 'Anonymous'}</strong>
                {note.email && <span className="analytics-detail-sub"> ({note.email})</span>}
                {note.postSlug && (
                  <span className="analytics-detail-sub">
                    {' '}
                    · re: <Link to={`/blog/${note.postSlug}`}>{note.postTitle}</Link>
                  </span>
                )}
                <p>{note.message}</p>
                {note.interests[0]?.startsWith('Contact · ') ? (
                  <p className="analytics-detail-sub">
                    Contact message — {note.interests[0].slice('Contact · '.length)}
                    {note.email && (
                      <>
                        {' · '}
                        <a href={`mailto:${note.email}`}>Reply</a>
                      </>
                    )}
                  </p>
                ) : (
                  note.interests.length > 0 && (
                    <p className="analytics-detail-sub">Interested in: {note.interests.join(', ')}</p>
                  )
                )}
                {note.wantsToWrite && note.wantsToWrite !== 'no' && (
                  <p className="analytics-detail-sub">
                    Wants to write{note.writeNote ? `: ${note.writeNote}` : '.'}
                  </p>
                )}
              </div>
              <span>{formatDate(note.createdAt)}</span>
            </li>
          ))}
        </ul>
      )
  } else if (activeKey === 'reportedComments') {
    title = 'Reported comments'
    body =
      reportedComments.length === 0 ? (
        <p className="write-intro">No comments have been reported.</p>
      ) : (
        <ul className="analytics-list recent-comments-list">
          {reportedComments.map((comment) => (
            <li key={comment.id}>
              <div>
                <strong>{comment.name}</strong>
                {!comment.accountId && <span className="guest-badge">Guest</span>} on{' '}
                <Link to={`/blog/${comment.postSlug}`}>{comment.postTitle}</Link>
                <span className="analytics-detail-sub">
                  {' '}
                  · reported {comment.reportCount} {comment.reportCount === 1 ? 'time' : 'times'}
                </span>
                <p>{comment.text}</p>
              </div>
              <button type="button" className="comment-action-btn danger" onClick={() => onDeleteComment(comment.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )
  }

  return (
    <div className="analytics-detail">
      <h3>{title}</h3>
      {body}
    </div>
  )
}

// One titled, ranked list in an .analytics-columns row.
function AnalyticsColumn({ title, hint, emptyMessage, items, renderItem, className = '', listClassName = '' }) {
  return (
    <div className={`analytics-column${className ? ` ${className}` : ''}`}>
      <h3>{title}</h3>
      {hint && <p className="body-hint">{hint}</p>}
      {items.length === 0 && <p className="write-intro">{emptyMessage}</p>}
      <ul className={`analytics-list${listClassName ? ` ${listClassName}` : ''}`}>{items.map(renderItem)}</ul>
    </div>
  )
}

function TrendingColumn({ trending }) {
  return (
    <AnalyticsColumn
      title="Trending this week"
      hint="By comment activity in the last 7 days."
      emptyMessage="Nothing this week yet."
      items={trending}
      renderItem={(post) => (
        <li key={post.slug}>
          <Link to={getPostPath(post)}>{post.title}</Link>
          <span>{post.comments} 💬</span>
        </li>
      )}
    />
  )
}

export function AnalyticsBody({ data, onViewAccount, onViewPost }) {
  const [activeKey, setActiveKey] = useState(null)
  const [reportedComments, setReportedComments] = useState(data.reportedComments)
  const { totals, topLiked, topCommented, topRated, trending, mostFollowed } = data
  const toggleActive = (key) => setActiveKey((current) => (current === key ? null : key))

  const handleDeleteComment = async (id) => {
    await deleteCommentAsAdmin(id)
    setReportedComments((current) => current.filter((comment) => comment.id !== id))
  }

  return (
    <>
      <p className="write-intro">
        Real numbers from your database — engagement, review queue, reader accounts, subscribers, and
        feedback. There&apos;s no page-view tracking on this site, so this won&apos;t show visits or
        traffic. Click any card for the full list.
      </p>

      <div className="analytics-grid">
        {STAT_DEFS.map((stat) => (
          <button
            key={stat.key}
            type="button"
            className={`stat-card${activeKey === stat.key ? ' active' : ''}`}
            onClick={() => toggleActive(stat.key)}
            aria-pressed={activeKey === stat.key}
          >
            <StatValue value={stat.value(totals)} />
            <span className="stat-label">{typeof stat.label === 'function' ? stat.label(totals) : stat.label}</span>
          </button>
        ))}
      </div>

      <AnalyticsDetail
        activeKey={activeKey}
        data={data}
        reportedComments={reportedComments}
        onDeleteComment={handleDeleteComment}
        onViewAccount={onViewAccount}
        onViewPost={onViewPost}
      />

      <div className="analytics-columns">
        <AnalyticsColumn
          title="Most liked"
          emptyMessage="Nothing published yet."
          items={topLiked}
          renderItem={(post) => (
            <li key={post.slug}>
              <Link to={getPostPath(post)}>{post.title}</Link>
              <span>{post.likes} 👍</span>
            </li>
          )}
        />

        <AnalyticsColumn
          title="Most commented"
          emptyMessage="Nothing published yet."
          items={topCommented}
          renderItem={(post) => (
            <li key={post.slug}>
              <Link to={getPostPath(post)}>{post.title}</Link>
              <span>{post.comments} 💬</span>
            </li>
          )}
        />

        <AnalyticsColumn
          title="Top rated"
          emptyMessage="No ratings yet."
          items={topRated}
          renderItem={(post) => (
            <li key={post.slug}>
              <Link to={getPostPath(post)}>{post.title}</Link>
              <span>
                {post.average.toFixed(1)} ★ ({post.count})
              </span>
            </li>
          )}
        />

        <TrendingColumn trending={trending} />

        <AnalyticsColumn
          title="Most followed"
          emptyMessage="No follows yet."
          items={mostFollowed}
          renderItem={(writer) => (
            <li key={writer.id}>
              <Link to={`/reader/${writer.id}`}>{writer.displayName}</Link>
              <span>
                {writer.followerCount} {writer.followerCount === 1 ? 'follower' : 'followers'}
              </span>
            </li>
          )}
        />
      </div>
    </>
  )
}

export function OverviewPanel({ analytics, pendingCount, onGoToReview }) {
  if (!analytics) return <p className="loading-note">Loading…</p>

  const { recentComments, trending } = analytics

  return (
    <>
      {pendingCount > 0 && (
        <button type="button" className="overview-callout" onClick={onGoToReview}>
          <strong>
            {pendingCount} {pendingCount === 1 ? 'submission' : 'submissions'}
          </strong>{' '}
          waiting for your review →
        </button>
      )}

      <div className="analytics-columns">
        <TrendingColumn trending={trending} />

        <AnalyticsColumn
          title="Recent comments"
          emptyMessage="No comments yet."
          items={recentComments.slice(0, 6)}
          className="recent-comments"
          listClassName="recent-comments-list"
          renderItem={(comment) => (
            <li key={comment.id}>
              <div>
                <strong>{comment.name}</strong> on{' '}
                <Link to={`/blog/${comment.postSlug}`}>{comment.postTitle}</Link>
                <p>{comment.text}</p>
              </div>
              <span>{formatDate(comment.createdAt)}</span>
            </li>
          )}
        />
      </div>
    </>
  )
}
