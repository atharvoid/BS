import React from 'react'
import { flushSync } from 'react-dom'

/* Light / dark switch, top right.
 *
 * The theme is set on <html data-theme> by a tiny script in index.html before
 * first paint (stored choice, else the system setting), so there is no flash
 * of the wrong theme. This button only flips it and remembers the choice.
 *
 * The change spreads out as a circle from the button using a view
 * transition; browsers without it, and visitors who prefer reduced motion,
 * get an instant switch. The icon itself morphs: the sun's rays retract and a
 * shadow slides across to leave a crescent.
 *
 * Two things keep the switch from flickering:
 * - While it runs, <html data-theme-switching> turns off every colour fade
 *   on the page (see dyehouse.css). Otherwise buttons, borders and fields
 *   would fade in from the old theme's colours inside the new circle.
 * - A circle, once started, always plays to the end. Presses during it only
 *   change which theme the visitor wants (the icon and the stored choice
 *   follow at once); when the circle ends and that differs from the page, a
 *   quicker circle plays back to it. Cutting a circle short or reversing it
 *   makes the browser drop its snapshot a frame before the page is set
 *   back, and the whole screen blinks to the other theme. While a view
 *   transition runs the browser sends every click to <html>, not the button,
 *   so those clicks are caught at the document and matched to the button by
 *   position. */

type Theme = 'light' | 'dark'
const KEY = 'bs-theme'

const current = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'

function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#14110d' : '#f2ebdd')
}

function remember(theme: Theme) {
  try { localStorage.setItem(KEY, theme) } catch { /* storage blocked */ }
}

/* The switch in progress, if any, and the theme the visitor now wants. */
let swap: { target: Theme } | null = null

const freezeFades = () => { document.documentElement.dataset.themeSwitching = '' }
const releaseFades = () => { delete document.documentElement.dataset.themeSwitching }

const FULL = 650
const FOLLOW_UP = 420
/* A circle started just after another has ended can show one frame of the
   whole new theme before its circle is in place, so the next one waits this
   long after the last ended, and always starts at the top of a frame. */
const SETTLE = 150
let settledAt = 0

function whenSettled(start: () => void) {
  const wait = Math.max(0, settledAt + SETTLE - performance.now())
  setTimeout(() => requestAnimationFrame(start), wait)
}

/* One press of the toggle, however it arrives. */
function press(button: HTMLElement, setTheme: (theme: Theme) => void) {
  const from = swap ? swap.target : current()
  const next: Theme = from === 'dark' ? 'light' : 'dark'
  setTheme(next)
  remember(next)
  // Mid-switch or about to start: the circle in hand takes the new wish.
  if (swap) { swap.target = next; return }
  const pending = { target: next }
  swap = pending
  whenSettled(() => settle(button, pending, FULL, setTheme))
}

/* Play towards what the visitor wants now, or stop if that is already shown. */
function settle(button: HTMLElement, wish: { target: Theme }, duration: number, setTheme: (theme: Theme) => void) {
  swap = null
  if (wish.target !== current()) { reveal(button, wish.target, duration, setTheme); return }
  setTheme(current())
  releaseFades()
}

