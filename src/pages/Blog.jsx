import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { StartHereShelf } from '../components/Curation'
import { CurationEditor } from '../components/CurationEditor'
import { useCuration } from '../hooks/useCuration'
import { useAdmin } from '../hooks/useAdmin'
import { PostList } from '../components/PostList'
import { usePublishedPosts } from '../hooks/usePublishedPosts'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaDescription } from '../hooks/useMetaDescription'
import { useCanonicalUrl } from '../hooks/useCanonicalUrl'
import './Blog.css'

export function Blog() {
  useDocumentTitle('Blog — Ian Tirop')
  useCanonicalUrl()
  const { posts: allPosts, loading } = usePublishedPosts()
  // This page is specifically "everything I've written" — a post submitted
  // through /submit (by an account or anonymously) always carries
  // submittedByName (see api/posts/index.js), so that's the one signal that
  // distinguishes a reader's post from Ian's own. Reader-authored posts
  // live on /community instead.
  const posts = allPosts.filter((post) => !post.submittedByName)
  const [curation, setCuration] = useCuration()
  const { effectiveIsAdmin } = useAdmin()
  const [editing, setEditing] = useState(false)
  // The shelf is for arriving readers — hide it once they're searching or
  // filtering, where it'd just push results down.
  const [searchParams] = useSearchParams()
  const unfiltered = [...searchParams.keys()].length === 0

  useMetaDescription(
    `${posts.length} posts about code, design, and the process of learning both in public.`,
  )

  return (
    <section className="container blog-page">
      <div className="section-heading">
        <p className="eyebrow">Blog</p>
        <h1>Everything I&apos;ve written</h1>
        <p className="blog-intro">
          {posts.length} posts about code, design, and the process of
          learning both in public. Looking for posts from other readers?{' '}
          <Link to="/community">Visit the community page →</Link>
        </p>
        {effectiveIsAdmin && (
          <button type="button" className="btn btn-ghost curation-edit-btn" onClick={() => setEditing(true)}>
            Edit picks
          </button>
        )}
      </div>

      {!loading && unfiltered && <StartHereShelf posts={posts} curation={curation} />}

      <PostList posts={posts} loading={loading} emptyMessage="No posts yet — check back soon." />

      {editing && (
        <CurationEditor
          curation={curation}
          posts={allPosts}
          onSaved={setCuration}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  )
}
