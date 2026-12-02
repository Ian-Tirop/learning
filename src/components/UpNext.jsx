import { Link } from 'react-router-dom'
import { PostCover } from './PostCover'
import { getPostPath } from '../lib/postUrl'
import './UpNext.css'

// A quiet "Up next" card set between two sections of a long post — the
// point where a reader who's enjoying it is most open to a second one,
// rather than only at the very bottom where most never arrive.
export function UpNext({ post }) {
  return (
    <aside className="up-next" aria-label="Up next">
      <Link to={getPostPath(post)} className="up-next-link">
        <PostCover cover={post.cover} size="thumb" fallbackSeed={post.slug} tags={post.tags} />
        <span className="up-next-body">
          <span className="up-next-label">Up next</span>
          <span className="up-next-title">{post.title}</span>
          <span className="up-next-meta">{post.readingTime} min read</span>
        </span>
        <svg className="icon up-next-arrow" role="presentation" aria-hidden="true">
          <use href="/icons.svg#arrow-icon"></use>
        </svg>
      </Link>
    </aside>
  )
}
