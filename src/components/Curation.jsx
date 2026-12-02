// Editorial sections for the Blog and Community pages: the "Start here"
// shelf, the community pick, the "Write this" prompt board and the topic
// header shown when a list is filtered by tag. Picks come from
// useCuration(); every section falls back to something sensible when
// Ian hasn't chosen yet, so nothing renders empty.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PostCover } from './PostCover'
import { Reveal } from './Reveal'
import { getPostPath } from '../lib/postUrl'
import { getMostLiked } from '../lib/postRanking'
import { getRequestedTopics } from '../data/curationStore'
import { DEFAULT_PROMPTS } from '../data/curationDefaults'
import './Curation.css'

// One-line descriptions for the topic header; tags without one get a
// generic line built from the post count.
const TOPIC_BLURBS = {
  css: 'Layout, cascade and the bugs that hide three components away.',
  design: 'Visual decisions, and the reasoning behind them.',
  ux: 'How interfaces feel to use — states, motion, feedback and flow.',
  accessibility: 'Building things that work for everyone, tested by ear as well as eye.',
  career: 'Getting started, getting better, and staying curious.',
  process: 'How the work actually gets done, from sketch to ship.',
  debugging: 'Hunting down what broke, and what it taught.',
  architecture: 'How the pieces fit together — and why they were split that way.',
  notes: 'Shorter write-ups from building things in public.',
  motion: 'Duration, easing and movement as design decisions.',
  'design-systems': 'Shared components, tokens and keeping them alive.',
  habits: 'Small, boring practices that compound.',
  community: 'People, places and groups worth knowing.',
  devops: 'What running software in production teaches you about writing it.',
  testing: 'Finding out what breaks before your readers do.',
}

function resolve(posts, slug) {
  return posts.find((post) => post.slug === slug)
}

export function StartHereShelf({ posts, curation }) {
  const picked = curation.startHere
    .map((item) => ({ post: resolve(posts, item.slug), note: item.note }))
    .filter((item) => item.post)
  const items = picked.length > 0 ? picked : getMostLiked(posts, 3).map((post) => ({ post, note: '' }))
  if (items.length === 0) return null

  return (
    <Reveal as="section" className="start-here" aria-labelledby="start-here-heading">
      <div className="curation-heading">
        <p className="eyebrow">New here?</p>
        <h2 id="start-here-heading">Start with these</h2>
      </div>
      <ol className={`start-here-grid start-here-${items.length}`}>
        {items.map(({ post, note }, index) => (
          <li key={post.slug}>
            <Link to={getPostPath(post)} className="start-here-card">
              <PostCover cover={post.cover} size="card" fallbackSeed={post.slug} tags={post.tags} />
              <span className="start-here-body">
                <span className="start-here-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="start-here-title">{post.title}</span>
                <span className="start-here-note">{note || post.excerpt}</span>
                <span className="start-here-meta">{post.readingTime} min read</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Reveal>
  )
}

export function CommunityPick({ posts, curation }) {
  const chosen = curation.communityPick && resolve(posts, curation.communityPick.slug)
  const post = chosen || getMostLiked(posts, 1)[0]
  if (!post) return null
  const note = chosen ? curation.communityPick.note : ''

  return (
    <Reveal as="section" className="community-pick" aria-labelledby="community-pick-heading">
      <Link to={getPostPath(post)} className="community-pick-card">
        <PostCover cover={post.cover} size="card" fallbackSeed={post.slug} tags={post.tags} />
        <div className="community-pick-body">
          <p className="eyebrow" id="community-pick-heading">
            Community pick
          </p>
          <h2>{post.title}</h2>
          <p className="community-pick-byline">
            by <strong>{post.submittedByName}</strong> · {post.readingTime} min read
          </p>
          {note ? (
            <blockquote className="community-pick-note">
              <p>{note}</p>
              <footer>— Ian, on why he picked it</footer>
            </blockquote>
          ) : (
            <p className="community-pick-excerpt">{post.excerpt}</p>
          )}
          <span className="community-pick-cta">
            Read the post <span aria-hidden="true">→</span>
          </span>
        </div>
      </Link>
    </Reveal>
  )
}

export function WritePrompts({ curation }) {
  const [requested, setRequested] = useState([])

  useEffect(() => {
    let cancelled = false
    getRequestedTopics()
      .then((topics) => {
        if (!cancelled) setRequested(topics || [])
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const prompts = curation.prompts.length > 0 ? curation.prompts : DEFAULT_PROMPTS
  const demand = new Map(requested.map((item) => [item.topic, item.requests]))
  // Most-requested topics first; otherwise keep the curated order.
  const ordered = prompts
    .map((prompt, index) => ({ ...prompt, index, requests: demand.get(prompt.tag) || 0 }))
    .sort((a, b) => b.requests - a.requests || a.index - b.index)

  return (
    <Reveal as="section" className="write-prompts" aria-labelledby="write-prompts-heading">
      <div className="curation-heading">
        <p className="eyebrow">Write this</p>
        <h2 id="write-prompts-heading">Posts we&apos;d love to read</h2>
        <p>Pick a prompt and the editor opens with the topic filled in.</p>
      </div>
      <ul className="prompt-grid">
        {ordered.map((prompt) => (
          <li key={`${prompt.title}-${prompt.tag}`}>
            <Link
              to={`/submit?topic=${encodeURIComponent(prompt.tag)}&prompt=${encodeURIComponent(prompt.title)}`}
              className="prompt-card"
            >
              {prompt.tag && <span className="kicker">{prompt.tag}</span>}
              <span className="prompt-title">{prompt.title}</span>
              <span className="prompt-footer">
                {prompt.requests > 0 && (
                  <span className="prompt-demand">
                    {prompt.requests} reader{prompt.requests === 1 ? '' : 's'} asked for this
                  </span>
                )}
                <span className="prompt-cta">
                  Write this <span aria-hidden="true">→</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Reveal>
  )
}

export function TopicHeader({ tag, posts, following, onToggleFollow }) {
  const minutes = posts.reduce((sum, post) => sum + (post.readingTime || 0), 0)
  return (
    <section className="topic-header" aria-label={`Topic: ${tag}`}>
      <div className="topic-header-text">
        <p className="eyebrow">Topic</p>
        <h2>#{tag}</h2>
        <p className="topic-header-blurb">
          {TOPIC_BLURBS[tag] || `Everything on the blog tagged ${tag}.`}
        </p>
        <p className="topic-header-stats">
          {posts.length} post{posts.length === 1 ? '' : 's'} · {minutes} min of reading
        </p>
        <button
          type="button"
          className={`btn ${following ? 'btn-ghost topic-following' : 'btn-primary'}`}
          aria-pressed={following}
          onClick={onToggleFollow}
        >
          {following ? `Following #${tag}` : `Follow #${tag}`}
        </button>
      </div>
      <div className="topic-header-art" aria-hidden="true">
        <PostCover size="card" fallbackSeed={`topic-${tag}`} tags={[tag]} />
      </div>
    </section>
  )
}
