import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { deletePost, getAllPosts, updatePost } from '../../data/postStore'
import { getAnalytics, getAdminAvatar, uploadAdminAvatar } from '../../data/adminStore'
import { PostCover } from '../../components/PostCover'
import { StatValue } from '../../components/StatValue'
import { ProfileTabs } from '../../components/ProfileTabs'
import { AvatarUploadCard } from '../../components/AvatarUploadCard'
import { SecurityPanel } from '../admin/SecurityPanel'
import { AnalyticsBody, OverviewPanel } from './AnalyticsPanels'
import { ReaderDetailModal } from './ReaderDetailModal'
import { PostReviewModal } from './PostReviewModal'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useMetaRobots } from '../../hooks/useMetaRobots'
import { useAdmin } from '../../hooks/useAdmin'
import { useToast } from '../../hooks/useToast'
import { formatDate } from '../../lib/formatDate'
import { getPostPath } from '../../lib/postUrl'
import { STATUS_LABEL } from '../../lib/postStatus'
import '../account/Account.css'
import './Write.css'

const TABS = [
  { key: 'overview', label: 'Overview', icon: 'grid-icon' },
  { key: 'review', label: 'Review queue', icon: 'check-icon' },
  { key: 'posts', label: 'All posts', icon: 'folder-icon' },
  { key: 'analytics', label: 'Analytics', icon: 'network-icon' },
  { key: 'security', label: 'Security', icon: 'user-icon' },
]

