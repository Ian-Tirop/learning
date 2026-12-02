import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaDescription } from '../hooks/useMetaDescription'
import { useCanonicalUrl } from '../hooks/useCanonicalUrl'
import { social } from '../data/social'
import portrait from '../assets/ian-tirop.jpg'
import './About.css'

const interests = [
  'UI/UX design',
  'Design systems',
  'Frontend architecture',
  'Accessibility',
  'Prototyping',
  'Writing',
]

// Each principle links to the post where it's argued in full, so this list
// stays a summary of what's already on the blog rather than a second,
// drifting copy of it. Update the slug if a post is ever renamed.
const principles = [
  {
    title: 'Sketch before pixels',
    text: 'Every design tool quietly commits you to decisions before you meant to make them. Paper keeps the options open a little longer.',
    slug: 'why-i-still-sketch-on-paper-before-figma',
  },
  {
    title: 'Design the in-between states',
    text: "Loading, empty, and error screens never make the pitch deck, but they do more for how a product feels than almost anything else.",
    slug: 'designing-the-boring-states-loading-empty-and-error',
  },
  {
    title: 'Motion is a design decision',
    text: 'Duration and easing get chosen on purpose, not left at whatever the framework shipped with.',
    slug: 'the-200ms-that-make-an-interface-feel-alive',
  },
  {
    title: 'Systems are products',
    text: 'A design system only saves time while someone maintains it like it has real users — because it does.',
    slug: 'design-systems-are-a-product-not-a-deliverable',
  },
]

const now = [
  {
    title: 'Writing here',
    text: 'Publishing notes on whatever I ran into this week — interface decisions, CSS, React, and the occasional bad call I had to undo.',
  },
  {
    title: 'Building in the open',
    text: 'Keeping a running side-project folder where new ideas get tried out long before they are ever polished.',
  },
  {
    title: 'Reading more, scrolling less',
    text: "Trying to spend the attention I'd otherwise burn on feeds on something with a bit more shelf life.",
  },
]

export function About() {
  useDocumentTitle('About — Ian Tirop')
  useMetaDescription(
    "Ian Tirop is a developer and UI/UX designer writing about interface decisions, CSS, React, and the process of building and learning in public.",
  )
  useCanonicalUrl()
  return (
    <section className="container about-page">
      <div className="about-hero fade-in-up">
        <figure className="about-portrait">
          <img
            src={portrait}
            alt="Ian Tirop"
            width="718"
            height="879"
            fetchPriority="high"
          />
        </figure>

        <div className="about-hero-text">
          <p className="eyebrow">About</p>
          <h1>Hi, I&apos;m Ian Tirop.</h1>
          <p className="about-intro">
            I&apos;m a developer and UI/UX designer — I build the things I
            design and write about what breaks along the way, on both sides
            of that line. This site is equal parts portfolio, notebook, and
            public record of everything I&apos;m still figuring out.
          </p>
          <p className="about-intro about-intro-secondary">
            If you&apos;re new here, the posts below are a good place to
            start: they&apos;re the ideas I keep coming back to, no matter
            what I&apos;m building.
          </p>
          <div className="about-hero-actions">
            <Link to="/blog" className="btn btn-primary">
              Read the blog
            </Link>
            <Link to="/contact" className="btn btn-ghost">
              Get in touch
            </Link>
          </div>
        </div>
      </div>

      <div className="about-grid">
        <Reveal as="div" className="about-block">
          <h2>What I care about</h2>
          <p>
            Software that feels considered rather than assembled — where the
            small details (an easing curve that matches what just happened
            on screen, a focus ring that&apos;s actually visible, a
            line-height that was chosen instead of inherited) get the same
            attention as the headline feature.
          </p>
          <div className="interest-tags">
            {interests.map((interest) => (
              <span key={interest} className="tag">
                {interest}
              </span>
            ))}
          </div>
        </Reveal>

        <Reveal as="div" className="about-block" delay={100}>
          <h2>Right now</h2>
          <ul className="now-list">
            {now.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>

      <Reveal as="section" className="about-principles" aria-labelledby="about-principles-heading">
        <h2 id="about-principles-heading">How I work</h2>
        <ol className="principles-list">
          {principles.map((item, index) => (
            <li key={item.slug}>
              <Link to={`/blog/${item.slug}`} className="principle-card">
                <span className="principle-number" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <span className="principle-link">
                  Read the post <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Reveal>

      <Reveal as="div" className="about-cta">
        <p>Want to talk about any of this?</p>
        <div className="about-cta-actions">
          <Link to="/contact" className="btn btn-primary">
            Get in touch
          </Link>
          <ul className="about-social" aria-label="Elsewhere">
            {social.map((item) => (
              <li key={item.label}>
                <a href={item.href} target="_blank" rel="noreferrer" aria-label={item.label}>
                  <svg className="icon invertable" role="presentation" aria-hidden="true">
                    <use href={`/icons.svg#${item.icon}`}></use>
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  )
}
