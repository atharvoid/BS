import React from 'react'
import { Link } from 'react-router-dom'
import { Stage } from '../three/Stage'
import { useDeferred3D } from '../three/render-budget'
import { webglAvailable } from '../three/webgl'
import { useParallax } from '../components/useParallax'
import { Arrow } from '../components/Nav'
import { SwatchBook } from '../components/SwatchBook'
import { CraftBand } from '../components/CraftBand'
import { GlobePoster } from '../components/GlobePoster'
import { prefetchGlobe } from '../three/globe-prefetch'
import { introPhase, onIntroChange } from '../components/intro-state'
import { BUYER_FAQ, CTA, HERO, SOURCING_INTRO } from '../content'

/* The globe is the largest scene on the site. Loading it through the stage
   boundary keeps it off the path of the hero's own text: the headline, the lede
   and both buttons are static markup and paint without waiting for it. */
const loadGlobe = () => import('../three/HeroScene')

function Hero() {
  const [engaged, setEngaged] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)
  useParallax(ref, 0.06)
  /* Download (not run) three.js and the geography once the logo has drawn
     itself, while it flies to the header and the page is revealed. Not
     earlier: on a slow connection the download would compete with the hero's
     own fonts and poster. With no opening (a return visit, an in-site
     navigation) it starts at once. The scene itself still starts in Stage.tsx;
     this only means its bytes are already here, fetched in parallel rather
     than code first, geography second. Skipped where the globe never loads:
     reduced motion, Save Data, no WebGL. */
  const deferred = useDeferred3D()
  React.useEffect(() => {
    if (deferred || !webglAvailable()) return
    let stop = () => {}
    const check = () => { if (introPhase() !== 'drawing') { stop(); prefetchGlobe() } }
    // The opening sets its phase in its own effect; read it once that has run.
    const t = window.setTimeout(() => { stop = onIntroChange(check); check() }, 0)
    return () => { window.clearTimeout(t); stop() }
  }, [deferred])

  return (
    <section className="hero" ref={ref} data-tone="light">
      <div className="hero__canvas" onPointerDown={() => setEngaged(true)}>
        <Stage
          className="hero__stage"
          label="Globe centred on India"
          z={7.4}
          fov={36}
          fallback={<GlobePoster />}
          stableVisual
          continuous
          load={loadGlobe}
        />
        <p className={`drag-hint ${engaged ? 'is-done' : ''}`} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M9 11V6.5a1.5 1.5 0 0 1 3 0V11m0-2.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v5.2A4.8 4.8 0 0 1 13.2 20h-1.1a4 4 0 0 1-3.2-1.6L5.4 13.7a1.6 1.6 0 0 1 2.4-2l1.2 1.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Drag
        </p>
      </div>

      <div className="hero__inner shell">
        <div className="hero__copy">
          <h1 className="hero__title">
            <span className="hero__line">{HERO.titleLead}</span>
            <span className="hero__line hero__line--accent"><em>{HERO.titleAccent}</em></span>
          </h1>

          <p className="hero__lede">{HERO.lede}</p>

          <div className="hero__actions">
            <Link to="/enquiry" className="btn btn--cta">
              {CTA.label}
              <Arrow />
            </Link>
            <Link to="/#products" className="hero__secondary">
              <span className="hero__secondary-ring" aria-hidden="true">
                <svg viewBox="0 0 12 12" fill="none">
                  <path d="M6 1v10M2 7l4 4 4-4" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </span>
              See what we source
            </Link>
          </div>
        </div>


      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */

export default function Overview() {

  return (
    <>
      <Hero />
      <section className="sourcing-intro" aria-labelledby="sourcing-intro-title">
        <div className="shell sourcing-intro__inner">
          <h2 id="sourcing-intro-title">
            {SOURCING_INTRO.title} <em>{SOURCING_INTRO.accent}</em>
          </h2>
          <div className="sourcing-intro__copy">
            <p>{SOURCING_INTRO.overview}</p>
            <p>{SOURCING_INTRO.detail}</p>
          </div>
        </div>
      </section>
      <SwatchBook />
      <CraftBand />
      <section className="process" id="process" aria-labelledby="process-title">
        <div className="shell">
          <h2 className="process__title" id="process-title">How an enquiry works</h2>
          <ol className="process__steps">
            <li>
              <span className="process__n" aria-hidden="true">1</span>
              <h3>Share your requirements</h3>
              <p>Tell us what you need, the approximate quantity and where it should go. Include any specifications or delivery dates.</p>
            </li>
            <li>
              <span className="process__n" aria-hidden="true">2</span>
              <h3>Review your options</h3>
              <p>We check availability and discuss suitable suppliers, sample options and pricing with you before preparing a quote.</p>
            </li>
            <li>
              <span className="process__n" aria-hidden="true">3</span>
              <h3>Quality checks and shipping</h3>
              <p>Once you confirm the order, we coordinate the agreed quality checks, export paperwork and freight arrangements.</p>
            </li>
          </ol>
          <section className="buyer-faq" id="faq" aria-labelledby="faq-title">
            <h2 className="process__title" id="faq-title">Frequently asked questions</h2>
            <div>
              {BUYER_FAQ.map(({ question, answer }) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </section>
    </>
  )
}
