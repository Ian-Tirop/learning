import { Link } from 'react-router-dom'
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
      </div>

      <PostList posts={posts} loading={loading} emptyMessage="No posts yet — check back soon." />
    </section>
  )
}
