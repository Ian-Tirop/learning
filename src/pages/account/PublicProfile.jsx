import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { getPublicProfile } from '../../data/accountStore'
import { useAccount } from '../../hooks/useAccount'
import { useFollow, followStateFrom } from '../../hooks/useFollow'
import { PostList } from '../../components/PostList'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useMetaRobots } from '../../hooks/useMetaRobots'
import { formatDate } from '../../lib/formatDate'
import { initials } from '../../lib/initials'
import '../write/Write.css'
import '../Blog.css'
import './Account.css'

const SOCIAL_LINKS = [
  { key: 'github', icon: 'github-icon', label: 'GitHub', ariaLabel: 'GitHub' },
  { key: 'x', icon: 'x-icon', label: 'X', ariaLabel: 'X / Twitter' },
  { key: 'linkedin', icon: 'linkedin-icon', label: 'LinkedIn', ariaLabel: 'LinkedIn' },
]

// A public counterpart to /profile (which is always the signed-in
// account's own, private dashboard) — anyone can view this, logged in or
// not, for any reader account. Only ever exposes what's already public on
// their posts/bylines: name, avatar, follower count, and their published
// posts. Never their liked/saved lists or email.
export function PublicProfile() {
  const { accountId } = useParams()
  const { account: viewer } = useAccount()
  const { followState, setFollowState, followBusy, toggleFollowing } = useFollow()
  useMetaRobots()

  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setNotFound(false)
    getPublicProfile(accountId)
      .then((data) => {
        if (cancelled) return
        setProfile(data.account)
        setPosts(data.posts)
        setFollowState(followStateFrom(data.account))
      })
      .catch(() => {
        if (!cancelled) setNotFound(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [accountId, setFollowState])

  useDocumentTitle(profile ? `${profile.displayName} — Ian Tirop` : 'Reader profile — Ian Tirop')

  if (notFound) {
    return <Navigate to="/community" replace />
  }

  if (loading || !profile) {
    return (
      <section className="container write-page">
        <p className="loading-note">Loading…</p>
      </section>
    )
  }

  const isOwnProfile = Boolean(viewer) && viewer.id === profile.id

  return (
    <section className="container write-page profile-page">
      <div className="profile-header">
        {profile.avatarUrl ? (
          <img src={profile.avatarUrl} alt="" className="profile-avatar profile-avatar-photo" />
        ) : (
          <div className="profile-avatar" aria-hidden="true">
            {initials(profile.displayName)}
          </div>
        )}
        <div className="profile-header-info">
          <p className="eyebrow">Reader profile</p>
          <h1>{profile.displayName}</h1>
          <p className="write-intro">
            {followState.followerCount} {followState.followerCount === 1 ? 'follower' : 'followers'} · Member
            since {formatDate(profile.createdAt)}
          </p>
        </div>
        <div className="write-header-actions">
          {isOwnProfile ? (
            <Link to="/profile" className="btn btn-ghost">
              This is you
            </Link>
          ) : viewer ? (
            <button
              type="button"
              className={`btn ${followState.following ? 'btn-ghost' : 'btn-primary'}`}
              onClick={() => toggleFollowing(profile)}
              disabled={followBusy}
            >
              {followState.following ? 'Following' : 'Follow'}
            </button>
          ) : (
            <Link to="/account/login" className="btn btn-ghost">
              Log in to follow
            </Link>
          )}
        </div>
      </div>

      {(profile.bio || profile.website || Object.keys(profile.socialLinks || {}).length > 0) && (
        <div className="profile-about">
          {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          <div className="profile-links">
            {profile.website && (
              <a href={profile.website} target="_blank" rel="noreferrer" className="profile-link-chip">
                <svg className="icon" role="presentation" aria-hidden="true">
                  <use href="/icons.svg#link-icon"></use>
                </svg>
                Website
              </a>
            )}
            {SOCIAL_LINKS.filter((link) => profile.socialLinks?.[link.key]).map((link) => (
              <a
                key={link.key}
                href={profile.socialLinks[link.key]}
                target="_blank"
                rel="noreferrer"
                className="profile-link-chip"
                aria-label={link.ariaLabel}
              >
                <svg className="icon invertable" role="presentation" aria-hidden="true">
                  <use href={`/icons.svg#${link.icon}`}></use>
                </svg>
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}

      <h2 className="profile-section-title">Published posts ({posts.length})</h2>
      <PostList
        posts={posts}
        loading={false}
        emptyMessage={`${profile.displayName} hasn't published anything yet.`}
      />
    </section>
  )
}