function reveal(button: HTMLElement, next: Theme, duration: number, setTheme: (theme: Theme) => void) {
  const commit = () => {
    freezeFades()
    applyTheme(next)
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const doc = document as Document & { startViewTransition?: (cb: () => void) => ViewTransition }
  if (reduce || !doc.startViewTransition) {
    commit()
    // Let the new colours land before fades come back.
    requestAnimationFrame(() => requestAnimationFrame(releaseFades))
    return
  }

  const box = button.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const root = document.documentElement.style
  root.setProperty('--vt-x', `${x}px`)
  root.setProperty('--vt-y', `${y}px`)
  root.setProperty('--vt-r', `${radius}px`)
  root.setProperty('--vt-dur', `${duration}ms`)
  /* The reveal works on a still snapshot of the old page, which would freeze
     the turning globe or cloth for the length of the circle. Lifting the 3D
     stage out of the snapshot as its own live layer keeps it moving, but only
     while some of it is on screen.

     A lifted layer is drawn above the whole page, so the fixed nav is lifted
     too: it is the later layer, so it stays on top of the globe instead of the
     globe painting over the menu. It takes the same circle (dyehouse.css). */
  const found = document.querySelector<HTMLElement>('.hero__stage, .page-hero__stage')
  const area = found?.getBoundingClientRect()
  const stage = area && area.bottom > 0 && area.top < innerHeight ? found : null
  const nav = document.querySelector<HTMLElement>('.nav')
  stage?.style.setProperty('view-transition-name', 'theme-stage')
  nav?.style.setProperty('view-transition-name', 'theme-nav')

  const mine = { target: next }
  swap = mine
  const transition = doc.startViewTransition(() => flushSync(commit))
  transition.ready.catch(() => { /* skipped: the page is already in the new theme */ })
  transition.finished.finally(() => {
    stage?.style.removeProperty('view-transition-name')
    nav?.style.removeProperty('view-transition-name')
    settledAt = performance.now()
    if (swap !== mine) return
    // Pressed again while it ran: go on to what the visitor wants now.
    if (mine.target !== current()) { whenSettled(() => settle(button, mine, FOLLOW_UP, setTheme)); return }
    swap = null
    setTheme(current())
    releaseFades()
  })
}

export function ThemeToggle() {
  const [theme, setTheme] = React.useState<Theme>(current)
  const button = React.useRef<HTMLButtonElement>(null)

  /* Clicks on the button made mid-switch, or pressed mid-switch and released
     after, arrive at <html> (see above). */
  React.useEffect(() => {
    const onButton = (event: MouseEvent) => {
      const el = button.current
      if (!el) return false
      const r = el.getBoundingClientRect()
      return event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom
    }
    const onStrayClick = (event: MouseEvent) => {
      if (event.target !== document.documentElement || !onButton(event)) return
      press(button.current!, setTheme)
    }
    /* Quick repeated presses count as a double or triple click, which would
       select the nearby headline; stop that selection on the button. */
    const onRepeatPress = (event: MouseEvent) => {
      if (event.detail > 1 && onButton(event)) event.preventDefault()
    }
    document.addEventListener('click', onStrayClick)
    document.addEventListener('mousedown', onRepeatPress)
    return () => {
      document.removeEventListener('click', onStrayClick)
      document.removeEventListener('mousedown', onRepeatPress)
    }
  }, [])

  // Follow the system setting until the visitor makes a choice of their own.
  React.useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      let stored: string | null = null
      try { stored = localStorage.getItem(KEY) } catch { /* storage blocked */ }
      if (stored) return
      const next: Theme = query.matches ? 'dark' : 'light'
      applyTheme(next)
      setTheme(next)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => press(event.currentTarget, setTheme)

  const dark = theme === 'dark'
  return (
    <button
      type="button"
      className="theme-toggle"
      data-mode={theme}
      ref={button}
      onClick={toggle}
      aria-pressed={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <span className="visually-hidden">Dark mode</span>
      <svg className="theme-toggle__icon" viewBox="0 0 24 24" aria-hidden="true">
        <mask id="theme-toggle-moon">
          <rect x="0" y="0" width="24" height="24" fill="white" />
          <circle className="theme-toggle__shadow" cx="24" cy="4" r="7" fill="black" />
        </mask>
        <circle className="theme-toggle__body" cx="12" cy="12" r="5" mask="url(#theme-toggle-moon)" />
        <g className="theme-toggle__rays">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="12" y1="2.2" x2="12" y2="4.4" transform={`rotate(${a} 12 12)`} />
          ))}
        </g>
      </svg>
    </button>
  )
}