export function WriteDashboard() {
  useDocumentTitle('Write — Ian Tirop')
  useMetaRobots()
  const { isAdmin, loading: authLoading, logout } = useAdmin()
  const showToast = useToast()

  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [analytics, setAnalytics] = useState(null)
  const [confirmingSlug, setConfirmingSlug] = useState(null)
  const [reviewNoteFor, setReviewNoteFor] = useState(null)
  const [reviewNote, setReviewNote] = useState('')
  const location = useLocation()
  const [activeTab, setActiveTab] = useState(location.state?.tab || 'overview')
  const [viewingAccountId, setViewingAccountId] = useState(null)
  const [viewingPostSlug, setViewingPostSlug] = useState(null)
  const [postsFilter, setPostsFilter] = useState('all')
  const [avatarUrl, setAvatarUrl] = useState(null)

  const refresh = () => {
    setLoading(true)
    Promise.all([getAllPosts({ all: true }).catch(() => []), getAnalytics().catch(() => null)])
      .then(([allPosts, analyticsData]) => {
        setPosts(allPosts)
        setAnalytics(analyticsData)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (isAdmin) {
      refresh()
      getAdminAvatar().then(setAvatarUrl).catch(() => {})
    }
  }, [isAdmin])

  if (!authLoading && !isAdmin) {
    return <Navigate to="/admin/login" replace />
  }

  const handleDelete = async (slug) => {
    await deletePost(slug)
    setConfirmingSlug(null)
    setViewingPostSlug(null)
    refresh()
    showToast('Post deleted')
  }

  const handleApprove = async (slug) => {
    await updatePost(slug, { status: 'published' })
    setViewingPostSlug(null)
    refresh()
    showToast('Published! 🎉', { type: 'success' })
  }

  const handleReject = async (slug, note) => {
    await updatePost(slug, { status: 'rejected', reviewNote: (note ?? '').trim() || undefined })
    setReviewNoteFor(null)
    setReviewNote('')
    setViewingPostSlug(null)
    refresh()
    showToast('Submission rejected')
  }

  const pending = posts.filter((post) => post.status === 'pending')
  const postInView = viewingPostSlug ? posts.find((post) => post.slug === viewingPostSlug) : null
  const filteredPosts = posts.filter((post) => {
    if (postsFilter === 'mine') return !post.submittedByName
    if (postsFilter === 'community') return Boolean(post.submittedByName)
    return true
  })

  return (
    <section className="container write-page profile-page">
      <div className="profile-header">
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="profile-avatar profile-avatar-photo" />
        ) : (
          <div className="profile-avatar" aria-hidden="true">
            IT
          </div>
        )}
        <div className="profile-header-info">
          <p className="eyebrow">Admin</p>
          <h1>Ian Tirop</h1>
          <p className="write-intro">
            {loading ? 'Loading…' : `${posts.length} ${posts.length === 1 ? 'post' : 'posts'}`} — the
            real, shared site content, not a per-browser copy.
          </p>
        </div>
        <div className="write-header-actions">
          <Link to="/write/new" className="btn btn-primary">
            New post
          </Link>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </div>

      <div className="analytics-grid profile-stats">
        <button type="button" className="stat-card" onClick={() => setActiveTab('posts')}>
          <StatValue value={analytics?.totals.posts ?? posts.length} />
          <span className="stat-label">Total posts</span>
        </button>
        <button type="button" className="stat-card" onClick={() => setActiveTab('review')}>
          <StatValue value={analytics?.totals.byStatus.pending ?? pending.length} />
          <span className="stat-label">Pending review</span>
        </button>
        <button type="button" className="stat-card" onClick={() => setActiveTab('analytics')}>
          <StatValue value={analytics?.totals.comments ?? 0} />
          <span className="stat-label">Comments</span>
        </button>
        <button type="button" className="stat-card" onClick={() => setActiveTab('analytics')}>
          <StatValue value={analytics?.totals.accounts ?? 0} />
          <span className="stat-label">Reader accounts</span>
        </button>
      </div>

      <ProfileTabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} badges={{ review: pending.length }} />

      {activeTab === 'overview' && (
        <div className="profile-panel">
          <OverviewPanel analytics={analytics} pendingCount={pending.length} onGoToReview={() => setActiveTab('review')} />
        </div>
      )}

      {activeTab === 'review' && (
        <div className="profile-panel">
          <h2 className="profile-section-title">Pending review ({pending.length})</h2>
          {pending.length === 0 && <p className="write-intro">Nothing waiting on you right now.</p>}
          <ul className="write-list">
            {pending.map((post) => (
              <li key={post.slug} className="write-row">
                <PostCover cover={post.cover} size="thumb" />
                <div className="write-row-main">
                  <div className="write-row-title">
                    <h2>{post.title}</h2>
                    <span className="status-badge pending">Pending review</span>
                  </div>
                  <p className="write-row-meta">
                    Submitted by {post.submittedByName || 'a reader'}
                    {post.submittedByEmail && ` (${post.submittedByEmail})`} · {formatDate(post.date)}
                  </p>
                </div>
                <div className="write-row-actions">
                  <Link to={getPostPath(post)} state={{ adminTab: 'review' }} className="comment-action-btn">
                    Preview
                  </Link>
                  <Link to={`/write/${post.slug}`} className="comment-action-btn">
                    Edit
                  </Link>
                  <button type="button" className="comment-action-btn" onClick={() => handleApprove(post.slug)}>
                    Approve
                  </button>
                  {reviewNoteFor === post.slug ? (
                    <span className="delete-confirm">
                      <input
                        type="text"
                        className="review-note-input"
                        placeholder="Optional note (visible to no one but you for now)"
                        value={reviewNote}
                        onChange={(event) => setReviewNote(event.target.value)}
                      />
                      <button
                        type="button"
                        className="comment-action-btn danger"
                        onClick={() => handleReject(post.slug, reviewNote)}
                      >
                        Confirm reject
                      </button>
                      <button
                        type="button"
                        className="comment-action-btn"
                        onClick={() => {
                          setReviewNoteFor(null)
                          setReviewNote('')
                        }}
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="comment-action-btn danger"
                      onClick={() => setReviewNoteFor(post.slug)}
                    >
                      Reject
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'posts' && (
        <div className="profile-panel">
          <h2 className="profile-section-title">All posts ({filteredPosts.length})</h2>
          <p className="write-intro">Every post regardless of status — drafts, scheduled, published, rejected, and pending.</p>
          <div className="body-tabs posts-filter-tabs">
            {[
              { key: 'all', label: `All (${posts.length})` },
              { key: 'mine', label: `Mine (${posts.filter((p) => !p.submittedByName).length})` },
              { key: 'community', label: `Community (${posts.filter((p) => p.submittedByName).length})` },
            ].map((option) => (
              <button
                key={option.key}
                type="button"
                className={`body-tab${postsFilter === option.key ? ' active' : ''}`}
                onClick={() => setPostsFilter(option.key)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <ul className="write-list">
            {filteredPosts.map((post) => (
              <li key={post.slug} className="write-row">
                <PostCover cover={post.cover} size="thumb" />
                <div className="write-row-main">
                  <div className="write-row-title">
                    <h2>{post.title}</h2>
                    <span className={`status-badge ${post.status}`}>{STATUS_LABEL[post.status]}</span>
                  </div>
                  <p className="write-row-meta">
                    {formatDate(post.date)}
                    {' · '}
                    {post.readingTime} min read
                    {post.submittedByName && ` · submitted by ${post.submittedByName}`}
                    {post.submittedByEmail && ` (${post.submittedByEmail})`}
                    {post.status === 'rejected' && post.reviewNote && ` · note: ${post.reviewNote}`}
                  </p>
                </div>
                <div className="write-row-actions">
                  {(post.status === 'rejected' || post.status === 'pending') && (
                    <button
                      type="button"
                      className="comment-action-btn"
                      onClick={() => setViewingPostSlug(post.slug)}
                    >
                      View
                    </button>
                  )}
                  <Link to={getPostPath(post)} state={{ adminTab: 'posts' }} className="comment-action-btn">
                    Preview
                  </Link>
                  <Link to={`/write/${post.slug}`} className="comment-action-btn">
                    Edit
                  </Link>
                  {confirmingSlug === post.slug ? (
                    <span className="delete-confirm">
                      <button
                        type="button"
                        className="comment-action-btn danger"
                        onClick={() => handleDelete(post.slug)}
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        className="comment-action-btn"
                        onClick={() => setConfirmingSlug(null)}
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="comment-action-btn danger"
                      onClick={() => setConfirmingSlug(post.slug)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="profile-panel">
          <h2 className="profile-section-title">Analytics</h2>
          {!analytics && <p className="loading-note">Loading analytics…</p>}
          {analytics && (
            <AnalyticsBody
              data={analytics}
              onViewAccount={setViewingAccountId}
              onViewPost={setViewingPostSlug}
            />
          )}
        </div>
      )}

      {activeTab === 'security' && (
        <div className="profile-panel">
          <h2 className="profile-section-title">Security</h2>
          <AvatarUploadCard
            avatarUrl={avatarUrl}
            fallbackInitials="IT"
            onUpload={async (file) => setAvatarUrl(await uploadAdminAvatar(file))}
          />
          <SecurityPanel />
        </div>
      )}

      {viewingAccountId && (
        <ReaderDetailModal
          accountId={viewingAccountId}
          onClose={() => setViewingAccountId(null)}
          onDeleted={() => refresh()}
        />
      )}

      {viewingPostSlug && postInView && (
        <PostReviewModal
          post={postInView}
          onClose={() => setViewingPostSlug(null)}
          onApprove={handleApprove}
          onReject={handleReject}
          onDelete={handleDelete}
          onViewAccount={setViewingAccountId}
        />
      )}
    </section>
  )
}
