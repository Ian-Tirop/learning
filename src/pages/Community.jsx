import { Link } from 'react-router-dom'
import { PostList } from '../components/PostList'
import { usePublishedPosts } from '../hooks/usePublishedPosts'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaDescription } from '../hooks/useMetaDescription'
import { useCanonicalUrl } from '../hooks/useCanonicalUrl'
import './Blog.css'

export function Community() {
  useDocumentTitle('Community — Ian Tirop')
  useCanonicalUrl()
  const { posts: allPosts, loading } = usePublishedPosts()
  // The counterpart to Blog.jsx's filter — only reader-submitted posts.
  const posts = allPosts.filter((post) => post.submittedByName)

  useMetaDescription(
    `${posts.length} posts submitted by readers and published on the blog.`,
  )

  return (
    <section className="container blog-page">
      <div className="section-heading">
        <p className="eyebrow">Community</p>
        <h1>From our fellow visionaries</h1>
        <p className="blog-intro">
          {posts.length} posts submitted by readers through{' '}
          <Link to="/submit">Write</Link> and approved for publishing —
          same blog, different voices.{' '}
          <Link to="/blog">Looking for my own posts? →</Link>
        </p>
      </div>

      <PostList
        posts={posts}
        loading={loading}
        emptyMessage="No community posts published yet — check back soon, or be the first to submit one."
      />
    </section>
  )
}
