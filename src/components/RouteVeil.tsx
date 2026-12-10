import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { setVeilActive } from './veil-state'
import { Logo } from './Logo'

/* ==========================================================================
   Route veil

   A page change is one length of indigo cloth passing over the screen:
   - in: it rises from the bottom over the current page, a gold thread on its
     leading edge, while the page beneath dims and drifts up a little;
   - swap: only once the screen is covered does the page change, and the new
     page's name settles on the cloth;
   - out: the cloth carries on up and away, and the new page rises gently
     into place under it.

   Clicks on internal links are taken at the document so the cloth can cover
   before the page changes. A click while the cloth rises just changes the
   destination; a click while it leaves brings it back down from where it is.
   Back and forward cannot be delayed, so those cover at once and lift.

   It lifts only once the browser is free, and a 3D scene on the new page
   waits until it has gone (veil-state.ts). Never takes a click (the cloth is
   pointer-transparent), hidden from assistive technology, and off for
   reduced motion. Same-page links (Products on the home page) glide instead.
   ========================================================================== */

/* The home page has no name on the cloth: its mark is the logo (see showName). */
const NAMES: Record<string, string> = {
  '/textiles': 'Textiles & fabrics',
  '/about': 'About',
  '/enquiry': 'Free sourcing quote',
  '/enquiry/acknowledgement': 'Thank you',
  '/privacy': 'Privacy',
}

const IN = 560
const HOLD = 160
const OUT = 1100
const IN_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'
const OUT_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)'
/* The cloth lifts once the browser is free, but never waits longer than this. */
const MAX_WAIT = 800

