export function getMostLiked(posts, count = 3, exclude = []) {
  const excluded = new Set(exclude.map((post) => post.slug))
  return [...posts]
    .filter((post) => !excluded.has(post.slug))
    .sort((a, b) => b.seed.likes - a.seed.likes)
    .slice(0, count)
}

// Top `count` candidates by how many of `tags` they share, falling back to
// recency to fill out the list when nothing else shares a tag.
function rankBySharedTags(candidates, tags, count) {
  const tagSet = new Set(tags)
  return candidates
    .map((candidate) => ({
      candidate,
      shared: candidate.tags.filter((tag) => tagSet.has(tag)).length,
    }))
    .sort((a, b) => b.shared - a.shared || new Date(b.candidate.date) - new Date(a.candidate.date))
    .slice(0, count)
    .map(({ candidate }) => candidate)
}

// Ranks other posts by how many tags they share with `post`.
export function getRelatedPosts(posts, post, count = 3) {
  return rankBySharedTags(
    posts.filter((candidate) => candidate.slug !== post.slug),
    post.tags,
    count,
  )
}

// A reader's own "Recommended for you" — scored against the combined tags
// of everything they've liked/saved, same shared-tag-count approach as
// getRelatedPosts. Falls back to the site's most-liked posts when a reader
// has no signal yet (a brand-new account), so the section is never empty.
export function getRecommendedPosts(posts, interestTags, count = 6) {
  if (interestTags.length === 0) return getMostLiked(posts, count)
  return rankBySharedTags(posts, interestTags, count)
}
