import React from 'react'
import { useLocation } from 'react-router-dom'
import { setVeilActive } from './veil-state'

/* ==========================================================================
   Route veil

   When the page changes, a length of indigo cloth, carrying the new page's
   name and a gold thread at its hem, lifts off the page like cloth drawn up
   out of a dye vat. It plays after the new page has rendered, so navigation
   itself never waits for it, and it never takes a click: the cloth is
   pointer-transparent and hidden from assistive technology. Not on first
   load (the logo intro owns that), not for in-page anchors, and not with
   reduced motion.

   It is one cloth for the whole visit, not one per page change, so clicking
   again while it is lifting never snaps it back down: it drops from where it
   is to cover the next page, takes the new name, and lifts again.
   ========================================================================== */

const NAMES: Record<string, string> = {
  '/': 'From India to the World',
  '/textiles': 'Textiles & fabrics',
  '/about': 'About',
  '/enquiry': 'Start an enquiry',
  '/enquiry/acknowledgement': 'Thank you',
  '/privacy': 'Privacy',
}

const HOLD = 200
const LIFT = 1300
const DROP = 240
const LIFT_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)'
/* The new page may be busy for a moment (a 3D scene starting). The cloth
   covers at once but lifts only once the browser is free, so the lift is
   never a jerk; it never waits longer than this. */
const MAX_WAIT = 800

type IdleWindow = Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }

export function RouteVeil() {
  const { pathname } = useLocation()
  const veil = React.useRef<HTMLDivElement>(null)
  const name = React.useRef<HTMLSpanElement>(null)
  const motion = React.useRef<Animation | null>(null)
  const waiting = React.useRef<() => void>(() => {})
  const first = React.useRef(true)

  React.useLayoutEffect(() => {
    if (first.current) { first.current = false; return }
    const cloth = veil.current
    const label = name.current
    if (!cloth || !label || typeof cloth.animate !== 'function') return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Where the cloth is now: 0 when covering, -100 when fully lifted.
    const shown = !cloth.hidden && motion.current !== null
    const y = shown ? (new DOMMatrix(getComputedStyle(cloth).transform).m42 / cloth.offsetHeight) * 100 : -100
    waiting.current()
    motion.current?.cancel()
    cloth.hidden = false
    setVeilActive(true)
    label.textContent = NAMES[pathname] ?? 'Not found'

    // Partly lifted: drop back over the page from where it is. Otherwise
    // cover at once, as a fresh change.
    const drop = shown && y < -2 ? DROP : 0
    motion.current = cloth.animate([
      { transform: `translateY(${drop ? y : 0}%)` },
      { transform: 'translateY(0%)' },
    ], { duration: Math.max(drop, 1), easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' })
    label.animate([{ opacity: 0, transform: 'translateY(0.4em)' }, { opacity: 1, transform: 'none' }], {
      duration: 560, delay: drop, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards',
    })

    const lift = () => {
      motion.current?.cancel()
      motion.current = cloth.animate([
        { transform: 'translateY(0%)', offset: 0 },
        { transform: 'translateY(0%)', offset: HOLD / (HOLD + LIFT), easing: LIFT_EASE },
        { transform: 'translateY(-100%)', offset: 1 },
      ], { duration: HOLD + LIFT, fill: 'forwards' })
      // Once uncovered, the page's 3D scene may start (veil-state.ts).
      motion.current.onfinish = () => { cloth.hidden = true; motion.current = null; setVeilActive(false) }
    }
    // Lift after the drop, once the browser is free (or MAX_WAIT has passed).
    const w = window as IdleWindow
    let idle = 0
    const timer = setTimeout(() => {
      if (w.requestIdleCallback) idle = w.requestIdleCallback(lift, { timeout: MAX_WAIT })
      else lift()
    }, drop)
    waiting.current = () => { clearTimeout(timer); if (idle) w.cancelIdleCallback?.(idle) }
  }, [pathname])

  React.useEffect(() => () => { waiting.current(); motion.current?.cancel(); setVeilActive(false) }, [])

  return (
    <div ref={veil} className="veil" aria-hidden="true" hidden>
      <span ref={name} className="veil__name" />
    </div>
  )
}
