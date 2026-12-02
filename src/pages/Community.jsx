import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CommunityPick, WritePrompts } from '../components/Curation'
import { CurationEditor } from '../components/CurationEditor'
import { useCuration } from '../hooks/useCuration'
import { useAdmin } from '../hooks/useAdmin'
import { Reveal } from '../components/Reveal'
import { initials } from '../lib/initials'
import { PostList } from '../components/PostList'
import { usePublishedPosts } from '../hooks/usePublishedPosts'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaDescription } from '../hooks/useMetaDescription'
import { useCanonicalUrl } from '../hooks/useCanonicalUrl'
import './Blog.css'
import './Community.css'

// One entry per community writer: how many posts, total likes, newest
// post — busiest writers first.
function getWriters(posts) {
  const writers = new Map()
  for (const post of posts) {
    const name = post.submittedByName
    const entry = writers.get(name) || { name, count: 0, likes: 0, latest: post }
    entry.count += 1
    entry.likes += post.seed?.likes || 0
    if (new Date(post.date) > new Date(entry.latest.date)) entry.latest = post
    writers.set(name, entry)
  }
  return [...writers.values()].sort((a, b) => b.count - a.count || b.likes - a.likes)
}

const STEPS = [
  { title: 'Write', text: 'Draft your post in the editor — live preview, autosave, no account needed.' },
  { title: 'Review', text: 'Ian reviews every submission before anything goes live.' },
  { title: 'Publish', text: 'Approved posts are published here, credited to you by name.' },
]

export function Community() {
  useDocumentTitle('Community — Ian Tirop')
  useCanonicalUrl()
  const { posts: allPosts, loading } = usePublishedPosts()
  // The counterpart to Blog.jsx's filter — only reader-submitted posts.
  const posts = allPosts.filter((post) => post.submittedByName)
  const writers = getWriters(posts)
  const [searchParams] = useSearchParams()
  const activeAuthor = searchParams.get('author')
  const unfiltered = [...searchParams.keys()].length === 0
  const [curation, setCuration] = useCuration()
  const { effectiveIsAdmin } = useAdmin()
  const [editing, setEditing] = useState(false)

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
        {effectiveIsAdmin && (
          <button type="button" className="btn btn-ghost curation-edit-btn" onClick={() => setEditing(true)}>
            Edit picks
          </button>
        )}
      </div>

      {!loading && unfiltered && <CommunityPick posts={posts} curation={curation} />}

      {writers.length > 0 && (
        <Reveal as="section" className="community-writers" aria-labelledby="writers-heading">
          <h2 id="writers-heading" className="community-subheading">
            Writers
          </h2>
          <ul className="writer-list">
            {writers.map((writer) => {
              const active = activeAuthor === writer.name
              return (
                <li key={writer.name}>
                  <Link
                    to={active ? '/community' : `/community?author=${encodeURIComponent(writer.name)}`}
                    className={`writer-card${active ? ' active' : ''}`}
                    aria-pressed={active}
                  >
                    <span className="writer-avatar" aria-hidden="true">
                      {initials(writer.name)}
                    </span>
                    <span className="writer-main">
                      <span className="writer-name">{writer.name}</span>
                      <span className="writer-meta">
                        {writer.count} post{writer.count === 1 ? '' : 's'}
                        {writer.likes > 0 && ` · ${writer.likes} like${writer.likes === 1 ? '' : 's'}`}
                      </span>
                      <span className="writer-latest">Latest: {writer.latest.title}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Reveal>
      )}

      <PostList
        posts={posts}
        loading={loading}
        // The community pick above already gives one post the big
        // treatment — a featured first row would repeat it.
        featureNewest={false}
        emptyMessage="No community posts published yet — check back soon, or be the first to submit one."
      />

      <WritePrompts curation={curation} />

      <Reveal as="section" className="community-cta" aria-labelledby="community-cta-heading">
        <div>
          <p className="eyebrow">Write for the community</p>
          <h2 id="community-cta-heading">Got something you learned the hard way?</h2>
          <p>
            Community posts are written by readers — developers, designers and anyone building
            things. Here&apos;s how it works:
          </p>
        </div>
        <ol className="community-steps">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="community-step-number" aria-hidden="true">
                {index + 1}
              </span>
              <span>
                <strong>{step.title}</strong>
                {step.text}
              </span>
            </li>
          ))}
        </ol>
        <Link to="/submit" className="btn btn-primary">
          Start writing
        </Link>
      </Reveal>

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
