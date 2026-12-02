import { useState } from 'react'
import { toggleFollow } from '../data/accountStore'
import { useToast } from './useToast'

// Follow/unfollow state for one writer's byline or profile header.
// `followState` is { following, followerCount } — seed it with
// followStateFrom(author) once the writer's details load, and it then
// tracks the server's answer after each toggle.
export function useFollow() {
  const showToast = useToast()
  const [followState, setFollowState] = useState(null)
  const [followBusy, setFollowBusy] = useState(false)

  const toggleFollowing = async (writer) => {
    if (followBusy) return
    setFollowBusy(true)
    try {
      const result = await toggleFollow(writer.id)
      setFollowState({ following: result.following, followerCount: result.followerCount })
      showToast(result.following ? `Following ${writer.displayName}` : `Unfollowed ${writer.displayName}`)
    } catch (err) {
      showToast(err.message || 'Could not update that right now.', { type: 'error' })
    } finally {
      setFollowBusy(false)
    }
  }

  return { followState, setFollowState, followBusy, toggleFollowing }
}

export function followStateFrom(writer) {
  return { following: writer.isFollowing, followerCount: writer.followerCount }
}