type IdleWindow = Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function RouteVeil() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const veil = React.useRef<HTMLDivElement>(null)
  const name = React.useRef<HTMLSpanElement>(null)
  const motion = React.useRef<Animation | null>(null)
  const page = React.useRef<Animation | null>(null)
  const waiting = React.useRef<() => void>(() => {})
  /* 'rising': covering before a page change we were asked for; 'covered':
     the cloth is in place over a changed page; 'leaving': going up. */
  const phase = React.useRef<'idle' | 'rising' | 'covered' | 'leaving'>('idle')
  const destination = React.useRef('')
  /* The page the cloth last settled on. Compared rather than a "first run"
     flag: React's development mode runs layout effects twice on mount, and a
     flag read the second run as a page change, so a refresh played the cloth
     instead of the logo's opening. */
  const shownPath = React.useRef(pathname)
  const mark = React.useRef<HTMLSpanElement>(null)
  /* The next page change belongs to the logo's opening, not the cloth. */
  const passing = React.useRef(false)
  /* Ink that covers the page while the logo's way home is built. */
  const inkCover = React.useRef<HTMLDivElement>(null)

  const clothAt = () => {
    const cloth = veil.current!
    return (new DOMMatrix(getComputedStyle(cloth).transform).m42 / cloth.offsetHeight) * 100
  }

  const showName = (path: string, delay: number) => {
    const label = name.current
    const logo = mark.current
    if (!label || !logo) return
    const home = path === '/'
    label.hidden = home
    logo.hidden = !home
    label.textContent = home ? '' : NAMES[path] ?? 'Not found'
    const shown = home ? logo : label
    shown.animate([{ opacity: 0, transform: 'translateY(0.35em)' }, { opacity: 1, transform: 'none' }], {
      duration: 520, delay, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards',
    })
  }

  /* Bring the cloth over the screen from wherever it is (or from below). */
  const cover = React.useCallback((then: () => void) => {
    const cloth = veil.current
    if (!cloth) return
    const from = !cloth.hidden && motion.current ? clothAt() : 100
    waiting.current()
    motion.current?.cancel()
    cloth.hidden = false
    setVeilActive(true)
    const distance = Math.min(1, Math.abs(from) / 100)
    motion.current = cloth.animate([{ transform: `translateY(${from}%)` }, { transform: 'translateY(0%)' }], {
      duration: Math.max(1, IN * distance), easing: IN_EASE, fill: 'forwards',
    })
    // The page being left dims and drifts up as the cloth comes over it.
    const main = document.getElementById('main')
    if (from > 0 && main) {
      page.current?.cancel()
      page.current = main.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-3vh)', opacity: 0.6 }], {
        duration: IN, easing: IN_EASE, fill: 'forwards',
      })
    }
    motion.current.onfinish = then
  }, [])

  /* Once the browser is free, let the cloth go up and away. */
  const leave = React.useCallback(() => {
    const cloth = veil.current
    if (!cloth) return
    const w = window as IdleWindow
    const go = () => {
      phase.current = 'leaving'
      motion.current?.cancel()
      motion.current = cloth.animate([
        { transform: 'translateY(0%)', offset: 0 },
        { transform: 'translateY(0%)', offset: HOLD / (HOLD + OUT), easing: OUT_EASE },
        { transform: 'translateY(-100%)', offset: 1 },
      ], { duration: HOLD + OUT, fill: 'forwards' })
      // The new page rises gently into place under it.
      const main = document.getElementById('main')
      page.current?.cancel()
      page.current = main?.animate([{ transform: 'translateY(4vh)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], {
        duration: OUT, delay: HOLD, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards',
      }) ?? null
      motion.current.onfinish = () => {
        cloth.hidden = true
        motion.current = null
        phase.current = 'idle'
        setVeilActive(false)
      }
    }
    if (w.requestIdleCallback) {
      const idle = w.requestIdleCallback(go, { timeout: MAX_WAIT })
      waiting.current = () => w.cancelIdleCallback?.(idle)
    } else {
      const timer = window.setTimeout(go, 0)
      waiting.current = () => window.clearTimeout(timer)
    }
  }, [])

  /* Internal link clicks: cover first, then change the page. */
  React.useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
      const url = new URL(link.href, location.href)
      if (url.origin !== location.origin) return
      // While the ink covers the way home, that is where the page is going.
      if (inkCover.current && !inkCover.current.hidden) { event.preventDefault(); return }
      // Same page (a section link, or the logo on the home page): no cloth.
      if (url.pathname === location.pathname) return
      if (reduced() || !veil.current || typeof veil.current.animate !== 'function') return
      // The logo going home: its own opening (LogoIntro) is the page change,
      // so the cloth stays away rather than playing over it. Mid-cover, the
      // click still only retargets the cloth.
      if (url.pathname === '/' && link.matches('.nav .brand') && (phase.current === 'idle' || phase.current === 'leaving')) {
        /* Building the home page takes a moment (80 ms on a fast desktop,
           over 300 ms on a mid-range laptop), and until it is built nothing
           can move: the press looked ignored, then the opening began with a
           jolt. So the screen first fades to the opening's ink, which runs
           off the main thread, and the page is built under it. The opening
           then starts on that same ink, so the hand-over cannot be seen. */
        const ink = inkCover.current
        if (phase.current === 'leaving' || !ink || typeof ink.animate !== 'function') { passing.current = true; return }
        event.preventDefault()
        if (!ink.hidden) return
        ink.hidden = false
        const fade = ink.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' })
        fade.onfinish = () => {
          passing.current = true
          navigate('/')
        }
        return
      }
      event.preventDefault()
      destination.current = url.pathname + url.search + url.hash
      if (phase.current === 'rising') { showName(url.pathname, 0); return }
      phase.current = 'rising'
      showName(url.pathname, IN * 0.45)
      cover(() => {
        phase.current = 'covered'
        // Under full cover: drop the old page's drift before the new page
        // scrolls into place, or a section link would land off by the drift.
        page.current?.cancel()
        navigate(destination.current)
      })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [cover, navigate])

  /* After the page has changed. */
  React.useLayoutEffect(() => {
    if (shownPath.current === pathname) return
    shownPath.current = pathname
    if (passing.current) {
      passing.current = false
      /* The opening has covered the new page in this same commit (its own
         layout effect), on the same ink, so the cover can go. */
      const ink = inkCover.current
      if (ink && !ink.hidden) {
        ink.getAnimations().forEach((a) => a.cancel())
        ink.hidden = true
      }
      return
    }
    const cloth = veil.current
    if (!cloth || typeof cloth.animate !== 'function' || reduced()) return
    if (phase.current === 'covered') { leave(); return }
    // Back, forward, or a change made in code: cover at once (or drop back
    // from where the cloth is), then leave.
    showName(pathname, 0)
    const from = !cloth.hidden && motion.current ? clothAt() : 0
    waiting.current()
    motion.current?.cancel()
    page.current?.cancel()
    cloth.hidden = false
    setVeilActive(true)
    phase.current = 'covered'
    motion.current = cloth.animate([{ transform: `translateY(${from}%)` }, { transform: 'translateY(0%)' }], {
      duration: Math.max(1, 240 * Math.min(1, Math.abs(from) / 100)), easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards',
    })
    motion.current.onfinish = leave
  }, [pathname, leave])

  React.useEffect(() => () => {
    waiting.current()
    motion.current?.cancel()
    page.current?.cancel()
    setVeilActive(false)
  }, [])

  return (
    <>
      <div ref={veil} className="veil" aria-hidden="true" hidden>
        <span ref={name} className="veil__name" />
        <span ref={mark} className="veil__mark" hidden><Logo className="veil__logo" /></span>
      </div>
      <div ref={inkCover} className="ink-cover" aria-hidden="true" hidden />
    </>
  )
}
