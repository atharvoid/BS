import React from 'react'
import { Link } from 'react-router-dom'
import { CRAFT, getCategory, photoSrcSet, smallPhoto } from '../content'
import { Arrow } from './Nav'
import '../styles/craft.css'

const N = CRAFT.items.length
const HOLD = 0.16
const SPREAD = 0.47
const FOLLOW_MS = 110
const MOTION = '(prefers-reduced-motion: no-preference) and (min-height: 560px)'

function smooth(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

export function CraftBand() {
  const track = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const snap = React.useRef(false)
  const [sequenced, setSequenced] = React.useState(() => matchMedia(MOTION).matches)
  const [active, setActive] = React.useState(0)

  React.useEffect(() => {
    const motion = matchMedia(MOTION)
    const sync = () => setSequenced(motion.matches)
    sync()
    motion.addEventListener('change', sync)
    return () => motion.removeEventListener('change', sync)
  }, [])

  React.useLayoutEffect(() => {
    const el = track.current
    const viewport = stage.current
    if (!sequenced || !el || !viewport) return
    const plates = Array.from(el.querySelectorAll<HTMLElement>('.craft__plate'))
    const stacked = matchMedia('(max-width: 900px)')
    const last = new Array<number>(N)
    let raf = 0
    let current = -1
    let shown: number | null = null
    let then = 0

    // One screen per photograph. At the half-screen mark both prints meet
    // at the gutter. The same curves run in reverse on the opposite page.
    const draw = (position: number) => {
      const page = Math.max(0, Math.min(N - 1, position))
      const intro = 1 - smooth(-0.7, 0, position)
      plates.forEach((plate, i) => {
        const distance = Math.min(1 - HOLD, Math.abs(page - i))
        const progress = intro > 0 && i === 0 ? -intro : distance
        if (progress === last[i]) return
        last[i] = progress
        plate.toggleAttribute('data-off', distance === 1 - HOLD)
        if (distance === 1 - HOLD) return
        const spread = smooth(HOLD, SPREAD, distance)
        const closed = smooth(1 - SPREAD, 1 - HOLD, distance)
        // The smaller layout has a single frame with a moving seam.
        const sweep = smooth(0.2, 0.8, distance)
        const copy = Math.max(intro, stacked.matches
          ? smooth(0.23, 0.38, distance)
          : smooth(0.12, 0.26, distance))
        plate.toggleAttribute('data-readable', copy < 1)
        plate.style.setProperty('--copy', copy.toFixed(4))
        plate.style.setProperty('--spread', spread.toFixed(4))
        plate.style.setProperty('--closed', closed.toFixed(4))
        plate.style.setProperty('--sweep', sweep.toFixed(4))
        plate.style.setProperty('--intro', intro.toFixed(4))
      })
      const best = Math.round(page)
      if (best !== current) {
        current = best
        setActive(best)
      }
    }

    const frame = (now: number) => {
      raf = 0
      const target = Math.max(-0.7, Math.min(N - 1, -el.getBoundingClientRect().top / viewport.offsetHeight))
      const dt = Math.min(64, Math.max(1, now - then))
      then = now
      if (snap.current || shown === null || Math.abs(target - shown) > 1.2) {
        shown = target
        snap.current = false
      } else {
        shown += (target - shown) * (1 - Math.exp(-dt / FOLLOW_MS))
        if (Math.abs(target - shown) < 0.0005) shown = target
      }
      draw(shown)
      if (shown !== target) raf = requestAnimationFrame(frame)
    }
    const onScroll = () => {
      if (raf) return
      then = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const onResize = () => {
      last.fill(NaN)
      onScroll()
    }
    frame(performance.now())
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [sequenced])

  /* A keyboard user tabbing to a plate's link scrolls that plate into view. */
  const bringIntoView = (i: number) => {
    const el = track.current
    if (!sequenced || !el || !stage.current) return
    snap.current = true
    const height = stage.current.offsetHeight
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + i * height, behavior: 'instant' })
  }

  const tone = CRAFT.items[active].tone

  return (
    <section
      className={`craft${sequenced ? ' craft--seq' : ''}`}
      aria-labelledby="craft-title"
      // The sequence animates its own words; the site-wide text reveal would
      // briefly show the hidden plates' numbers and lines over the active one.
      data-text-reveal="off"
      style={{ '--n': N, '--tone': tone } as React.CSSProperties}
    >
      <div className="craft__track" ref={track}>
        <div className="craft__stage" ref={stage}>
          <div className="shell craft__bar">
            <h2 className="craft__title" id="craft-title">{CRAFT.title}</h2>
            <p className="craft__count" aria-hidden="true">
              <span className="craft__count-now">{String(active + 1).padStart(2, '0')}</span>
              <span className="craft__rail">
                {CRAFT.items.map((item, i) => (
                  <span key={item.id} className={i <= active ? 'is-on' : undefined} />
                ))}
              </span>
              <span>{String(N).padStart(2, '0')}</span>
            </p>
          </div>

          <ol className="craft__plates shell">
            {CRAFT.items.map((item, i) => {
              const number = String(i + 1).padStart(2, '0')
              const category = getCategory(item.category)
              return (
                <li
                  key={item.id}
                  className={`craft__plate craft__plate--${item.id}${i % 2 ? ' craft__plate--flip' : ''}${i === active ? ' is-active' : ''}`}
                  style={{ '--ratio': item.width / item.height } as React.CSSProperties}
                >
                  <figure className="craft__frame">
                    <div className="craft__print">
                      <img
                        className="craft__img"
                        src={smallPhoto(item.src)}
                        srcSet={photoSrcSet(item.src, item.width, Math.round(item.width / 2))}
                        sizes="(max-width: 900px) 92vw, 55vw"
                        alt={item.alt}
                        width={item.width}
                        height={item.height}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <figcaption className="craft__caption" aria-hidden="true">
                      <span>{number}</span>{item.title}
                    </figcaption>
                  </figure>
                  <div className="craft__words">
                    <span className="craft__num" aria-hidden="true">{number}</span>
                    <p className="craft__cat">{category.label}</p>
                    <h3 className="craft__name">{item.title}</h3>
                    <p className="craft__line">{item.line}</p>
                    <p className="craft__cta">
                      <Link
                        to={`/enquiry?category=${item.category}`}
                        className="craft__link"
                        onFocus={event => {
                          if (event.currentTarget.matches(':focus-visible')) bringIntoView(i)
                        }}
                      >
                        Enquire about {item.category === 'textiles' ? 'textiles' : 'homeware'}
                        <Arrow />
                      </Link>
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
