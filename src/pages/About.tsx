import { useEffect, useRef, useState } from 'react'
import {
  BUSINESS,
  ABOUT_BUSINESS,
  ABOUT_VISION,
  ABOUT_STANDARDS,
  CATEGORIES,
  CATEGORY_IMAGES,
  smallPhoto,
} from '../content'

/* Three sample tags pinned beside the hero, one per kind of goods, each
   dyed at its foot in that category's colour. Decoration: the caption is
   the only part read out. */
const HERO_TAGS = [
  { id: 'textiles', short: 'Textiles' },
  { id: 'handicrafts', short: 'Crafts' },
  { id: 'agriculture-food', short: 'Food' },
] as const

function ShadeCard() {
  const list = useRef<HTMLUListElement>(null)
  const [active, setActive] = useState<number | null>(null)

  // A narrow strip through the viewport picks one sample as a touch user scrolls.
  useEffect(() => {
    const follow = matchMedia('(hover: none) and (prefers-reduced-motion: no-preference)')
    let observer: IntersectionObserver | undefined
    const observe = () => {
      observer?.disconnect()
      if (!follow.matches || !list.current) return
      const middle = Math.floor(window.innerHeight / 2)
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const row = entry.target as HTMLLIElement
          const index = Number(row.dataset.index)
          if (entry.isIntersecting) setActive(index)
          else setActive(current => current === index ? null : current)
        }
      }, { rootMargin: `-${middle}px 0px -${middle - 2}px 0px` })
      list.current.querySelectorAll('li').forEach(row => observer?.observe(row))
    }
    observe()
    follow.addEventListener('change', observe)
    window.addEventListener('resize', observe)
    return () => {
      observer?.disconnect()
      follow.removeEventListener('change', observe)
      window.removeEventListener('resize', observe)
    }
  }, [])

  useEffect(() => {
    if (active === null) return
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(null)
    }
    document.addEventListener('keydown', dismiss)
    return () => document.removeEventListener('keydown', dismiss)
  }, [active])

  return (
    <div className="shade-card reveal">
      <p className="shade-card__head"><span>Shade card</span><span>{CATEGORIES.length} categories</span></p>
      <ul className="shade-card__list" ref={list}>
        {CATEGORIES.map((category, i) => {
          const photo = CATEGORY_IMAGES[category.id]
          const preview = `shade-photo-${category.id}`
          return (
            <li key={category.id} data-index={i} className="shade-card__row" data-dye={category.id}>
              <button
                className="shade-card__band"
                type="button"
                data-dye={category.id}
                aria-expanded={active === i}
                aria-controls={preview}
                onPointerEnter={event => { if (event.pointerType === 'mouse') setActive(i) }}
                onPointerLeave={event => { if (event.pointerType === 'mouse') setActive(null) }}
                onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setActive(i) }}
                onBlur={() => setActive(null)}
                onClick={() => setActive(current => current === i ? null : i)}
              >
                <span className="shade-card__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="shade-card__name">{category.label}</span>
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor">
                  <rect x="1.5" y="2.5" width="13" height="11" rx="1" />
                  <circle cx="5.5" cy="6" r="1" />
                  <path d="m2 12 3-3 2 2 4-4 3.5 3.5" />
                </svg>
              </button>
              <span className="shade-card__photo" id={preview} aria-hidden={active !== i}>
                <img src={smallPhoto(photo.src)} alt={photo.alt} loading="lazy" decoding="async" />
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default function About() {
  return (
    <div className="about-page">
      <section className="about-hero">
        <div className="shell about-hero__inner">
          <div className="about-hero__text">
            <p className="eyebrow eyebrow--bare">{ABOUT_BUSINESS.eyebrow}</p>
            <h1 className="about-hero__title">{ABOUT_BUSINESS.title}</h1>
            <p className="about-hero__lede">{ABOUT_BUSINESS.lede}</p>
            <p className="about-hero__lede">{ABOUT_BUSINESS.arrangements}</p>
          </div>
          <figure className="about-tags">
            <div className="about-tags__rack" aria-hidden="true">
              {HERO_TAGS.map(({ id, short }, i) => (
                <div className="about-tag" data-dye={id} key={id}>
                  <span className="about-tag__eyelet" />
                  <img src={smallPhoto(CATEGORY_IMAGES[id].src)} alt="" width={800} height={600} decoding="async" />
                  <span className="about-tag__docket">
                    <span>No. {String(i + 1).padStart(2, '0')}</span>
                    <span>{short}</span>
                  </span>
                </div>
              ))}
            </div>
            <figcaption className="about-tags__caption">Representative images, not photographs of supplier stock.</figcaption>
          </figure>
        </div>
      </section>

      <section className="about-vision" aria-labelledby="about-vision-title">
        <div className="shell">
          <div className="about-vision__grid">
            <figure className="about-vision__quote reveal">
              <h2 id="about-vision-title" className="about-vision__label">{ABOUT_VISION.title}</h2>
              <blockquote>
                <p className="about-vision__statement">{ABOUT_VISION.statement}</p>
                <p className="about-vision__body">{ABOUT_VISION.body}</p>
              </blockquote>
              <figcaption className="about-vision__sign">
                <span className="about-vision__name">{ABOUT_VISION.signedBy.name}</span>
                <span className="about-vision__role">{ABOUT_VISION.signedBy.role}, {BUSINESS.name}</span>
              </figcaption>
            </figure>

            <ShadeCard />
          </div>
        </div>
      </section>

      <section className="about-process">
        <div className="shell">
          <div className="about-process__head">
            <h2 className="about-process__title reveal">How we work</h2>
          </div>
          <div className="about-process__grid">
            {ABOUT_STANDARDS.map((std) => (
              <div key={std.num} className="about-process-card reveal">
                <span className="about-process-card__num" aria-hidden="true">{Number(std.num)}</span>
                <h3 className="about-process-card__title">{std.title}</h3>
                <p className="about-process-card__body">{std.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  )
}
